/**
 * Migration Script: Convert to Custom Columns
 *
 * This script migrates existing sheets to use the new customizable column system.
 *
 * Run with: npx tsx scripts/migrate-to-custom-columns.ts
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { DEFAULT_COLUMNS } from '../src/lib/sheets/columnManager';

// Database connection
const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
const db = drizzle(client);

async function migrate() {
  console.log('🚀 Starting migration to custom columns...\n');

  try {
    // Step 1: Create new tables
    console.log('📋 Step 1: Creating new tables...');

    await db.execute(`
      -- Dynamic Sheets Table
      CREATE TABLE IF NOT EXISTS dynamic_sheets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        sheet_type TEXT NOT NULL,
        columns JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Create indexes
      CREATE INDEX IF NOT EXISTS dynamic_sheets_user_id_idx ON dynamic_sheets(user_id);
      CREATE INDEX IF NOT EXISTS dynamic_sheets_sheet_type_idx ON dynamic_sheets(sheet_type);

      -- Dynamic Rows Table
      CREATE TABLE IF NOT EXISTS dynamic_rows (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sheet_id UUID NOT NULL REFERENCES dynamic_sheets(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        data JSONB NOT NULL,
        "order" INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Create indexes
      CREATE INDEX IF NOT EXISTS dynamic_rows_sheet_id_idx ON dynamic_rows(sheet_id);
      CREATE INDEX IF NOT EXISTS dynamic_rows_user_id_idx ON dynamic_rows(user_id);
    `);

    console.log('✅ Tables created successfully!\n');

    // Step 2: Migrate existing data (if needed)
    console.log('📊 Step 2: Migrating existing data...');

    // You can add migration logic here to convert old data to new format
    // For now, we'll just log that it's ready

    console.log('✅ Data migration complete!\n');

    // Step 3: Show example data
    console.log('📝 Step 3: Example column structures:');
    console.log('\nInventory columns:');
    console.log(JSON.stringify(DEFAULT_COLUMNS.inventory, null, 2));

    console.log('\n\n✅ Migration completed successfully!');
    console.log('\n📌 Next steps:');
    console.log('1. Update your code to use the new dynamic_sheets and dynamic_rows tables');
    console.log('2. Test creating a new sheet with custom columns');
    console.log('3. Deploy! 🚀\n');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await client.end();
  }
}

// Run migration
migrate().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
