'use client';

import type { ColumnDefinition, TableRow } from './datatable/types';
import type { PaginationSettings } from './datatable/utils/pagination';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { ColumnManagerModal } from '@/components/ColumnManagerModal';
import { DataTableChat } from '@/components/DataTableChat';
import { FlexibleImageUploadModal } from '@/components/FlexibleImageUploadModal';
import { WhatsAppGroupSelector } from '@/components/WhatsAppGroupSelector';
import { useModal } from '@/hooks/useModal';
import { migrateRowData } from '@/lib/sheets/columnManager';
import { TableBody, TableColumnHeaders, TableHeader } from './datatable/components';
import { PaginationControls } from './datatable/components/PaginationControls';
import { useTableActions, useTableState } from './datatable/hooks';
import { DEFAULT_PAGINATION, filterRowsByDateRange, getDateRange, paginateRows } from './datatable/utils/pagination';

export { type TableRow } from './datatable/types';

// Default column templates
const INVENTORY_COLUMNS: ColumnDefinition[] = [
  { id: 'itemName', name: 'Item Name', type: 'text', required: true, locked: true },
  { id: 'quantity', name: 'Quantity', type: 'number', required: true },
  { id: 'unit', name: 'Unit', type: 'text' },
  { id: 'status', name: 'Status', type: 'dropdown', options: ['Active', 'Inactive', 'Pending', 'Completed'] },
  { id: 'date', name: 'Date', type: 'date' },
  { id: 'categoryName', name: 'Category', type: 'text' },
];

const STAFF_ROTA_COLUMNS: ColumnDefinition[] = [
  { id: 'employeeName', name: 'Employee Name', type: 'text', required: true },
  { id: 'position', name: 'Position', type: 'text', required: true },
  { id: 'shiftDate', name: 'Shift Date', type: 'date', required: true },
  { id: 'startTime', name: 'Start Time', type: 'text', required: true },
  { id: 'endTime', name: 'End Time', type: 'text', required: true },
  { id: 'location', name: 'Location', type: 'text' },
  { id: 'status', name: 'Status', type: 'dropdown', options: ['Scheduled', 'Confirmed', 'Pending', 'Cancelled'] },
];

type Sheet = {
  id: number | string; // Allow both number (DB IDs) and string (core sheet IDs)
  name: string;
  data: TableRow[];
  columns: ColumnDefinition[];
  sheetType: 'inventory' | 'staffRota' | 'custom';
  weekStartDate?: string;
  isCore?: boolean; // Core sheets cannot be deleted
  pagination?: PaginationSettings; // Pagination settings for this sheet
};

type SpreadSheetProps = {
  staffRotaData: TableRow[];
};

