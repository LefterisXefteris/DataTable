'use client';

import type {
  DragEndEvent,
} from '@dnd-kit/core';
import type { ColumnDefinition, EditableRow, OptimizationSuggestion, Sheet, TableRow } from './datatable/types';

import type { PaginationSettings } from './datatable/utils/pagination';
import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToHorizontalAxis } from '@dnd-kit/modifiers';
import dynamic from 'next/dynamic';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FlexibleImageUploadModal } from '@/components/FlexibleImageUploadModal';
import { TemplatesModal } from '@/components/TemplatesModal';
import { UnsavedChangesModal } from '@/components/UnsavedChangesModal';
import { useModal } from '@/hooks/useModal';
import { createColumn, createEmptyRow, DEFAULT_COLUMNS, migrateRowData } from '@/lib/sheets/columnManager';
import { TableBody, TableColumnHeaders, TableHeader } from './datatable/components';
import { CellContextMenu } from './datatable/components/CellContextMenu'; // Import Context Menu

import { PaginationControls } from './datatable/components/PaginationControls';
import { useTableActions, useTableState } from './datatable/hooks';

import { useAiActionHandler } from './datatable/hooks/useAiActionHandler';
import { DEFAULT_PAGINATION, filterRowsByDateRange, getDateRange, paginateRows } from './datatable/utils/pagination';

export { type TableRow } from './datatable/types';

const EMPTY_ROWS: TableRow[] = [];
const EMPTY_COLUMNS: ColumnDefinition[] = [];

