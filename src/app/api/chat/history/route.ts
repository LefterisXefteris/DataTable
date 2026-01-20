import { auth } from '@clerk/nextjs/server';
import { and, asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { chatMessages } from '@/models/Schema';
import { CACHE_HEADERS } from '@/utils/cache';
import { error, success } from '@/utils/errorHandler';

// GET: Fetch chat history for a specific sheet
export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const sheetId = searchParams.get('sheetId');

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    if (!sheetId) {
      return NextResponse.json(
        error('Sheet ID is required'),
        { status: 400 },
      );
    }

    const messages = await db
      .select()
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.sheetId, sheetId),
        ),
      )
      .orderBy(asc(chatMessages.createdAt));

    return NextResponse.json(success(messages), {
      headers: CACHE_HEADERS.SHORT,
    });
  } catch (err: any) {
    console.error('Error fetching chat history:', err);
    return NextResponse.json(
      error(err.message || 'Failed to fetch chat history'),
      { status: 500 },
    );
  }
}
