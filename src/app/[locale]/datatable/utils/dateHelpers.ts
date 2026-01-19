/**
 * Date Helper Utilities
 *
 * Common date operations for the DataTable application
 */

/**
 * Get the start date of a week (Monday)
 * @param date - The date to get the week start for (defaults to today)
 * @returns ISO date string (YYYY-MM-DD) of the Monday of that week
 *
 * @example
 * getWeekStartDate(new Date('2024-01-15')) // Returns '2024-01-15' if it's a Monday
 */
export const getWeekStartDate = (date: Date = new Date()): string => {
  const d = new Date(date);
  const day = d.getDay();
  // Calculate offset: Sunday (0) becomes -6, Monday (1) becomes 0, etc.
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0] as string;
};

/**
 * Format a week range for display
 * @param weekStartString - ISO date string of the week start (Monday)
 * @returns Formatted week range string
 *
 * @example
 * formatWeekRange('2024-01-15') // Returns 'Jan 15 - Jan 21, 2024'
 */
export const formatWeekRange = (weekStartString: string): string => {
  const startDate = new Date(weekStartString);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6); // Add 6 days to get Sunday

  const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
  const startDay = startDate.getDate();
  const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
  const endDay = endDate.getDate();
  const year = endDate.getFullYear();

  // If both dates are in the same month
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay} - ${endDay}, ${year}`;
  }

  // If dates span different months
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
};

/**
 * Check if a week is the current week
 * @param weekStartString - ISO date string of the week start (Monday)
 * @returns True if the week is the current week
 *
 * @example
 * isCurrentWeek('2024-01-15') // Returns true if today is between Jan 15-21, 2024
 */
export const isCurrentWeek = (weekStartString: string): boolean => {
  const today = new Date();
  const currentWeekStart = getWeekStartDate(today);
  return weekStartString === currentWeekStart;
};

/**
 * Add or subtract weeks from a date
 * @param weekStartString - ISO date string of the current week start
 * @param weeksToAdd - Number of weeks to add (use negative to subtract)
 * @returns ISO date string of the new week start
 *
 * @example
 * addWeeks('2024-01-15', 1)  // Returns '2024-01-22' (next week)
 * addWeeks('2024-01-15', -1) // Returns '2024-01-08' (previous week)
 */
export const addWeeks = (weekStartString: string, weeksToAdd: number): string => {
  const date = new Date(weekStartString);
  date.setDate(date.getDate() + (weeksToAdd * 7));
  return date.toISOString().split('T')[0] as string;
};

/**
 * Get the end date of a week (Sunday)
 * @param weekStartString - ISO date string of the week start (Monday)
 * @returns ISO date string (YYYY-MM-DD) of the Sunday of that week
 *
 * @example
 * getWeekEndDate('2024-01-15') // Returns '2024-01-21'
 */
export const getWeekEndDate = (weekStartString: string): string => {
  const startDate = new Date(weekStartString);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);
  return endDate.toISOString().split('T')[0] as string;
};
