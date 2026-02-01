/**
 * Column Manager
 *
 * Manages dynamic columns for sheets.
 * Users can add, edit, delete, and reorder columns.
 */

import type { ColumnDefinition } from '@/models/DynamicSheetSchema';

/**
 * Creates a new column definition
 *
 * @param name - Column name
 * @param type - Column type
 * @param options - Additional options
 * @returns Column definition
 *
 * @example
 * ```ts
 * const column = createColumn('Product Name', 'text', {
 *   required: true,
 *   locked: true
 * });
 * ```
 */
export function createColumn(
  name: string,
  type: ColumnDefinition['type'] = 'text',
  options: Partial<ColumnDefinition> = {},
): ColumnDefinition {
  return {
    id: generateColumnId(name),
    name,
    type,
    required: options.required ?? false,
    locked: options.locked ?? false,
    options: options.options,
    defaultValue: options.defaultValue,
    width: options.width ?? 150,
  };
}

/**
 * Generates a unique column ID from name
 *
 * @param name - Column name
 * @returns Column ID (camelCase, no spaces)
 *
 * @example
 * ```ts
 * generateColumnId('Product Name'); // 'productName'
 * generateColumnId('SKU #'); // 'sku'
 * ```
 */
export function generateColumnId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .trim()
    .split(/\s+/)
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join('');
}

/**
 * Default column templates for different sheet types
 */
