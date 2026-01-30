import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { chatMessages } from '../src/models/Schema';

// Hardcoded connection string for dev environment since loading .env might be complex in script
const connectionString = 'postgres://localhost:5433/postgres';
const client = postgres(connectionString);
const db = drizzle(client);

async function main() {
  console.log('Connecting to database at', connectionString);
  try {
    console.log('Clearing chatMessages table...');
    await db.delete(chatMessages);
    console.log('✅ Chat history cleared successfully.');
  } catch (error) {
    console.error('❌ Error clearing chat history:', error);
  } finally {
    await client.end();
  }
}

main();
