/**
 * PaginationControls Component
 *
 * Flexible pagination with support for:
 * - Row-based (50, 100, 200 rows per page)
 * - Date-based (single days)
 * - Week-based (Monday-Sunday)
 * - Month-based (full months)
 */

import type { ColumnDefinition } from '../types';
import type { PaginationSettings } from '../utils/pagination';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateRange, getDateRange, navigateDate } from '../utils/pagination';

type PaginationControlsProps = {
  settings: PaginationSettings;
  totalRows: number;
  columns?: ColumnDefinition[];
  onSettingsChange: (settings: PaginationSettings) => void;
};

export function PaginationControls({
  settings,
  totalRows,
  columns = [],
  onSettingsChange,
}: PaginationControlsProps) {
  const { pageSize, currentPage, type, dateColumn, currentDate } = settings;

  // Calculate total pages for row-based pagination
  const totalPages = Math.ceil(totalRows / pageSize);

  // Handle page size change
  const handlePageSizeChange = (newSize: number) => {
    onSettingsChange({
      ...settings,
      type: 'rows',
      pageSize: newSize,
      currentPage: 1,
    });
  };

  // Handle page navigation
  const handlePageChange = (page: number) => {
    onSettingsChange({
      ...settings,
      currentPage: page,
    });
  };

  // Handle type change
  const handleTypeChange = (newType: string) => {
    // If switching to date mode, ensure we have a date column and current date
    if (['dates', 'weeks', 'months'].includes(newType)) {
      // Find first date column if none selected
      const firstDateCol = columns.find(c => c.type === 'date')?.id;

      onSettingsChange({
        ...settings,
        type: newType as any,
        dateColumn: dateColumn || firstDateCol,
        currentDate: currentDate || new Date().toISOString(),
      });
    } else {
      onSettingsChange({
        ...settings,
        type: 'rows',
      });
    }
  };

  // Handle date navigation
  const handleDateNavigate = (direction: 'prev' | 'next') => {
    if (!currentDate) {
      return;
    }

    const nextDate = navigateDate(new Date(currentDate), direction, type);
    onSettingsChange({
      ...settings,
      currentDate: nextDate.toISOString(),
    });
  };

  // Get current date range label
  const dateLabel = currentDate
    ? (() => {
        const { start, end } = getDateRange(new Date(currentDate), type);
        return formatDateRange(start, end, type);
      })()
    : 'Select Date';

  // Get available date columns
  const dateColumns = columns.filter(c => c.type === 'date');

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border/50 bg-background/95 px-4 py-2 backdrop-blur-sm">
      {/* Type Selector */}
      <div className="flex items-center gap-2 border-r border-border pr-3">
        <select
          value={type}
          onChange={e => handleTypeChange(e.target.value)}
          className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
        >
          <option value="rows">Row Pagination</option>
          {dateColumns.length > 0 && (
            <>
              <option value="dates">Daily</option>
              <option value="weeks">Weekly</option>
              <option value="months">Monthly</option>
            </>
          )}
        </select>
      </div>

      {type === 'rows'
        ? (
            <>
              {/* Row Pagination Controls */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={e => handlePageSizeChange(Number(e.target.value))}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
                </select>
              </div>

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

              <div className="ml-auto flex items-center gap-1">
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
          )
        : (
            <>
              {/* Date Pagination Controls */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Date Column:</span>
                <select
                  value={dateColumn || ''}
                  onChange={e => onSettingsChange({ ...settings, dateColumn: e.target.value })}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  {dateColumns.map(col => (
                    <option key={col.id} value={col.id}>{col.name}</option>
                  ))}
                </select>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => handleDateNavigate('prev')}
                  className="rounded-md border border-zinc-700 bg-zinc-800/50 p-1.5 text-zinc-300 transition-all hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="date"
                    value={currentDate ? currentDate.split('T')[0] : ''}
                    onChange={(e) => {
                      const date = e.target.value ? new Date(e.target.value) : new Date();
                      onSettingsChange({
                        ...settings,
                        currentDate: date.toISOString(),
                      });
                    }}
                    className="bg-transparent text-xs font-medium text-zinc-200 outline-none"
                  />
                  <span className="border-l border-zinc-600 pl-2 text-xs text-zinc-400">
                    {dateLabel}
                  </span>
                </div>

                <button
                  onClick={() => handleDateNavigate('next')}
                  className="rounded-md border border-zinc-700 bg-zinc-800/50 p-1.5 text-zinc-300 transition-all hover:bg-zinc-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
    </div>
  );
}
