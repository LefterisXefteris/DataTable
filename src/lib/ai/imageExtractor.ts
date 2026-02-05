/**
 * AI Image Extractor Service
 *
 * Extracts business data from images using OpenAI Vision API.
 * Includes cost protection to prevent abuse.
 */

import type { ColumnDefinition } from '@/models/DynamicSheetSchema';
import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Result from AI image extraction
 */
export type ExtractionResult = {
  /** Whether the image contains valid business data */
  isBusinessData: boolean;

  /** Type of business data detected (inventory, menu, contacts, etc.) */
  dataType?: string;

  /** Extracted column definitions */
  columns?: ColumnDefinition[];

  /** Extracted rows of data */
  rows?: Record<string, any>[];

  /** Confidence score (0-1) */
  confidence?: number;

  /** Reason if rejected */
  rejectionReason?: string;

  /** Suggested sheet name */
  sheetName?: string;
};

/**
 * Extracts business data from one or more images
 *
 * This function uses AI to:
 * 1. Verify the image(s) contains business-relevant data
 * 2. Detect what type of data it is
 * 3. Extract column headers and rows
 * 4. Return structured data ready for database
 *
 * @param images - Single URL/base64 string or array of them
 * @returns Extraction result with columns and rows
 */
export async function extractDataFromImage(
  images: string | string[],
): Promise<ExtractionResult[]> {
  try {
    // Check if API key is configured
    if (!process.env.GEMINI_API_KEY) {
      return [{
        isBusinessData: false,
        rejectionReason: 'Gemini API key is not configured. Please add GEMINI_API_KEY to your .env file.',
      }];
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({
      model: 'gemini-flash-latest',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0,
      },
    });

    // Normalize input to array
    const imageUrls = Array.isArray(images) ? images : [images];

    // Process all images
    const imageParts = imageUrls.map((url, index) => {
      let base64Data = '';
      let mimeType = 'image/jpeg';

      if (url.startsWith('data:')) {
        const match = url.match(/^data:([^;]+);base64,(.+)$/);
        if (match && match[1] && match[2]) {
          mimeType = match[1];
          base64Data = match[2];
        }
      } else {
        throw new Error(`Invalid image format for image ${index + 1}. Must be base64 data URL.`);
      }

      return {
        inlineData: {
          data: base64Data,
          mimeType,
        },
      };
    });

    const prompt = `You are a precise tabular data extraction assistant. Your ONLY job is to extract data from TABLES (rows and columns).
    
    You may receive MULTIPLE images.
    - **RELATED IMAGES (e.g. Page 1 & 2 of same list):** MERGE them into a SINGLE table object.
      - **CRITICAL:** When merging, **DO NOT DEDUPLICATE ROWS**.
      - **APPEND** all rows from all related images into the single table.
      - Even if rows look identical, **KEEP THEM ALL**.
    - **UNRELATED IMAGES (e.g. Invoice A and Staff Schedule B):** Extract them as SEPARATE objects in the returned array.
    - **MIXED:** If you have 3 images, where 2 are related and 1 is different, return 2 objects (one merged, one separate).

CRITICAL RULES - ONLY ACCEPT TABULAR DATA:
✅ MUST have CLEAR COLUMNS and ROWS (like a spreadsheet/table)
✅ Can be handwritten OR printed
✅ Can be a photo of a table, spreadsheet screenshot, or written table
✅ Must have at least 2 columns and 2 rows
✅ Data must be organized in a grid/table format

REJECT EVERYTHING ELSE:
❌ Plain text lists, Paragraphs, Sentences, Single column lists, Photos of objects/people, Unstructured text.

STRICT VALIDATION:
- If you cannot clearly identify COLUMN HEADERS and ROWS, REJECT IT
- If data is just a list without columns, REJECT IT

ANTI-HALLUCINATION RULES (CRITICAL):
⚠️ NEVER make up data - only extract what you can CLEARLY SEE in the images
⚠️ If a cell is blank/empty, use empty string "" or null - DO NOT invent values
⚠️ If text is unclear or illegible, use "[unclear]" - DO NOT guess
⚠️ Extract ALL rows you can clearly see from ALL provided images (up to 300 rows maximum)

If an image is NOT tabular data, just omit it from valid results or return an object with "isBusinessData": false.

OUTPUT FORMAT:
Always return a JSON ARRAY of objects. Each object represents a distinct table/dataset.

[
  {
    "isBusinessData": true,
    "dataType": "inventory|menu|contacts|products|tasks|employees|clients|suppliers|orders|expenses|sales|other",
    "sheetName": "Suggested Sheet Name (e.g. 'Inventory List Jan')",
    "confidence": 0.0-1.0,
    "columns": [
      {
        "id": "column_id_camelCase",
        "name": "Column Name",
        "type": "text|number|date|dropdown|email|phone|url"
      }
    ],
    "rows": [
      { "column_id": "value", ... }
    ]
  },
  ...
]

Guidelines:
- Column headers MUST be clearly visible or inferable
- Detect column types intelligently (numbers, dates, emails, etc.)
- Use clear, descriptive column names based on headers
- For inventory data, prefer these column IDs: itemName, quantity, unit, status, date, categoryName
- Column IDs should be camelCase with no spaces
- Only extract data that is CLEARLY READABLE in the image
- If merging multiple images, ensure no duplicate header rows are included in the data rows
- **REMINDER: DO NOT DEDUPLICATE DATA ROWS.** Capture every single row visible in the tables.`;

    const result = await model.generateContent([
      prompt,
      ...imageParts,
    ]);

    const responseText = result.response.text();

    // Parse JSON
    let parsedResult: ExtractionResult | ExtractionResult[];
    try {
      parsedResult = JSON.parse(responseText);
    } catch {
      console.error('Failed to parse AI response:', responseText);
      throw new Error('AI returned invalid JSON format');
    }

    // Normalize to array
    const resultsArray = Array.isArray(parsedResult) ? parsedResult : [parsedResult];

    // Filter valid results
    const validResults = resultsArray.filter(res => res.isBusinessData && res.columns && res.rows && res.rows.length > 0);

    if (validResults.length === 0) {
      // If specific rejection reason exists in the first result, prioritize it
      const reason = resultsArray[0]?.rejectionReason || 'No valid tabular data found in the images.';
      return [{
        isBusinessData: false,
        rejectionReason: reason,
      }];
    }

    return validResults;
  } catch (error) {
    console.error('Error extracting data from image:', error);

    // Return error as non-business data
    return [{
      isBusinessData: false,
      rejectionReason: error instanceof Error
        ? `Failed to process image: ${error.message}`
        : 'Failed to process image',
    }];
  }
}

