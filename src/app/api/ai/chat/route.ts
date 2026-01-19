/**
 * API Route: AI Chat for DataTable
 *
 * Handles natural language interactions with the DataTable
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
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
5. **Actions**: Suggest or perform actions on the data

Context provided:
- Current sheet name, type, and ID
- Full sheet columns and data
- User's question or request

Response format:
- Be conversational and helpful
- Keep responses concise and direct (2-4 sentences max)
- When answering data queries, provide specific numbers and details
- If you need more information, ask clarifying questions

Important:
- You're working with a restaurant management system
- You have access to the FULL sheet data - analyze it directly to answer questions
- Sheets can be: Inventory, Staff Rota, or Custom sheets
- When asked about quantities, counts, or specific items, look through the provided data
- Be specific and accurate with numbers from the data
- Always confirm before making changes to data`;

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

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        error('Invalid request: messages array required'),
        { status: 400 },
      );
    }

    // Filter out messages with null/empty content and validate
    const validMessages = messages
      .filter(msg => msg && msg.content && typeof msg.content === 'string' && msg.content.trim())
      .map(msg => ({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content.trim(),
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

    const columnsInfo = context?.columns
      ? `\n\nSheet Columns:\n${JSON.stringify(context.columns.map((c: any) => ({ id: c.id, name: c.name, type: c.type })), null, 2)}`
      : '';

    const contextMessage = `Current context:
- Sheet ID: ${context?.sheetId || 'Unknown'}
- Sheet Name: ${context?.sheetName || 'Unknown'}
- Sheet Type: ${context?.sheetType || 'Unknown'}
- User ID: ${userId}${columnsInfo}${dataPreview}`;

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'system', content: contextMessage },
        ...validMessages,
      ],
      temperature: 0.3, // Lower temperature for more accurate data analysis
      max_tokens: 1000, // More tokens for detailed responses
    });

    const assistantMessage = completion.choices[0]?.message?.content || 'Sorry, I couldn\'t generate a response.';

    // Parse for actions (you can extend this later)
    let action = null;

    // Example action detection (you can expand this)
    if (assistantMessage.toLowerCase().includes('create new sheet')) {
      action = {
        type: 'create_sheet',
        data: {},
      };
    }

    return NextResponse.json(success({
      message: assistantMessage,
      action,
    }));
  } catch (err: any) {
    console.error('AI Chat error:', err);
    return NextResponse.json(
      error(err.message || 'Failed to process chat request'),
      { status: 500 },
    );
  }
}
