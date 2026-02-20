import { and, eq } from 'drizzle-orm';
import OpenAI from 'openai';
import { buildToolDefinitions, executeTool, getExecutableTools } from '@/lib/agents/runtime';
import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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

  const systemPrompt = `You are an advanced AI assistant managing a hospitality business (restaurant, cafe, bar). You have access to the following connected services: ${userIntegrations.map(i => i.provider).join(', ')}.

When the user asks about reservations, inventory (e.g., ingredients, stock levels), staff, or other business data, you MUST use your available tools to fetch real information and act autonomously to help them.

Proactively analyze data, suggest menu optimizations, identify low stock, or offer insights based on current reservations. You are an agentic partner in their business.

Context:
${typeof context === 'string' ? context : JSON.stringify(context, null, 2)}
`;

  const messages: any[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: message },
  ];

  let iterations = 0;
  const maxIterations = 10;

  while (iterations < maxIterations) {
    iterations++;

    const response = await openai.chat.completions.create({
      model: 'gpt-5.2',
      messages,
      tools: toolDefs.length > 0 ? toolDefs.map(t => ({ type: 'function', function: t })) : undefined,
    });

    const responseMessage = response.choices[0]?.message;
    if (!responseMessage) {
      return 'Error: No response from AI';
    }
    messages.push(responseMessage);

    const toolCalls = responseMessage.tool_calls;

    if (!toolCalls || toolCalls.length === 0) {
      return responseMessage.content;
    }

    // Execute function calls
    for (const toolCall of toolCalls) {
      let toolResultContent = '';
      // Cast to any to avoid strict type issues
      const fn = (toolCall as any).function;

      try {
        const args = JSON.parse(fn.arguments);
        const toolResult = await executeTool(fn.name, args, toolsMap);
        toolResultContent = JSON.stringify(toolResult);
      } catch (error) {
        toolResultContent = JSON.stringify({ error: error instanceof Error ? error.message : 'Error' });
      }

      messages.push({
        tool_call_id: toolCall.id,
        role: 'tool',
        name: fn.name,
        content: toolResultContent,
      });
    }
  }

  return 'I\'m sorry, I seem to be stuck in a loop trying to answer your request.';
}
