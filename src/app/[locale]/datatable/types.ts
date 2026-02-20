/**
 * ======================
 * CORE TYPE DEFINITIONS
 * ======================
 *
 * This file contains all TypeScript types for the DataTable module.
 * Read this first to understand the data structures!
 */

// ============================================================================
// COLUMN TYPES
// ============================================================================

/**
 * Supported column data types
 *
 * - text: Plain text input
 * - number: Numeric input with validation
 * - date: Date picker
 * - dropdown: Select from predefined options
 * - checkbox: Boolean true/false
 * - email: Email input with validation
 * - phone: Phone number input
 * - url: URL input with validation
 */
import type { PaginationSettings } from './utils/pagination';

export type ColumnType = 'text' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'email' | 'phone' | 'url' | 'relation';

/**
 * Column definition - describes a single column in a sheet
 *
 * @property id - Unique identifier (camelCase, e.g., 'itemName')
 * @property name - Display name shown in header (e.g., 'Item Name')
 * @property type - Data type for this column
 * @property required - If true, cell cannot be empty (not yet implemented)
 * @property locked - If true, column cannot be edited (not yet implemented)
 * @property options - For 'dropdown' type only - array of selectable values
 * @property defaultValue - Value to use for new rows
 * @property width - Column width in pixels (default: auto)
 * @property targetSheetId - For 'relation' type: ID of the sheet to link to
 * @property displayColumnId - For 'relation' type: ID of the column to display
 */
export type ColumnDefinition = {
  id: string;
  name: string;
  type: ColumnType;
  required?: boolean;
  locked?: boolean;
  options?: string[];
  defaultValue?: any;
  width?: number;
  targetSheetId?: string | number;
  displayColumnId?: string;
};

// ============================================================================
// ROW TYPES
// ============================================================================

/**
 * Base table row - represents one entry in a sheet
 *
 * @property id - Unique row identifier (positive for saved, negative for new)
 * @property [key: string] - Dynamic fields based on column definitions
 *
 * @example
 * {
 *   id: 123,
 *   itemName: 'Tomatoes',
 *   quantity: 50,
 *   unit: 'kg',
 *   status: 'In Stock'
 * }
 */
export type TableRow = {
  id: string | number;
  _cellColors?: Record<string, string>;
  _formulas?: Record<string, string>;
  _optimizationTimestamps?: Record<string, number>;
} & Record<string, string | number | null | boolean | undefined | Record<string, string> | Record<string, number>>;

/**
 * Editable row - extends TableRow with editing metadata
 *
 * @property isNew - True if row was just created and not yet saved to database
 * @property isDeleted - True if row is marked for deletion (soft delete)
 *
 * Row lifecycle:
 * 1. User creates → { id: -1, isNew: true }
 * 2. User saves → { id: 123, isNew: false } (from database)
 * 3. User deletes → { id: 123, isDeleted: true }
 * 4. After save → Row removed from UI
 */
export type EditableRow = TableRow & {
  isNew?: boolean;
  isDeleted?: boolean;
};

/**
 * Represents which cell is currently being edited
 *
 * @property rowId - ID of the row being edited
 * @property column - Column ID (field name) being edited
 *
 * @example
 * { rowId: 123, column: 'quantity' } // Editing quantity in row 123
 * null // No cell is being edited
 */
export type EditingCell = {
  rowId: string | number;
  column: string;
} | null;

// ============================================================================
// SHEET TYPES
// ============================================================================

/**
 * Sheet type identifier
 *
 * - inventory: Restaurant inventory tracking
 * - custom: User-created sheets with flexible columns
 */
export type SheetType = 'inventory' | 'custom' | 'calendar' | 'menu' | 'staff_rota';

/**
 * Sheet - represents one tab in the spreadsheet interface
 *
 * @property id - Unique sheet identifier
 * @property name - Display name shown in tab
 * @property data - Array of rows in this sheet
 * @property columns - Column definitions for this sheet
 * @property sheetType - Type identifier
 * @property isCore - If true, sheet is protected (cannot delete/rename)
 * @property pagination - Pagination settings for this sheet
 *
 * @example
 * {
 *   id: 1,
 *   name: 'Inventory',
 *   data: [{ id: 1, itemName: 'Tomatoes', ... }],
 *   columns: INVENTORY_COLUMNS,
 *   sheetType: 'inventory',
 *   isCore: true
 * }
 */
export type Sheet = {
  id: string | number;
  name: string;
  data: TableRow[];
  columns: ColumnDefinition[];
  sheetType: SheetType;
  weekStartDate?: string;
  isCore?: boolean;
  pagination?: PaginationSettings;
};

// ============================================================================
// COMPONENT PROPS
// ============================================================================

/**
 * Props for DataTable component
 */
export type DataTableProps = {
  initialData: TableRow[];
};

// ============================================================================
// AI OPTIMIZATION TYPES
// ============================================================================

export type OptimizationSuggestion = {
  id: string;
  type: 'COLUMN_TYPE' | 'DATA_FIX' | 'FORMATTING' | 'DELETE_ROW';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  data: {
    before?: string;
    after?: string;
    columnId?: string;
    rowId?: string | number;
    newType?: ColumnType;
    value?: any;
  };
  action: {
    type: 'CHANGE_COLUMN_TYPE' | 'UPDATE_CELL' | 'DELETE_ROW';
    columnId?: string;
    rowId?: string | number;
    newType?: ColumnType;
    value?: any;
  };
};
