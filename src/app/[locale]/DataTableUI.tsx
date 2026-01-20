'use client';

import type { ColumnDefinition, EditableRow, TableRow } from './datatable/types';
import type { PaginationSettings } from './datatable/utils/pagination';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { ColumnManagerModal } from '@/components/ColumnManagerModal';
import { DataTableChat } from '@/components/DataTableChat';
import { DeleteConfirmationModal } from '@/components/DeleteConfirmationModal';
import { FlexibleImageUploadModal } from '@/components/FlexibleImageUploadModal';
import { SendEmailModal } from '@/components/SendEmailModal';
import { TemplatesModal } from '@/components/TemplatesModal';
import { useModal } from '@/hooks/useModal';
import { createEmptyRow, DEFAULT_COLUMNS, migrateRowData } from '@/lib/sheets/columnManager';
import { TableBody, TableColumnHeaders, TableHeader } from './datatable/components';
import { PaginationControls } from './datatable/components/PaginationControls';
import { useTableActions, useTableState } from './datatable/hooks';
import { DEFAULT_PAGINATION, filterRowsByDateRange, getDateRange, paginateRows } from './datatable/utils/pagination';

export { type TableRow } from './datatable/types';

type Sheet = {
  id: number | string; // Allow both number (DB IDs) and string (core sheet IDs)
  name: string;
  data: TableRow[];
  columns: ColumnDefinition[];
  sheetType: 'inventory' | 'custom';
  weekStartDate?: string;
  isCore?: boolean; // Core sheets cannot be deleted
  pagination?: PaginationSettings; // Pagination settings for this sheet
};

