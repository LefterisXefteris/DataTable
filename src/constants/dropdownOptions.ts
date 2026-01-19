/**
 * Dropdown Options and Constants
 *
 * All dropdown options and status values are defined here.
 * This ensures consistency across the application.
 */

/**
 * Inventory item statuses
 */
export const INVENTORY_STATUSES = [
  'Active',
  'Inactive',
  'Pending',
  'Completed',
] as const;

export type InventoryStatus = (typeof INVENTORY_STATUSES)[number];

/**
 * Staff rota shift statuses
 */
export const SHIFT_STATUSES = [
  'Scheduled',
  'Confirmed',
  'Pending',
  'Cancelled',
] as const;

export type ShiftStatus = (typeof SHIFT_STATUSES)[number];

/**
 * Booking statuses
 */
export const BOOKING_STATUSES = [
  'Confirmed',
  'Pending',
  'Seated',
  'Completed',
  'Cancelled',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/**
 * All possible status values (union of all statuses)
 */
export const ALL_STATUSES = [
  ...INVENTORY_STATUSES,
  ...SHIFT_STATUSES,
  ...BOOKING_STATUSES,
] as const;

/**
 * Helper to check if a value is a valid inventory status
 */
export function isInventoryStatus(value: string): value is InventoryStatus {
  return INVENTORY_STATUSES.includes(value as InventoryStatus);
}

/**
 * Helper to check if a value is a valid shift status
 */
export function isShiftStatus(value: string): value is ShiftStatus {
  return SHIFT_STATUSES.includes(value as ShiftStatus);
}

/**
 * Helper to check if a value is a valid booking status
 */
export function isBookingStatus(value: string): value is BookingStatus {
  return BOOKING_STATUSES.includes(value as BookingStatus);
}
