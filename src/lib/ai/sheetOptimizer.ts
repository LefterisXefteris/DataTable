/**
 * AI Sheet Optimizer Service
 *
 * Analyzes sheet data to suggest improvements using Google Gemini.
 */

import type { ColumnDefinition, OptimizationSuggestion, TableRow } from '@/app/[locale]/datatable/types';
import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Analyzes sheet data and returns a list of optimization suggestions.
 *
 * @param columns - Current column definitions
 * @param rows - Sample rows (subset of data)
 * @returns List of suggestions
 */
export async function optimizeSheet(
  columns: ColumnDefinition[],
  rows: TableRow[],
): Promise<OptimizationSuggestion[]> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: 'gemini-flash-latest',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1, // Low temperature for consistent analysis
      },
    });

    // Prepare context for the AI
    // We strictly limit the data size to strictly avoid token limits and keep it fast
    const dataSample = rows.slice(0, 50).map((r) => {
      // Strip internal fields
      const { _cellColors, _formulas, isNew, isDeleted, isEditing, ...rest } = r as any;
      return rest;
    });

    const prompt = `
      You are a Data Quality Expert. Analyze the following spreadsheet data and suggest concrete improvements.

      CURRENT COLUMNS:
      ${JSON.stringify(columns.map(c => ({ id: c.id, name: c.name, type: c.type })))}

      DATA SAMPLE (first ${dataSample.length} rows):
      ${JSON.stringify(dataSample)}

      Analyze the data for these specific issues:
      1. **Wrong Column Types:** e.g., A column named "Price" with type "text" containing only numbers (should be "number"). Or "Date" stored as text.
      2. **Missing Values:** Can you infer missing values based on patterns? (e.g. if "Status" is empty but "Date Paid" is present, Status might be "Paid"). 
         *Warning:* Only suggest filling missing values if you are >90% confident.
      3. **Formatting Inconsistencies:** e.g. "usd", "USD", "Usd" in the same column. Suggest standardizing.
      4. **Arithmetic Evaluation:** Identify cells that exist as unbound arithmetic expressions (e.g. "+10 +20", "5 * 4", "=10+20" stored as text).
         - If found, suggest a DATA_FIX to replace the expression with the calculated result. 
         - Example: Cell value "+4.80 +0.62 +1.370" -> Suggest replacing with "6.79".
         - Example: Cell value "10 20 30" (space separated numbers) -> Do NOT touch unless it clearly looks like a sum request (context dependent), but prefer explicit operators.
         - **CRITICAL:** DO NOT calculate dates or phone numbers. Only proper arithmetic expressions.

      OUTPUT FORMAT:
      Return a JSON ARRAY of suggestions. Schema:
      [
        {
          "id": "unique_id",
          "type": "COLUMN_TYPE" | "DATA_FIX" | "FORMATTING",
          "title": "Short Title",
          "description": "Explanation of why",
          "impact": "high" | "medium" | "low",
          "data": {
            "before": "Current State (e.g. 'Text')",
            "after": "Proposed State (e.g. 'Number')",
            "columnId": "affected_col_id",
            "rowId": "affected_row_id (for single cell fixes)",
            "newType": "new_column_type (for type changes)",
            "value": "new_value (for cell updates)"
          },
          "action": {
            "type": "CHANGE_COLUMN_TYPE" | "UPDATE_CELL",
            "columnId": "...", 
            "newType": "...",
            "rowId": "...",
            "value": "..."
          }
        }
      ]

      RULES:
      - Be conservative. Only suggest changes that genuinely improve the sheet.
      - If "impact" is low, you can skip it.
      - Return an empty array [] if the sheet is already optimal.
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    try {
      const suggestions = JSON.parse(responseText) as OptimizationSuggestion[];
      // Validate/Sanitize basic structure if needed
      return suggestions.filter(s => s.title && s.action);
    } catch {
      console.error('Failed to parse AI optimization response:', responseText);
      return [];
    }
  } catch (error) {
    console.error('Error in optimizeSheet:', error);
    throw error;
  }
}
