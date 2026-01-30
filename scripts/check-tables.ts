import postgres from 'postgres';

const connectionString = 'postgres://localhost:5433/postgres';
const client = postgres(connectionString);
// const db = drizzle(client);

async function checkTables() {
  console.log('Connecting to', connectionString);
  try {
    const result = await client`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    console.log('Tables found:', result.map(row => row.table_name));

    // Check specific existence
    const teamMembers = result.find(r => r.table_name === 'TeamMembers');
    console.log('TeamMembers table exists:', !!teamMembers);
  } catch (err) {
    console.error('Error connecting:', err);
  } finally {
    await client.end();
  }
}

checkTables();
