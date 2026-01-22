/**
 * API Route: Custom Sheets (PostgreSQL with JSONB)
 *
 * Handles CRUD operations for flexible Excel-like custom sheets using PostgreSQL/Drizzle
 * Uses JSONB for completely dynamic columns and rows - no schema required!
 */

import { auth } from '@clerk/nextjs/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { customSheets, teamMembers } from '@/models/Schema';
import { CACHE_HEADERS } from '@/utils/cache';
import { error, success } from '@/utils/errorHandler';

// Enable caching for this route - revalidate every 2 minutes
// export const revalidate = CACHE_TIMES.SHORT;

// GET: Fetch all custom sheets for the current user (including team sheets)
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    // Get user's own sheets
    const ownSheets = await db
      .select()
      .from(customSheets)
      .where(eq(customSheets.userId, userId))
      .orderBy(desc(customSheets.createdAt));

    // Check if user is in a team
    const membership = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1);

    if (membership[0]) {
      // Get all team member IDs
      const allMembers = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, membership[0].teamId));

      const teamMemberIds = allMembers
        .map(m => m.userId)
        .filter(id => id !== userId); // Exclude current user (already fetched)

      if (teamMemberIds.length > 0) {
        // Fetch team members' sheets
        const teamSheets = await db
          .select()
          .from(customSheets)
          .where(inArray(customSheets.userId, teamMemberIds))
          .orderBy(desc(customSheets.createdAt));

        // Mark team sheets with owner info
        const sheetsWithOwnerInfo = teamSheets.map(sheet => ({
          ...sheet,
          isTeamSheet: true,
          ownerId: sheet.userId,
        }));

        // Combine: own sheets first, then team sheets
        const allSheets = [
          ...ownSheets.map(s => ({ ...s, isTeamSheet: false })),
          ...sheetsWithOwnerInfo,
        ];

        return NextResponse.json(success(allSheets), {
          headers: CACHE_HEADERS.SHORT,
        });
      }
    }

    // Return only own sheets (not in a team)
    return NextResponse.json(success(ownSheets.map(s => ({ ...s, isTeamSheet: false }))), {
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
