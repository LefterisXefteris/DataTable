/**
 * Database Schema Definitions (Drizzle ORM)
 *
 * This file defines all database tables using Drizzle ORM.
 * See DATABASE.md for detailed documentation.
 *
 * Important: All tables MUST have userId for multi-tenant isolation!
 */
import { bigint, date, doublePrecision, foreignKey, jsonb, pgTable, serial, text, time, timestamp, varchar } from 'drizzle-orm/pg-core';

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
]);

/**
 * StaffRota Table
 * Employee shift scheduling for hospitality staff
 *
 * Security: ALWAYS filter by userId in queries!
 * Common query: Get shifts for current week filtered by userId
 */
export const staffRota = pgTable('StaffRota', {
  id: serial().primaryKey().notNull(),
  employeeName: varchar({ length: 255 }).notNull(),
  position: varchar({ length: 100 }).notNull(), // Chef, Server, Manager, etc.
  shiftDate: date().notNull(), // YYYY-MM-DD format
  startTime: time().notNull(), // HH:MM:SS format
  endTime: time().notNull(),
  location: varchar({ length: 100 }), // Optional: Main Kitchen, Bar, etc.
  status: varchar({ length: 50 }).notNull(), // Scheduled, Confirmed, Pending, Cancelled
  userId: varchar('userId', { length: 255 }).notNull(), // ⚠️ CRITICAL: Multi-tenant isolation
});

/**
 * Subscriptions Table
 * Stripe subscription management for SaaS billing + WhatsApp group integration
 *
 * Plans: 'free', 'basic', 'pro', 'enterprise'
 * Status: 'active', 'inactive', 'canceled', 'past_due'
 *
 * WhatsApp Group Integration:
 * - Each user can link ONE WhatsApp group for notifications
 * - Group ID obtained from WhatsApp Cloud API after first successful send
 * - Invite code extracted from https://chat.whatsapp.com/XXX links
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

  // WhatsApp Group Integration Fields
  whatsappGroupId: varchar('whatsappGroupId', { length: 255 }), // Format: 12036318651735114940g.us (obtained from API)
  whatsappGroupInviteCode: varchar('whatsappGroupInviteCode', { length: 255 }), // Extracted from invite link
  whatsappGroupName: varchar('whatsappGroupName', { length: 255 }), // User-provided display name
  whatsappGroupLinkedAt: timestamp('whatsappGroupLinkedAt'), // When the group was linked
});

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
  }>(),

  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(), // Update this on every modification
});
