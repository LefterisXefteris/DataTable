/**
 * Pagination Utilities
 *
 * Handles different pagination modes: rows, dates, weeks, months
 */

export type PaginationType = 'rows' | 'dates' | 'weeks' | 'months' | 'none';

export type PaginationSettings = {
  type: PaginationType;
  pageSize: number; // For 'rows' type
  currentPage: number;
  currentDate?: string; // ISO date string for date-based pagination
  dateColumn?: string; // Which column contains dates (for date-based pagination)
};

export const DEFAULT_PAGINATION: PaginationSettings = {
  type: 'rows',
  pageSize: 50,
  currentPage: 1,
};

/**
 * Get date range for a given date and pagination type
 */
export function getDateRange(date: Date, type: PaginationType): { start: Date; end: Date } {
  const start = new Date(date);
  const end = new Date(date);

  switch (type) {
    case 'dates':
      // Single day
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;

    case 'weeks': {
      // Week (Monday to Sunday)
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      break;
    }

    case 'months':
      // Month
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(start.getMonth() + 1);
      end.setDate(0); // Last day of month
      end.setHours(23, 59, 59, 999);
      break;

    default:
      break;
  }

  return { start, end };
}

/**
 * Format date range for display
 */
export function formatDateRange(start: Date, end: Date, type: PaginationType): string {
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };

  switch (type) {
    case 'dates':
      return start.toLocaleDateString('en-US', options);

    case 'weeks': {
      const weekOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
      return `${start.toLocaleDateString('en-US', weekOptions)} - ${end.toLocaleDateString('en-US', weekOptions)}`;
    }

    case 'months':
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    default:
      return '';
  }
}

/**
 * Navigate to next/previous period
 */
export function navigateDate(currentDate: Date, direction: 'prev' | 'next', type: PaginationType): Date {
  const newDate = new Date(currentDate);

  switch (type) {
    case 'dates':
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
      break;

    case 'weeks':
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
      break;

    case 'months':
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
      break;

    default:
      break;
  }

  return newDate;
}

/**
 * Filter rows based on date range
 */
export function filterRowsByDateRange<T extends Record<string, any>>(
  rows: T[],
  dateColumn: string,
  start: Date,
  end: Date,
): T[] {
  return rows.filter((row) => {
    const dateValue = row[dateColumn];
    if (!dateValue) {
      return false;
    }

    const rowDate = new Date(dateValue);
    return rowDate >= start && rowDate <= end;
  });
}

/**
 * Paginate rows based on page number and size
 */
export function paginateRows<T>(rows: T[], currentPage: number, pageSize: number): T[] {
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  return rows.slice(startIndex, endIndex);
}

/**
 * Calculate total pages
 */
export function getTotalPages(totalRows: number, pageSize: number): number {
  return Math.ceil(totalRows / pageSize);
}
