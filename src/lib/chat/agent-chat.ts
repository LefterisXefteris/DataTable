import { GoogleGenerativeAI } from '@google/generative-ai';
import { and, eq } from 'drizzle-orm';
import { buildToolDefinitions, executeTool, getExecutableTools } from '@/lib/agents/runtime';
import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY!);

export async function handleAgentChat(
  userId: string,
  message: string,
  context: any,
) {
  // Check for active integrations
  const userIntegrations = await db.select().from(integrations).where(
    and(
      eq(integrations.userId, userId),
      eq(integrations.isActive, true),
    ),
  );

  if (userIntegrations.length === 0) {
    return null; // Signal to use basic chat
  }

  // Build tools from connected integrations
  const toolsMap = await getExecutableTools(userIntegrations);
  const toolDefs = buildToolDefinitions(toolsMap);

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-pro',
    tools: [{ functionDeclarations: toolDefs }],
  });

  const systemPrompt = `You are an AI assistant helping manage an e-commerce business. You have access to the following connected services: ${userIntegrations.map(i => i.provider).join(', ')}.

When the user asks about orders, inventory, customers, or other business data, use the available tools to fetch real information.

Be helpful, concise, and proactive in offering insights.

Context:
${typeof context === 'string' ? context : JSON.stringify(context, null, 2)}
`;

  const chat = model.startChat({
    history: [], // TODO: map history from route if possible
    systemInstruction: systemPrompt,
  });

  // Run the chat with tool calling loop
  let currentInput = message;
  let iterations = 0;
  const maxIterations = 10;

  while (iterations < maxIterations) {
    iterations++;

    // Send message (first iteration is user message, subsequent are function results)
    const result = await chat.sendMessage(currentInput);
    const response = result.response;

    const functionCalls = response.functionCalls();

    if (!functionCalls || functionCalls.length === 0) {
      return response.text();
    }

    // Execute function calls
    const functionResults = [];
    for (const call of functionCalls) {
      try {
        const toolResult = await executeTool(call.name, call.args, toolsMap);
        functionResults.push({
          functionResponse: {
            name: call.name,
            response: toolResult,
          },
        });
      } catch (error) {
        functionResults.push({
          functionResponse: {
            name: call.name,
            response: { error: error instanceof Error ? error.message : 'Error' },
          },
        });
      }
    }

    // Send results back
    currentInput = functionResults as any;
  }

  return 'I\'m sorry, I seem to be stuck in a loop trying to answer your request.';
}
