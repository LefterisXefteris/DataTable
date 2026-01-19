import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const sql = neon(process.env.DATABASE_URL!);

async function runMigration() {
  try {
    console.log('Creating CustomSheets table...');

    await sql`
      CREATE TABLE IF NOT EXISTS "CustomSheets" (
        "id" serial PRIMARY KEY NOT NULL,
        "userId" varchar(255) NOT NULL,
        "sheetName" varchar(255) NOT NULL,
        "sheetType" varchar(100) DEFAULT 'custom',
        "columns" jsonb NOT NULL,
        "rows" jsonb NOT NULL,
        "metadata" jsonb,
        "createdAt" timestamp DEFAULT now() NOT NULL,
        "updatedAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    console.log('Creating indexes...');

    await sql`
      CREATE INDEX IF NOT EXISTS "idx_custom_sheets_user_id" ON "CustomSheets" ("userId")
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS "idx_custom_sheets_type" ON "CustomSheets" ("sheetType")
    `;

    console.log('✅ Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
