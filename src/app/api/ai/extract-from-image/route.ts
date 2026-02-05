/**
 * API Route: Extract Data from Image
 *
 * Accepts an image upload and uses AI to extract business data.
 * Protected against abuse with validation and rate limiting.
 */

import { Buffer } from 'node:buffer';
import { NextResponse } from 'next/server';
import { extractDataFromImage, validateImage } from '@/lib/ai/imageExtractor';
import { requireAuth } from '@/utils/authMiddleware';
import { error } from '@/utils/errorHandler';

export async function POST(request: Request) {
  try {
    // Step 1: Check authentication
    await requireAuth();

    // Step 2: Get the uploaded file
    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        error('No image file provided'),
        { status: 400 },
      );
    }

    // Step 3: Validate the image
    const validationError = validateImage(file);
    if (validationError) {
      return NextResponse.json(
        error(validationError),
        { status: 400 },
      );
    }

    // Step 4: Convert file to base64 or URL
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString('base64');
    const mimeType = file.type;
    const dataUrl = `data:${mimeType};base64,${base64}`;

    // Step 5: Extract data using AI
    const results = await extractDataFromImage(dataUrl);
    const result = results[0];

    // Step 6: If not business data or no result, return rejection
    if (!result || !result.isBusinessData) {
      return NextResponse.json({
        isBusinessData: false,
        rejectionReason: result?.rejectionReason || 'No data found',
      }, { status: 400 });
    }

    // Step 7: Success! Return extracted data
    return NextResponse.json({
      isBusinessData: true,
      dataType: result.dataType,
      confidence: result.confidence,
      columns: result.columns,
      rows: result.rows,
      suggestedName: result.sheetName || generateSheetName(result.dataType || 'Data'),
    });
  } catch (err) {
    console.error('Error in extract-from-image:', err);

    return NextResponse.json(
      error(err instanceof Error ? err.message : 'Failed to process image'),
      { status: 500 },
    );
  }
}

/**
 * Generates a suggested sheet name based on data type
 */
function generateSheetName(dataType: string): string {
  const timestamp = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const typeNames: Record<string, string> = {
    inventory: 'Inventory',
    menu: 'Menu',
    contacts: 'Contacts',
    products: 'Products',
    tasks: 'Tasks',
    employees: 'Employees',
    clients: 'Clients',
    suppliers: 'Suppliers',
    orders: 'Orders',
    expenses: 'Expenses',
  };

  const typeName = typeNames[dataType.toLowerCase()] || 'Data';

  return `${typeName} - ${timestamp}`;
}
