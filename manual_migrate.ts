import { sql } from 'drizzle-orm';
import { db } from './src/libs/DB';

async function main() {
  console.warn('Starting manual migration...');
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "ChatMessages" (
        "id" serial PRIMARY KEY NOT NULL,
        "sheetId" varchar(255) NOT NULL,
        "userId" varchar(255) NOT NULL,
        "role" varchar(50) NOT NULL,
        "content" text NOT NULL,
        "createdAt" timestamp DEFAULT now() NOT NULL
      );
    `);
    console.warn('ChatMessages table created successfully!');
  } catch (err) {
    console.error('Error creating table:', err);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
