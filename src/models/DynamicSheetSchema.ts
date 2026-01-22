/**
 * Dynamic Sheet Schema
 *
 * This schema allows users to create sheets from ANY business data.
 * It's flexible enough to handle inventory, schedules, contacts, etc.
 */

import { index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Dynamic Sheets Table
 *
 * Each sheet can represent any type of business data
 * Examples: Inventory, Menu Items, Employee List, Client Contacts, etc.
 */
export const dynamicSheets = pgTable('dynamic_sheets', {
  // Primary key
  id: uuid('id').defaultRandom().primaryKey(),

  // Owner of this sheet
  userId: text('user_id').notNull(),

  // Sheet metadata
  name: text('name').notNull(), // e.g., "Restaurant Menu", "Client List"
  description: text('description'), // Optional description
  sheetType: text('sheet_type').notNull(), // e.g., "inventory", "contacts", "menu"

  // Column definitions stored as JSON
  // Example: [{ id: 'name', name: 'Item Name', type: 'text' }, ...]
  columns: jsonb('columns').notNull().$type<ColumnDefinition[]>(),

  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, table => ({
  userIdIdx: index('dynamic_sheets_user_id_idx').on(table.userId),
  sheetTypeIdx: index('dynamic_sheets_sheet_type_idx').on(table.sheetType),
}));

/**
 * Dynamic Rows Table
 *
 * Stores the actual data for each sheet
 * Uses JSONB to allow flexible data structure
 */
export const dynamicRows = pgTable('dynamic_rows', {
  // Primary key
  id: uuid('id').defaultRandom().primaryKey(),

  // Which sheet does this row belong to?
  sheetId: uuid('sheet_id').notNull().references(() => dynamicSheets.id, {
    onDelete: 'cascade', // Delete rows when sheet is deleted
  }),

  // Owner (for security)
  userId: text('user_id').notNull(),

  // Flexible data stored as JSON
  // Example: { "name": "Tomatoes", "quantity": 50, "unit": "kg" }
  data: jsonb('data').notNull().$type<Record<string, any>>(),

  // Row order (for sorting)
  order: integer('order').notNull().default(0),

  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, table => ({
  sheetIdIdx: index('dynamic_rows_sheet_id_idx').on(table.sheetId),
  userIdIdx: index('dynamic_rows_user_id_idx').on(table.userId),
}));

/**
 * Column Definition Type
 *
 * Defines the structure of a column in a dynamic sheet
 */
export type ColumnDefinition = {
  /** Unique column ID (used as key in data object) */
  id: string;

  /** Display name for the column */
  name: string;

  /** Data type */
  type: 'text' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'email' | 'phone' | 'url' | 'relation';

  /** For dropdown type: available options */
  options?: string[];

  /** Is this column required? */
  required?: boolean;

  /** Is this column locked (can't be edited)? */
  locked?: boolean;

  /** Default value */
  defaultValue?: any;

  /** Column width (for UI) */
  width?: number;

  /** For relation type: ID of the sheet to link to */
  targetSheetId?: string | number;

  /** For relation type: ID of the column to display */
  displayColumnId?: string;
};

/**
 * Sheet Types that AI can detect
 */
export const AI_SUPPORTED_SHEET_TYPES = [
  'inventory',
  'menu',
  'contacts',
  'products',
  'tasks',
  'employees',
  'clients',
  'suppliers',
  'orders',
  'expenses',
] as const;

export type AISupportedSheetType = (typeof AI_SUPPORTED_SHEET_TYPES)[number];

/**
 * Helper to check if a sheet type is supported by AI
 */
export function isAISupportedSheetType(type: string): type is AISupportedSheetType {
  return AI_SUPPORTED_SHEET_TYPES.includes(type as AISupportedSheetType);
}