const ColumnManagerModal = dynamic(() => import('@/components/ColumnManagerModal').then(mod => mod.ColumnManagerModal));
const CalendarView = dynamic(() => import('@/components/CalendarView').then(mod => mod.CalendarView));
const DataTableChat = dynamic(() => import('@/components/DataTableChat').then(mod => mod.DataTableChat));
const DeleteConfirmationModal = dynamic(() => import('@/components/DeleteConfirmationModal').then(mod => mod.DeleteConfirmationModal));
const ConnectionsModal = dynamic(() => import('@/components/ConnectionsModal').then(mod => mod.ConnectionsModal));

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

  const [editingSheetId, setEditingSheetId] = useState<number | string | null>(null);
  const [editingSheetName, setEditingSheetName] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');
  const [sheetToDelete, setSheetToDelete] = useState<Sheet | null>(null);
  const [draggedSheetId, setDraggedSheetId] = useState<number | string | null>(null);

  const [showUnsavedChangesModal, setShowUnsavedChangesModal] = useState(false);
  const [pendingSheetId, setPendingSheetId] = useState<number | string | null>(null);

  const [showImageUploadModal, setShowImageUploadModal] = useState(false);

  const [showChatSidebar, setShowChatSidebar] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showConnectionsModal, setShowConnectionsModal] = useState(false);
  const [userIntegrations, setUserIntegrations] = useState<any[]>([]);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; rowId: string | number; columnId: string } | null>(null);

  const [isOptimizing, setIsOptimizing] = useState(false);

  // Fetch integrations when modal opens
  useEffect(() => {
    if (showConnectionsModal) {
      fetch('/api/integrations')
        .then(res => res.json())
        .then(data => setUserIntegrations(data))
        .catch(err => console.error('Failed to fetch integrations', err));
    }
  }, [showConnectionsModal]);

  // Sync viewMode with active sheet type
  useEffect(() => {
    const targetSheet = sheets.find(s => s.id === activeSheetId);
    if (targetSheet) {
      if (targetSheet.sheetType === 'calendar') {
        // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
        setViewMode('calendar');
      } else {
        // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
        setViewMode('table');
      }
    }
  }, [activeSheetId, sheets]);

  // Initialize Modal Hooks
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

  const handleSaveColumns = (newColumns: ColumnDefinition[], secondArg?: any[] | { rowsToPreserve?: any[]; silent?: boolean }) => {
    if (!activeSheet) {
      return;
    }

    // Handle backward compatibility (secondArg used to be rowsToPreserve array)
    const options = Array.isArray(secondArg)
      ? { rowsToPreserve: secondArg, silent: false }
      : (secondArg || {});

    setSheets(prevSheets => prevSheets.map((sheet) => {
      if (sheet.id === activeSheetId) {
        const sourceRows = options.rowsToPreserve || sheet.data;
        const migratedData: TableRow[] = sourceRows.map((row) => {
          const migratedRow = migrateRowData(row, newColumns);
          return {
            ...migratedRow,
            id: row.id,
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

    if (activeSheet.sheetType === 'custom') {
      const savePayload: any = { columns: newColumns };
      if (options.rowsToPreserve) {
        const cleanedRows = options.rowsToPreserve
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

    if (!options.silent) {
      state.setHasChanges(true);
    }
  };

  const handleColumnTypeChange = (columnId: string, newType: any) => {
    if (!activeSheet) {
      return;
    }
    const updatedColumns = activeSheet.columns.map(col =>
      col.id === columnId ? { ...col, type: newType } : col,
    );

    setSheets(prev => prev.map(s =>
      s.id === activeSheetId ? { ...s, columns: updatedColumns } : s,
    ));

    handleSaveColumns(updatedColumns);
    toast.success(`Column type auto-detected: ${newType}`);
  };

  const handleColumnNameChange = (columnId: string, newName: string) => {
    if (!activeSheet || !newName.trim()) {
      return;
    }

    const updatedColumns = activeSheet.columns.map(col =>
      col.id === columnId ? { ...col, name: newName.trim() } : col,
    );

    setSheets(prev => prev.map(s =>
      s.id === activeSheetId ? { ...s, columns: updatedColumns } : s,
    ));

    handleSaveColumns(updatedColumns);
    toast.success('Column renamed');
  };

  const handleColumnResize = (columnId: string, width: number) => {
    if (!activeSheet) {
      return;
    }

    const updatedColumns = activeSheet.columns.map(col =>
      col.id === columnId ? { ...col, width } : col,
    );

    setSheets(prev => prev.map(s =>
      s.id === activeSheetId ? { ...s, columns: updatedColumns } : s,
    ));

    handleSaveColumns(updatedColumns, { silent: true });
  };

  const handleColumnReorder = (activeId: string, overId: string) => {
    if (!activeSheet) {
      return;
    }

    const oldIndex = activeSheet.columns.findIndex(c => c.id === activeId);
    const newIndex = activeSheet.columns.findIndex(c => c.id === overId);

    if (oldIndex !== -1 && newIndex !== -1) {
      const newColumns = [...activeSheet.columns];
      const [movedColumn] = newColumns.splice(oldIndex, 1);
      if (movedColumn) {
        newColumns.splice(newIndex, 0, movedColumn);

        setSheets(prev => prev.map(s =>
          s.id === activeSheetId ? { ...s, columns: newColumns } : s,
        ));

        handleSaveColumns(newColumns, { silent: true });
      }
    }
  };

  const dndContextId = `dnd-context-${useId()}`;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      handleColumnReorder(active.id as string, over.id as string);
    }
  };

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
    pagination: paginationSettings,
    onColumnTypeChange: handleColumnTypeChange,
  });

  const handleOptimize = async () => {
    if (!activeSheet) {
      return;
    }

    setIsOptimizing(true);
    toast.promise(
      async () => {
        const response = await fetch('/api/ai/optimize-sheet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            columns: activeSheet.columns,
            rows: state.rows,
          }),
        });

        if (!response.ok) {
          throw new Error('Optimization failed');
        }

        const result = await response.json();
        return result.data as OptimizationSuggestion[];
      },
      {
        loading: 'Analyzing sheet with AI...',
        success: (suggestions: OptimizationSuggestion[]) => {
          setIsOptimizing(false);
          const suggestionCount = suggestions.length;

          if (suggestionCount === 0) {
            return 'Sheet looks great! No suggestions found.';
          }

          // AUTO-APPLY LOGIC
          // 1. Capture current state for Undo
          const previousColumns = [...activeSheet.columns];
          const previousRows = [...state.rows];

          // 2. Apply changes
          let newColumns = [...activeSheet.columns];
          const newRows = [...state.rows];
          let hasRowChanges = false;
          let hasColChanges = false;

          suggestions.forEach((suggestion) => {
            if (suggestion.action.type === 'CHANGE_COLUMN_TYPE') {
              const { columnId, newType } = suggestion.action;
              if (columnId && newType) {
                newColumns = newColumns.map(c => c.id === columnId ? { ...c, type: newType } : c);
                hasColChanges = true;
              }
            } else if (suggestion.action.type === 'UPDATE_CELL') {
              const { rowId, columnId, value } = suggestion.action;
              if (rowId && columnId) {
                const rowIndex = newRows.findIndex(r => r.id === rowId);
                if (rowIndex !== -1) {
                  const timestamp = Date.now();
                  const currentRow = newRows[rowIndex]!;
                  const currentTimestamps = currentRow._optimizationTimestamps || {};

                  newRows[rowIndex] = {
                    ...currentRow,
                    [columnId]: value,
                    isEditing: true,
                    _optimizationTimestamps: {
                      ...currentTimestamps,
                      [columnId]: timestamp,
                    },
                  } as any;
                  hasRowChanges = true;
                }
              }
            } else if (suggestion.action.type === 'DELETE_ROW') {
              const { rowId } = suggestion.action;
              if (rowId) {
                const rowIndex = newRows.findIndex(r => r.id === rowId);
                if (rowIndex !== -1) {
                  // Mark as deleted instead of fully removing so history/undo can work
                  newRows[rowIndex] = { ...newRows[rowIndex], isDeleted: true } as any;
                  hasRowChanges = true;
                }
              }
            }
          });

          // 3. Commit changes
          if (hasColChanges) {
            setSheets(prev => prev.map(s => s.id === activeSheetId ? { ...s, columns: newColumns } : s));
            handleSaveColumns(newColumns);
          }

          if (hasRowChanges) {
            state.setRows(newRows);
            state.setHasChanges(true);
          }

          // 4. Return success message with UNDO action
          return (
            <div className="flex w-full items-center justify-between gap-4">
              <span>
                Applied
                {suggestionCount}
                {' '}
                optimizations
              </span>
              <button
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-50 hover:bg-slate-800 dark:bg-slate-50 dark:text-slate-900 dark:hover:bg-slate-200"
                onClick={(e) => {
                  e.stopPropagation();
                  // UNDO LOGIC
                  if (hasColChanges) {
                    setSheets(prev => prev.map(s => s.id === activeSheetId ? { ...s, columns: previousColumns } : s));
                    handleSaveColumns(previousColumns);
                  }
                  if (hasRowChanges) {
                    state.setRows(previousRows);
                    state.setHasChanges(true); // Or false if we want to revert "modified" state too, but safer to leave as modified
                  }
                  toast.success('Optimizations undone');
                }}
              >
                Undo
              </button>
            </div>
          );
        },
        error: () => {
          setIsOptimizing(false);
          return 'Failed to analyze sheet';
        },
        // Sonner supports distinct duration/dismissible via options in third arg if needed, keeping defaults
      },
    );
  };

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
    if (paginationSettings.type === 'rows') {
      data = paginateRows(data, paginationSettings.currentPage, paginationSettings.pageSize || 50);
    } else if (['dates', 'weeks', 'months'].includes(paginationSettings.type) && paginationSettings.dateColumn && paginationSettings.currentDate) {
      // Apply date-based filtering
      const { start, end } = getDateRange(new Date(paginationSettings.currentDate), paginationSettings.type);
      data = filterRowsByDateRange(data, paginationSettings.dateColumn, start, end);
    }

    return data;
  }, [
    activeSheet,
    state.rows,
    paginationSettings.currentPage,
    paginationSettings.pageSize,
    paginationSettings.type,
    paginationSettings.dateColumn,
    paginationSettings.currentDate,
  ]);

  // Full sheet data for AI Chat (all data including current edits)
  const fullSheetData = state.rows;

  // Auto-scroll to bottom only when a new row is explicitly added
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    // We only want to scroll if the row count increased AND it was likely a user action
    // But checking "user action" is hard asynchronously.
    // Instead, we can check if the last row is "new" (which happens on add)
    // OR we can trust the previous logic but ensure it doesn't fire on initial load.

    // Better approach: Check if we are "initialized"
    if (previousRowCountRef.current === 0 && state.rows.length > 0) {
      // This is likely initial load - DO NOT SCROLL
      previousRowCountRef.current = state.rows.length;
      return undefined;
    }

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
      toast.error('Failed to create sheet. Please try again.');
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

        if (!response.ok && response.status !== 404) {
          throw new Error('Failed to delete from database');
        }
      } catch (error) {
        console.error('Error deleting custom sheet:', error);
        toast.error('Failed to delete sheet from database');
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
      toast.warning('Core sheets (Inventory, Staff Rota, Bookings) cannot be renamed as they are essential for hospitality operations.');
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
          toast.error('Failed to save sheet name to database');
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

  const handleImageUploadConfirm = async (
    extractedDataInput: {
      columns: ColumnDefinition[];
      rows: Record<string, any>[];
      dataType?: string;
      confidence?: number;
      sheetName?: string;
    } | {
      columns: ColumnDefinition[];
      rows: Record<string, any>[];
      dataType?: string;
      confidence?: number;
      sheetName?: string;
    }[],
    mode: 'create' | 'merge' = 'create',
  ) => {
    try {
      // Normalize to array
      const dataArray = Array.isArray(extractedDataInput) ? extractedDataInput : [extractedDataInput];

      if (mode === 'merge' && activeSheet) {
        // MERGE LOGIC (Merge ALL extracted datasets into current sheet)
        const existingColumns = activeSheet.columns;
        const rowsToUpdate: Record<string, any>[] = [...state.rows];
        let hasChanges = false;

        // Process each dataset
        dataArray.forEach((dataset) => {
          const newRows = dataset.rows;

          // 1. Map new columns to existing columns by Name
          const columnMap = new Map<string, string>(); // newColId -> existingColId

          dataset.columns.forEach((newCol) => {
            const match = existingColumns.find(
              ec => ec.name.toLowerCase() === newCol.name.toLowerCase()
                || (ec.id === 'item' && newCol.name.toLowerCase().includes('item'))
                || (ec.id === 'quantity' && newCol.name.toLowerCase().includes('qty')),
            );
            if (match) {
              columnMap.set(newCol.id, match.id);
            }
          });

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
              const newId = Date.now() + Math.random();
              rowsToUpdate.push({
                id: newId,
                ...mappedRow,
                isNew: true,
              } as any);
            }
          });
          hasChanges = true;
        });

        if (hasChanges) {
          // Apply updates locally
          state.setRows(rowsToUpdate as any);
          state.setHasChanges(true);
          toast.success(`Merged ${dataArray.length} dataset(s) into current sheet.`);
        }
        return;
      }

      // EXISTING CREATE LOGIC (Create NEW sheets for EACH dataset)
      const createdSheets: Sheet[] = [];

      for (const extractedData of dataArray) {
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
          throw new Error(`Failed to save sheet: ${sheetName}`);
        }

        const result = await response.json();
        const savedSheet = result.data;

        // Ensure ID is a number
        const sheetId = typeof savedSheet.id === 'string' ? Number.parseInt(savedSheet.id, 10) : savedSheet.id;

        // Create new custom sheet in UI
        const displayRows: TableRow[] = savedSheet.rows.map((row: Record<string, any>, index: number) => ({
          id: -(Date.now() + index + Math.random()), // unique temp ID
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
        createdSheets.push(newSheet);
      }

      if (createdSheets.length > 0) {
        setSheets(prevSheets => [...prevSheets, ...createdSheets]);
        // Switch to the first created sheet
        setActiveSheetId(createdSheets[0]!.id);
        setShowImageUploadModal(false);

        toast.success(`Created ${createdSheets.length} new sheet(s)!`, {
          description: 'Successfully imported data from images.',
        });
      }
    } catch (error) {
      console.error('Error creating custom sheet:', error);
      toast.error('Failed to create custom sheet');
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

  const { handleAction } = useAiActionHandler({
    activeSheet,
    sheets,
    setSheets,
    setActiveSheetId,
    tableState: state,
    handleSaveColumns,
  });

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
            onCloseAction={() => setShowImageUploadModal(false)}
            onConfirmAction={handleImageUploadConfirm}
            activeSheetName={activeSheet?.sheetType === 'custom' ? activeSheet.name : undefined}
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
          onAction={handleAction}
        />

        <TableHeader
          hasChanges={state.hasChanges}
          isPending={actions.isPending}
          error={state.error}
          success={state.success}
          onSave={actions.handleSave}
          onExport={handleExportToExcel}
          onImageUpload={activeSheet?.sheetType === 'custom' ? () => setShowImageUploadModal(true) : undefined}
          onChatToggle={() => setShowChatSidebar(!showChatSidebar)}
          onOpenTemplates={() => setShowTemplatesModal(true)}
          onOpenConnections={() => setShowConnectionsModal(true)}
          onOptimize={handleOptimize}
          isOptimizing={isOptimizing}
          viewMode={activeSheet?.sheetType === 'calendar' ? viewMode : undefined}
        />

        {showConnectionsModal && (
          <ConnectionsModal
            isOpen={showConnectionsModal}
            onCloseAction={() => setShowConnectionsModal(false)}
            userIntegrations={userIntegrations}
          />
        )}

        {showTemplatesModal && (
          <TemplatesModal
            onCloseAction={() => setShowTemplatesModal(false)}
            onSelectTemplateAction={async (templateId: string) => {
              setShowTemplatesModal(false);

              if (templateId === 'smb-finance') {
                const sheetName = 'Financial Overview';
                const columns = DEFAULT_COLUMNS.smbFinance;

                if (!columns) {
                  toast.error('Template configuration not found.');
                  return;
                }

                // Generate 12 months of data with formulas
                const rows = [];
                const months = [
                  'January',
                  'February',
                  'March',
                  'April',
                  'May',
                  'June',
                  'July',
                  'August',
                  'September',
                  'October',
                  'November',
                  'December',
                ];

                for (let i = 0; i < 12; i++) {
                  const rowNum = i + 1; // 1-based index for A1 notation
                  // Columns: A=Month, B=Revenue, C=Expenses, D=Profit, E=Margin, F=VAT
                  rows.push({
                    month: months[i],
                    revenue: 0,
                    expenses: 0,
                    profit: 0,
                    margin: 0,
                    vat20: 0,
                    _formulas: {
                      profit: `=B${rowNum}-C${rowNum}`,
                      margin: `=D${rowNum}/B${rowNum}`,
                      vat20: `=B${rowNum}*0.2`,
                    },
                  });
                }

                try {
                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'custom',
                      columns,
                      rows,
                    }),
                  });

                  if (!response.ok) {
                    throw new Error('Failed to create sheet');
                  }

                  const newSheet = await response.json();
                  setSheets(prev => [newSheet, ...prev]);
                  setActiveSheetId(newSheet.id);
                  toast.success('Finance template created');
                } catch (error) {
                  console.error('Failed to create template:', error);
                  toast.error('Failed to create template');
                }
                return;
              }

              if (templateId === 'project-tracker') {
                const sheetName = 'Project Tracker';
                const columns = DEFAULT_COLUMNS.projectTracker;

                if (!columns) {
                  toast.error('Template configuration not found.');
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
                  toast.error('Failed to create template sheet. Please try again.');
                }
              } else if (templateId === 'payroll') {
                const sheetName = 'Payroll';
                const columns = DEFAULT_COLUMNS.payroll;

                if (!columns) {
                  toast.error('Template configuration not found.');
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
                    toast.info('Tip: Create a "Staff Rota" sheet first to automatically calculate pay!');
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
                  // Create empty rows (50 rows)
                  const emptyRowCount = 50;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: index + 1,
                  }));
                  const allRows = emptyRows;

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
                  toast.error('Template configuration not found.');
                  return;
                }

                try {
                  // Create empty rows (50 rows)
                  const emptyRowCount = 50;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: index + 1,
                  }));
                  const allRows = emptyRows;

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
              } else if (templateId === 'calendar') {
                const sheetName = 'Meetings Calendar';
                const columns = DEFAULT_COLUMNS.calendar;

                if (!columns) {
                  toast.error('Template configuration not found.');
                  return;
                }

                try {
                  // Create empty rows
                  const emptyRowCount = 50;
                  const emptyRows = Array.from({ length: emptyRowCount }).map((_, index) => ({
                    ...createEmptyRow(columns),
                    id: index + 1,
                  }));

                  // Add a sample event
                  emptyRows[0] = {
                    ...emptyRows[0],
                    eventTitle: 'Team Meeting',
                    startDate: new Date().toISOString().split('T')[0],
                    endDate: new Date().toISOString().split('T')[0],
                    category: 'Meeting',
                    description: 'Weekly sync',
                  } as any;

                  const response = await fetch('/api/custom-sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      sheetName,
                      sheetType: 'calendar', // Explicitly set type to calendar
                      columns,
                      rows: emptyRows, // Use empty rows with one sample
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
                    sheetType: 'calendar', // Ensure local type is calendar
                    isCore: false,
                    pagination: DEFAULT_PAGINATION,
                  };

                  setSheets(prevSheets => [...prevSheets, newSheet]);
                  setActiveSheetId(sheetId);
                  setViewMode('calendar'); // Switch to calendar view immediately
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
                  const sampleRows: any[] = [];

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
                  const sampleRows: any[] = [];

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

        <div className="flex h-[calc(100dvh-90px)] flex-col md:h-[calc(100dvh-70px)]">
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
            columns={activeSheet.columns}
            onSettingsChange={handlePaginationSettingsChange}
          />

          {/* Spreadsheet Grid */}
          <div ref={tableContainerRef} className="flex-1 overflow-auto bg-zinc-950">
            {viewMode === 'calendar'
              ? (
                  <CalendarView
                    rows={state.rows}
                    columns={activeSheet.columns}
                    onSelectEvent={() => {
                      // Optional: handle event click (e.g. open row details)
                    }}
                  />
                )
              : (
                  <div className="min-h-full pb-32">
                    <DndContext
                      id={dndContextId}
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd}
                      modifiers={[restrictToHorizontalAxis]}
                    >
                      <table className="w-full table-fixed border-collapse">
                        <TableColumnHeaders
                          columns={activeSheet.columns}
                          onAddColumn={activeSheet.sheetType === 'custom' ? columnManagerModal.open : undefined}
                          onColumnTypeChange={activeSheet.sheetType === 'custom' ? handleColumnTypeChange : undefined}
                          onColumnNameChange={activeSheet.sheetType === 'custom' ? handleColumnNameChange : undefined}
                          onColumnResize={handleColumnResize}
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
                        <tfoot className="sticky bottom-0 z-10 bg-muted/90 font-medium shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] backdrop-blur-sm">
                          <tr>
                            {activeSheet.columns.map((col, index) => {
                              // Calculate integer/float sum for numeric columns
                              let sum = 0;
                              // Check if column is numeric type or has numeric-sounding ID
                              const isNumberCol = col.type === 'number'
                                || col.id.toLowerCase().includes('price')
                                || col.id.toLowerCase().includes('cost')
                                || col.id.toLowerCase().includes('stock')
                                || col.id.toLowerCase().includes('qty')
                                || col.id.toLowerCase().includes('total');

                              if (isNumberCol) {
                                sum = displayRows.reduce((acc, row) => {
                                  // Handle potentially formulated strings or currency strings
                                  const rawVal = String(row[col.id] || '0').replace(/[^0-9.-]+/g, '');
                                  const val = Number.parseFloat(rawVal);
                                  return acc + (Number.isNaN(val) ? 0 : val);
                                }, 0);
                              }

                              const isCurrency = col.id.toLowerCase().includes('price') || col.id.toLowerCase().includes('cost') || col.id.toLowerCase().includes('total');

                              return (
                                <td key={col.id} className="border-t border-border px-6 py-3 text-left text-[13px]">
                                  {index === 0 && <span className="mr-2 text-muted-foreground">Total</span>}
                                  {isNumberCol && sum !== 0
                                    ? (
                                        <span className="font-mono">
                                          {new Intl.NumberFormat('en-US', {
                                            style: isCurrency ? 'currency' : 'decimal',
                                            currency: 'USD',
                                            maximumFractionDigits: 2,
                                          }).format(sum)}
                                        </span>
                                      )
                                    : null}
                                </td>
                              );
                            })}
                          </tr>
                        </tfoot>
                      </table>
                    </DndContext>
                  </div>
                )}
          </div>
        </div>
      </div>
    </div>
  );
};
