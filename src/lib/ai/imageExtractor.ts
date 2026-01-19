/**
 * AI Image Extractor Service
 *
 * Extracts business data from images using OpenAI Vision API.
 * Includes cost protection to prevent abuse.
 */

import type { ColumnDefinition } from '@/models/DynamicSheetSchema';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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
};

/**
 * Extracts business data from an image
 *
 * This function uses AI to:
 * 1. Verify the image contains business-relevant data
 * 2. Detect what type of data it is
 * 3. Extract column headers and rows
 * 4. Return structured data ready for database
 *
 * @param imageUrl - URL or base64 of the image
 * @returns Extraction result with columns and rows
 *
 * @example
 * ```ts
 * const result = await extractDataFromImage('https://example.com/inventory.jpg');
 *
 * if (result.isBusinessData) {
 *   console.log('Data type:', result.dataType);
 *   console.log('Columns:', result.columns);
 *   console.log('Rows:', result.rows);
 * } else {
 *   console.log('Not business data:', result.rejectionReason);
 * }
 * ```
 */
export async function extractDataFromImage(
  imageUrl: string,
): Promise<ExtractionResult> {
  try {
    // Check if API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return {
        isBusinessData: false,
        rejectionReason: 'OpenAI API key is not configured. Please add OPENAI_API_KEY to your .env file.',
      };
    }

    // Call OpenAI Vision API with strict instructions
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Use mini for cost efficiency
      messages: [
        {
          role: 'system',
          content: `You are a precise tabular data extraction assistant. Your ONLY job is to extract data from TABLES (rows and columns).

CRITICAL RULES - ONLY ACCEPT TABULAR DATA:
✅ MUST have CLEAR COLUMNS and ROWS (like a spreadsheet/table)
✅ Can be handwritten OR printed
✅ Can be a photo of a table, spreadsheet screenshot, or written table
✅ Must have at least 2 columns and 2 rows
✅ Data must be organized in a grid/table format

EXAMPLES OF VALID TABULAR DATA:
✅ Spreadsheet screenshots (Excel, Google Sheets)
✅ Handwritten tables with columns and rows
✅ Printed tables from documents
✅ Invoice line items in table format
✅ Restaurant order receipts with item/qty/price columns
✅ Inventory lists with clear columns (item, quantity, etc.)
✅ Staff rosters in table format
✅ Contact lists in table format

REJECT EVERYTHING ELSE:
❌ Plain text lists (bullet points, numbered lists)
❌ Paragraphs or sentences
❌ Single column lists
❌ Post-it notes with random text
❌ Photos of objects/people
❌ Screenshots of chat/messages
❌ Diagrams or flowcharts
❌ Anything NOT in table format
❌ Unstructured text
❌ Random notes

STRICT VALIDATION:
- If you cannot clearly identify COLUMN HEADERS and ROWS in a grid format, REJECT IT
- If data is just a list without columns, REJECT IT
- If it's just text/notes without tabular structure, REJECT IT
- If you're unsure whether it's a table, REJECT IT

ANTI-HALLUCINATION RULES (CRITICAL):
⚠️ NEVER make up data - only extract what you can CLEARLY SEE in the image
⚠️ If a cell is blank/empty, use empty string "" or null - DO NOT invent values
⚠️ If text is unclear or illegible, use "[unclear]" - DO NOT guess
⚠️ If a row is partially visible, only include it if you can read at least 50% of its data
⚠️ DO NOT add extra rows that aren't in the image
⚠️ DO NOT complete partial data with assumptions
⚠️ DO NOT infer patterns to generate data
⚠️ Extract EXACTLY what you see, nothing more

If the image is NOT tabular data, respond with:
{
  "isBusinessData": false,
  "rejectionReason": "Not tabular data - must be a table with columns and rows"
}

If the image IS tabular data, extract it into this format:
{
  "isBusinessData": true,
  "dataType": "inventory|menu|contacts|products|tasks|employees|clients|suppliers|orders|expenses|sales|other",
  "confidence": 0.0-1.0,
  "columns": [
    {
      "id": "column_id",
      "name": "Column Name",
      "type": "text|number|date|dropdown|email|phone|url"
    }
  ],
  "rows": [
    { "column_id": "value", ... }
  ]
}

Guidelines:
- Column headers MUST be clearly visible or inferable
- Detect column types intelligently (numbers, dates, emails, etc.)
- Use clear, descriptive column names based on headers
- For inventory data, prefer these column IDs: itemName, quantity, unit, status, date, categoryName
- For other types, use descriptive camelCase IDs (e.g., employeeName, customerEmail, productPrice)
- Column IDs should be camelCase with no spaces
- Extract ALL rows you can clearly see (up to 100 rows maximum)
- Only extract data that is CLEARLY READABLE in the image
- Always respond with valid JSON
- Be STRICT - when in doubt, reject it`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract data from this image. CRITICAL RULES:\n1. ONLY accept images with CLEAR TABLE STRUCTURE (columns and rows)\n2. Extract EXACTLY what you see - DO NOT hallucinate or make up data\n3. If cells are empty, leave them empty - DO NOT invent values\n4. If text is unclear, mark as "[unclear]" - DO NOT guess\n5. Extract ALL visible rows (up to 100)\n6. Be precise and accurate - quality over assumptions',
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high', // Use high detail for accurate extraction
              },
            },
          ],
        },
      ],
      max_tokens: 4000, // Allow more tokens for large tables (up to 100 rows)
      temperature: 0, // Zero temperature for maximum consistency and accuracy
      response_format: { type: 'json_object' }, // Force JSON response
    });

    // Parse the response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from AI');
    }

    // Clean the content (remove markdown code blocks if present)
    let cleanContent = content.trim();

    // Remove markdown code blocks
    cleanContent = cleanContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');

    // Parse JSON
    let result: ExtractionResult;
    try {
      result = JSON.parse(cleanContent);
    } catch {
      console.error('Failed to parse AI response:', cleanContent);
      throw new Error('AI returned invalid JSON format');
    }

    // Validate the response
    if (!result.isBusinessData) {
      return {
        isBusinessData: false,
        rejectionReason: result.rejectionReason || 'Not business data',
      };
    }

    // Additional validation
    if (!result.columns || !result.rows || result.rows.length === 0) {
      return {
        isBusinessData: false,
        rejectionReason: 'No valid data could be extracted from the image',
      };
    }

    // Limit rows to prevent abuse (redundant check)
    if (result.rows.length > 100) {
      result.rows = result.rows.slice(0, 100);
    }

    return result;
  } catch (error) {
    console.error('Error extracting data from image:', error);

    // Return error as non-business data
    return {
      isBusinessData: false,
      rejectionReason: error instanceof Error
        ? `Failed to process image: ${error.message}`
        : 'Failed to process image',
    };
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
export function estimateExtractionCost(): number {
  const inputTokens = 500 + 85; // System prompt + image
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
