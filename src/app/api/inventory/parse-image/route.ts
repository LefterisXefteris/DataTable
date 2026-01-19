/**
 * API Route: Parse Inventory Image
 *
 * Legacy endpoint that now uses the new AI extraction service.
 * Extracts inventory items from images with cost protection.
 */

import { NextResponse } from 'next/server';
import { extractDataFromImage } from '@/lib/ai/imageExtractor';
import { requireAuth } from '@/utils/authMiddleware';
import { error, success } from '@/utils/errorHandler';

export async function POST(req: Request) {
  try {
    // Step 1: Check authentication
    await requireAuth();

    // Step 2: Get the image
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json(
        error('No image provided'),
        { status: 400 },
      );
    }

    // Step 3: Extract data using AI service
    const result = await extractDataFromImage(image);

    // Step 4: Check if it's business data
    if (!result.isBusinessData) {
      return NextResponse.json(
        error(result.rejectionReason || 'Not business data'),
        { status: 400 },
      );
    }

    // Step 5: Validate we have data
    if (!result.rows || result.rows.length === 0) {
      return NextResponse.json(
        error('No items found in the image. Please ensure the image is clear and contains inventory items.'),
        { status: 400 },
      );
    }

    // Step 6: Return the dynamic columns and rows detected by AI
    return NextResponse.json(
      success({
        columns: result.columns || [],
        rows: result.rows,
        dataType: result.dataType,
        confidence: result.confidence || 0.9,
      }),
    );
  } catch (err: any) {
    console.error('Error parsing inventory image:', err);
    return NextResponse.json(
      error(err.message || 'Failed to process image'),
      { status: 500 },
    );
  }
}