export const SpreadSheet = ({ staffRotaData }: SpreadSheetProps) => {
  // Calculate initial week start date (Monday of current week)
  const getWeekStartDate = (date = new Date()) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    d.setDate(diff);
    return d.toISOString().split('T')[0] as string;
  };

  // Only Staff Rota is pre-loaded - users create custom sheets for everything else
  // Always start with default columns to avoid hydration mismatch
  const [sheets, setSheets] = useState<Sheet[]>(() => [
    {
      id: 'core-staffrota',
      name: 'Staff Rota',
      data: staffRotaData,
      columns: STAFF_ROTA_COLUMNS, // Start with defaults
      sheetType: 'staffRota',
      weekStartDate: getWeekStartDate(),
      isCore: true,
      pagination: { ...DEFAULT_PAGINATION, type: 'weeks', dateColumn: 'shiftDate' }, // Default to week view for staff rota
    },
  ]);

  // Load customized Staff Rota columns from localStorage after mount (client-side only)
  useEffect(() => {
    const loadCustomColumns = () => {
      try {
        const saved = localStorage.getItem('staffRota_columns');
        if (saved) {
          const customColumns = JSON.parse(saved);
          // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
          setSheets(prevSheets =>
            prevSheets.map(sheet =>
              sheet.id === 'core-staffrota'
                ? { ...sheet, columns: customColumns }
                : sheet,
            ),
          );
        }
      } catch (error) {
        console.error('Failed to load Staff Rota columns from localStorage:', error);
      }
    };

    loadCustomColumns();
  }, []);
  const [activeSheetId, setActiveSheetId] = useState<number | string>('core-staffrota');
  const [editingSheetId, setEditingSheetId] = useState<number | string | null>(null);
  const [editingSheetName, setEditingSheetName] = useState('');
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showImageUploadModal, setShowImageUploadModal] = useState(false);
  const [showChatSidebar, setShowChatSidebar] = useState(false);
  const [paginationDate, setPaginationDate] = useState<Date>(() => new Date()); // For date-based pagination
  const columnManagerModal = useModal();
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingSheetId !== null && renameInputRef.current) {
      renameInputRef.current.focus();
    }
  }, [editingSheetId]);

  // Load custom sheets from database on mount
  useEffect(() => {
    const loadCustomSheets = async () => {
      try {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 100);
          return timer;
        });

        const response = await fetch('/api/custom-sheets');
        if (!response.ok) {
          return;
        }

        const result = await response.json();
        if (!result.success || !result.data) {
          return;
        }

        const customSheetsData = result.data;
        if (customSheetsData.length === 0) {
          return;
        }

        const customSheets: Sheet[] = customSheetsData.map((dbSheet: any) => {
          const displayRows: TableRow[] = (dbSheet.rows || []).map((row: Record<string, any>, index: number) => ({
            id: -(Date.now() + index + Math.random() * 1000),
            isNew: false,
            isDeleted: false,
            ...row,
          }));

          // Ensure ID is a number (PostgreSQL returns numbers, but JSON parsing might convert to string)
          const sheetId = typeof dbSheet.id === 'string' ? Number.parseInt(dbSheet.id, 10) : dbSheet.id;

          return {
            id: sheetId,
            name: dbSheet.sheetName,
            data: displayRows,
            columns: dbSheet.columns || [],
            sheetType: 'custom',
            isCore: false,
            pagination: DEFAULT_PAGINATION, // Default pagination for custom sheets
          };
        });

        setSheets((prevSheets) => {
          const coreSheets = prevSheets.filter(s => s.isCore);
          return [...coreSheets, ...customSheets];
        });
      } catch (error) {
        console.error('Error loading custom sheets:', error);
      }
    };

    const timer = setTimeout(loadCustomSheets, 500);
    return () => clearTimeout(timer);
  }, []);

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

  const state = useTableState(paginatedData, activeSheetId);
  const actions = useTableActions({
    rows: state.rows,
    setRows: state.setRows,
    editingCell: state.editingCell,
    setEditingCell: state.setEditingCell,
    isItemNameLocked: state.isItemNameLocked,
    setIsItemNameLocked: state.setIsItemNameLocked,
    setHasChanges: state.setHasChanges,
    setError: state.setError,
    setSuccess: state.setSuccess,
    markAsChanged: state.markAsChanged,
    sheetType: activeSheet?.sheetType || 'custom',
    columns: activeSheet?.columns || [],
    sheetId: activeSheet?.id || 'temp', // Pass sheet ID for custom sheets
  });

  // Guard: If no active sheet exists, return loading state
  // Note: Must be after all hooks to follow Rules of Hooks
  if (!activeSheet) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  const handleAddSheet = async () => {
    // Generate a default name based on existing sheets
    const customSheetsCount = sheets.filter(s => s.sheetType === 'custom').length;
    const sheetName = `New Sheet ${customSheetsCount + 1}`;

    try {
      // Save to database
      const response = await fetch('/api/custom-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetName: sheetName.trim(),
          sheetType: 'custom',
          columns: INVENTORY_COLUMNS, // Start with default columns (can be customized later)
          rows: [], // Empty sheet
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
        data: [], // Empty rows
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

  const handleDeleteSheet = async (sheetId: number | string) => {
    const sheet = sheets.find(s => s.id === sheetId);

    // Only protect Staff Rota from deletion
    if (sheet?.sheetType === 'staffRota') {
      // eslint-disable-next-line no-alert
      alert('Staff Rota cannot be deleted. It\'s essential for staff management.');
      return;
    }

    if (sheets.length === 1) {
      return; // Cannot delete the last sheet
    }

    // const confirmed = confirm(`Are you sure you want to delete "${sheet?.name}"? This action cannot be undone.`);
    // if (!confirmed) {
    //   return;
    // }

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

  const handleRenameSheet = (sheetId: number | string) => {
    if (editingSheetName.trim()) {
      setSheets(prevSheets =>
        prevSheets.map(sheet =>
          sheet.id === sheetId ? { ...sheet, name: editingSheetName.trim() } : sheet,
        ),
      );
    }
    setEditingSheetId(null);
    setEditingSheetName('');
  };

  const handleCancelRename = () => {
    setEditingSheetId(null);
    setEditingSheetName('');
  };

  const handleSendToWhatsApp = () => {
    if (activeSheet.sheetType !== 'staffRota') {
      return;
    }
    setShowWhatsAppModal(true);
  };

  const handleWhatsAppSend = async () => {
    setShowWhatsAppModal(false);

    try {
      // Get current sheet's week date range
      const activeSheetData = sheets.find(s => s.id === activeSheetId);
      const weekStartDate = activeSheetData?.weekStartDate || getWeekStartDate();

      // Calculate week end date (6 days after start)
      const weekStart = new Date(weekStartDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const weekStartStr = weekStart.toISOString().split('T')[0] as string;
      const weekEndStr = weekEnd.toISOString().split('T')[0] as string;

      // Generate image URL (using existing generate-image endpoint)
      const imageUrl = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/api/staff-rota/generate-image`;

      // Call new WhatsApp group API endpoint
      const response = await fetch('/api/whatsapp/send/staff-rota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl,
          weekStart: weekStartStr,
          weekEnd: weekEndStr,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // eslint-disable-next-line no-alert
        alert(`Staff rota sent to WhatsApp group successfully! (${data.data?.groupName || 'WhatsApp Group'})`);
      } else {
        // Handle NO_GROUP_LINKED error specifically
        if (data.error === 'NO_GROUP_LINKED') {
          // eslint-disable-next-line no-alert
          alert('No WhatsApp group linked. Please link a group first in Settings.');
        } else {
          // eslint-disable-next-line no-alert
          alert(`Failed to send: ${data.error}`);
        }
      }
    } catch (error) {
      // eslint-disable-next-line no-alert
      alert('Error sending to WhatsApp. Please try again.');
      console.error('WhatsApp send error:', error);
    }
  };

  const handleImageUpload = () => {
    setShowImageUploadModal(true);
  };

  const handleImageUploadConfirm = async (extractedData: {
    columns: ColumnDefinition[];
    rows: Record<string, any>[];
    dataType?: string;
    confidence?: number;
    sheetName?: string;
  }) => {
    try {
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
    // Save Staff Rota columns to localStorage for persistence
    if (activeSheetId === 'core-staffrota') {
      try {
        localStorage.setItem('staffRota_columns', JSON.stringify(newColumns));
      } catch (error) {
        console.error('Failed to save Staff Rota columns:', error);
      }
    }

    // Update the sheet with new columns
    setSheets(prevSheets =>
      prevSheets.map((sheet) => {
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
      }),
    );

    // Mark as changed
    state.setHasChanges(true);

    // eslint-disable-next-line no-alert
    alert('Columns updated successfully! Don\'t forget to save your changes.');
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

  // Extract date columns from active sheet
  const dateColumns = activeSheet.columns
    .filter(col => col.type === 'date')
    .map(col => col.id);

  return (
    <div key={activeSheetId} className="flex h-full w-full flex-col bg-zinc-950 text-white">
      {showWhatsAppModal && (
        <WhatsAppGroupSelector
          onClose={() => setShowWhatsAppModal(false)}
          onSend={handleWhatsAppSend}
        />
      )}

      {showImageUploadModal && (
        <FlexibleImageUploadModal
          onClose={() => setShowImageUploadModal(false)}
          onConfirm={handleImageUploadConfirm}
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
        onClose={() => setShowChatSidebar(false)}
        activeSheetName={activeSheet.name}
        activeSheetType={activeSheet.sheetType}
        activeSheetData={state.rows}
        activeSheetColumns={activeSheet.columns}
        activeSheetId={activeSheet.id}
        onAction={() => {
          // Handle AI actions here
        }}
      />

      <TableHeader
        hasChanges={state.hasChanges}
        isItemNameLocked={state.isItemNameLocked}
        isPending={actions.isPending}
        error={state.error}
        success={state.success}
        onLockToggle={actions.handleLockToggle}
        onAddRow={actions.handleAddRow}
        onSave={actions.handleSave}
        onExport={handleExportToExcel}
        onSendWhatsApp={handleSendToWhatsApp}
        onImageUpload={handleImageUpload}
        onManageColumns={columnManagerModal.open}
        onChatToggle={() => setShowChatSidebar(!showChatSidebar)}
        isStaffRota={activeSheet.sheetType === 'staffRota'}
      />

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
        <div className="flex-1 overflow-auto bg-zinc-950">
          <div className="h-full">
            <table className="w-full table-fixed border-collapse">
              {/* Only show headers for non-custom sheets */}
              {activeSheet.sheetType !== 'custom' && (
                <TableColumnHeaders columns={activeSheet.columns} />
              )}
              <TableBody
                rows={state.rows}
                columns={activeSheet.columns}
                editingCell={state.editingCell}
                isItemNameLocked={state.isItemNameLocked}
                isPending={actions.isPending}
                onCellChange={actions.handleCellChange}
                onStartEditing={actions.startEditing}
                onStopEditing={actions.stopEditing}
                onDeleteRow={actions.handleDeleteRow}
              />
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