/**
 * Estimates the cost of extracting data from an image
 *
 * GPT-4o-mini pricing (as of 2024):
 * - Input: $0.15 / 1M tokens
 * - Output: $0.60 / 1M tokens
 * - Images: ~85 tokens per image (low detail)
 *
 * @returns Estimated cost in USD
 */
export function estimateExtractionCost(imageCount: number = 1): number {
  const inputTokens = 500 + (85 * imageCount); // System prompt + images
  const outputTokens = 800; // Estimated output

  const inputCost = (inputTokens / 1_000_000) * 0.15;
  const outputCost = (outputTokens / 1_000_000) * 0.60;

  return inputCost + outputCost;
}

/**
 * Daily usage limits to prevent abuse
 */
export const USAGE_LIMITS = {
  /** Max extractions per user per day */
  MAX_DAILY_EXTRACTIONS: 50,

  /** Max image size in bytes (5MB) */
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,

  /** Allowed image formats */
  ALLOWED_FORMATS: ['image/jpeg', 'image/png', 'image/webp'] as const,
};

/**
 * Validates image before processing
 *
 * @param file - Image file to validate
 * @returns Error message if invalid, null if valid
 */
export function validateImage(file: File): string | null {
  // Check file size
  if (file.size > USAGE_LIMITS.MAX_IMAGE_SIZE) {
    return 'Image is too large. Maximum size is 5MB.';
  }

  // Check file type
  if (!USAGE_LIMITS.ALLOWED_FORMATS.includes(file.type as any)) {
    return 'Invalid file type. Please upload a JPEG, PNG, or WebP image.';
  }

  return null;
}
