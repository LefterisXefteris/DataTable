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

    // Step 2: Get the image(s)
    const { image, images } = await req.json();

    // Support both single 'image' (legacy) and 'images' array (new)
    const imagesToProcess = images || (image ? [image] : []);

    if (!imagesToProcess || imagesToProcess.length === 0) {
      return NextResponse.json(
        error('No images provided'),
        { status: 400 },
      );
    }

    // Step 3: Extract data using AI service
    const results = await extractDataFromImage(imagesToProcess);

    // Step 4: Validate results
    // If we have at least one valid business data result
    const validResults = results.filter(r => r.isBusinessData);

    if (validResults.length === 0) {
      const firstError = results[0]?.rejectionReason || 'Not business data';
      return NextResponse.json(
        error(firstError),
        { status: 400 },
      );
    }

    // Step 5: Return the array of results
    // The frontend will receive { success: true, data: ExtractionResult[] }
    return NextResponse.json(
      success(validResults.map(result => ({
        columns: result.columns || [],
        rows: result.rows || [],
        dataType: result.dataType,
        confidence: result.confidence || 0.9,
        sheetName: result.sheetName,
      }))),
    );
  } catch (err: any) {
    console.error('Error parsing inventory image:', err);
    return NextResponse.json(
      error(err.message || 'Failed to process image'),
      { status: 500 },
    );
  }
}
