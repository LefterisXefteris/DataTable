import { db } from '../src/libs/DB';
import { whatsappConfig } from '../src/models/Schema';

async function main() {
  const MOCK_PHONE_ID = '1001';
  const TARGET_USER_ID = 'user_38BMZrMV05XV1tefEE8kHMumK3U'; // Lefteris

  console.log(`Setting up mock tenant mapping: Phone ID ${MOCK_PHONE_ID} -> User ${TARGET_USER_ID}`);

  try {
    await db.insert(whatsappConfig).values({
      phoneNumberId: MOCK_PHONE_ID,
      userId: TARGET_USER_ID,
      accessToken: 'mock_token',
    }).onConflictDoNothing();

    console.log('✅ Mock tenant configuration inserted successfully.');
  } catch (error) {
    console.error('❌ Failed to insert mock configuration:', error);
  }
  process.exit(0);
}

main();
