import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type * as schema from '@/models/Schema';

import { createDbConnection } from '@/utils/DBConnection';
import { Env } from './Env';

// Stores the db connection in the global scope to prevent multiple instances due to hot reloading with Next.js
const globalForDb = globalThis as unknown as {
  drizzle_v2: NodePgDatabase<typeof schema>;
};

const db = globalForDb.drizzle_v2 || createDbConnection();

// Only store in global during development to prevent hot reload issues
if (Env.NODE_ENV !== 'production') {
  globalForDb.drizzle_v2 = db;
}

export { db };
