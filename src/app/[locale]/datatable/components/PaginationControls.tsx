/**
 * PaginationControls Component
 *
 * Flexible pagination with support for:
 * - Row-based (50, 100, 200 rows per page)
 * - Date-based (single days)
 * - Week-based (Monday-Sunday)
 * - Month-based (full months)
 */

import type { PaginationSettings, PaginationType } from '../utils/pagination';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateRange, getDateRange, navigateDate } from '../utils/pagination';

type PaginationControlsProps = {
  settings: PaginationSettings;
  totalRows: number;
  visibleRows: number;
  onSettingsChange: (settings: PaginationSettings) => void;
  currentDate?: Date; // For date-based pagination
  onDateChange?: (date: Date) => void;
  dateColumns?: string[]; // Available date columns in the sheet
};

export function PaginationControls({
  settings,
  totalRows,
  visibleRows,
  onSettingsChange,
  currentDate = new Date(),
  onDateChange,
  dateColumns = [],
}: PaginationControlsProps) {
  const { type, pageSize, currentPage, dateColumn } = settings;

  // Calculate total pages for row-based pagination
  const totalPages = type === 'rows' ? Math.ceil(totalRows / pageSize) : 0;

  // Handle pagination type change
  const handleTypeChange = (newType: PaginationType) => {
    onSettingsChange({
      ...settings,
      type: newType,
      currentPage: 1, // Reset to first page
      dateColumn: newType !== 'rows' && !dateColumn && dateColumns.length > 0 ? dateColumns[0] : dateColumn,
    });
  };

  // Handle page size change
  const handlePageSizeChange = (newSize: number) => {
    onSettingsChange({
      ...settings,
      pageSize: newSize,
      currentPage: 1, // Reset to first page
    });
  };

  // Handle page navigation
  const handlePageChange = (page: number) => {
    onSettingsChange({
      ...settings,
      currentPage: page,
    });
  };

  // Handle date navigation
  const handleDateNavigate = (direction: 'prev' | 'next') => {
    if (!onDateChange) {
      return;
    }
    const newDate = navigateDate(currentDate, direction, type);
    onDateChange(newDate);
  };

  // Handle date column change
  const handleDateColumnChange = (column: string) => {
    onSettingsChange({
      ...settings,
      dateColumn: column,
    });
  };

  // Get date range for display
  const dateRange = type !== 'rows' && type !== 'none' ? getDateRange(currentDate, type) : null;

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border/50 bg-background/95 px-4 py-2 backdrop-blur-sm">
      {/* Pagination Type Selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">View:</span>
        <select
          value={type}
          onChange={e => handleTypeChange(e.target.value as PaginationType)}
          className="rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground focus:border-ring focus:ring-1 focus:ring-ring focus:outline-none"
        >
          <option value="rows">Rows</option>
          <option value="dates">By Date</option>
          <option value="weeks">By Week</option>
          <option value="months">By Month</option>
          <option value="none">All (No Pagination)</option>
        </select>
      </div>

      {/* Row-based Pagination */}
      {type === 'rows' && (
        <>
          {/* Page Size Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rows per page:</span>
            <select
              value={pageSize}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
              className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>

          {/* Page Info */}
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>
              Showing
              {' '}
              {Math.min((currentPage - 1) * pageSize + 1, totalRows)}
              -
              {Math.min(currentPage * pageSize, totalRows)}
              {' '}
              of
              {totalRows}
            </span>
          </div>

          {/* Page Navigation */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-md border border-border bg-muted/20 p-1.5 text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-30"
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="px-2 text-xs text-muted-foreground">
              Page
              {' '}
              {currentPage}
              {' '}
              of
              {' '}
              {totalPages}
            </span>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="rounded-md border border-zinc-700 bg-zinc-800/50 p-1.5 text-zinc-300 transition-all hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-30"
              title="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      {/* Date-based Pagination */}
      {type !== 'rows' && type !== 'none' && (
        <>
          {/* Date Column Selector (if multiple date columns) */}
          {dateColumns.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Date field:</span>
              <select
                value={dateColumn || dateColumns[0]}
                onChange={e => handleDateColumnChange(e.target.value)}
                className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                {dateColumns.map(col => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date Navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDateNavigate('prev')}
              className="rounded-md border border-zinc-700 bg-zinc-800/50 p-1.5 text-zinc-300 transition-all hover:bg-zinc-800"
              title={`Previous ${type === 'dates' ? 'day' : type === 'weeks' ? 'week' : 'month'}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-1.5">
              <Calendar className="h-4 w-4 text-zinc-400" />
              <span className="text-xs font-medium text-zinc-200">
                {dateRange ? formatDateRange(dateRange.start, dateRange.end, type) : 'Select date'}
              </span>
            </div>

            <button
              onClick={() => handleDateNavigate('next')}
              className="rounded-md border border-zinc-700 bg-zinc-800/50 p-1.5 text-zinc-300 transition-all hover:bg-zinc-800"
              title={`Next ${type === 'dates' ? 'day' : type === 'weeks' ? 'week' : 'month'}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => onDateChange && onDateChange(new Date())}
              className="ml-2 rounded-md border border-border bg-muted/20 px-2 py-1 text-xs text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground"
              title="Go to today"
            >
              Today
            </button>
          </div>

          {/* Showing X rows */}
          <div className="text-xs text-zinc-400">
            Showing
            {' '}
            {visibleRows}
            {' '}
            of
            {' '}
            {totalRows}
            {' '}
            rows
          </div>
        </>
      )}

      {/* No Pagination (showing all) */}
      {type === 'none' && (
        <div className="text-xs text-muted-foreground">
          Showing all
          {' '}
          {totalRows}
          {' '}
          rows
        </div>
      )}
    </div>
  );
}
