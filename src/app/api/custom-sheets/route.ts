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
import { checkRateLimit, RATE_LIMITS } from '@/middleware/rateLimit';
import { customSheets, teamMembers } from '@/models/Schema';
import { CACHE_HEADERS } from '@/utils/cache';
import { error, sanitizeError, success } from '@/utils/errorHandler';
import { createSheetSchema, validateBody } from '@/utils/validators';

// Enable caching for this route - revalidate every 2 minutes
// export const revalidate = CACHE_TIMES.SHORT;

// GET: Fetch all custom sheets for the current user (including team sheets)
export async function GET(req: Request) {
  try {
    const { userId } = await auth();

    // Parse query params
    const url = new URL(req.url);
    const excludeData = url.searchParams.get('excludeData') === 'true';

    if (!userId) {
      return NextResponse.json(
        error('Unauthorized'),
        { status: 401 },
      );
    }

    // Parallelize: Get user's sheets and team membership simultaneously
    const [ownSheets, membership] = await Promise.all([
      db
        .select()
        .from(customSheets)
        .where(eq(customSheets.userId, userId))
        .orderBy(desc(customSheets.createdAt)),
      db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.userId, userId))
        .limit(1),
    ]);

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

        const responseData = excludeData
          ? allSheets.map(({ rows, columns, ...rest }) => rest)
          : allSheets;

        return NextResponse.json(success(responseData), {
          headers: CACHE_HEADERS.SHORT,
        });
      }
    }

    // Return only own sheets (not in a team)
    const sheets = ownSheets.map(s => ({ ...s, isTeamSheet: false }));
    const responseData = excludeData
      ? sheets.map(({ rows, columns, ...rest }) => rest)
      : sheets;

    return NextResponse.json(success(responseData), {
      headers: CACHE_HEADERS.SHORT,
    });
  } catch (err: unknown) {
    console.error('Error fetching custom sheets:', err);
    return NextResponse.json(
      error(sanitizeError(err, 'Failed to fetch custom sheets')),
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

    // Rate limiting
    const rateLimitResult = checkRateLimit(`sheet_create:${userId}`, RATE_LIMITS.SHEET_CREATE);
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

    const body = await req.json();

    // Validate request body
    const { sheetName, sheetType, columns, rows, metadata } = validateBody(body, createSheetSchema);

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
  } catch (err: unknown) {
    console.error('Error creating custom sheet:', err);
    return NextResponse.json(
      error(sanitizeError(err, 'Failed to create custom sheet')),
      { status: err instanceof Error && err.message.includes('Validation') ? 400 : 500 },
    );
  }
}
