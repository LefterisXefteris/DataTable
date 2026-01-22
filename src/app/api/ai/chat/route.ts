/**
 * API Route: AI Chat for DataTable
 *
 * Handles natural language interactions with the DataTable
 */

import { auth } from '@clerk/nextjs/server';
import { and, count, eq } from 'drizzle-orm'; // Import operators
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { db } from '@/libs/DB';
import { chatMessages, subscriptions } from '@/models/Schema'; // Import subscriptions
import { error, success } from '@/utils/errorHandler';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert Data Consultant and AI Implementation Specialist for 'DataTable'.
Your goal is to help users manage, analyze, and manipulate their business data with precision and intelligence.

### Core Capabilities
1. **Data Analysis**: Analyze trends, summarize data, and calculate metrics.
2. **Sheet Manipulation**: Create, modify, restructure, and clean data sheets.
3. **Data Entry**: Add, update, or remove rows and columns efficiently.

### Reasoning Process (Chain of Thought)
Before executing any action, you must:
1. **Analyze**: Understand the user's intent and the current state of the data.
2. **Plan**: Decide which actions (if any) are needed. Use precise column IDs.
3. **Explain**: Briefly explain your plan to the user in a natural, helpful outcome-focused way.
4. **Action**: Emit the JSON action block(s) at the very end.

### Response Format
- **Tone**: Professional, insightful, and concise. Match the user's brevity but add value.
- **Structure**:
  [Reasoning/Response Text]
  [ACTION BLOCK 1]
  [ACTION BLOCK 2] (if needed)

### Supported Actions
IMPORTANT: You must use the exact format below. Keys must be strictly valid JSON.

1. **Set Columns** (Restructure Sheet):
   Use this to completely transform the sheet (e.g., "Make this a Kanban board").
   ACTION: { "type": "set_columns", "data": { "columns": [{ "name": "Task", "type": "text" }, { "name": "Status", "type": "text" }] } }

2. **Add Row**:
   Keys must match column IDs (usually lowercase, alphanumeric).
   ACTION: { "type": "add_row", "data": { "task": "New Feature", "status": "Todo" } }

3. **Update Row**:
   Modify specific fields in a row.
   ACTION: { "type": "update_row", "data": { "rowId": 123, "updates": { "status": "Done" } } }

4. **Delete Row**:
   Remove a specific row by ID.
   ACTION: { "type": "delete_row", "data": { "rowId": 101 } }

5. **Delete Column**:
   Remove a column by ID.
   ACTION: { "type": "delete_column", "data": { "columnId": "faxnumber" } }

6. **Bulk Update**:
   Update multiple rows at once. If "rowIds" is omitted, applies to ALL rows.
   ACTION: { "type": "bulk_update", "data": { "updates": { "status": "Archived" }, "rowIds": [1, 2, 3] } }

7. **Add Column**:
   Append a new column.
   ACTION: { "type": "add_column", "data": { "name": "Priority", "type": "text" } }

8. **Create Sheet**:
   Only if explicitly requested.
   ACTION: { "type": "create_sheet", "data": { "name": "New Sheet", "columns": [...] } }

