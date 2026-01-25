'use client';

import type { ColumnDefinition, EditableRow, TableRow } from './datatable/types';
import type { PaginationSettings } from './datatable/utils/pagination';
import dynamic from 'next/dynamic';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FlexibleImageUploadModal } from '@/components/FlexibleImageUploadModal';
import { SendEmailModal } from '@/components/SendEmailModal';
import { TemplatesModal } from '@/components/TemplatesModal';
import { UnsavedChangesModal } from '@/components/UnsavedChangesModal';
import { WhatsAppModal } from '@/components/WhatsAppModal';
import { useModal } from '@/hooks/useModal';
import { createColumn, createEmptyRow, DEFAULT_COLUMNS, migrateRowData } from '@/lib/sheets/columnManager';
import { TableBody, TableColumnHeaders, TableHeader } from './datatable/components';
import { CellContextMenu } from './datatable/components/CellContextMenu'; // Import Context Menu
import { PaginationControls } from './datatable/components/PaginationControls';
import { useTableActions, useTableState } from './datatable/hooks';
import { DEFAULT_PAGINATION, paginateRows } from './datatable/utils/pagination';

export { type TableRow } from './datatable/types';

const EMPTY_ROWS: TableRow[] = [];
const EMPTY_COLUMNS: ColumnDefinition[] = [];