export const DEFAULT_COLUMNS: Record<string, ColumnDefinition[]> = {
  inventory: [
    createColumn('Item Name', 'text', { required: true, locked: true }),
    createColumn('Quantity', 'number', { required: true }),
    createColumn('Unit', 'text'),
    createColumn('Status', 'dropdown', {
      options: ['Active', 'Inactive', 'Pending', 'Completed'],
    }),
    createColumn('Date', 'date'),
    createColumn('Category', 'text'),
  ],

  staffRota: [
    createColumn('Employee Name', 'text', { required: true, locked: true }),
    createColumn('Role', 'text', { required: true }),
    createColumn('Monday', 'text'),
    createColumn('Tuesday', 'text'),
    createColumn('Wednesday', 'text'),
    createColumn('Thursday', 'text'),
    createColumn('Friday', 'text'),
    createColumn('Saturday', 'text'),
    createColumn('Sunday', 'text'),
  ],

  payroll: [
    createColumn('Employee Name', 'text', { required: true, locked: true }),
    createColumn('Role', 'text', { required: true, locked: true }),
    createColumn('Total Hours', 'number', { required: true }),
    createColumn('Hourly Rate', 'number', { defaultValue: 15 }),
    createColumn('Total Pay', 'number', { required: true }), // In a real app this would be a formula column
    createColumn('Status', 'dropdown', {
      options: ['Pending', 'Processing', 'Paid'],
      defaultValue: 'Pending',
    }),
  ],

  bookings: [
    createColumn('Customer Name', 'text', { required: true, locked: true }),
    createColumn('Party Size', 'number', { required: true }),
    createColumn('Time', 'text', { required: true }),
    createColumn('Phone', 'phone'),
    createColumn('Email', 'email'),
    createColumn('Allergies', 'text'),
    createColumn('Special Requests', 'text'),
    createColumn('Status', 'dropdown', {
      options: ['Confirmed', 'Pending', 'Seated', 'Completed', 'Cancelled'],
    }),
  ],

  custom: [
    // Start with 10 default columns for custom sheets (A-J)
    createColumn('Column A', 'text'),
    createColumn('Column B', 'text'),
    createColumn('Column C', 'text'),
    createColumn('Column D', 'text'),
    createColumn('Column E', 'text'),
    createColumn('Column F', 'text'),
    createColumn('Column G', 'text'),
    createColumn('Column H', 'text'),
    createColumn('Column I', 'text'),
    createColumn('Column J', 'text'),
  ],

  projectTracker: [
    createColumn('Task Name', 'text', { required: true, locked: true }),
    createColumn('Assignee', 'text'),
    createColumn('Status', 'dropdown', {
      options: ['To Do', 'In Progress', 'Blocked', 'Done'],
      defaultValue: 'To Do',
    }),
    createColumn('Priority', 'dropdown', {
      options: ['Low', 'Medium', 'High'],
      defaultValue: 'Medium',
    }),
    createColumn('Due Date', 'date'),
  ],

  crm: [
    createColumn('Contact Name', 'text', { required: true, locked: true }),
    createColumn('Email', 'email'),
    createColumn('Phone', 'phone'),
    createColumn('Company', 'text'),
    createColumn('Deal Value', 'number'),
    createColumn('Status', 'dropdown', {
      options: ['Lead', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'],
      defaultValue: 'Lead',
    }),
    createColumn('Last Contact', 'date'),
    createColumn('Notes', 'text'),
  ],

  calendar: [
    createColumn('Event Title', 'text', { required: true, locked: true }),
    createColumn('Start Date', 'date', { required: true }),
    createColumn('End Date', 'date', { required: true }),
    createColumn('Category', 'dropdown', {
      options: ['Meeting', 'Call', 'Personal', 'Work', 'Deadline'],
      defaultValue: 'Meeting',
    }),
    createColumn('Description', 'text'),
  ],

  // Hospitality Vertical Templates
  guestList: [
    createColumn('Guest Name', 'text', { required: true, locked: true }),
    createColumn('Status', 'dropdown', {
      options: ['Confirmed', 'Checked In', 'checked Out', 'VIP', 'No Show'],
      defaultValue: 'Confirmed',
    }),
    createColumn('Room Number', 'text'),
    createColumn('Arrival', 'date'),
    createColumn('Departure', 'date'),
    createColumn('PAX', 'number', { defaultValue: 1 }), // Party Size
    createColumn('Notes', 'text'),
  ],

  housekeeping: [
    createColumn('Room Number', 'text', { required: true, locked: true }),
    createColumn('Status', 'dropdown', {
      options: ['Dirty', 'Cleaning', 'Inspected', 'Clean', 'Maintenance'],
      defaultValue: 'Dirty',
    }),
    createColumn('Assigned To', 'text'),
    createColumn('Priority', 'dropdown', {
      options: ['Low', 'Normal', 'High', 'VIP Arrival'],
      defaultValue: 'Normal',
    }),
    createColumn('Notes', 'text'),
  ],

  menuManagement: [
    createColumn('Item Name', 'text', { required: true, locked: true }),
    createColumn('Category', 'dropdown', {
      options: ['Appetizer', 'Main Course', 'Dessert', 'Beverage', 'Side'],
    }),
    createColumn('Price', 'number', { required: true }),
    createColumn('In Stock', 'checkbox', { defaultValue: true }),
    createColumn('Allergens', 'text'), // e.g. "Gluten, Dairy"
    createColumn('Prep Time (min)', 'number'),
  ],

  events: [
    createColumn('Event Name', 'text', { required: true, locked: true }),
    createColumn('Date', 'date', { required: true }),
    createColumn('Type', 'dropdown', {
      options: ['Wedding', 'Conference', 'Birthday', 'Corporate', 'Other'],
    }),
    createColumn('PAX', 'number'),
    createColumn('Status', 'dropdown', {
      options: ['Inquiry', 'Quote Sent', 'Confirmed', 'Completed', 'Cancelled'],
      defaultValue: 'Inquiry',
    }),
    createColumn('Deposit Paid', 'checkbox'),
  ],

  smbFinance: [
    createColumn('Month', 'text', { required: true, locked: true }),
    createColumn('Revenue', 'number', { defaultValue: 0 }),
    createColumn('Expenses', 'number', { defaultValue: 0 }),
    createColumn('Profit', 'number', { defaultValue: 0 }), // Formula: Revenue - Expenses
    createColumn('Margin %', 'number', { defaultValue: 0 }), // Formula: Profit / Revenue
    createColumn('VAT (20%)', 'number', { defaultValue: 0 }), // Formula: Revenue * 0.2
  ],
};

/**
 * Creates an empty row with default values for given columns
 *
 * @param columns - Column definitions
 * @returns Empty row object with default values
 *
 * @example
 * ```ts
 * const emptyRow = createEmptyRow(columns);
 * // { itemName: '', quantity: 0, status: 'Active', ... }
 * ```
 */
export function createEmptyRow(columns: ColumnDefinition[]): Record<string, any> {
  const row: Record<string, any> = {};

  columns.forEach((column) => {
    // Set default value based on type
    if (column.defaultValue !== undefined) {
      row[column.id] = column.defaultValue;
    } else {
      switch (column.type) {
        case 'number':
          row[column.id] = 0;
          break;
        case 'checkbox':
          row[column.id] = false;
          break;
        case 'date':
          row[column.id] = '';
          break;
        case 'dropdown':
          row[column.id] = column.options?.[0] || '';
          break;
        default:
          row[column.id] = '';
      }
    }
  });

  return row;
}

/**
 * Validates a column definition
 *
 * @param column - Column to validate
 * @returns Error message if invalid, null if valid
 */
export function validateColumn(column: Partial<ColumnDefinition>): string | null {
  if (!column.name || column.name.trim() === '') {
    return 'Column name is required';
  }

  if (!column.type) {
    return 'Column type is required';
  }

  if (column.type === 'dropdown' && (!column.options || column.options.length === 0)) {
    return 'Dropdown columns must have at least one option';
  }

  return null;
}

/**
 * Adds a new column to a column array
 *
 * @param columns - Existing columns
 * @param newColumn - Column to add
 * @returns Updated columns array
 */
export function addColumn(
  columns: ColumnDefinition[],
  newColumn: ColumnDefinition,
): ColumnDefinition[] {
  // Check for duplicate IDs
  if (columns.some(col => col.id === newColumn.id)) {
    // Generate unique ID
    let counter = 1;
    let uniqueId = newColumn.id;
    while (columns.some(col => col.id === uniqueId)) {
      uniqueId = `${newColumn.id}${counter}`;
      counter++;
    }
    newColumn.id = uniqueId;
  }

  return [...columns, newColumn];
}

/**
 * Updates an existing column
 *
 * @param columns - Existing columns
 * @param columnId - ID of column to update
 * @param updates - Updates to apply
 * @returns Updated columns array
 */
export function updateColumn(
  columns: ColumnDefinition[],
  columnId: string,
  updates: Partial<ColumnDefinition>,
): ColumnDefinition[] {
  return columns.map((col) => {
    if (col.id === columnId) {
      return { ...col, ...updates };
    }
    return col;
  });
}

/**
 * Deletes a column
 *
 * @param columns - Existing columns
 * @param columnId - ID of column to delete
 * @returns Updated columns array
 */
export function deleteColumn(
  columns: ColumnDefinition[],
  columnId: string,
): ColumnDefinition[] {
  return columns.filter(col => col.id !== columnId);
}

/**
 * Reorders columns
 *
 * @param columns - Existing columns
 * @param fromIndex - Source index
 * @param toIndex - Destination index
 * @returns Reordered columns array
 */
export function reorderColumns(
  columns: ColumnDefinition[],
  fromIndex: number,
  toIndex: number,
): ColumnDefinition[] {
  const result = [...columns];
  const [removed] = result.splice(fromIndex, 1);
  if (removed) {
    result.splice(toIndex, 0, removed);
  }
  return result;
}

/**
 * Migrates row data when columns change
 *
 * This ensures data isn't lost when columns are added/removed.
 *
 * @param row - Existing row data
 * @param newColumns - New column definitions
 * @returns Migrated row data
 */
export function migrateRowData(
  row: Record<string, any>,
  newColumns: ColumnDefinition[],
): Record<string, any> {
  const newRow: Record<string, any> = {};

  newColumns.forEach((column) => {
    // Keep existing value if it exists
    if (row[column.id] !== undefined) {
      newRow[column.id] = row[column.id];
    } else {
      // Use default value for new columns
      newRow[column.id] = column.defaultValue ?? '';
    }
  });

  return newRow;
}
