import type { ColumnDefinition, EditableRow, EditingCell } from '../types';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import {
  batchUpdateRows,
  batchUpdateStaffRotaRows,
  createRow,
  createStaffRotaRow,
  deleteRow,
  deleteStaffRotaRow,
} from '../../DataTable';

type UseTableActionsProps = {
  rows: EditableRow[];
  setRows: React.Dispatch<React.SetStateAction<EditableRow[]>>;
  editingCell: EditingCell;
  setEditingCell: React.Dispatch<React.SetStateAction<EditingCell>>;
  isItemNameLocked: boolean;
  setIsItemNameLocked: React.Dispatch<React.SetStateAction<boolean>>;
  setHasChanges: React.Dispatch<React.SetStateAction<boolean>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  setSuccess: React.Dispatch<React.SetStateAction<boolean>>;
  markAsChanged: () => void;
  sheetType: 'inventory' | 'staffRota' | 'custom';
  columns: ColumnDefinition[];
  sheetId?: number | string; // For custom sheets
};

export const useTableActions = ({
  rows,
  setRows,
  editingCell,
  setEditingCell,
  isItemNameLocked,
  setIsItemNameLocked,
  setHasChanges,
  setError,
  setSuccess,
  markAsChanged,
  sheetType,
  columns,
  sheetId,
}: UseTableActionsProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Stop editing a cell
  const stopEditing = () => {
    setEditingCell(null);
  };

  // Handle lock toggle
  const handleLockToggle = () => {
    if (isItemNameLocked === false && editingCell?.column === 'itemName') {
      stopEditing();
    }
    setIsItemNameLocked(!isItemNameLocked);
  };

  // Handle cell value change
  const handleCellChange = (rowId: number, column: string, value: string | number) => {
    setRows(prevRows =>
      prevRows.map((row) => {
        if (row.id === rowId) {
          return { ...row, [column]: value };
        }
        return row;
      }),
    );
    markAsChanged();
  };

  // Start editing a cell
  const startEditing = (rowId: number, column: string) => {
    if (column === 'itemName') {
      const row = rows.find(r => r.id === rowId);
      if (!row?.isNew) {
        return; // Don't allow editing existing itemName
      }
      if (isItemNameLocked) {
        return; // Don't allow editing if locked
      }
    }
    setEditingCell({ rowId, column });
  };

  // Add a new row
  const handleAddRow = () => {
    const newRow: EditableRow = {
      id: Date.now(),
      isNew: true,
    } as EditableRow;

    // Initialize columns with default values based on type
    columns.forEach((col) => {
      // Initialize all fields as empty strings (even numbers) to be "neutral"
      // The Type definition (EditableRow) supports strings for input fields
      newRow[col.id] = '';

      // Explicitly set dates to null if needed, but '' usually works for inputs too
      if (col.type === 'date') {
        newRow[col.id] = null;
      }
    });

    setRows(prev => [...prev, newRow]);
    markAsChanged();
  };

  // Delete a row
  const handleDeleteRow = (rowId: number) => {
    const row = rows.find(r => r.id === rowId);
    if (row?.isNew) {
      setRows(prev => prev.filter(r => r.id !== rowId));
    } else {
      setRows(prev =>
        prev.map(r => (r.id === rowId ? { ...r, isDeleted: true } as EditableRow : r)),
      );
    }
    markAsChanged();
  };

  // Save all changes
  const handleSave = () => {
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      try {
        const newRows = rows.filter(r => r.isNew && !r.isDeleted);
        const updatedRows = rows.filter(
          r => !r.isNew && !r.isDeleted && r.id > 0,
        );
        const deletedRowIds = rows
          .filter(r => r.isDeleted && !r.isNew && r.id > 0)
          .map(r => r.id);

        if (sheetType === 'inventory') {
          // Create new inventory rows
          for (const row of newRows) {
            const result = await createRow({
              itemName: row.itemName as string,
              quantity: row.quantity as number,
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
              id: row.id,
              itemName: row.itemName as string,
              quantity: row.quantity as number,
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
            const result = await deleteRow(rowId);
            if (!result.success) {
              throw new Error(result.error || 'Failed to delete row');
            }
          }
        } else if (sheetType === 'staffRota') {
          // Since Staff Rota columns are now customizable, we need to map columns dynamically
          // Build a mapping of current columns to expected database columns
          const getColumnValue = (row: any, possibleNames: string[], defaultValue: any = '') => {
            for (const name of possibleNames) {
              if (row[name] !== undefined && row[name] !== null && row[name] !== '') {
                return row[name];
              }
            }
            return defaultValue;
          };

          // Create new staff rota rows
          for (const row of newRows) {
            try {
              // Helper to ensure valid time format (HH:MM) or default
              const getValidTime = (value: any, defaultTime: string): string => {
                if (!value || value === '' || value === null) {
                  return defaultTime;
                }
                // Check if it's a valid time format (basic check)
                if (typeof value === 'string' && value.match(/^\d{1,2}:\d{2}/)) {
                  return value;
                }
                return defaultTime;
              };

              // Helper to ensure valid date format or default to today
              const getValidDate = (value: any): string => {
                if (!value || value === '' || value === null) {
                  return new Date().toISOString().split('T')[0] as string;
                }
                return String(value);
              };

              const staffRotaData = {
                employeeName: String(getColumnValue(row, ['employeeName', 'employee', 'name', 'Employee Name'], 'Employee') || 'Employee'),
                position: String(getColumnValue(row, ['position', 'role', 'Position'], 'Staff') || 'Staff'),
                shiftDate: getValidDate(getColumnValue(row, ['shiftDate', 'date', 'Shift Date'], null)),
                startTime: getValidTime(getColumnValue(row, ['startTime', 'start', 'Start Time'], null), '09:00'),
                endTime: getValidTime(getColumnValue(row, ['endTime', 'end', 'End Time'], null), '17:00'),
                location: getColumnValue(row, ['location', 'Location'], null) || null,
                status: String(getColumnValue(row, ['status', 'Status'], 'Scheduled') || 'Scheduled'),
              };

              const result = await createStaffRotaRow(staffRotaData);

              if (!result.success) {
                throw new Error(result.error || 'Failed to create staff rota row');
              }
            } catch (err) {
              throw new Error(`Failed to create staff rota row: ${err instanceof Error ? err.message : 'Unknown error'}`);
            }
          }

          // Update existing staff rota rows
          if (updatedRows.length > 0) {
            // Helper to ensure valid time format (HH:MM) or default
            const getValidTime = (value: any, defaultTime: string): string => {
              if (!value || value === '' || value === null) {
                return defaultTime;
              }
              // Check if it's a valid time format (basic check)
              if (typeof value === 'string' && value.match(/^\d{1,2}:\d{2}/)) {
                return value;
              }
              return defaultTime;
            };

            // Helper to ensure valid date format or default to today
            const getValidDate = (value: any): string => {
              if (!value || value === '' || value === null) {
                return new Date().toISOString().split('T')[0] as string;
              }
              return String(value);
            };

            const updates = updatedRows.map(row => ({
              id: row.id,
              employeeName: String(getColumnValue(row, ['employeeName', 'employee', 'name', 'Employee Name'], 'Employee') || 'Employee'),
              position: String(getColumnValue(row, ['position', 'role', 'Position'], 'Staff') || 'Staff'),
              shiftDate: getValidDate(getColumnValue(row, ['shiftDate', 'date', 'Shift Date'], null)),
              startTime: getValidTime(getColumnValue(row, ['startTime', 'start', 'Start Time'], null), '09:00'),
              endTime: getValidTime(getColumnValue(row, ['endTime', 'end', 'End Time'], null), '17:00'),
              location: getColumnValue(row, ['location', 'Location'], null) || null,
              status: String(getColumnValue(row, ['status', 'Status'], 'Scheduled') || 'Scheduled'),
            }));

            const result = await batchUpdateStaffRotaRows(updates);
            if (!result.success) {
              throw new Error(result.error || 'Failed to update staff rota rows');
            }
          }

          // Delete staff rota rows
          for (const rowId of deletedRowIds) {
            const result = await deleteStaffRotaRow(rowId);
            if (!result.success) {
              throw new Error(result.error || 'Failed to delete staff rota row');
            }
          }
        } else if (sheetType === 'custom') {
          // Save custom sheet to database via API
          if (!sheetId || typeof sheetId !== 'number') {
            setError('Invalid sheet ID for custom sheet. Custom sheets must have a numeric ID.');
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
              id: -(Date.now() + index + Math.random() * 1000),
              isNew: false,
              isDeleted: false,
            }));
            setRows(savedRows);
          }
        }

        // Reset state before refresh to ensure proper data sync
        setHasChanges(false);
        setSuccess(true);

        // Use setTimeout to ensure state updates are processed before refresh
        setTimeout(() => {
          router.refresh();
        }, 100);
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
    handleLockToggle,
  };
};
