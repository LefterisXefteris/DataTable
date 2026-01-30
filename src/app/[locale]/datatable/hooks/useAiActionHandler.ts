import type { Dispatch, SetStateAction } from 'react';
import type { ColumnDefinition, EditableRow, Sheet } from '../types';
import { useCallback } from 'react';
import { DEFAULT_COLUMNS } from '@/lib/sheets/columnManager';
import { DEFAULT_PAGINATION } from '../utils/pagination';

type AiAction = {
  type: 'add_row' | 'update_row' | 'delete_row' | 'add_column' | 'delete_column' | 'create_sheet' | 'bulk_update' | 'set_columns';
  data: any;
};

type UseAiActionHandlerProps = {
  activeSheet: Sheet | undefined;
  sheets: Sheet[];
  setSheets: Dispatch<SetStateAction<Sheet[]>>;
  setActiveSheetId: Dispatch<SetStateAction<number | string>>;
  tableState: {
    rows: EditableRow[];
    setRows: (rows: EditableRow[]) => void;
    markAsChanged: () => void;
  };
  handleSaveColumns: (newColumns: ColumnDefinition[], rowsToPreserve?: any[]) => void | Promise<void>;
};

export const useAiActionHandler = ({
  activeSheet,
  setSheets,
  setActiveSheetId,
  tableState,
  handleSaveColumns,
}: UseAiActionHandlerProps) => {
  const handleAction = useCallback(async (actionOrActions: AiAction | AiAction[]) => {
    if (!activeSheet) {
      return;
    }

    const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];

    // Clone current state to avoid direct mutation
    let currentRows = [...tableState.rows];
    // Clone columns from active sheet (not table state, as columns are sheet-level)
    let currentColumns = [...activeSheet.columns];

    let rowsChanged = false;
    let columnsChanged = false;

    // Process each action
    // We iterate sequentially to maintain order of operations
    for (const action of actions) {
      if (!action) {
        continue;
      }

      // --- Set Columns ---
      if (action.type === 'set_columns') {
        const { columns } = action.data;
        if (columns && Array.isArray(columns)) {
          const newColumns: ColumnDefinition[] = columns.map((col: any) => ({
            id: col.id || col.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
            name: col.name,
            type: col.type || 'text',
            options: col.options,
          }));
          currentColumns = newColumns;
          columnsChanged = true;
        }
      }

      // --- Add Row ---
      if (action.type === 'add_row') {
        const rawData = action.data || {};
        const normalizedData: any = {};

        // Normalize keys and check for matching columns by ID or Name
        Object.keys(rawData).forEach((key) => {
          const normalizedInputKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');

          // 1. Try to find match by ID
          let targetColumn = currentColumns.find(c => c.id === normalizedInputKey);

          // 2. If not found, try to find match by Name (normalized)
          if (!targetColumn) {
            targetColumn = currentColumns.find(c =>
              c.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedInputKey,
            );
          }

          // 3. If found, use the existing ID
          if (targetColumn) {
            normalizedData[targetColumn.id] = rawData[key];
          } else {
            // 3.5: If NOT found, try to repurpose an unused generic column (Custom sheets only)
            if (!targetColumn && activeSheet.sheetType === 'custom') {
              const isGenericColumn = (name: string) => /^Column [A-Z]$|^Column \d+$/.test(name);

              const candidate = currentColumns.find(c =>
                isGenericColumn(c.name)
                // Ensure the new ID doesn't conflict (though targetColumn check implies it doesn't exist)
                && !currentColumns.some(existing => existing.id === normalizedInputKey)
                // Ensure it's unused in ALL rows
                && currentRows.every(r => !r[c.id] || r[c.id] === ''),
              );

              if (candidate) {
                // Rename candidate
                const oldId = candidate.id;
                const newName = key.charAt(0).toUpperCase() + key.slice(1);

                candidate.id = normalizedInputKey;
                candidate.name = newName;
                columnsChanged = true;

                // Migrate data in currentRows (update keys from oldId to newId)
                currentRows.forEach((row) => {
                  if (Object.prototype.hasOwnProperty.call(row, oldId)) {
                    row[normalizedInputKey] = row[oldId];
                    delete row[oldId];
                  }
                });

                targetColumn = candidate;
                rowsChanged = true; // Rows keys changed
              }
            }

            // 4. If still NOT found, create new column using the normalized key as ID
            if (targetColumn) {
              normalizedData[targetColumn.id] = rawData[key];
            } else {
              if (!currentColumns.some(c => c.id === normalizedInputKey)) {
                currentColumns.push({
                  id: normalizedInputKey,
                  name: key.charAt(0).toUpperCase() + key.slice(1),
                  type: 'text',
                });
                columnsChanged = true;
              }
              normalizedData[normalizedInputKey] = rawData[key];
            }
          }
        });

        const newRow = {
          id: Date.now() + Math.random(), // Ensure unique IDs in batch
          isNew: true,
          ...normalizedData,
        } as any;

        // Ensure all columns exist and set defaults
        currentColumns.forEach((col) => {
          const colId = col.id;
          if (newRow[colId] === undefined) {
            // Set date columns to current date by default
            if (col.type === 'date') {
              newRow[colId] = new Date().toISOString().split('T')[0];
            } else {
              newRow[colId] = '';
            }
          }
        });

        // Add to BEGINNING
        currentRows.unshift(newRow);
        rowsChanged = true;
      }

      // --- Update Row ---
      if (action.type === 'update_row') {
        const { rowId, updates } = action.data;
        if (rowId && updates) {
          currentRows = currentRows.map(row => (
            row.id === rowId ? { ...row, ...updates } : row
          ));
          rowsChanged = true;
        }
      }

      // --- Bulk Update ---
      if (action.type === 'bulk_update') {
        const { updates, rowIds } = action.data;
        if (updates) {
          currentRows = currentRows.map((row) => {
            if (rowIds && Array.isArray(rowIds) && !rowIds.includes(row.id)) {
              return row;
            }
            if (row.isDeleted) {
              return row;
            }
            return { ...row, ...updates };
          });
          rowsChanged = true;
        }
      }

      // --- Add Column ---
      if (action.type === 'add_column') {
        const { name, type } = action.data;
        const newColId = name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!currentColumns.some(c => c.id === newColId)) {
          currentColumns.push({
            id: newColId,
            name,
            type: type || 'text',
          });
          columnsChanged = true;
        }
      }

      // --- Delete Row ---
      if (action.type === 'delete_row') {
        const { rowId } = action.data;
        if (rowId) {
          currentRows = currentRows.filter(r => r.id !== rowId);
          rowsChanged = true;
        }
      }

      // --- Delete Column ---
      if (action.type === 'delete_column') {
        const { columnId } = action.data;
        if (columnId) {
          const idx = currentColumns.findIndex(c => c.id === columnId);
          if (idx !== -1) {
            currentColumns.splice(idx, 1);
            columnsChanged = true;
          }
        }
      }

      // --- Create Sheet ---
      if (action.type === 'create_sheet') {
        // Async creation - handle separately or fire and forget
        (async () => {
          const sheetName = action.data?.name || 'New AI Sheet';
          if (sheetName.toLowerCase() === activeSheet.name.toLowerCase()) {
            return;
          }

          let columns: ColumnDefinition[] = [];

          const rawColumns = action.data?.columns;

          // 1. If columns is a string, check if it matches a template key
          if (typeof rawColumns === 'string' && DEFAULT_COLUMNS[rawColumns]) {
            columns = DEFAULT_COLUMNS[rawColumns];
          } else if (Array.isArray(rawColumns)) {
            // 2. If columns is an array, validate and generate IDs
            columns = rawColumns.map((col: any) => ({
              id: col.id || col.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
              name: col.name,
              type: col.type || 'text',
              options: col.options,
            }));
          } else {
            // 3. Fallback to custom default
            columns = DEFAULT_COLUMNS.custom ?? [];
          }

          try {
            const response = await fetch('/api/custom-sheets', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sheetName,
                sheetType: 'custom',
                columns,
                rows: [],
                metadata: { source: 'ai_chat', createdAt: new Date().toISOString() },
              }),
            });
            if (response.ok) {
              const result = await response.json();
              const savedSheet = result.data;
              const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

              const newSheet: Sheet = {
                id: sheetId,
                name: savedSheet.sheetName,
                data: [],
                columns: savedSheet.columns || columns,
                sheetType: 'custom',
                isCore: false,
                pagination: DEFAULT_PAGINATION,
              };
              setSheets(prev => [...prev, newSheet]);
              setActiveSheetId(sheetId);
            }
          } catch (e) {
            console.error(e);
          }
        })();
      }
    }

    // Apply Batch Updates
    if (columnsChanged) {
      // Pass currentRows to preserve AI-modified data
      await handleSaveColumns(currentColumns, currentRows);
    }

    if (rowsChanged) {
      tableState.setRows(currentRows);
      tableState.markAsChanged();

      if (!columnsChanged) {
        setSheets(prev => prev.map((s) => {
          if (s.id === activeSheet.id) {
            return {
              ...s,
              data: currentRows,
              pagination: { ...s.pagination!, pageIndex: 0 },
            };
          }
          return s;
        }));
      }
    }
  }, [activeSheet, setSheets, setActiveSheetId, tableState, handleSaveColumns]);

  return { handleAction };
};
