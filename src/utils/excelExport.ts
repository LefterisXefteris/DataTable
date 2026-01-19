/**
 * Excel Export Utility
 *
 * Provides functions to export sheet data to Excel format.
 * Uses the XLSX library (already installed in your project).
 */

import type { ColumnDefinition } from '@/models/DynamicSheetSchema';
import * as XLSX from 'xlsx';

/**
 * Exports sheet data to Excel file
 *
 * @param sheetName - Name for the Excel sheet
 * @param columns - Column definitions
 * @param rows - Data rows
 * @param filename - Output filename (without extension)
 *
 * @example
 * ```ts
 * exportToExcel(
 *   'Inventory',
 *   columns,
 *   rows,
 *   'inventory-export'
 * );
 * // Downloads: inventory-export.xlsx
 * ```
 */
export function exportToExcel(
  sheetName: string,
  columns: ColumnDefinition[],
  rows: Record<string, any>[],
  filename: string,
): void {
  // Step 1: Convert data to format XLSX understands
  const worksheetData = convertToWorksheetData(columns, rows);

  // Step 2: Create a new workbook
  const workbook = XLSX.utils.book_new();

  // Step 3: Create worksheet from data
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Step 4: Set column widths based on content
  const columnWidths = calculateColumnWidths(columns, rows);
  worksheet['!cols'] = columnWidths;

  // Step 5: Add worksheet to workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // Step 6: Generate Excel file and trigger download
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Converts column definitions and rows to array-of-arrays format
 *
 * This is the format XLSX library needs.
 *
 * @param columns - Column definitions
 * @param rows - Data rows
 * @returns Array of arrays (first row is headers)
 */
function convertToWorksheetData(
  columns: ColumnDefinition[],
  rows: Record<string, any>[],
): any[][] {
  // First row: column headers
  const headers = columns.map(col => col.name);

  // Data rows: extract values in same order as columns
  const dataRows = rows.map((row) => {
    return columns.map((col) => {
      const value = row[col.id];

      // Format value based on type
      return formatValueForExcel(value, col.type);
    });
  });

  // Combine headers and data
  return [headers, ...dataRows];
}

/**
 * Formats a value for Excel export
 *
 * @param value - Raw value from database
 * @param type - Column type
 * @returns Formatted value for Excel
 */
function formatValueForExcel(value: any, type: ColumnDefinition['type']): any {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return '';
  }

  // Handle different types
  switch (type) {
    case 'date':
      // Convert date string to actual Date object for Excel
      return value ? new Date(value) : '';

    case 'number':
      // Ensure it's a number
      return Number.isNaN(Number(value)) ? value : Number(value);

    case 'checkbox':
      // Convert to Yes/No
      return value ? 'Yes' : 'No';

    default:
      // Everything else as string
      return String(value);
  }
}

/**
 * Calculates optimal column widths
 *
 * @param columns - Column definitions
 * @param rows - Data rows
 * @returns Array of width objects for XLSX
 */
function calculateColumnWidths(
  columns: ColumnDefinition[],
  rows: Record<string, any>[],
): Array<{ wch: number }> {
  return columns.map((col) => {
    // Start with column name length
    let maxWidth = col.name.length;

    // Check all row values for this column
    rows.forEach((row) => {
      const value = String(row[col.id] || '');
      maxWidth = Math.max(maxWidth, value.length);
    });

    // Add some padding and cap at reasonable width
    const width = Math.min(Math.max(maxWidth + 2, 10), 50);

    return { wch: width };
  });
}

/**
 * Exports multiple sheets to one Excel file
 *
 * Useful for exporting all user sheets at once.
 *
 * @param sheets - Array of sheet data
 * @param filename - Output filename
 *
 * @example
 * ```ts
 * exportMultipleSheetsToExcel([
 *   { name: 'Inventory', columns, rows },
 *   { name: 'Menu', columns, rows },
 * ], 'all-data');
 * ```
 */
export function exportMultipleSheetsToExcel(
  sheets: Array<{
    name: string;
    columns: ColumnDefinition[];
    rows: Record<string, any>[];
  }>,
  filename: string,
): void {
  // Create a new workbook
  const workbook = XLSX.utils.book_new();

  // Add each sheet
  sheets.forEach((sheet) => {
    const worksheetData = convertToWorksheetData(sheet.columns, sheet.rows);
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const columnWidths = calculateColumnWidths(sheet.columns, sheet.rows);
    worksheet['!cols'] = columnWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
  });

  // Download
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Converts sheet data to CSV format
 *
 * Simpler alternative to Excel if needed.
 *
 * @param columns - Column definitions
 * @param rows - Data rows
 * @param filename - Output filename
 */
export function exportToCSV(
  columns: ColumnDefinition[],
  rows: Record<string, any>[],
  filename: string,
): void {
  const worksheetData = convertToWorksheetData(columns, rows);
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  const csv = XLSX.utils.sheet_to_csv(worksheet);

  // Create a blob and download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
}
