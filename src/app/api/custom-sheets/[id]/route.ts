/**
 * API Route: Custom Sheets - Individual Operations (PostgreSQL)
 *
 * Handles GET, PATCH, DELETE for individual custom sheets
 * Supports completely flexible Excel-like data with JSONB
 */

import { auth } from '@clerk/nextjs/server';
import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { chatMessages, customSheets } from '@/models/Schema';
import { CACHE_HEADERS } from '@/utils/cache';
import { error, success } from '@/utils/errorHandler';

// Enable caching for GET requests - revalidate every 2 minutes
// export const revalidate = CACHE_TIMES.SHORT;

// GET: Fetch a single custom sheet by ID
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { userId } = await auth();
    const { id } = await params;

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    const sheetId = Number.parseInt(id, 10);
    if (Number.isNaN(sheetId)) {
      return NextResponse.json(
        error('Invalid sheet ID'),
        { status: 400 },
      );
    }

    const [sheet] = await db
      .select()
      .from(customSheets)
      .where(
        and(
          eq(customSheets.id, sheetId),
          eq(customSheets.userId, userId),
        ),
      );

    if (!sheet) {
      return NextResponse.json(
        error('Custom sheet not found'),
        { status: 404 },
      );
    }

    // Return with cache headers for individual sheet
    return NextResponse.json(success(sheet), {
      headers: CACHE_HEADERS.SHORT,
    });
  } catch (err: any) {
    console.error('Error fetching custom sheet:', err);
    return NextResponse.json(
      error(err.message || 'Failed to fetch custom sheet'),
      { status: 500 },
    );
  }
}

// PATCH: Update a custom sheet (completely flexible - any data structure)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { userId } = await auth();
    const { id } = await params;

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    const sheetId = Number.parseInt(id, 10);
    if (Number.isNaN(sheetId)) {
      return NextResponse.json(
        error('Invalid sheet ID'),
        { status: 400 },
      );
    }

    const body = await req.json();
    const { sheetName, sheetType, columns, rows, metadata } = body;

    // Build update object (only update provided fields)
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (sheetName !== undefined) {
      updateData.sheetName = sheetName;
    }
    if (sheetType !== undefined) {
      updateData.sheetType = sheetType;
    }
    if (columns !== undefined) {
      updateData.columns = columns;
    }
    if (rows !== undefined) {
      updateData.rows = rows;
    }
    if (metadata !== undefined) {
      updateData.metadata = metadata;
    }

    const [updatedSheet] = await db
      .update(customSheets)
      .set(updateData)
      .where(
        and(
          eq(customSheets.id, sheetId),
          eq(customSheets.userId, userId),
        ),
      )
      .returning();

    if (!updatedSheet) {
      return NextResponse.json(
        error('Custom sheet not found'),
        { status: 404 },
      );
    }

    // Invalidate cache after update
    revalidatePath('/dashboard');
    revalidatePath('/api/custom-sheets');
    revalidatePath(`/api/custom-sheets/${sheetId}`);

    return NextResponse.json(success(updatedSheet));
  } catch (err: any) {
    console.error('Error updating custom sheet:', err);
    return NextResponse.json(
      error(err.message || 'Failed to update custom sheet'),
      { status: 500 },
    );
  }
}

// DELETE: Delete a custom sheet
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { userId } = await auth();
    const { id } = await params;

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    const sheetId = Number.parseInt(id, 10);
    if (Number.isNaN(sheetId)) {
      return NextResponse.json(
        error('Invalid sheet ID'),
        { status: 400 },
      );
    }

    const [deletedSheet] = await db
      .delete(customSheets)
      .where(
        and(
          eq(customSheets.id, sheetId),
          eq(customSheets.userId, userId),
        ),
      )
      .returning();

    if (!deletedSheet) {
      return NextResponse.json(
        error('Custom sheet not found'),
        { status: 404 },
      );
    }

    // Delete associated chat messages
    await db
      .delete(chatMessages)
      .where(
        and(
          eq(chatMessages.sheetId, sheetId.toString()), // sheetId is stored as string in ChatMessages
          eq(chatMessages.userId, userId),
        ),
      );

    // Invalidate cache after deletion
    revalidatePath('/dashboard');
    revalidatePath('/api/custom-sheets');

    return NextResponse.json(success({ id: sheetId, message: 'Custom sheet deleted successfully' }));
  } catch (err: any) {
    console.error('Error deleting custom sheet:', err);
    return NextResponse.json(
      error(err.message || 'Failed to delete custom sheet'),
      { status: 500 },
    );
  }
}
