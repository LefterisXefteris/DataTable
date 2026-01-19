/**
 * API Route: Custom Sheets (PostgreSQL with JSONB)
 *
 * Handles CRUD operations for flexible Excel-like custom sheets using PostgreSQL/Drizzle
 * Uses JSONB for completely dynamic columns and rows - no schema required!
 */

import { auth } from '@clerk/nextjs/server';
import { desc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';
import { CACHE_HEADERS } from '@/utils/cache';
import { error, success } from '@/utils/errorHandler';

// Enable caching for this route - revalidate every 2 minutes
// export const revalidate = CACHE_TIMES.SHORT;

// GET: Fetch all custom sheets for the current user
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    const sheets = await db
      .select()
      .from(customSheets)
      .where(eq(customSheets.userId, userId))
      .orderBy(desc(customSheets.createdAt));

    // Return with cache headers
    return NextResponse.json(success(sheets), {
      headers: CACHE_HEADERS.SHORT,
    });
  } catch (err: any) {
    console.error('Error fetching custom sheets:', err);
    return NextResponse.json(
      error(err.message || 'Failed to fetch custom sheets'),
      { status: 500 },
    );
  }
}

// POST: Create a new custom sheet with flexible data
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
    const { sheetName, sheetType, columns, rows, metadata } = body;

    // Only sheetName is required - columns and rows can be empty arrays for a blank sheet
    if (!sheetName) {
      return NextResponse.json(
        error('Missing required field: sheetName'),
        { status: 400 },
      );
    }

    const [newSheet] = await db
      .insert(customSheets)
      .values({
        userId,
        sheetName,
        sheetType: sheetType || 'custom',
        columns: columns || [],
        rows: rows || [],
        metadata: metadata || {},
      })
      .returning();

    // Invalidate cache so new sheet appears immediately
    revalidatePath('/dashboard');
    revalidatePath('/api/custom-sheets');

    return NextResponse.json(success(newSheet), { status: 201 });
  } catch (err: any) {
    console.error('Error creating custom sheet:', err);
    return NextResponse.json(
      error(err.message || 'Failed to create custom sheet'),
      { status: 500 },
    );
  }
}
