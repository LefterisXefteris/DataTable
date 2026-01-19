import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const sql = neon(process.env.DATABASE_URL!);

async function checkCustomSheets() {
  try {
    console.log('Checking CustomSheets table...\n');

    const sheets = await sql`SELECT * FROM "CustomSheets"`;

    console.log(`Found ${sheets.length} custom sheets:\n`);

    sheets.forEach((sheet, index) => {
      console.log(`${index + 1}. Sheet ID: ${sheet.id}`);
      console.log(`   User ID: ${sheet.userId}`);
      console.log(`   Name: ${sheet.sheetName}`);
      console.log(`   Type: ${sheet.sheetType}`);
      console.log(`   Columns: ${JSON.stringify(sheet.columns).substring(0, 100)}...`);
      console.log(`   Rows count: ${Array.isArray(sheet.rows) ? sheet.rows.length : 0}`);
      console.log(`   Created: ${sheet.createdAt}`);
      console.log('');
    });
  } catch (error) {
    console.error('Error:', error);
  }
}

checkCustomSheets();
