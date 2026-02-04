/**
 * API Route: AI Chat for DataTable
 *
 * Handles natural language interactions with the DataTable
 * Powered by LangGraph
 */

import { auth } from '@clerk/nextjs/server';
import { AIMessage, HumanMessage } from '@langchain/core/messages';
import { and, count, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

// Import our new Graph
import { runAgent } from '@/lib/ai/agent';
import { handleAgentChat } from '@/lib/chat/agent-chat';
import { db } from '@/libs/DB';
import { checkRateLimit, RATE_LIMITS } from '@/middleware/rateLimit';
import { chatMessages, subscriptions } from '@/models/Schema';
import { error, sanitizeError, success } from '@/utils/errorHandler';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    // Rate limiting - 10 requests per minute
    const rateLimitResult = checkRateLimit(`ai_chat:${userId}`, RATE_LIMITS.AI_CHAT);
    if (!rateLimitResult.success) {
      return NextResponse.json(
        error(`Rate limit exceeded. Try again in ${rateLimitResult.retryAfterSeconds} seconds.`),
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimitResult.retryAfterSeconds),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    // --- USAGE LIMIT CHECK (Soft Launch: Max 5 interactions for non-pro users) ---
    const userSub = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
    const plan = userSub[0]?.plan || 'free';
    const status = userSub[0]?.status || 'inactive';

    if (plan !== 'pro' && plan !== 'enterprise' && status !== 'active') {
      const usage = await db
        .select({ count: count() })
        .from(chatMessages)
        .where(
          and(
            eq(chatMessages.userId, userId),
            eq(chatMessages.role, 'user'),
          ),
        );

      const messageCount = usage[0]?.count || 0;

      if (messageCount >= 500) { // TEMPORARY: Increased limit for testing
        return NextResponse.json(
          error('Free limit reached. You have used your 5 free AI interactions. Please upgrade to continue.'),
          { status: 403 },
        );
      }
    }
    // -----------------------------------------------------------------------------

    const body = await req.json();
    const { messages, context } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        error('Invalid request: messages array required'),
        { status: 400 },
      );
    }

    // Filter out invalid messages
    const validMessages = messages
      .filter((msg: any) => (msg && typeof msg.content === 'string' && msg.content.trim()) || (msg.images && Array.isArray(msg.images) && msg.images.length > 0))
      .map((msg: any) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content ? msg.content.trim() : '',
        images: msg.images,
      }));

    if (validMessages.length === 0) {
      return NextResponse.json(
        error('No valid messages provided'),
        { status: 400 },
      );
    }

    // Prepare Context String for System Prompt
    const dataPreview = context?.data
      ? `\n\nCurrent Sheet Data (${context.data.length} rows):\n${JSON.stringify(context.data, null, 2)}`
      : '';

    const columnsInfo = (context?.columns && Array.isArray(context.columns))
      ? `\n\nSheet Columns:\n${JSON.stringify(context.columns.map((c: any) => ({ id: c.id, name: c.name, type: c.type })), null, 2)}`
      : '';

    const contextMessage = `Current context:
- Sheet ID: ${context?.sheetId || 'Unknown'}
- Sheet Name: ${context?.sheetName || 'Unknown'}
- Sheet Type: ${context?.sheetType || 'Unknown'}
- User ID: ${userId}${columnsInfo}${dataPreview}`;

    // Convert messages to LangChain format
    const langChainMessages = validMessages.map((msg: any) => {
      if (msg.role === 'user') {
        // Handle images if present (multimodal)
        if (msg.images && msg.images.length > 0) {
          const contentParts = [
            { type: 'text', text: msg.content || '' },
            ...msg.images.map((img: string) => ({
              type: 'image_url',
              image_url: img, // LangChain supports base64 data: strings
            })),
          ];
          return new HumanMessage({ content: contentParts });
        }
        return new HumanMessage(msg.content);
      }
      return new AIMessage(msg.content);
    });

    // Verify API Key availability before calling agent
    if (!process.env.GEMINI_API_KEY) {
      console.error('SERVER ERROR: GEMINI_API_KEY is not set in the environment variables.');
      throw new Error('Server configuration error: Missing API Key');
    }

    // Run the LangGraph Agent OR Agent Chat
    let fullResponse = '';

    // Try Agent Chat (E-commerce tools) first
    const lastUserMsg = validMessages.filter((m: any) => m.role === 'user').pop();
    const userMessageContent = lastUserMsg ? lastUserMsg.content : '';
    let handledByAgent = false;

    if (userMessageContent) {
      const agentResponse = await handleAgentChat(userId, userMessageContent, contextMessage);
      if (agentResponse) {
        fullResponse = agentResponse;
        handledByAgent = true;
      }
    }

    if (!handledByAgent) {
      try {
        console.warn('Starting LangGraph agent execution...');
        const result = await runAgent(langChainMessages, contextMessage);
        fullResponse = (result && (typeof result.content === 'string' ? result.content : JSON.stringify(result.content))) || '';
        console.warn('LangGraph agent execution successful.');
      } catch (agentError: any) {
        console.error('LangGraph Agent Error:', agentError);
        // Fallback or re-throw. Re-throwing to be handled by outer catch.
        throw new Error(`Agent execution failed: ${agentError.message}`);
      }
    }

    // --- SAVE TO DB ---
    if (context?.sheetId) {
      const lastMessage = validMessages[validMessages.length - 1];
      const savePromises = [];

      if (lastMessage) {
        savePromises.push(
          db.insert(chatMessages).values({
            userId,
            sheetId: String(context.sheetId),
            role: 'user',
            content: lastMessage.content || '[Image Attached]',
          }),
        );
      }

      savePromises.push(
        db.insert(chatMessages).values({
          userId,
          sheetId: String(context.sheetId),
          role: 'assistant',
          content: fullResponse,
        }),
      );

      Promise.all(savePromises).catch(err => console.error('Failed to save chat messages:', err));
    }

    // --- Parse Actions (Reuse existing robust parsing logic) ---
    let assistantMessage = fullResponse;
    const actions: any[] = [];

    // Parse "Loose" JSON or Action Blocks
    let scanIndex = 0;
    while (scanIndex < assistantMessage.length) {
      const openBraceIdx = assistantMessage.indexOf('{', scanIndex);

      if (openBraceIdx === -1) {
        break;
      }

      let braceCount = 0;
      let closeBraceIdx = -1;
      let inString = false;
      let escape = false;

      for (let i = openBraceIdx; i < assistantMessage.length; i++) {
        const char = assistantMessage[i];

        if (escape) {
          escape = false;
          continue;
        }

        if (char === '\\') {
          escape = true;
          continue;
        }

        if (char === '"') {
          inString = !inString;
          continue;
        }

        if (!inString) {
          if (char === '{') {
            braceCount++;
          } else if (char === '}') {
            braceCount--;
            if (braceCount === 0) {
              closeBraceIdx = i;
              break;
            }
          }
        }
      }

      if (closeBraceIdx !== -1) {
        const jsonStr = assistantMessage.substring(openBraceIdx, closeBraceIdx + 1);
        let parsedAction = null;
        let isValidAction = false;

        try {
          parsedAction = JSON.parse(jsonStr);
          if (parsedAction && typeof parsedAction === 'object' && typeof parsedAction.type === 'string') {
            isValidAction = true;
          }
        } catch {
          // Ignore invalid JSON
        }

        if (isValidAction) {
          actions.push(parsedAction);

          const before = assistantMessage.substring(0, openBraceIdx);
          const after = assistantMessage.substring(closeBraceIdx + 1);

          const actionLabelRegex = /ACTION:\s*$/;
          const cleanedBefore = before.replace(actionLabelRegex, '');

          assistantMessage = cleanedBefore + after;

          scanIndex = cleanedBefore.length;
        } else {
          scanIndex = openBraceIdx + 1;
        }
      } else {
        break;
      }
    }

    return NextResponse.json(success({
      message: assistantMessage.trim(),
      actions,
    }));
  } catch (err: unknown) {
    console.error('AI Chat error:', err);
    return NextResponse.json(
      error(sanitizeError(err, 'Failed to process chat request')),
      { status: 500 },
    );
  }
}
