import type { ColumnDefinition, EditableRow } from '../types';
import { useMemo } from 'react';

type Sheet = {
  id: number | string;
  name: string;
  data: EditableRow[];
  columns: ColumnDefinition[];
};

/**
 * Autocomplete hook that suggests values from other sheets
 * Similar to GitHub Copilot but for spreadsheet data
 */
export function useAutocomplete(
  currentValue: string,
  columnId: string,
  columnName: string,
  sheets: Sheet[],
  currentSheetId: string | number,
) {
  const suggestion = useMemo(() => {
    // Don't suggest if empty or just whitespace
    if (!currentValue || currentValue.trim() === '') {
      return null;
    }

    const normalizedInput = currentValue.toLowerCase().trim();
    const candidates: { value: string; score: number }[] = [];

    // Search all sheets for matching values
    sheets.forEach((sheet) => {
      // Find columns with same ID or similar name
      const matchingColumns = sheet.columns.filter(
        col =>
          col.id === columnId
          || col.name.toLowerCase() === columnName.toLowerCase(),
      );

      matchingColumns.forEach((col) => {
        // Get all values from this column
        sheet.data
          .filter(row => !row.isDeleted)
          .forEach((row) => {
            const value = row[col.id];
            if (!value || typeof value !== 'string') {
              return;
            }

            const normalizedValue = value.toLowerCase().trim();

            // Check if this value starts with the input
            if (normalizedValue.startsWith(normalizedInput)) {
              // Don't suggest exact matches
              if (normalizedValue === normalizedInput) {
                return;
              }

              // Calculate score
              let score = 0;

              // Higher score for current sheet
              if (sheet.id === currentSheetId) {
                score += 10;
              }

              // Higher score for exact column ID match
              if (col.id === columnId) {
                score += 5;
              }

              // Higher score for shorter strings (more specific)
              score += 1 / value.length;

              const existing = candidates.find(c => c.value === value);
              if (existing) {
                existing.score += score; // Boost common values
              } else {
                candidates.push({ value, score });
              }
            }
          });
      });
    });

    // Sort by score (highest first)
    candidates.sort((a, b) => b.score - a.score);

    // Return the best match
    if (candidates.length > 0) {
      return candidates[0]!.value;
    }

    return null;
  }, [currentValue, columnId, columnName, sheets, currentSheetId]);

  return suggestion;
}
