/**
 * Database Schema Definitions (Drizzle ORM)
 *
 * This file defines all database tables using Drizzle ORM.
 * See DATABASE.md for detailed documentation.
 *
 * Important: All tables MUST have userId for multi-tenant isolation!
 */
import { bigint, date, doublePrecision, foreignKey, index, jsonb, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';

/**
 * Categories Table
 * Lookup table for inventory categories (e.g., Vegetables, Meat, Dairy)
 *
 * Usage: Foreign key reference in tableData.categoryName
 */
export const categories = pgTable('Categories', {
  categoryName: varchar('CategoryName', { length: 255 }).primaryKey().notNull(),
});

/**
 * TableData (Inventory) Table
 * Core inventory management for hospitality businesses
 *
 * Security: ALWAYS filter by userId in queries!
 * Example: db.select().from(tableData).where(eq(tableData.userId, userId))
 */
export const tableData = pgTable('TableData', {
  id: serial().primaryKey().notNull(),
  itemName: varchar({ length: 255 }).notNull(),
  quantity: doublePrecision().notNull(), // Allows decimals (e.g., 2.5 kg)
  unit: varchar({ length: 50 }).notNull(), // kg, liters, pieces, etc.
  status: varchar({ length: 50 }).notNull(), // Active, Inactive, Pending, Completed
  date: date(),
  categoryName: varchar({ length: 255 }), // FK to Categories table
  userId: varchar('userId', { length: 255 }).notNull(), // ⚠️ CRITICAL: Multi-tenant isolation
}, table => [
  // Foreign key constraint to Categories table
  foreignKey({
    columns: [table.categoryName],
    foreignColumns: [categories.categoryName],
    name: 'TableData_categoryName_fkey',
  }),
  // Index for multi-tenant isolation (fast filtering by user)
  index('TableData_userId_idx').on(table.userId),
  // Index for filtering by status (common in inventory views)
  index('TableData_status_idx').on(table.status),
  // Index for foreign key lookups
  index('TableData_categoryName_idx').on(table.categoryName),
]);

/**
 * Subscriptions Table
 * Stripe subscription management for SaaS billing
 *
 * Plans: 'free', 'basic', 'pro', 'enterprise'
 * Status: 'active', 'inactive', 'canceled', 'past_due'
 *
 * Security: userId is UNIQUE - one subscription per user
 */
export const subscriptions = pgTable('Subscriptions', {
  id: serial().primaryKey().notNull(),
  userId: varchar('userId', { length: 255 }).notNull().unique(), // One subscription per user
  stripeCustomerId: varchar('stripeCustomerId', { length: 255 }).unique(), // Stripe customer ID (cus_xxx)
  stripeSubscriptionId: varchar('stripeSubscriptionId', { length: 255 }).unique(), // Stripe subscription ID (sub_xxx)
  stripePriceId: varchar('stripePriceId', { length: 255 }), // Stripe price ID (price_xxx)
  stripeCurrentPeriodEnd: timestamp('stripeCurrentPeriodEnd'), // When subscription renews
  plan: varchar({ length: 50 }).notNull().default('free'), // Current plan tier
  status: varchar({ length: 50 }).notNull().default('inactive'), // Subscription status
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, table => [
  // Index for status checks (e.g., finding all active subscriptions)
  index('Subscriptions_status_idx').on(table.status),
]);

/**
 * Drizzle Migrations Table (Internal)
 * Tracks applied database migrations - DO NOT MODIFY MANUALLY
 */
export const drizzleMigrations = pgTable('__drizzle_migrations', {
  id: serial().primaryKey().notNull(),
  hash: text().notNull(),
  createdAt: bigint('created_at', { mode: 'number' }),
});

/**
 * CustomSheets Table ⭐ MOST IMPORTANT
 * User-created dynamic sheets with Excel-like flexibility
 *
 * WHY JSONB?
 * - Allows completely dynamic column structures (like NoSQL)
 * - Users can define ANY columns they want
 * - Stores arrays and objects natively in PostgreSQL
 * - Type-safe with TypeScript using .$type<>()
 *
 * COLUMNS JSONB Structure:
 * [
 *   { id: "item", name: "Item Name", type: "text", required: true },
 *   { id: "qty", name: "Quantity", type: "number" },
 *   { id: "status", name: "Status", type: "dropdown", options: ["Active", "Inactive"] }
 * ]
 *
 * ROWS JSONB Structure:
 * [
 *   { item: "Tomatoes", qty: 50, status: "Active" },
 *   { item: "Lettuce", qty: 30, status: "Active" }
 * ]
 *
 * Example Query:
 * const sheets = await db.select().from(customSheets).where(eq(customSheets.userId, userId))
 *
 * Security: ALWAYS filter by userId!
 */
export const customSheets = pgTable('CustomSheets', {
  id: serial().primaryKey().notNull(),
  userId: varchar('userId', { length: 255 }).notNull(), // ⚠️ CRITICAL: Multi-tenant isolation
  sheetName: varchar({ length: 255 }).notNull(), // User-defined sheet name
  sheetType: varchar({ length: 100 }).default('custom'), // custom, inventory, sales, contacts, etc.

  // JSONB columns for flexible schema (NoSQL-like in PostgreSQL)
  columns: jsonb('columns').notNull().$type<Array<{
    id: string; // Column identifier (used as object key in rows)
    name: string; // Display name
    type: string; // text, number, date, dropdown
    width?: number; // Optional column width
  }>>(),

  rows: jsonb('rows').notNull().$type<Array<Record<string, any>>>(), // Array of row objects with dynamic keys

  metadata: jsonb('metadata').$type<{
    dataType?: string;
    confidence?: number; // AI extraction confidence (0-1)
    source?: string; // 'ai_extraction' | 'manual' | 'import'
    extractedAt?: string;
    pagination?: {
      type: 'rows' | 'dates' | 'weeks' | 'months';
      pageSize: number;
      dateColumn?: string;
      currentDate?: string;
    };
  }>(),

  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(), // Update this on every modification
}, table => [
  // Index for fast sheet retrieval by user
  index('CustomSheets_userId_idx').on(table.userId),
  // Index for sorting sheets by recently updated
  index('CustomSheets_updatedAt_idx').on(table.updatedAt),
]);

/**
 * ChatMessages Table
 * Stores AI chat history for each sheet
 *
 * Security: ALWAYS filter by userId!
 */
export const chatMessages = pgTable('ChatMessages', {
  id: serial().primaryKey().notNull(),
  sheetId: varchar('sheetId', { length: 255 }).notNull(), // Can be ID or string (e.g. 'core-inventory')
  userId: varchar('userId', { length: 255 }).notNull(),
  role: varchar({ length: 50 }).notNull(), // 'user' | 'assistant'
  content: text().notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
}, table => [
  // Index for retrieving chat history for a specific sheet
  index('ChatMessages_sheetId_idx').on(table.sheetId),
  // Index for cleaning up user data
  index('ChatMessages_userId_idx').on(table.userId),
  // Index for ordering messages by time
  index('ChatMessages_createdAt_idx').on(table.createdAt),
]);

/**
 * Teams Table
 * For team subscriptions - allows multiple users to collaborate
 *
 * Security: ownerId must match the user who created/owns the team
 */
export const teams = pgTable('Teams', {
  id: serial().primaryKey().notNull(),
  name: varchar({ length: 255 }).notNull(),
  ownerId: varchar('ownerId', { length: 255 }).notNull(), // Team creator/owner
  maxMembers: serial('maxMembers').notNull(), // Max team members (default 5 for Teams plan)
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, table => [
  index('Teams_ownerId_idx').on(table.ownerId),
]);

/**
 * TeamMembers Table
 * Links users to teams with their role
 *
 * Roles: 'owner' | 'admin' | 'member'
 */
export const teamMembers = pgTable('TeamMembers', {
  id: serial().primaryKey().notNull(),
  teamId: serial('teamId').notNull(), // References teams.id
  userId: varchar('userId', { length: 255 }).notNull(),
  role: varchar({ length: 50 }).notNull().default('member'), // 'owner' | 'admin' | 'member'
  joinedAt: timestamp('joinedAt').defaultNow().notNull(),
}, table => [
  index('TeamMembers_teamId_idx').on(table.teamId),
  index('TeamMembers_userId_idx').on(table.userId),
]);
export * from './WhatsappSchema';
