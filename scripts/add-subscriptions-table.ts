import { sql } from 'drizzle-orm';
import { db } from '../src/libs/DB';
import 'dotenv/config';

async function addSubscriptionsTable() {
  try {
    console.log('🔧 Creating Subscriptions table...');

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "Subscriptions" (
        "id" SERIAL PRIMARY KEY NOT NULL,
        "userId" VARCHAR(255) NOT NULL UNIQUE,
        "stripeCustomerId" VARCHAR(255) UNIQUE,
        "stripeSubscriptionId" VARCHAR(255) UNIQUE,
        "stripePriceId" VARCHAR(255),
        "stripeCurrentPeriodEnd" TIMESTAMP,
        "plan" VARCHAR(50) NOT NULL DEFAULT 'free',
        "status" VARCHAR(50) NOT NULL DEFAULT 'inactive',
        "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    console.log('✅ Successfully created Subscriptions table!');
  } catch (error) {
    console.error('❌ Error creating Subscriptions table:', error);
    throw error;
  }
}

addSubscriptionsTable();
