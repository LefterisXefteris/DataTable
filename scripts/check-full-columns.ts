import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const sql = neon(process.env.DATABASE_URL!);

async function checkFullColumns() {
  try {
    const sheets = await sql`SELECT * FROM "CustomSheets" LIMIT 1`;

    if (sheets.length > 0) {
      const sheet = sheets[0];
      if (sheet) {
        console.log('Full column data for first sheet:');
        console.log(JSON.stringify(sheet.columns, null, 2));
        console.log('\nFirst 3 rows:');
        console.log(JSON.stringify(sheet.rows.slice(0, 3), null, 2));
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkFullColumns();
