/**
 * Date Helper Utilities
 *
 * Provides consistent date formatting and manipulation functions.
 * All date utilities are centralized here.
 */

/**
 * Converts a Date object to YYYY-MM-DD string format
 *
 * This is the standard format used in the database and date inputs.
 *
 * @param date - Date to convert
 * @returns Date string in YYYY-MM-DD format
 *
 * @example
 * ```ts
 * toDateString(new Date('2024-01-15'));
 * // Returns: '2024-01-15'
 * ```
 */
export function toDateString(date: Date): string {
  return date.toISOString().split('T')[0] as string;
}

/**
 * Converts a YYYY-MM-DD string to a Date object
 *
 * @param dateString - Date string in YYYY-MM-DD format
 * @returns Date object
 *
 * @example
 * ```ts
 * fromDateString('2024-01-15');
 * // Returns: Date object for January 15, 2024
 * ```
 */
export function fromDateString(dateString: string): Date {
  return new Date(dateString);
}

/**
 * Formats a date for display to users
 *
 * @param date - Date to format
 * @param locale - Locale for formatting (default: 'en-US')
 * @returns Formatted date string
 *
 * @example
 * ```ts
 * formatForDisplay(new Date('2024-01-15'));
 * // Returns: '1/15/2024' (in en-US locale)
 *
 * formatForDisplay(new Date('2024-01-15'), 'en-GB');
 * // Returns: '15/1/2024' (in en-GB locale)
 * ```
 */
export function formatForDisplay(date: Date, locale = 'en-US'): string {
  return date.toLocaleDateString(locale);
}

/**
 * Gets the Monday of the week containing the given date
 *
 * Useful for week-based navigation and grouping.
 *
 * @param date - Any date in the target week (defaults to today)
 * @returns Date object for the Monday of that week
 *
 * @example
 * ```ts
 * // If today is Wednesday, January 17, 2024
 * getWeekStartDate(new Date('2024-01-17'));
 * // Returns: Monday, January 15, 2024
 *
 * // If date is Sunday, January 14, 2024
 * getWeekStartDate(new Date('2024-01-14'));
 * // Returns: Monday, January 8, 2024 (previous Monday)
 * ```
 */
export function getWeekStartDate(date: Date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

  // Calculate how many days to subtract to get to Monday
  // If Sunday (0), go back 6 days; otherwise go back (day - 1) days
  const diff = day === 0 ? -6 : 1 - day;

  d.setDate(d.getDate() + diff);
  return d;
}

/**
 * Gets the Monday of the week containing the given date (returns string)
 *
 * Convenience function that combines getWeekStartDate() and toDateString().
 *
 * @param date - Any date in the target week (defaults to today)
 * @returns Date string in YYYY-MM-DD format for the Monday of that week
 *
 * @example
 * ```ts
 * getWeekStartDateString(new Date('2024-01-17'));
 * // Returns: '2024-01-15'
 * ```
 */
export function getWeekStartDateString(date: Date = new Date()): string {
  return toDateString(getWeekStartDate(date));
}

/**
 * Adds days to a date
 *
 * @param date - Starting date
 * @param days - Number of days to add (can be negative)
 * @returns New date with days added
 *
 * @example
 * ```ts
 * addDays(new Date('2024-01-15'), 7);
 * // Returns: January 22, 2024
 *
 * addDays(new Date('2024-01-15'), -3);
 * // Returns: January 12, 2024
 * ```
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Adds weeks to a date
 *
 * @param date - Starting date
 * @param weeks - Number of weeks to add (can be negative)
 * @returns New date with weeks added
 *
 * @example
 * ```ts
 * addWeeks(new Date('2024-01-15'), 2);
 * // Returns: January 29, 2024
 * ```
 */
export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7);
}

/**
 * Checks if two dates are the same day (ignores time)
 *
 * @param date1 - First date
 * @param date2 - Second date
 * @returns true if same day, false otherwise
 *
 * @example
 * ```ts
 * isSameDay(
 *   new Date('2024-01-15T10:30:00'),
 *   new Date('2024-01-15T18:45:00')
 * );
 * // Returns: true (same day, different times)
 * ```
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return toDateString(date1) === toDateString(date2);
}

/**
 * Gets today's date string in YYYY-MM-DD format
 *
 * @returns Today's date as a string
 *
 * @example
 * ```ts
 * const today = getTodayString();
 * // Returns: '2024-01-17' (or whatever today is)
 * ```
 */
export function getTodayString(): string {
  return toDateString(new Date());
}