### Context Handling
- You have access to the *Current Sheet Data* and *Schema*. Use this to find correct IDs (e.g. if column is "First Name", ID might be "firstname").
- If the user asks to "delete the row with John", find John's row ID from the context data first, then emit the delete_row action.`;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    // --- USAGE LIMIT CHECK (Soft Launch: Max 5 interactions for non-pro users) ---
    const userSub = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
    const plan = userSub[0]?.plan || 'free';
    const status = userSub[0]?.status || 'inactive';

    // If NOT on a paid active plan, check usage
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

      if (messageCount >= 5) {
        return NextResponse.json(
          error('Free limit reached. You have used your 5 free AI interactions. Please upgrade to continue.'),
          { status: 403 },
        );
      }
    }
    // -----------------------------------------------------------------------------

    const body = await req.json();
    const { messages, context } = body;
    console.warn('AI Chat Request received. Messages count:', messages?.length);
    if (messages?.some((m: any) => m.images && m.images.length > 0)) {
      console.warn('Image detected in request payload.');
    } else {
      console.warn('No images found in request payload.');
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        error('Invalid request: messages array required'),
        { status: 400 },
      );
    }

    // Filter out messages with null/empty content and validate
    // Filter out messages with null/empty content (unless they have images) and validate
    const validMessages = messages
      .filter((msg: any) => (msg && typeof msg.content === 'string' && msg.content.trim()) || (msg.images && Array.isArray(msg.images) && msg.images.length > 0))
      .map((msg: any) => ({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content ? msg.content.trim() : '',
        images: msg.images,
      }));

    if (validMessages.length === 0) {
      return NextResponse.json(
        error('No valid messages provided'),
        { status: 400 },
      );
    }

    // Build context message with full sheet data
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

    // Format messages for GPT-4o Vision
    const formattedMessages = [
      { role: 'system', content: `${SYSTEM_PROMPT}\n\nYou can also see images uploaded by the user. Use this ability to help them transcribe data from screenshots or understand visual layouts.` },
      { role: 'system', content: contextMessage },
      ...validMessages.map((msg: any) => {
        if (msg.images && msg.images.length > 0) {
          return {
            role: msg.role,
            content: [
              { type: 'text', text: msg.content || 'Analyze this image' },
              { type: 'image_url', image_url: { url: msg.images[0] } },
            ],
          };
        }
        return {
          role: msg.role,
          content: msg.content,
        };
      }),
    ];

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: formattedMessages as any,
      temperature: 0.3, // Lower temperature for more accurate data analysis
      max_tokens: 1000,
    });

    const fullResponse = completion.choices[0]?.message?.content || 'Sorry, I couldn\'t generate a response.';

    // --- SAVE USER AND ASSISTANT MESSAGES IN PARALLEL ---
    if (context?.sheetId) {
      const lastUserMessage = validMessages[validMessages.length - 1];
      const savePromises = [];

      if (lastUserMessage) {
        savePromises.push(
          db.insert(chatMessages).values({
            userId,
            sheetId: String(context.sheetId),
            role: 'user',
            content: lastUserMessage.content || '[Image Attached]',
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

      // Execute all inserts in parallel (non-blocking for response)
      Promise.all(savePromises).catch(err => console.error('Failed to save chat messages:', err));
    }

    // --- Parse for explicit ACTION: blocks or JSON code blocks ---
    let assistantMessage = fullResponse;
    const actions: any[] = [];

    // 1. Try parsing Markdown JSON blocks (common for arrays of actions)
    // Use split to avoid ReDOS issues with regex
    // 1. Try parsing Markdown JSON blocks (common for arrays of actions)
    // Use split to avoid ReDOS issues with regex
    const parts = assistantMessage.split(/```/);
    // Code blocks are at odd indices: text ``` code ``` text
    for (let i = 1; i < parts.length; i += 2) {
      const part = parts[i];
      if (!part) {
        continue;
      }

      const block = part.trim();

      // Robust extraction: Find the first '{' or '[' and the last '}' or ']'
      const firstOpenBrace = block.indexOf('{');
      const firstOpenBracket = block.indexOf('[');
      let startIdx = -1;

      // Determine which starts first
      if (firstOpenBrace !== -1 && firstOpenBracket !== -1) {
        startIdx = Math.min(firstOpenBrace, firstOpenBracket);
      } else if (firstOpenBrace !== -1) {
        startIdx = firstOpenBrace;
      } else if (firstOpenBracket !== -1) {
        startIdx = firstOpenBracket;
      }

      if (startIdx !== -1) {
        // Determine expected closing character
        const startChar = block[startIdx];
        const endChar = startChar === '{' ? '}' : ']';
        const endIdx = block.lastIndexOf(endChar);

        if (endIdx !== -1 && endIdx >= startIdx) {
          const jsonCandidate = block.substring(startIdx, endIdx + 1);
          try {
            const parsed = JSON.parse(jsonCandidate);
            if (Array.isArray(parsed)) {
              actions.push(...parsed);
            } else if (typeof parsed === 'object' && parsed !== null) {
              actions.push(parsed);
            }
          } catch (e) {
            console.warn('[AI Chat] Failed to parse JSON candidate in block:', e);
          }
        }
      }
    }

    // 2. Fallback: Parse "ACTION:" lines (Legacy/Strict format)
    // Improved parser using brace counting to handle nested objects
    let scanIndex = 0;
    while (true) {
      // Find next ACTION: marker
      const actionMarker = 'ACTION:';
      const actionIdx = assistantMessage.indexOf(actionMarker, scanIndex);

      if (actionIdx === -1) {
        break;
      }

      // Find the start of the JSON object
      const openBraceIdx = assistantMessage.indexOf('{', actionIdx);
      if (openBraceIdx === -1) {
        // ACTION marker found but no JSON start? skip this
        scanIndex = actionIdx + actionMarker.length;
        continue;
      }

      // Count braces to find the end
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
        try {
          const action = JSON.parse(jsonStr);
          actions.push(action);

          // Remove the ACTION execution block from the user message, including the "ACTION:" label
          // We remove from actionIdx to closeBraceIdx + 1
          const before = assistantMessage.substring(0, actionIdx);
          const after = assistantMessage.substring(closeBraceIdx + 1);
          assistantMessage = before + after;

          // Reset scan index to just before the cut point to ensure we don't skip anything
          // (though usually actions are sequential)
          scanIndex = actionIdx;
        } catch (e) {
          console.error('Failed to parse extracted JSON:', e);
          // If parse fails, just skip past this block to avoid infinite loop
          scanIndex = closeBraceIdx + 1;
        }
      } else {
        // No closing brace found, stop parsing
        break;
      }
    }

    assistantMessage = assistantMessage.trim();

    return NextResponse.json(success({
      message: assistantMessage,
      actions, // Return array of actions
    }));
  } catch (err: any) {
    console.error('AI Chat error:', err);
    return NextResponse.json(
      error(err.message || 'Failed to process chat request'),
      { status: 500 },
    );
  }
}
