import type { ColumnDefinition, TableRow } from '../types';
import { Parser } from 'hot-formula-parser';

/**
 * Formula Engine
 *
 * Handles parsing and evaluation of spreadsheet formulas.
 * Uses hot-formula-parser for the heavy lifting.
 * Maps A1-style references to actual data in TableRows.
 */
export class FormulaEngine {
  private parser: any;
  private rows: TableRow[];
  private columns: ColumnDefinition[];

  constructor(rows: TableRow[] = [], columns: ColumnDefinition[] = []) {
    this.parser = new Parser();
    this.rows = rows;
    this.columns = columns;

    this.parser.on('callCellValue', (cellCoord: any, done: any) => {
      try {
        const { row: rowIndex, column: colIndex } = cellCoord;

        // 1. Get the row
        // rowIndex is 0-based index from top of sheet
        const row = this.rows[rowIndex];
        if (!row) {
          done(null); // Return null for empty reference
          return;
        }

        // 2. Get the column ID
        const column = this.columns[colIndex];
        if (!column) {
          done(null);
          return;
        }

        // 3. Get value
        const val = row[column.id];

        // If it's a number, return as number
        if (typeof val === 'number') {
          done(val);
          return;
        }

        // Try parsing string to number if possible
        const num = Number(val);
        if (!Number.isNaN(num) && val !== '') {
          done(num);
          return;
        }

        done(val); // Return primitive value
      } catch (err) {
        console.error('Error finding cell value:', err);
        done('#ERROR'); // Simple error
      }
    });

    this.parser.on('callRangeValue', (startCellCoord: any, endCellCoord: any, done: any) => {
      try {
        const fragment: any[][] = [];

        for (let rowI = startCellCoord.row.index; rowI <= endCellCoord.row.index; rowI++) {
          const rowData = this.rows[rowI];
          const colFragment: any[] = [];

          if (rowData) {
            for (let colI = startCellCoord.column.index; colI <= endCellCoord.column.index; colI++) {
              const column = this.columns[colI];
              if (column) {
                let val = rowData[column.id];
                // Try parsing string to number
                const num = Number(val);
                if (!Number.isNaN(num) && val !== '') {
                  val = num;
                }
                colFragment.push(val);
              } else {
                colFragment.push(null);
              }
            }
          }
          fragment.push(colFragment);
        }
        done(fragment);
      } catch (err) {
        console.error('Error finding range value:', err);
        done([]);
      }
    });
  }

  public updateData(rows: TableRow[], columns: ColumnDefinition[]) {
    this.rows = rows;
    this.columns = columns;
  }

  public evaluate(formula: string): string | number | boolean | null {
    // Remove leading = if present (parser handles it, but safer to clean)
    const cleanFormula = formula.startsWith('=') ? formula.substring(1) : formula;

    // Parse
    const result = this.parser.parse(cleanFormula);

    if (result.error) {
      // Return error code or message
      // console.warn('Formula Parse Error:', result.error);
      return '#ERROR';
    }

    return result.result;
  }
}