const ColumnManagerModal = dynamic(() => import('@/components/ColumnManagerModal').then(mod => mod.ColumnManagerModal));
const DataTableChat = dynamic(() => import('@/components/DataTableChat').then(mod => mod.DataTableChat));
const DeleteConfirmationModal = dynamic(() => import('@/components/DeleteConfirmationModal').then(mod => mod.DeleteConfirmationModal));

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
  // We utilize useEffect to restore order from localStorage to avoid Hydration Mismatch
  const [sheets, setSheets] = useState<Sheet[]>(initialSheets);

  // Initialize activeSheetId
  const [activeSheetId, setActiveSheetId] = useState<number | string>('');

  // Restore sheet order from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedOrder = localStorage.getItem('sheetOrder');
      if (savedOrder) {
        try {
          const orderIds = JSON.parse(savedOrder) as number[];

          // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
          setSheets((prevSheets) => {
            const sheetMap = new Map(prevSheets.map(s => [s.id, s]));
            const orderedSheets = orderIds
              .filter(id => sheetMap.has(id))
              .map(id => sheetMap.get(id)!);
            const remainingSheets = prevSheets.filter(s => !orderIds.includes(Number(s.id)));
            const newSheets = [...orderedSheets, ...remainingSheets];

            // Avoid update if order allows matches
            if (newSheets.length === prevSheets.length && newSheets.every((s, i) => s.id === prevSheets[i]?.id)) {
              return prevSheets;
            }
            return newSheets;
          });
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

  // Restore activeSheetId from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedActiveSheet = localStorage.getItem('activeSheetId');
      if (savedActiveSheet) {
        const savedId = Number(savedActiveSheet);
        // Only set if we haven't already set it (e.g. from props or default logic)
        // Actually, we should check if sheets contains it?
        // But sheets might be stale in this closure if we invoke solely on mount?
        // No, setActiveSheetId functional update isn't needed here, but we need to check existence or trust it.
        // We'll trust it for now and let the validation effect handle cleanup if it's invalid.
        // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
        setActiveSheetId(savedId);
      }
    }
  }, []);

  const [editingSheetId, setEditingSheetId] = useState<number | string | null>(null);
  const [editingSheetName, setEditingSheetName] = useState('');
  const [sheetToDelete, setSheetToDelete] = useState<Sheet | null>(null);
  const [draggedSheetId, setDraggedSheetId] = useState<number | string | null>(null);

  const [showImageUploadModal, setShowImageUploadModal] = useState(false);
  const [showChatSidebar, setShowChatSidebar] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showUnsavedChangesModal, setShowUnsavedChangesModal] = useState(false);
  const [pendingSheetId, setPendingSheetId] = useState<string | number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; rowId: string | number; columnId: string } | null>(null); // State for Context Menu

  const columnManagerModal = useModal();
  const renameInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const previousRowCountRef = useRef(0);

  // Persist activeSheetId to localStorage
  useEffect(() => {
    if (activeSheetId) {
      localStorage.setItem('activeSheetId', String(activeSheetId));
    }
  }, [activeSheetId]);

  // Validate activeSheetId on mount or when sheets change (e.g. deletion)
  useEffect(() => {
    if (sheets.length > 0) {
      const exists = sheets.some(s => s.id === activeSheetId);
      if (!exists) {
        // If current active ID doesn't exist, switch to the first sheet
        // Check local storage one last time to be safe? No, we trust state now.
        const firstSheetId = sheets[0]?.id;
        if (firstSheetId !== undefined && firstSheetId !== activeSheetId) {
          // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
          setActiveSheetId(firstSheetId);
        }
      }
    } else if (activeSheetId) {
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
      setActiveSheetId('');
    }
  }, [sheets, activeSheetId]);

  useEffect(() => {
    if (editingSheetId !== null && renameInputRef.current) {
      renameInputRef.current.focus();
    }
  }, [editingSheetId]);

  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];

  // Pagination settings (needed before early return for Rules of Hooks)
  const paginationSettings = activeSheet?.pagination || DEFAULT_PAGINATION;

  const handleSaveSuccess = (savedRows: EditableRow[]) => {
    setSheets(prevSheets =>
      prevSheets.map(sheet =>
        sheet.id === activeSheetId
          ? { ...sheet, data: savedRows }
          : sheet,
      ),
    );
  };

  // CRITICAL: Use FULL sheet data for state management to prevent data loss
  const state = useTableState(activeSheet?.data || EMPTY_ROWS, activeSheetId);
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
    columns: activeSheet?.columns || EMPTY_COLUMNS,
    sheetId: activeSheet?.sheetType === 'custom' ? activeSheet.id : undefined,
    onSave: handleSaveSuccess,
  });

  // Warn about unsaved changes on page refresh/close
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (state.hasChanges) {
        e.preventDefault();
        e.returnValue = ''; // Required for legacy browsers
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state.hasChanges]);

  // Apply pagination/filtering to state.rows for DISPLAY ONLY
  // This does NOT affect the data saved - state.rows contains ALL data
  const displayRows = useMemo(() => {
    if (!activeSheet || !state.rows) {
      return [];
    }

    let data = [...state.rows].filter(r => !r.isDeleted);

    // Apply row-based pagination
    data = paginateRows(data, paginationSettings.currentPage, paginationSettings.pageSize || 50);

    return data;
  }, [
    activeSheet,
    state.rows,
    paginationSettings.currentPage,
    paginationSettings.pageSize,
  ]);

  // Full sheet data for AI Chat (all data including current edits)
  const fullSheetData = state.rows;

  // Auto-scroll to bottom when rows are added
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (state.rows.length > previousRowCountRef.current) {
      if (tableContainerRef.current) {
        timeoutId = setTimeout(() => {
          if (tableContainerRef.current) {
            tableContainerRef.current.scrollTop = tableContainerRef.current.scrollHeight;
          }
        }, 0);
      }
    }
    previousRowCountRef.current = state.rows.length;
    return () => clearTimeout(timeoutId);
  }, [state.rows.length]);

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
      // Create 10 default columns (Column A - Column J)
      const initialColumns = Array.from({ length: 10 }).map((_, i) =>
        createColumn(`Column ${String.fromCharCode(65 + i)}`, 'text'),
      );

      // Create 50 empty rows
      const initialRows = Array.from({ length: 50 }).map((_, i) => ({
        id: Date.now() + i, // Temporary ID, DB might ignore or replace
        ...createEmptyRow(initialColumns),
        isNew: true,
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

  const handleExportToExcel = async () => {
    if (!activeSheet) {
      return;
    }

    const XLSX = await import('xlsx');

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

  const handleSaveColumns = (newColumns: ColumnDefinition[], rowsToPreserve?: any[]) => {
    if (!activeSheet) {
      return;
    }
    // Update the sheet with new columns
    setSheets(prevSheets => prevSheets.map((sheet) => {
      if (sheet.id === activeSheetId) {
        // Use rowsToPreserve if provided (from AI actions), otherwise migrate existing sheet.data
        const sourceRows = rowsToPreserve || sheet.data;

        // Migrate existing data to match new column structure
        const migratedData: TableRow[] = sourceRows.map((row) => {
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

    // For custom sheets, save columns AND rows if rowsToPreserve was provided
    if (activeSheet.sheetType === 'custom') {
      const savePayload: any = { columns: newColumns };

      // If we have rows to preserve, include them in the save
      if (rowsToPreserve) {
        // Clean rows for API (remove internal properties)
        const cleanedRows = rowsToPreserve
          .filter(r => !r.isDeleted)
          .map(({ id, isNew, isDeleted, ...rest }) => rest);
        savePayload.rows = cleanedRows;
      }

      fetch(`/api/custom-sheets/${activeSheet.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(savePayload),
      }).catch((err) => {
        console.error('Failed to save columns:', err);
      });
    }

    // Mark as changed (still useful for row syncing/UI state)
    state.setHasChanges(true);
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

  // Context Menu Handlers
  const handleCellContextMenu = (e: React.MouseEvent, rowId: string | number, columnId: string) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      rowId,
      columnId,
    });
  };

  const handleColorSelect = (color: string) => {
    if (!contextMenu) {
      return;
    }
    const { rowId, columnId } = contextMenu;

    // Update row data
    const updatedRows = state.rows.map((row) => {
      if (row.id === rowId) {
        const currentColors = row._cellColors || {};
        return {
          ...row,
          _cellColors: {
            ...currentColors,
            [columnId]: color,
          },
        };
      }
      return row;
    });

    state.setRows(updatedRows);
    state.setHasChanges(true);
    setContextMenu(null);
  };

  const handleCloseContextMenu = () => {
    setContextMenu(null);
  };

  const handleColorChange = (rowId: string | number, columnId: string, color: string) => {
    const updatedRows = state.rows.map((row) => {
      if (row.id === rowId) {
        const currentColors = row._cellColors || {};
        return {
          ...row,
          _cellColors: {
            ...currentColors,
            [columnId]: color,
          },
        };
      }
      return row;
    });

    // Update state directly since this doesn't affect data saving logic (it's metadata)
    // But we might want to save it eventually? For now, just UI state.
    state.setRows(updatedRows);
    state.setHasChanges(true);
  };

  const handleHeaderColorSelect = (color: string) => {
    if (state.editingCell) {
      const { rowId, column } = state.editingCell;
      handleColorChange(rowId, column, color);
    } else {
      toast.info('Please click a cell to edit it first, then select a color.');
    }
  };

  // Handle sheet reordering via drag-and-drop
  const handleReorderSheets = (draggedId: number | string, targetId: number | string) => {
    setSheets((prevSheets) => {
      const dragIndex = prevSheets.findIndex(s => s.id === draggedId);
      const targetIndex = prevSheets.findIndex(s => s.id === targetId);
      if (dragIndex === -1 || targetIndex === -1 || dragIndex === targetIndex) {
        return prevSheets;
      }
      const newSheets = [...prevSheets];
      const removed = newSheets.splice(dragIndex, 1)[0];
      if (!removed) {
        return prevSheets;
      }
      newSheets.splice(targetIndex, 0, removed);
      // Persist new order to localStorage
      localStorage.setItem('sheetOrder', JSON.stringify(newSheets.map(s => s.id)));
      return newSheets;
    });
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

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background text-foreground">
      <div key={activeSheetId} className="relative flex h-full w-full flex-col">

        {showUnsavedChangesModal && (
          <UnsavedChangesModal
            isOpen={showUnsavedChangesModal}
            onCloseAction={() => {
              setShowUnsavedChangesModal(false);
              setPendingSheetId(null);
            }}
            onConfirmAction={() => {
              if (pendingSheetId !== null) {
                setActiveSheetId(pendingSheetId);
              }
              setShowUnsavedChangesModal(false);
              setPendingSheetId(null);
            }}
          />
        )}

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

        {contextMenu && (
          <CellContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onSelectColor={handleColorSelect}
            onClose={handleCloseContextMenu}
          />
        )}

        {showWhatsAppModal && activeSheet && (
          <WhatsAppModal
            isOpen={showWhatsAppModal}
            onCloseAction={() => setShowWhatsAppModal(false)}
            sheetName={activeSheet.name}
            sheetData={state.rows}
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
            sheets={sheets}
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
              // --- Add Row ---
              if (action.type === 'add_row') {
                const rawData = action.data || {};
                const normalizedData: any = {};

                // Normalize keys and check for missing columns
                Object.keys(rawData).forEach((key) => {
                  const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
                  normalizedData[normalizedKey] = rawData[key];

                  // Check if column exists, if not create it
                  if (!currentColumns.some(c => c.id === normalizedKey)) {
                    currentColumns.push({
                      id: normalizedKey,
                      name: key.charAt(0).toUpperCase() + key.slice(1), // Capitalize first letter
                      type: 'text',
                    });
                    columnsChanged = true;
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
                  currentColumns = currentColumns.filter(c => c.id !== columnId);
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
              // Pass currentRows to preserve AI-modified data
              handleSaveColumns(currentColumns, currentRows);
            }

            if (rowsChanged) {
              state.setRows(currentRows);
              state.markAsChanged();

              // If columns also changed, handleSaveColumns already updated sheets state with new rows
              // If only rows changed, update sheets state to persist through any resets
              if (!columnsChanged) {
                setSheets(prev => prev.map((s) => {
                  if (s.id === activeSheetId) {
                    return { ...s, data: currentRows };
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
          onSendWhatsApp={() => setShowWhatsAppModal(true)}
          onOpenTemplates={() => setShowTemplatesModal(true)}
          onSelectColor={handleHeaderColorSelect}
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
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else if (templateId === 'staff-rota') {
                const sheetName = 'Staff Rota';
                const columns = DEFAULT_COLUMNS.staffRota;

                if (!columns) {
                  toast.error('Template configuration not found.');
                  return;
                }

                try {
                  // Create sample data (5 rows)
                  const sampleRows = [
                    { employeeName: 'John Doe', role: 'Manager', monday: '9-5', tuesday: '9-5', wednesday: '9-5', thursday: '9-5', friday: '9-5', saturday: 'Off', sunday: 'Off' },
                    { employeeName: 'Jane Smith', role: 'Chef', monday: 'Off', tuesday: '10-6', wednesday: '10-6', thursday: '10-6', friday: '10-6', saturday: '10-6', sunday: 'Off' },
                    { employeeName: 'Mike Jones', role: 'Server', monday: '4-11', tuesday: '4-11', wednesday: 'Off', thursday: '4-11', friday: '4-11', saturday: '4-11', sunday: 'Off' },
                    { employeeName: 'Sarah Wilson', role: 'Server', monday: 'Off', tuesday: 'Off', wednesday: '12-8', thursday: '12-8', friday: '12-8', saturday: '12-10', sunday: '12-8' },
                    { employeeName: 'David Brown', role: 'Bartender', monday: '6-Close', tuesday: '6-Close', wednesday: '6-Close', thursday: 'Off', friday: '6-Close', saturday: '6-Close', sunday: 'Off' },
                  ];

                  // Pad with empty rows to reach 50
                  const emptyRowCount = 50 - sampleRows.length;
                  const emptyRows = Array.from({ length: emptyRowCount }).map(() => createEmptyRow(columns));
                  const allRows = [...sampleRows, ...emptyRows];

                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'custom',
                      columns,
                      rows: allRows,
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
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else if (templateId === 'crm') {
                const sheetName = 'Simple CRM';
                const columns = DEFAULT_COLUMNS.crm;

                if (!columns) {
                  // eslint-disable-next-line no-alert
                  alert('Template configuration not found.');
                  return;
                }

                try {
                  const today = new Date().toISOString().split('T')[0];
                  const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                  const yesterday = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

                  const sampleRows = [
                    {
                      id: 1,
                      contactName: 'Sarah Johnson',
                      email: 'sarah.j@techcorp.com',
                      phone: '+44 7700 900123',
                      company: 'TechCorp Ltd',
                      dealValue: 15000,
                      status: 'Proposal',
                      lastContact: yesterday,
                      notes: 'Sent pricing proposal. Follow up in 2 days.',
                    },
                    {
                      id: 2,
                      contactName: 'Michael Chen',
                      email: 'mchen@innovate.io',
                      phone: '+44 7700 900456',
                      company: 'Innovate.io',
                      dealValue: 8500,
                      status: 'Qualified',
                      lastContact: today,
                      notes: 'Interested in premium plan. Demo scheduled.',
                    },
                    {
                      id: 3,
                      contactName: 'Emma Williams',
                      email: 'emma@startuphub.co',
                      phone: '+44 7700 900789',
                      company: 'StartupHub',
                      dealValue: 3000,
                      status: 'Lead',
                      lastContact: lastWeek,
                      notes: 'Downloaded whitepaper. Needs qualification call.',
                    },
                    {
                      id: 4,
                      contactName: 'James Brown',
                      email: 'james.b@enterprise.com',
                      phone: '+44 7700 900321',
                      company: 'Enterprise Solutions',
                      dealValue: 25000,
                      status: 'Won',
                      lastContact: yesterday,
                      notes: 'Signed 12-month contract!',
                    },
                    {
                      id: 5,
                      contactName: 'Lisa Anderson',
                      email: 'lisa@agency.net',
                      phone: '+44 7700 900654',
                      company: 'Creative Agency',
                      dealValue: 5000,
                      status: 'Contacted',
                      lastContact: today,
                      notes: 'Left voicemail. Awaiting callback.',
                    },
                  ];

                  // Pad with empty rows to reach 50
                  const emptyRowCount = 50 - sampleRows.length;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: sampleRows.length + index + 1,
                  }));
                  const allRows = [...sampleRows, ...emptyRows];

                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'custom',
                      columns,
                      rows: allRows,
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
                    data: savedSheet.rows || [],
                    columns: savedSheet.columns,
                    sheetType: 'custom',
                    isCore: false,
                    pagination: DEFAULT_PAGINATION,
                  };

                  setSheets(prevSheets => [...prevSheets, newSheet]);
                  setActiveSheetId(sheetId);
                } catch (error) {
                  console.error('Failed to create template sheet:', error);
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else if (templateId === 'staff-rota') {
                const sheetName = 'Staff Rota';
                const columns = DEFAULT_COLUMNS.staffRota;

                if (!columns) {
                  toast.error('Template configuration not found.');
                  return;
                }

                try {
                  const sampleRows = [
                    { id: 1, employeeName: 'John Doe', role: 'Manager', monday: '9-5', tuesday: '9-5', wednesday: '9-5', thursday: '9-5', friday: '9-5', saturday: 'Off', sunday: 'Off' },
                    { id: 2, employeeName: 'Jane Smith', role: 'Chef', monday: 'Off', tuesday: '10-6', wednesday: '10-6', thursday: '10-6', friday: '10-6', saturday: '10-6', sunday: 'Off' },
                    { id: 3, employeeName: 'Mike Jones', role: 'Server', monday: '4-11', tuesday: '4-11', wednesday: 'Off', thursday: '4-11', friday: '4-11', saturday: '4-11', sunday: 'Off' },
                    { id: 4, employeeName: 'Sarah Wilson', role: 'Server', monday: 'Off', tuesday: 'Off', wednesday: '12-8', thursday: '12-8', friday: '12-8', saturday: '12-10', sunday: '12-8' },
                    { id: 5, employeeName: 'David Brown', role: 'Bartender', monday: '6-Close', tuesday: '6-Close', wednesday: '6-Close', thursday: 'Off', friday: '6-Close', saturday: '6-Close', sunday: 'Off' },
                  ];

                  const emptyRowCount = 50 - sampleRows.length;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: sampleRows.length + index + 1,
                  }));
                  const allRows = [...sampleRows, ...emptyRows];

                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'custom',
                      columns,
                      rows: allRows,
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
                    data: savedSheet.rows || [],
                    columns: savedSheet.columns,
                    sheetType: 'custom',
                    isCore: false,
                    pagination: DEFAULT_PAGINATION,
                  };

                  setSheets(prevSheets => [...prevSheets, newSheet]);
                  setActiveSheetId(sheetId);
                } catch (error) {
                  console.error('Failed to create template sheet:', error);
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else if (templateId === 'payroll') {
                const sheetName = 'Payroll Calculator';
                const columns = DEFAULT_COLUMNS.payroll;

                if (!columns) {
                  toast.error('Template configuration not found.');
                  return;
                }

                try {
                  const sampleRows = [
                    { id: 1, employeeName: 'John Doe', role: 'Manager', totalHours: 40, hourlyRate: 25, totalPay: 1000, status: 'Processing' },
                    { id: 2, employeeName: 'Jane Smith', role: 'Chef', totalHours: 45, hourlyRate: 20, totalPay: 900, status: 'Pending' },
                    { id: 3, employeeName: 'Mike Jones', role: 'Server', totalHours: 35, hourlyRate: 12, totalPay: 420, status: 'Paid' },
                    { id: 4, employeeName: 'Sarah Wilson', role: 'Server', totalHours: 38, hourlyRate: 12, totalPay: 456, status: 'Pending' },
                    { id: 5, employeeName: 'David Brown', role: 'Bartender', totalHours: 30, hourlyRate: 15, totalPay: 450, status: 'Paid' },
                  ];

                  const emptyRowCount = 50 - sampleRows.length;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: sampleRows.length + index + 1,
                  }));
                  const allRows = [...sampleRows, ...emptyRows];

                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'custom',
                      columns,
                      rows: allRows,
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
                    data: savedSheet.rows || [],
                    columns: savedSheet.columns,
                    sheetType: 'custom',
                    isCore: false,
                    pagination: DEFAULT_PAGINATION,
                  };

                  setSheets(prevSheets => [...prevSheets, newSheet]);
                  setActiveSheetId(sheetId);
                } catch (error) {
                  console.error('Failed to create template sheet:', error);
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else {
                toast.info(`Selected template: ${templateId}. This template is not yet implemented.`);
              }
            }}
          />
        )}

        <div className="flex h-[calc(100vh-90px)] flex-col md:h-[calc(100vh-70px)]">
          {/* Sheet Tabs Container */}
          <div className="border-b border-border bg-muted/40">
            <div className="flex items-center gap-1 overflow-x-auto px-2 pt-1">
              {sheets.map(sheet => (
                <div
                  key={sheet.id}
                  draggable
                  onDragStart={() => setDraggedSheetId(sheet.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('bg-primary/20');
                  }}
                  onDragLeave={(e) => {
                    e.currentTarget.classList.remove('bg-primary/20');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('bg-primary/20');
                    if (draggedSheetId && draggedSheetId !== sheet.id) {
                      handleReorderSheets(draggedSheetId, sheet.id);
                    }
                    setDraggedSheetId(null);
                  }}
                  onDragEnd={() => setDraggedSheetId(null)}
                  className={`group flex cursor-move items-center gap-2 border-b-2 px-3 py-2 text-sm transition-all outline-none ${
                    activeSheetId === sheet.id
                      ? 'border-primary font-medium text-foreground'
                      : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground focus:border-ring'
                  } ${draggedSheetId === sheet.id ? 'opacity-50' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (state.hasChanges && activeSheetId !== sheet.id) {
                      setPendingSheetId(sheet.id);
                      setShowUnsavedChangesModal(true);
                      return;
                    }
                    setActiveSheetId(sheet.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      if (state.hasChanges && activeSheetId !== sheet.id) {
                        setPendingSheetId(sheet.id);
                        setShowUnsavedChangesModal(true);
                        return;
                      }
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
                          className="min-w-[100px] border-b border-primary bg-background text-sm focus:outline-none"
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
            totalRows={state.rows.filter(r => !r.isDeleted).length}

            onSettingsChange={handlePaginationSettingsChange}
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
                  rows={displayRows}
                  columns={activeSheet.columns}
                  editingCell={state.editingCell}
                  isPending={actions.isPending}
                  onCellChange={actions.handleCellChange}
                  onStartEditing={actions.startEditing}
                  onStopEditing={actions.stopEditing}
                  onDeleteRow={actions.handleDeleteRow}
                  onAddRow={actions.handleAddRow}
                  onCellContextMenu={handleCellContextMenu}
                  onColorChange={handleColorChange}
                  sheets={sheets}
                  allSheets={sheets}
                  currentSheetId={activeSheetId}
                />
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
