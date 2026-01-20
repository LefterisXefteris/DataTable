/**
 * API Route: AI Chat for DataTable
 *
 * Handles natural language interactions with the DataTable
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { db } from '@/libs/DB';
import { chatMessages } from '@/models/Schema';
import { error, success } from '@/utils/errorHandler';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an AI assistant for a DataTable application that helps restaurant managers with their business data.

Your capabilities:
1. **Data Analysis**: Help users understand their data, find trends, and get insights
2. **Data Queries**: Answer questions about the data (counts, sums, finding items, etc.)
3. **Data Entry**: Guide users on adding or editing data
4. **Sheet Management**: Help create, rename, or organize sheets
5. **Actions**: You can perform actions on the data!

Context provided:
- Current sheet name, type, and ID
- Full sheet columns and data
- User's question or request

IMPORTANT - COLUMN IDS:
- When adding rows or updating data, keys MUST match the column IDs.
- Column IDs are generally lowercase and alphanumeric (e.g., "Employee Name" -> "employeename").
- Look at the "Sheet Columns" context to see exact IDs.

Response format:
- Be conversational and helpful
- Keep responses concise and direct (2-4 sentences max)
- When answering data queries, provide specific numbers and details

IMPORTANT - PERFORMING ACTIONS:
If the user wants to perform an action (like adding a row, creating a sheet), you MUST include an action block at the end of your response.
Format:
ACTION: { "type": "ACTION_TYPE", "data": { ... } }

Supported Actions:
1. Set Columns (Transform the CURRENT sheet structure):
   Use this when the user says "make this sheet a Rota" or "change columns to X, Y, Z".
   ACTION: { "type": "set_columns", "data": { "columns": [{ "name": "Employee Name", "type": "text" }, { "name": "Shift", "type": "text" }] } }
   *Refrain from creating a NEW sheet if the user implies modifying the CURRENT one.*

2. Add Row:
   Keys must match column IDs (usually lowercase).
   ACTION: { "type": "add_row", "data": { "employeename": "John", "shift": "Morning" } }

3. Update Row (Single row change):
   ACTION: { "type": "update_row", "data": { "rowId": 123, "updates": { "quantity": 10 } } }

4. Bulk Update (Apply same change to MULTIPLE or ALL rows):
   ACTION: { "type": "bulk_update", "data": { "updates": { "date": "2024-01-01" }, "rowIds": [1, 2, 3] } }
   (If rowIds is omitted or empty, it applies to ALL rows.)

5. Add Column (Append a single NEW field):
   ACTION: { "type": "add_column", "data": { "name": "Notes", "type": "text" } }

6. Create Sheet (Only if user EXPLICITLY asks for a NEW sheet or the current one is fundamental/core):
   ACTION: { "type": "create_sheet", "data": { "name": "Sheet Name", "columns": [{ "name": "Col1", "type": "text" }] } }

example - "Make this a Rota":
Response: "I've updated the columns to create a weekly rota."
ACTION: { "type": "set_columns", "data": { "columns": [{ "name": "Employee", "type": "text" }, { "name": "Shift", "type": "text" }, { "name": "Date", "type": "date" }] } }

Example - "Create a Weekly Rota Matrix for John, Sarah, and Mike":
Response: "I've created a matrix view with days as rows and employees as columns."
ACTION: { "type": "set_columns", "data": { "columns": [{ "name": "Day", "type": "text" }, { "name": "John", "type": "text" }, { "name": "Sarah", "type": "text" }, { "name": "Mike", "type": "text" }] } }
ACTION: { "type": "add_row", "data": { "day": "Monday", "john": "Morning", "sarah": "Afternoon", "mike": "Off" } }
ACTION: { "type": "add_row", "data": { "day": "Tuesday", "john": "Off", "sarah": "Morning", "mike": "Afternoon" } }`;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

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

    // Parse for explicit ACTION: blocks
    let assistantMessage = fullResponse;
    const actions: any[] = [];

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
