/**
 * API Route: AI Sheet Optimization
 *
 * Analyzes sheet data using Gemini to suggest improvements.
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { optimizeSheet } from '@/lib/ai/sheetOptimizer';
import { checkRateLimit, RATE_LIMITS } from '@/middleware/rateLimit';
import { error, sanitizeError, success } from '@/utils/errorHandler';

// export const runtime = 'edge'; // Optional: Use edge runtime if dependencies allow

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(error('Unauthorized'), { status: 401 });
    }

    // Rate limiting (reuse existing limit or define new one)
    // Using a strict limit since this is an "expensive" analysis
    const rateLimitResult = checkRateLimit(`optimize:${userId}`, RATE_LIMITS.OPTIMIZE_SHEET);
    if (!rateLimitResult.success) {
      return NextResponse.json(
        error('Rate limit exceeded. Please wait before optimizing again.'),
        { status: 429 },
      );
    }

    const body = await req.json();
    const { columns, rows } = body;

    if (!columns || !Array.isArray(columns) || !rows || !Array.isArray(rows)) {
      return NextResponse.json(error('Invalid request body. Requires columns and rows arrays.'), { status: 400 });
    }

    if (rows.length === 0) {
      return NextResponse.json(success([]), { status: 200 });
    }

    // Call AI service
    const suggestions = await optimizeSheet(columns, rows);

    return NextResponse.json(success(suggestions));
  } catch (err: unknown) {
    console.error('Error optimizing sheet:', err);
    return NextResponse.json(
      error(sanitizeError(err, 'Failed to analyze sheet')),
      { status: 500 },
    );
  }
}
