/**
 * PaginationControls Component
 *
 * Flexible pagination with support for:
 * - Row-based (50, 100, 200 rows per page)
 * - Date-based (single days)
 * - Week-based (Monday-Sunday)
 * - Month-based (full months)
 */

import type { PaginationSettings } from '../utils/pagination';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type PaginationControlsProps = {
  settings: PaginationSettings;
  totalRows: number;
  onSettingsChange: (settings: PaginationSettings) => void;
};

export function PaginationControls({
  settings,
  totalRows,
  onSettingsChange,
}: PaginationControlsProps) {
  const { pageSize, currentPage } = settings;

  // Calculate total pages for row-based pagination
  const totalPages = Math.ceil(totalRows / pageSize);

  // Handle page size change
  const handlePageSizeChange = (newSize: number) => {
    onSettingsChange({
      ...settings,
      type: 'rows', // Enforce rows type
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

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border/50 bg-background/95 px-4 py-2 backdrop-blur-sm">
      {/* Page Size Selector */}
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
          {' '}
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
    </div>
  );
}
