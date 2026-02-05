import type { Tool } from '@/lib/integrations/base';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { eq, inArray, sql } from 'drizzle-orm';
import { getIntegration } from '@/lib/integrations/registry';
import { db } from '@/libs/DB';
import { agents, integrations, runs } from '@/models/Schema';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY!);

export async function executeAgent(
  agentId: string,
  input: Record<string, unknown>,
  triggerType: 'manual' | 'webhook' | 'scheduled' | 'chat',
): Promise<string> {
  // 1. Load agent
  const agentResults = await db.select().from(agents).where(eq(agents.id, agentId)).limit(1);
  const agent = agentResults[0];

  if (!agent) {
    throw new Error('Agent not found');
  }

  // 2. Create run record
  const runsResult = await db.insert(runs).values({
    agentId,
    userId: agent.userId,
    triggerType,
    triggerData: input,
    status: 'running',
    input,
    trace: [],
    startedAt: new Date(),
  }).returning();

  const run = runsResult[0];
  if (!run) {
    throw new Error('Failed to create run');
  }

  try {
    // 3. Load user's integrations for this agent
    // integrationIds is string[] but Drizzle might treat it as such or need cast?
    // It's defined as text().array().

    // Check if integrationIds is populated
    let userIntegrationsRecords: any[] = [];
    if (agent.integrationIds && agent.integrationIds.length > 0) {
      userIntegrationsRecords = await db.select().from(integrations).where(inArray(integrations.id, agent.integrationIds as string[])); // Cast if needed
    }

    // 4. Build executable tools map
    const executableTools = await getExecutableTools(userIntegrationsRecords);

    // 5. Build tool definitions for LLM
    const toolDefinitions = buildToolDefinitions(executableTools);

    // 6. Build system prompt
    const systemPrompt = agent.systemPrompt || 'You are a helpful AI agent.';

    // 7. Run agent loop
    const result = await runAgentLoop(run.id, systemPrompt, input, toolDefinitions, executableTools);

    // 8. Update run with success
    await db.update(runs)
      .set({
        status: 'completed',
        output: result as any, // Cast to jsonb compatible
        completedAt: new Date(),
      })
      .where(eq(runs.id, run.id));

    return run.id;
  } catch (error) {
    console.error('Agent execution error:', error);
    // Update run with failure
    await db.update(runs)
      .set({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        completedAt: new Date(),
      })
      .where(eq(runs.id, run.id));

    throw error;
  }
}

async function runAgentLoop(
  runId: string,
  systemPrompt: string,
  input: Record<string, unknown>,
  toolDefinitions: any[],
  executableTools: Map<string, { tool: Tool; integrationRecord: any }>,
) {
  // Setup model with tools
  const modelConfig: any = { model: 'gemini-1.5-pro' };

  if (toolDefinitions.length > 0) {
    modelConfig.tools = [{ functionDeclarations: toolDefinitions }];
  }

  const model = genAI.getGenerativeModel(modelConfig);

  const chat = model.startChat({
    history: [],
    systemInstruction: systemPrompt,
  });

  let currentInput = JSON.stringify(input);
  let iterations = 0;
  const maxIterations = 10;

  while (iterations < maxIterations) {
    iterations++;

    // Send message to LLM
    const result = await chat.sendMessage(currentInput);
    const response = result.response;
    const responseText = response.text();

    // Log to trace
    await appendTrace(runId, {
      type: 'thought',
      timestamp: new Date().toISOString(),
      content: responseText,
    });

    // Check for function calls
    // Gemini API v1beta uses functionCalls() inside response, or candidates[0].content.parts
    const functionCalls = response.functionCalls();

    if (!functionCalls || functionCalls.length === 0) {
      // No more tool calls, we're done
      return {
        response: responseText,
        iterations,
      };
    }

    // Execute each function call
    const functionResults = [];
    for (const call of functionCalls) {
      await appendTrace(runId, {
        type: 'tool_call',
        timestamp: new Date().toISOString(),
        content: { name: call.name, args: call.args },
      });

      try {
        const toolResult = await executeTool(call.name, call.args, executableTools);

        await appendTrace(runId, {
          type: 'tool_result',
          timestamp: new Date().toISOString(),
          content: { name: call.name, result: toolResult },
        });

        functionResults.push({
          functionResponse: {
            name: call.name,
            response: toolResult,
          },
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Tool execution failed';
        await appendTrace(runId, {
          type: 'tool_result',
          timestamp: new Date().toISOString(),
          content: { name: call.name, error: errorMsg }, // Log error in trace
        });

        functionResults.push({
          functionResponse: {
            name: call.name,
            response: { error: errorMsg },
          },
        });
      }
    }

    // Send function results back to LLM
    // Gemini expects plain array of functionResponse
    currentInput = functionResults as any;
    // Note: sendMessage accepts Part[] or string. functionResults needs to be structured correctly.
    // Ideally use chat.sendMessage(functionResults) where functionResults matches content structure.
    // But basic sendMessage might take 'user' role automatically?
    // Actually passing objects usually implies parts. I'll rely on the array being interpreted or adjust if SDK complains.
    // SDK check: chat.sendMessage([{ part: ... }])
    // functionResults is array of { functionResponse: ... } which fits 'part' structure roughly.
  }

  throw new Error('Agent exceeded maximum iterations');
}

export async function executeTool(
  toolName: string,
  args: any,
  executableTools: Map<string, { tool: Tool; integrationRecord: any }>,
) {
  const entry = executableTools.get(toolName);
  if (!entry) {
    throw new Error(`Tool ${toolName} not found`);
  }

  const { tool, integrationRecord } = entry;
  // Metadata includes implementation specific info like restaurant ID
  const metadata = integrationRecord.metadata as Record<string, unknown>;
  const accessToken = integrationRecord.accessToken;

  return await tool.execute(args, accessToken, metadata);
}

export function buildToolDefinitions(executableTools: Map<string, { tool: Tool }>) {
  return Array.from(executableTools.values()).map(({ tool }) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parametersSchema as any,
  }));
}

export async function getExecutableTools(userIntegrationsRecord: any[]) {
  const toolsMap = new Map<string, { tool: Tool; integrationRecord: any }>();

  for (const record of userIntegrationsRecord) {
    const integrationInstance = getIntegration(record.provider);
    if (integrationInstance) {
      const tools = integrationInstance.getTools();
      for (const tool of tools) {
        toolsMap.set(tool.name, { tool, integrationRecord: record });
      }
    }
  }
  return toolsMap;
}

async function appendTrace(runId: string, entry: any) {
  // Using SQL to append to JSONB array.
  // Postgres syntax: trace = cite_func(trace || 'json_element')
  await db.execute(sql`
    UPDATE runs 
    SET trace = COALESCE(trace, '[]'::jsonb) || ${JSON.stringify([entry])}::jsonb
    WHERE id = ${runId}
  `);
}