export const SpreadSheet = ({ initialSheets = [] }: { initialSheets?: Sheet[] }) => {
  // Initialize with server-provided sheets or empty array
  const [sheets, setSheets] = useState<Sheet[]>(initialSheets);

  const [activeSheetId, setActiveSheetId] = useState<number | string>('');
  const [editingSheetId, setEditingSheetId] = useState<number | string | null>(null);
  const [editingSheetName, setEditingSheetName] = useState('');
  const [sheetToDelete, setSheetToDelete] = useState<Sheet | null>(null);

  const [showImageUploadModal, setShowImageUploadModal] = useState(false);
  const [showChatSidebar, setShowChatSidebar] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [paginationDate, setPaginationDate] = useState<Date>(() => new Date()); // For date-based pagination
  const columnManagerModal = useModal();
  const renameInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const previousRowCountRef = useRef(0);

  useEffect(() => {
    if (editingSheetId !== null && renameInputRef.current) {
      renameInputRef.current.focus();
    }
  }, [editingSheetId]);

  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];

  // Apply pagination to sheet data (memoized to prevent infinite loops)
  // Note: Must be called before early return to follow Rules of Hooks
  const paginationSettings = activeSheet?.pagination || DEFAULT_PAGINATION;
  const paginatedData = useMemo(() => {
    if (!activeSheet) {
      return [];
    }

    let data = [...activeSheet.data];

    // Apply date-based filtering if needed
    if (paginationSettings.type !== 'rows' && paginationSettings.type !== 'none') {
      const dateRange = getDateRange(paginationDate, paginationSettings.type);
      const dateColumn = paginationSettings.dateColumn || 'date';
      data = filterRowsByDateRange(data, dateColumn, dateRange.start, dateRange.end);
    }

    // Apply row-based pagination
    if (paginationSettings.type === 'rows') {
      data = paginateRows(data, paginationSettings.currentPage, paginationSettings.pageSize);
    }

    return data;
  }, [
    activeSheet,
    paginationSettings.type,
    paginationSettings.currentPage,
    paginationSettings.pageSize,
    paginationSettings.dateColumn,
    paginationDate,
  ]);

  // Auto-scroll to bottom when rows are added
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (paginatedData.length > previousRowCountRef.current) {
      if (tableContainerRef.current) {
        // Use setTimeout to allow DOM to update first
        timeoutId = setTimeout(() => {
          if (tableContainerRef.current) {
            tableContainerRef.current.scrollTop = tableContainerRef.current.scrollHeight;
          }
        }, 0);
      }
    }
    previousRowCountRef.current = paginatedData.length;
    return () => clearTimeout(timeoutId);
  }, [paginatedData.length]);

  const handleSaveSuccess = (savedRows: EditableRow[]) => {
    setSheets(prevSheets =>
      prevSheets.map(sheet =>
        sheet.id === activeSheetId
          ? { ...sheet, data: savedRows }
          : sheet,
      ),
    );
  };

  const state = useTableState(paginatedData, activeSheetId);
  const actions = useTableActions({
    rows: state.rows,
    setRows: state.setRows,
    editingCell: state.editingCell,
    setEditingCell: state.setEditingCell,
    setHasChanges: state.setHasChanges,
    setError: state.setError,
    setSuccess: state.setSuccess,
    markAsChanged: state.markAsChanged,
    sheetType: activeSheet?.sheetType || 'custom',
    columns: activeSheet?.columns || [],
    sheetId: activeSheet?.sheetType === 'custom' ? activeSheet.id : undefined,
    onSave: handleSaveSuccess,
  });

  // Compute full data with current edits for AI Chat
  const fullSheetData = useMemo(() => {
    if (!activeSheet) {
      return [];
    }

    // Start with all server data
    const baseData = activeSheet.data || [];

    // Create a map of current page rows for faster lookup
    const currentPageRowsMap = new Map((state.rows || []).map(r => [r.id, r]));

    // Merge: Update base rows with current page edits
    const mergedData = baseData.map((row) => {
      if (currentPageRowsMap.has(row.id)) {
        return currentPageRowsMap.get(row.id)!;
      }
      return row;
    });

    // Add new rows that are ONLY in state.rows (e.g. newly added but not saved/merged to base yet)
    const newRows = state.rows.filter(r => !baseData.some(br => br.id === r.id));

    return [...mergedData, ...newRows];
  }, [activeSheet, state.rows]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Save: Cmd+S or Ctrl+S
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        actions.handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actions]);

  // Auto-save logic (1-minute interval)
  const latestHasChanges = useRef(state.hasChanges);
  const latestActions = useRef(actions);

  // Keep refs updated
  useEffect(() => {
    latestHasChanges.current = state.hasChanges;
    latestActions.current = actions;
  }, [state.hasChanges, actions]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (latestHasChanges.current) {
        latestActions.current.handleSave();
      }
    }, 60000); // 1 minute

    return () => clearInterval(intervalId);
  }, []);

  const handleAddSheet = async () => {
    // Generate a default name based on existing sheets
    const customSheetsCount = sheets.filter(s => s.sheetType === 'custom').length;
    const sheetName = `New Sheet ${customSheetsCount + 1}`;

    try {
      // Save to database
      const initialColumns = DEFAULT_COLUMNS.custom || [];
      const initialRows = Array.from({ length: 4 }).map((_, i) => ({
        id: Date.now() + i, // Temporary ID, DB might ignore or replace
        ...createEmptyRow(initialColumns),
        isNew: true, // Mark as new so they might be editable immediately? Actually for custom sheet they are JUST data.
      }));

      // For custom sheets API, we just send "rows" array. ID handling depends on server.
      // Server likely generates IDs if not provided, or accepts them.
      // createEmptyRow returns data without ID.
      // We should probably strip IDs for the API body if the API creates them?
      // But let's send them if API supports it, or let API handle it.
      // The previous code sent `rows: []`.

      const response = await fetch('/api/custom-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetName: sheetName.trim(),
          sheetType: 'custom',
          columns: initialColumns,
          rows: initialRows,
          metadata: {
            source: 'manual',
            createdAt: new Date().toISOString(),
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create sheet');
      }

      const result = await response.json();
      const savedSheet = result.data;

      // Ensure ID is a number
      const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

      // Add to UI with database ID
      const newSheet = {
        id: sheetId, // Database-generated ID (ensured to be number)
        name: savedSheet.sheetName,
        data: savedSheet.rows || [], // Rows from server
        columns: savedSheet.columns,
        sheetType: 'custom' as const,
        isCore: false,
        pagination: DEFAULT_PAGINATION, // Default pagination
      };

      setSheets(prevSheets => [...prevSheets, newSheet]);
      setActiveSheetId(sheetId);
    } catch (error) {
      console.error('Failed to create sheet:', error);
      // eslint-disable-next-line no-alert
      alert('Failed to create sheet. Please try again.');
    }
  };

  const executeDeleteSheet = async (sheetId: number | string) => {
    const sheet = sheets.find(s => s.id === sheetId);

    // If it's a custom sheet, delete from database
    if (sheet?.sheetType === 'custom') {
      try {
        const response = await fetch(`/api/custom-sheets/${sheetId}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          throw new Error('Failed to delete from database');
        }
      } catch (error) {
        console.error('Error deleting custom sheet:', error);
        // eslint-disable-next-line no-alert
        alert('Failed to delete sheet from database');
        return;
      }
    }

    // Remove from UI
    const newSheets = sheets.filter(s => s.id !== sheetId);
    setSheets(newSheets);

    if (activeSheetId === sheetId && newSheets[0]) {
      setActiveSheetId(newSheets[0].id);
    }
  };

  const handleDeleteSheet = async (sheetId: number | string) => {
    const sheet = sheets.find(s => s.id === sheetId);

    if (sheets.length === 1) {
      return; // Cannot delete the last sheet
    }

    // Check if sheet has data (excluding deleted rows)
    const validRows = sheet?.data.filter(r => !r.isDeleted) || [];

    if (validRows.length > 0) {
      setSheetToDelete(sheet!);
      return;
    }

    // Proceed with direct delete if empty
    await executeDeleteSheet(sheetId);
  };

  const handleStartRenameSheet = (sheetId: number | string, currentName: string) => {
    const sheet = sheets.find(s => s.id === sheetId);

    // Prevent renaming of core sheets
    if (sheet?.isCore) {
      // eslint-disable-next-line no-alert
      alert('Core sheets (Inventory, Staff Rota, Bookings) cannot be renamed as they are essential for hospitality operations.');
      return;
    }

    setEditingSheetId(sheetId);
    setEditingSheetName(currentName);
  };

  const handleRenameSheet = async (sheetId: number | string) => {
    const newName = editingSheetName.trim();
    if (newName) {
      // Optimistic update
      setSheets(prevSheets =>
        prevSheets.map(sheet =>
          sheet.id === sheetId ? { ...sheet, name: newName } : sheet,
        ),
      );

      const sheet = sheets.find(s => s.id === sheetId);

      // Persist to database if it's a custom sheet
      if (sheet?.sheetType === 'custom') {
        try {
          const response = await fetch(`/api/custom-sheets/${sheetId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sheetName: newName }),
          });

          if (!response.ok) {
            throw new Error('Failed to update sheet name');
          }
        } catch (error) {
          console.error('Error saving sheet name:', error);
          // eslint-disable-next-line no-alert
          alert('Failed to save sheet name to database');
          // Revert optimistic update? For now, we'll keep it as user feedback is alerted.
        }
      }
    }
    setEditingSheetId(null);
    setEditingSheetName('');
  };

  const handleCancelRename = () => {
    setEditingSheetId(null);
    setEditingSheetName('');
  };

  const handleImageUpload = () => {
    setShowImageUploadModal(true);
  };

  const handleImageUploadConfirm = async (
    extractedData: {
      columns: ColumnDefinition[];
      rows: Record<string, any>[];
      dataType?: string;
      confidence?: number;
      sheetName?: string;
    },
    mode: 'create' | 'merge' = 'create',
  ) => {
    try {
      if (mode === 'merge' && activeSheet) {
        // MERGE LOGIC
        const existingColumns = activeSheet.columns;
        const newRows = extractedData.rows;

        // 1. Map new columns to existing columns by Name
        const columnMap = new Map<string, string>(); // newColId -> existingColId

        extractedData.columns.forEach((newCol) => {
          const match = existingColumns.find(
            ec => ec.name.toLowerCase() === newCol.name.toLowerCase()
              || (ec.id === 'item' && newCol.name.toLowerCase().includes('item'))
              || (ec.id === 'quantity' && newCol.name.toLowerCase().includes('qty')),
          );
          if (match) {
            columnMap.set(newCol.id, match.id);
          }
        });

        const rowsToUpdate: Record<string, any>[] = [...state.rows];
        // let addedCount = 0;
        // let updatedCount = 0;

        // Identifier column (usually first text column)
        const idCol = existingColumns.find(c => c.type === 'text' || c.id === 'item' || c.name.toLowerCase().includes('name'))?.id || existingColumns[0]?.id;

        if (!idCol) {
          console.error('Cannot merge: No identifier column found in current sheet.');
          return;
        }

        // Process new rows
        newRows.forEach((newRow) => {
          // Construct row object with existing column IDs
          const mappedRow: Record<string, any> = {};
          let rowKey = '';

          Object.keys(newRow).forEach((key) => {
            const targetColId = columnMap.get(key);
            if (targetColId) {
              mappedRow[targetColId] = newRow[key];
              if (targetColId === idCol) {
                rowKey = String(newRow[key]).toLowerCase().trim();
              }
            }
          });

          if (!rowKey) {
            return;
          } // Skip if no key

          // Check if exists
          const existingRowIndex = rowsToUpdate.findIndex(
            r => String(r[idCol]).toLowerCase().trim() === rowKey && !r.isDeleted,
          );

          if (existingRowIndex >= 0) {
            // MERGE/AGGREGATE
            // updatedCount++;
            const existingRow = rowsToUpdate[existingRowIndex]!;
            const updatedRow: Record<string, any> = { ...existingRow, isNew: false, isEditing: true }; // Mark as modified

            // Sum numeric columns, replace others
            existingColumns.forEach((col) => {
              if (col.id === idCol) {
                return;
              }

              if (col.type === 'number' && mappedRow[col.id] !== undefined) {
                const currentVal = Number(existingRow[col.id]) || 0;
                const newVal = Number(mappedRow[col.id]) || 0;
                updatedRow[col.id] = currentVal + newVal;
              } else if (mappedRow[col.id] !== undefined) {
                // For non-numeric, overwrite or append? Overwrite is simpler for now.
                if (mappedRow[col.id]) {
                  updatedRow[col.id] = mappedRow[col.id];
                }
              }
            });
            rowsToUpdate[existingRowIndex] = updatedRow as any;
          } else {
            // APPEND
            // addedCount++;
            const newId = Date.now() + Math.random();
            rowsToUpdate.push({
              id: newId,
              ...mappedRow,
              isNew: true,
            } as any);
          }
        });

        // Apply updates locally
        state.setRows(rowsToUpdate as any);
        state.setHasChanges(true);

        // console.log(`Merged ${updatedCount} rows...`);
        return;
      }

      // EXISTING CREATE LOGIC
      // Use custom sheet name if provided, otherwise generate one
      const sheetName = extractedData.sheetName || (() => {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = now.toLocaleString('en-GB', { month: 'short' });
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');
        const timestamp = `${day} ${month} ${hour}h${minute}`;
        return `${extractedData.dataType || 'Custom'} - ${timestamp}`;
      })();

      // Save to database
      const response = await fetch('/api/custom-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetName,
          sheetType: extractedData.dataType || 'custom',
          columns: extractedData.columns,
          rows: extractedData.rows,
          metadata: {
            dataType: extractedData.dataType,
            confidence: extractedData.confidence,
            source: 'ai_extraction',
            extractedAt: new Date().toISOString(),
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save custom sheet');
      }

      const result = await response.json();
      const savedSheet = result.data;

      // Ensure ID is a number
      const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

      // Create new custom sheet in UI
      const displayRows: TableRow[] = savedSheet.rows.map((row: Record<string, any>, index: number) => ({
        id: -(Date.now() + index),
        isNew: false,
        isDeleted: false,
        ...row,
      }));

      const newSheet: Sheet = {
        id: sheetId,
        name: savedSheet.sheetName,
        data: displayRows,
        columns: savedSheet.columns,
        sheetType: 'custom',
        isCore: false,
      };

      setSheets(prevSheets => [...prevSheets, newSheet]);
      setActiveSheetId(sheetId);
      setShowImageUploadModal(false);

      // eslint-disable-next-line no-alert
      alert(
        `✅ Custom sheet created with ${extractedData.rows.length} rows!\n\n📊 ${sheetName}\nConfidence: ${Math.round((extractedData.confidence || 0) * 100)}%\n\n💾 Data saved to database!`,
      );
    } catch (error) {
      console.error('Error creating custom sheet:', error);
      // eslint-disable-next-line no-alert
      alert('❌ Failed to create custom sheet');
    }
  };

  const handleExportToExcel = () => {
    if (!activeSheet) {
      return;
    }

    // Create a new workbook
    const wb = XLSX.utils.book_new();

    // Get dynamic columns for the current sheet
    const columns = activeSheet.columns;

    // Convert the current sheet's data to worksheet
    const wsData = [
      // Header row - use dynamic column names
      columns.map(col => col.name),
      // Data rows - use dynamic column IDs
      ...state.rows.filter(row => !row.isDeleted).map(row =>
        columns.map(col => row[col.id] ?? ''),
      ),
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Sanitize sheet name - Excel doesn't allow : \ / ? * [ ]
    const sanitizedSheetName = activeSheet.name.replace(/[:/<>\\?*[\]]/g, '-');

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, sanitizedSheetName);

    // Generate file name with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    // Sanitize filename too
    const sanitizedFileName = activeSheet.name.replace(/[:/<>\\?*[\]]/g, '-');
    const fileName = `${sanitizedFileName}_${timestamp}.xlsx`;

    // Write the file
    XLSX.writeFile(wb, fileName);
  };

  const handleSaveColumns = (newColumns: ColumnDefinition[]) => {
    if (!activeSheet) {
      return;
    }
    // Update the sheet with new columns
    setSheets(prevSheets => prevSheets.map((sheet) => {
      if (sheet.id === activeSheetId) {
        // Migrate existing data to match new column structure
        const migratedData: TableRow[] = sheet.data.map((row) => {
          const migratedRow = migrateRowData(row, newColumns);
          return {
            ...migratedRow,
            id: row.id, // Preserve the ID
          } as TableRow;
        });
        return {
          ...sheet,
          columns: newColumns,
          data: migratedData,
        };
      }
      return sheet;
    }));

    // For custom sheets, revert to IMMEDIATE save for columns to avoid data loss
    if (activeSheet.sheetType === 'custom') {
      // Optimistic update done above, now save to DB
      fetch(`/api/custom-sheets/${activeSheet.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columns: newColumns,
        }),
      }).catch((err) => {
        console.error('Failed to save columns:', err);
        // We could revert state here or show toast
      });
    }

    // Mark as changed (still useful for row syncing/UI state)
    state.setHasChanges(true);

    // Columns updated
  };

  // Pagination handlers
  const handlePaginationSettingsChange = (newSettings: PaginationSettings) => {
    setSheets(prevSheets =>
      prevSheets.map(sheet =>
        sheet.id === activeSheetId
          ? { ...sheet, pagination: newSettings }
          : sheet,
      ),
    );
  };
  const handlePaginationDateChange = (newDate: Date) => {
    setPaginationDate(newDate);
  };

  // Guard: If no active sheet exists
  if (!activeSheet) {
    if (sheets.length === 0) {
      // Empty state UI
      return (
        <div className="flex h-screen flex-col items-center justify-center gap-4 bg-zinc-950 text-white">
          <h2 className="text-xl font-semibold">No Sheets Found</h2>
          <p className="text-zinc-400">Create a new sheet to get started.</p>
          <button
            onClick={handleAddSheet}
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500"
          >
            Create New Sheet
          </button>
        </div>
      );
    }
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  // Extract date columns from active sheet
  const dateColumns = (Array.isArray(activeSheet.columns) ? activeSheet.columns : [])
    .filter(col => col.type === 'date')
    .map(col => col.id);

  return (
    <div key={activeSheetId} className="flex h-full w-full flex-col bg-zinc-950 text-white">

      {showImageUploadModal && (
        <FlexibleImageUploadModal
          onClose={() => setShowImageUploadModal(false)}
          onConfirm={handleImageUploadConfirm}
          activeSheetName={activeSheet?.sheetType === 'custom' ? activeSheet.name : undefined}
        />
      )}

      {showEmailModal && activeSheet && (
        <SendEmailModal
          isOpen={showEmailModal}
          onCloseAction={() => setShowEmailModal(false)}
          sheetName={activeSheet.name}
          sheetData={state.rows} // Send configured rows
          columns={activeSheet.columns}
        />
      )}

      {sheetToDelete && (
        <DeleteConfirmationModal
          isOpen={!!sheetToDelete}
          onClose={() => setSheetToDelete(null)}
          onConfirm={() => executeDeleteSheet(sheetToDelete.id)}
          sheetName={sheetToDelete.name}
          rowCount={sheetToDelete.data.filter(r => !r.isDeleted).length}
        />
      )}

      {columnManagerModal.isOpen && (
        <ColumnManagerModal
          columns={activeSheet.columns}
          onClose={columnManagerModal.close}
          onSave={handleSaveColumns}
        />
      )}

      <DataTableChat
        isOpen={showChatSidebar}
        onCloseAction={() => setShowChatSidebar(false)}
        activeSheetName={activeSheet.name}
        activeSheetType={activeSheet.sheetType}
        activeSheetData={fullSheetData}
        activeSheetColumns={activeSheet.columns}
        activeSheetId={activeSheet.id}
        onAction={(actionOrActions: any) => {
          const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];

          let currentColumns = [...(Array.isArray(activeSheet.columns) ? activeSheet.columns : [])];
          let currentRows = [...state.rows];
          let columnsChanged = false;
          let rowsChanged = false;

          for (const action of actions) {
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

                // If columns change, we should probably reset rows or migrate them.
                // For "set_columns" (transform), usually implies a fresh start or specific structure.
                // Assuming migrate logic will happen in handleSaveColumns, but for local state
                // we'll keep current rows unless explicit add_row follows?
                // Actually, if set_columns is used, typically rows should be cleared or re-mapped.
                // But for now let's keep them and let add_row append.
                // To be safe, if set_columns is called, we might want to preserve IDs but migration logic is complex locally.
                // Let's rely on handleSaveColumns to do the heavy lifting for existing rows,
                // but for NEW rows added in this batch, we use the NEW columns.
              }
            }

            // --- Add Row ---
            if (action.type === 'add_row') {
              const rawData = action.data || {};
              const normalizedData: any = {};

              // Normalize keys
              Object.keys(rawData).forEach((key) => {
                const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
                normalizedData[normalizedKey] = rawData[key];
              });

              const newRow = {
                id: Date.now() + Math.random(), // Ensure unique IDs in batch
                isNew: true,
                ...normalizedData,
              } as any;

              // Ensure all columns exist
              currentColumns.forEach((col) => {
                const colId = col.id;
                if (newRow[colId] === undefined) {
                  newRow[colId] = '';
                }
              });

              currentRows.push(newRow);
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

            // --- Create Sheet ---
            if (action.type === 'create_sheet') {
              // Async creation - handle separately or fire and forget
              (async () => {
                const sheetName = action.data?.name || 'New AI Sheet';
                if (sheetName.toLowerCase() === activeSheet.name.toLowerCase()) {
                  return;
                }
                const columns = action.data?.columns || DEFAULT_COLUMNS;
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
                      columns: savedSheet.columns,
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
            handleSaveColumns(currentColumns);
          }

          if (rowsChanged) {
            state.setRows(currentRows);
            state.markAsChanged();

            // If we changed columns AND rows, we need to ensure the saved sheet includes these new rows
            // handleSaveColumns saves COLUMNS to DB.
            // But if we have new rows, we should probably save them too immediately if in auto-save mode?
            // Actually, state.markAsChanged() will trigger the auto-save interval.
            // But if handleSaveColumns triggers a reload/reset of rows via prop change...
            // UseTableState reset logic might wipe these rows if handleSaveColumns causes activeSheet to update.
            // CRITICAL: We need to update the parent 'sheets' state with these new rows so they persist through the reset!

            if (columnsChanged) {
              // Manually update the sheet in 'sheets' state to include the new rows
              // so that when activeSheet recomputes, it has the new rows, and useTableState init matches.
              setSheets(prev => prev.map((s) => {
                if (s.id === activeSheetId) {
                  return { ...s, data: currentRows, columns: currentColumns };
                }
                return s;
              }));
            }
          }
        }}
      />

      <TableHeader
        hasChanges={state.hasChanges}
        isPending={actions.isPending}
        error={state.error}
        success={state.success}
        onSave={actions.handleSave}
        onExport={handleExportToExcel}
        onImageUpload={handleImageUpload}
        onChatToggle={() => setShowChatSidebar(!showChatSidebar)}
        onSendEmail={() => setShowEmailModal(true)}
        onOpenTemplates={() => setShowTemplatesModal(true)}
      />

      {showTemplatesModal && (
        <TemplatesModal
          onClose={() => setShowTemplatesModal(false)}
          onSelectTemplate={async (templateId) => {
            setShowTemplatesModal(false);

            if (templateId === 'project-tracker') {
              const sheetName = 'Project Tracker';
              const columns = DEFAULT_COLUMNS.projectTracker;

              if (!columns) {
                // eslint-disable-next-line no-alert
                alert('Template configuration not found.');
                return;
              }

              try {
                // Save to database
                const response = await fetch('/api/custom-sheets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    sheetName,
                    sheetType: 'custom',
                    columns,
                    rows: [
                      {
                        taskName: 'Set up project repository',
                        assignee: 'Alex',
                        status: 'Done',
                        priority: 'High',
                        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      },
                      {
                        taskName: 'Design database schema',
                        assignee: 'Sarah',
                        status: 'In Progress',
                        priority: 'High',
                        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      },
                      {
                        taskName: 'Build API endpoints',
                        assignee: 'Mike',
                        status: 'To Do',
                        priority: 'Medium',
                        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      },
                      {
                        taskName: 'Write documentation',
                        assignee: 'Alex',
                        status: 'To Do',
                        priority: 'Low',
                        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      },
                    ],
                    metadata: {
                      source: 'template',
                      templateId,
                      createdAt: new Date().toISOString(),
                    },
                  }),
                });

                if (!response.ok) {
                  throw new Error('Failed to create template sheet');
                }

                const result = await response.json();
                const savedSheet = result.data;
                const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

                const newSheet: Sheet = {
                  id: sheetId,
                  name: savedSheet.sheetName,
                  data: [],
                  columns: savedSheet.columns,
                  sheetType: 'custom',
                  isCore: false,
                  pagination: DEFAULT_PAGINATION,
                };

                setSheets(prevSheets => [...prevSheets, newSheet]);
                setActiveSheetId(sheetId);

                // console.log('Project Tracker sheet created successfully!');
              } catch (error) {
                console.error('Failed to create template sheet:', error);
                // eslint-disable-next-line no-alert
                alert('Failed to create template sheet. Please try again.');
              }
            } else if (templateId === 'staff-rota') {
              const sheetName = 'Staff Rota';
              const columns = DEFAULT_COLUMNS.staffRota;

              if (!columns) {
                // eslint-disable-next-line no-alert
                alert('Template configuration not found.');
                return;
              }

              try {
                // Save to database
                const response = await fetch('/api/custom-sheets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    sheetName,
                    sheetType: 'custom',
                    columns,
                    rows: [
                      {
                        employeeName: 'Sarah Jenkins',
                        role: 'Manager',
                        monday: '09:00 - 17:00',
                        tuesday: '09:00 - 17:00',
                        wednesday: '09:00 - 17:00',
                        thursday: '09:00 - 17:00',
                        friday: '09:00 - 17:00',
                        saturday: 'OFF',
                        sunday: 'OFF',
                      },
                      {
                        employeeName: 'Mike Ross',
                        role: 'Chef',
                        monday: '10:00 - 22:00',
                        tuesday: '10:00 - 22:00',
                        wednesday: 'OFF',
                        thursday: 'OFF',
                        friday: '10:00 - 22:00',
                        saturday: '10:00 - 22:00',
                        sunday: '10:00 - 22:00',
                      },
                      {
                        employeeName: 'Emily Blunt',
                        role: 'Waitress',
                        monday: 'OFF',
                        tuesday: 'OFF',
                        wednesday: '12:00 - 20:00',
                        thursday: '12:00 - 20:00',
                        friday: '12:00 - 20:00',
                        saturday: '16:00 - 00:00',
                        sunday: '16:00 - 00:00',
                      },
                    ],
                    metadata: {
                      source: 'template',
                      templateId,
                      createdAt: new Date().toISOString(),
                    },
                  }),
                });

                if (!response.ok) {
                  throw new Error('Failed to create template sheet');
                }

                const result = await response.json();
                const savedSheet = result.data;
                const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

                const newSheet: Sheet = {
                  id: sheetId,
                  name: savedSheet.sheetName,
                  data: [],
                  columns: savedSheet.columns,
                  sheetType: 'custom',
                  isCore: false,
                  pagination: DEFAULT_PAGINATION,
                };

                setSheets(prevSheets => [...prevSheets, newSheet]);
                setActiveSheetId(sheetId);
              } catch (error) {
                console.error('Failed to create template sheet:', error);
                // eslint-disable-next-line no-alert
                alert('Failed to create template sheet. Please try again.');
              }
            } else if (templateId === 'payroll') {
              const sheetName = 'Payroll';
              const columns = DEFAULT_COLUMNS.payroll;

              if (!columns) {
                // eslint-disable-next-line no-alert
                alert('Template configuration not found.');
                return;
              }

              // COLLABORATION LOGIC: Find Staff Rota
              const rotaSheet = sheets.find(s => s.name === 'Staff Rota');
              const payrollRows: Record<string, any>[] = [];

              if (rotaSheet) {
                // Parse shifts and calculate pay
                rotaSheet.data.filter(row => !row.isDeleted).forEach((staffRow) => {
                  let totalHours = 0;
                  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

                  days.forEach((day) => {
                    const shift = String(staffRow[day] || '').toLowerCase(); // e.g. "09:00 - 17:00"
                    if (shift && shift.includes('-')) {
                      const [startStr, endStr] = shift.split('-').map(s => s.trim());
                      if (startStr && endStr) {
                        try {
                          // Simple parse "HH:MM"
                          const parseTime = (t: string) => {
                            const parts = t.split(':').map(Number);
                            const h = parts[0] ?? 0;
                            const m = parts[1] ?? 0;
                            return h + (m / 60);
                          };
                          const start = parseTime(startStr);
                          let end = parseTime(endStr);
                          // Handle crossing midnight (e.g. 16:00 - 00:00)
                          if (end < start) {
                            end += 24;
                          }

                          const duration = end - start;
                          if (duration > 0) {
                            totalHours += duration;
                          }
                        } catch {
                          console.warn('Failed to parse shift:', shift);
                        }
                      }
                    }
                  });

                  // Add to Payroll Rows
                  // Helper to find ID for column name "Employee Name" -> "employeeName"
                  // Actually, Rota uses "employeeName", Payroll uses "employeeName".
                  // We should dynamically find IDs if possible, but hardcoded keys based on DEFAULT_COLUMNS is acceptable for this specific template integration.
                  payrollRows.push({
                    employeeName: staffRow.employeeName || 'Unknown',
                    role: staffRow.role || 'Staff',
                    totalHours: Math.round(totalHours * 100) / 100,
                    hourlyRate: 15,
                    totalPay: Math.round(totalHours * 15 * 100) / 100,
                    status: 'Pending',
                  });
                });
              }

              // Fallback if no data or no Rota
              if (payrollRows.length === 0) {
                payrollRows.push({
                  employeeName: 'Example Staff',
                  role: 'Staff',
                  totalHours: 0,
                  hourlyRate: 15,
                  totalPay: 0,
                  status: 'Pending',
                });
                if (!rotaSheet) {
                  // eslint-disable-next-line no-alert
                  alert('Tip: Create a "Staff Rota" sheet first to automatically calculate pay!');
                }
              }

              try {
                // Save to database
                const response = await fetch('/api/custom-sheets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    sheetName,
                    sheetType: 'custom',
                    columns,
                    rows: payrollRows,
                    metadata: {
                      source: 'template',
                      templateId,
                      linkedSheet: rotaSheet ? rotaSheet.name : undefined,
                      createdAt: new Date().toISOString(),
                    },
                  }),
                });

                if (!response.ok) {
                  throw new Error('Failed to create template sheet');
                }

                const result = await response.json();
                const savedSheet = result.data;
                const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

                const newSheet: Sheet = {
                  id: sheetId,
                  name: savedSheet.sheetName,
                  data: [],
                  columns: savedSheet.columns,
                  sheetType: 'custom',
                  isCore: false,
                  pagination: DEFAULT_PAGINATION,
                };

                setSheets(prevSheets => [...prevSheets, newSheet]);
                setActiveSheetId(sheetId);
              } catch (error) {
                console.error('Failed to create template sheet:', error);
                // eslint-disable-next-line no-alert
                alert('Failed to create template sheet. Please try again.');
              }
            } else {
              // eslint-disable-next-line no-alert
              alert(`Selected template: ${templateId}. This template is not yet implemented.`);
            }
          }}
        />
      )}

      <div className="flex h-[calc(100vh-90px)] flex-col md:h-[calc(100vh-70px)]">
        {/* Sheet Tabs Container */}
        <div className="border-b border-zinc-800 bg-zinc-900">
          <div className="flex items-center gap-1 overflow-x-auto px-2 pt-1">
            {sheets.map(sheet => (
              <div
                key={sheet.id}
                className={`group flex items-center gap-2 border-b-2 px-3 py-2 text-sm transition-all outline-none ${
                  activeSheetId === sheet.id
                    ? 'border-blue-500 font-medium text-white'
                    : 'border-transparent text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 focus:border-zinc-500'
                }`}
                role="button"
                tabIndex={0}
                onClick={() => setActiveSheetId(sheet.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setActiveSheetId(sheet.id);
                  }
                }}
              >
                {editingSheetId === sheet.id
                  ? (
                      <input
                        ref={renameInputRef}
                        type="text"
                        value={editingSheetName}
                        onChange={e => setEditingSheetName(e.target.value)}
                        onBlur={() => handleRenameSheet(sheet.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleRenameSheet(sheet.id);
                          } else if (e.key === 'Escape') {
                            handleCancelRename();
                          }
                        }}
                        className="min-w-[100px] border-b border-blue-500 bg-zinc-950 text-sm focus:outline-none"
                        // eslint-disable-next-line jsx-a11y/no-autofocus
                        autoFocus
                      />
                    )
                  : (
                      <div
                        onDoubleClick={() => handleStartRenameSheet(sheet.id, sheet.name)}
                        className="flex items-center gap-2 select-none"
                        title={sheet.isCore ? 'Core sheet' : 'Double-click to rename'}
                      >
                        {sheet.isCore && (
                          <svg className="h-3 w-3 text-blue-500/70" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                        <span>{sheet.name}</span>
                      </div>
                    )}
                {sheets.length > 1 && !sheet.isCore && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSheet(sheet.id);
                    }}
                    className="rounded-sm p-0.5 text-zinc-500 opacity-0 transition-all group-hover:opacity-100 hover:text-red-400"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={handleAddSheet}
              className="flex items-center justify-center rounded-sm p-2 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-white"
              title="Add Sheet"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
        </div>

        {/* Pagination Controls */}
        <PaginationControls
          settings={paginationSettings}
          totalRows={activeSheet.data.length}
          visibleRows={paginatedData.length}
          onSettingsChange={handlePaginationSettingsChange}
          currentDate={paginationDate}
          onDateChange={handlePaginationDateChange}
          dateColumns={dateColumns}
        />

        {/* Spreadsheet Grid */}
        <div ref={tableContainerRef} className="flex-1 overflow-auto bg-zinc-950">
          <div className="min-h-full pb-32">
            <table className="w-full table-fixed border-collapse">
              <TableColumnHeaders
                columns={activeSheet.columns}
                onAddColumn={activeSheet.sheetType === 'custom' ? columnManagerModal.open : undefined}
              />
              <TableBody
                rows={state.rows}
                columns={activeSheet.columns}
                editingCell={state.editingCell}
                isPending={actions.isPending}
                onCellChange={actions.handleCellChange}
                onStartEditing={actions.startEditing}
                onStopEditing={actions.stopEditing}
                onDeleteRow={actions.handleDeleteRow}
                onAddRow={actions.handleAddRow}
              />
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
