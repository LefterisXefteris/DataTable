import type { ColumnDefinition, ColumnType, EditableRow, EditingCell } from '../types';
import type { PaginationSettings } from '../utils/pagination';
import { useCallback, useEffect, useRef, useTransition } from 'react';
import { toast } from 'sonner';

import {
  batchUpdateRows,
  createRow,
  deleteRow,
} from '../../DataTable';
import { FormulaEngine } from '../utils/FormulaEngine';
import { inferColumnType } from '../utils/inference';

type UseTableActionsProps = {
  rows: EditableRow[];
  setRows: React.Dispatch<React.SetStateAction<EditableRow[]>>;
  editingCell: EditingCell;
  setEditingCell: React.Dispatch<React.SetStateAction<EditingCell>>;
  setHasChanges: React.Dispatch<React.SetStateAction<boolean>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  setSuccess: React.Dispatch<React.SetStateAction<boolean>>;
  markAsChanged: () => void;
  sheetType: 'inventory' | 'custom' | 'calendar';
  columns: ColumnDefinition[];
  sheetId?: number | string; // For custom sheets
  onSave?: (savedRows: EditableRow[]) => void;
  pagination?: PaginationSettings;
  onColumnTypeChange?: (columnId: string, newType: ColumnType) => void;
};

export const useTableActions = ({
  rows,
  setRows,
  setEditingCell,
  setHasChanges,
  setError,
  setSuccess,
  markAsChanged,
  sheetType,
  columns,
  sheetId,
  onSave,
  pagination,
  onColumnTypeChange,
}: UseTableActionsProps) => {
  const [isPending, startTransition] = useTransition();

  // Keep a ref to rows for access inside callbacks without adding to dependency array
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  // Stop editing a cell
  const stopEditing = useCallback(() => {
    setEditingCell(null);
  }, [setEditingCell]);

  // Persistent FormulaEngine instance
  const formulaEngineRef = useRef<FormulaEngine | null>(null);

  // Initialize engine if needed (lazy)
  const getFormulaEngine = useCallback((currentRows: EditableRow[], currentColumns: ColumnDefinition[]) => {
    if (!formulaEngineRef.current) {
      formulaEngineRef.current = new FormulaEngine(currentRows, currentColumns);
    } else {
      formulaEngineRef.current.updateData(currentRows, currentColumns);
    }
    return formulaEngineRef.current;
  }, []);

  // Handle cell value change
  const handleCellChange = useCallback((rowId: string | number, column: string, value: string | number) => {
    // Check for deletion (previous value was not empty, new value is empty)
    const currentRow = rowsRef.current.find(r => String(r.id) === String(rowId));
    const previousValue = currentRow ? currentRow[column] : undefined;
    const isDeletion = (value === '' || value === null || value === undefined)
      && (previousValue !== '' && previousValue !== null && previousValue !== undefined);

    // FORMULA LOGIC
    const isFormula = typeof value === 'string' && value.startsWith('=');

    setRows((prevRows) => {
      // 1. First Pass: Update the changed cell
      const updatedRows = prevRows.map((row) => {
        if (row.id === rowId) {
          const newRow = { ...row };

          if (isFormula) {
            // If it's a formula, store it and temporarily set value to loading/calc
            if (!newRow._formulas) {
              newRow._formulas = {};
            }
            newRow._formulas[column] = value;
            // Value will be calculated in 2nd pass
            newRow[column] = value; // Temporary, or maybe keep raw formula if calc fails?
          } else {
            // Normal value
            newRow[column] = value;
            // Clear formula if it existed
            if (newRow._formulas && newRow._formulas[column]) {
              delete newRow._formulas[column];
            }
          }
          return newRow;
        }
        return row;
      });

      // 2. Second Pass: Re-calculate ALL formulas (to handle dependencies)
      // Use persistent engine
      const engine = getFormulaEngine(updatedRows, columns);

      // Iterate and recalculate
      // Optimization: Only update rows that actually have formulas?
      // But dependencies might reverse-flow? No, spreadsheet calc usually needs DAG or multi-pass.
      // Current implementation is simple 1-pass over all rows.

      const calculatedRows = updatedRows.map((row) => {
        if (!row._formulas) {
          return row;
        }

        const formulas = row._formulas; // formulas is Record<string, string>
        const hasFormulas = Object.keys(formulas).length > 0;

        if (!hasFormulas) {
          return row;
        }

        const calculatedRow = { ...row };
        let hasChanges = false;
        Object.entries(formulas).forEach(([colId, formula]) => {
          const result = engine.evaluate(formula);
          if (calculatedRow[colId] !== result) {
            calculatedRow[colId] = result;
            hasChanges = true;
          }
        });

        // Optimization: Return original row object if no values changed (referential integrity)
        return hasChanges ? calculatedRow : row;
      });

      return calculatedRows;
    });

    markAsChanged();

    if (isDeletion) {
      toast('Cell value deleted', {
        action: {
          label: 'Undo',
          onClick: () => {
            // Restore previous value
            setRows(prevRows =>
              prevRows.map((row) => {
                if (row.id === rowId) {
                  return { ...row, [column]: previousValue };
                }
                return row;
              }),
            );
            markAsChanged();
          },
        },
        duration: 5000,
      });
    }

    // Auto-detect column type if currently 'text' (only for custom sheets)
    if (sheetType === 'custom' && onColumnTypeChange) {
      const colDef = columns.find(c => c.id === column);
      if (colDef && colDef.type === 'text') {
        const inferred = inferColumnType(value);
        if (inferred && inferred !== 'text') {
          onColumnTypeChange(column, inferred);
        }
      }
    }
  }, [setRows, markAsChanged, columns, sheetType, onColumnTypeChange, getFormulaEngine]);

  // Start editing a cell
  const startEditing = useCallback((rowId: string | number, column: string) => {
    setEditingCell({ rowId, column });
  }, [setEditingCell]);

  // Add a new row
  const handleAddRow = useCallback(() => {
    const newRow: EditableRow = {
      id: `new_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      isNew: true,
    } as EditableRow;

    // Initialize columns with default values based on type
    if (Array.isArray(columns)) {
      columns.forEach((col) => {
        // Initialize all fields as empty strings (even numbers) to be "neutral"
        // The Type definition (EditableRow) supports strings for input fields
        newRow[col.id] = '';

        // Set date columns to current date by default (ISO format for inputs)
        if (col.type === 'date') {
          newRow[col.id] = new Date().toISOString().split('T')[0];
        }
      });
    }

    setRows(prev => [...prev, newRow]);
    markAsChanged();
  }, [columns, setRows, markAsChanged]);

  // Delete a row
  const handleDeleteRow = useCallback((rowId: string | number) => {
    setRows((prev) => {
      const row = prev.find(r => r.id === rowId);
      if (row?.isNew) {
        return prev.filter(r => r.id !== rowId);
      } else {
        return prev.map(r => (r.id === rowId ? { ...r, isDeleted: true } as EditableRow : r));
      }
    });
    markAsChanged();
  }, [setRows, markAsChanged]);

  // Save all changes
  const handleSave = () => {
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      try {
        const newRows = rows.filter(r => r.isNew && !r.isDeleted);
        // Supports both number (inventory) and string (UUID) IDs
        // Relies on !isNew to determine existing rows
        const updatedRows = rows.filter(
          r => !r.isNew && !r.isDeleted,
        );
        const deletedRowIds = rows
          .filter(r => r.isDeleted && !r.isNew)
          .map(r => r.id);

        if (sheetType === 'inventory') {
          // Create new inventory rows
          for (const row of newRows) {
            const result = await createRow({
              itemName: row.itemName as string,
              quantity: Number(row.quantity) || 0,
              unit: row.unit as string,
              status: row.status as string,
              date: row.date as string | null,
              categoryName: row.categoryName as string | null,
            });

            if (!result.success) {
              throw new Error(result.error || 'Failed to create row');
            }
          }

          // Update existing inventory rows
          if (updatedRows.length > 0) {
            const updates = updatedRows.map(row => ({
              id: Number(row.id), // Inventory always uses numeric IDs
              itemName: row.itemName as string,
              quantity: Number(row.quantity) || 0,
              unit: row.unit as string,
              status: row.status as string,
              date: row.date as string | null,
              categoryName: row.categoryName as string | null,
            }));

            const result = await batchUpdateRows(updates);
            if (!result.success) {
              throw new Error(result.error || 'Failed to update rows');
            }
          }

          // Delete inventory rows
          for (const rowId of deletedRowIds) {
            const result = await deleteRow(Number(rowId));
            if (!result.success) {
              throw new Error(result.error || 'Failed to delete row');
            }
          }
        } else if (sheetType === 'custom' || sheetType === 'calendar') {
          // Save custom sheet to database via API
          if (!sheetId) {
            setError('Invalid sheet ID for custom sheet.');
            return;
          }

          // Convert rows to the format expected by API
          // Remove internal properties (isNew, isDeleted, etc.)
          const cleanedRows = rows
            .filter(r => !r.isDeleted) // Remove deleted rows
            .map((row) => {
              // Remove internal tracking properties
              const { id, isNew, isDeleted, ...cleanRow } = row;
              return cleanRow;
            });

          // Update custom sheet via API
          const response = await fetch(`/api/custom-sheets/${sheetId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              rows: cleanedRows,
              columns,
              metadata: pagination ? { pagination } : undefined,
            }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to save custom sheet');
          }

          const result = await response.json();
          // Update local rows with saved data to ensure IDs are synced
          if (result.success && result.data?.rows) {
            const savedRows = result.data.rows.map((row: any, index: number) => ({
              ...row,
              id: row.id || `saved_${Date.now()}_${index}`,
              isNew: false,
              isDeleted: false,
            }));
            setRows(savedRows);

            // Notify parent to update sheets state
            if (onSave) {
              onSave(savedRows);
            }
          }
        }

        // Reset state
        setHasChanges(false);
        setSuccess(true);

        // Notify parent if needed (no refresh to avoid lag)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      }
    });
  };

  return {
    isPending,
    startEditing,
    stopEditing,
    handleCellChange,
    handleAddRow,
    handleDeleteRow,
    handleSave,
  };
};
