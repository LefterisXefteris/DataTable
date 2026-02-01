import { HumanMessage } from '@langchain/core/messages';
import { eq } from 'drizzle-orm';
import { createBookingGraph } from '@/lib/ai/bookingAgent';
import { db } from '@/libs/DB';
import { whatsappConversations } from '@/models/Schema';

const MOCK_PHONE = '15550009999';

async function runTest() {
  console.log('--- Starting Mock Booking Test ---');

  // 1. Reset State
  await db.delete(whatsappConversations).where(eq(whatsappConversations.phoneNumber, MOCK_PHONE));
  console.log('Cleared previous conversation state.');

  // 2. Setup Graph
  const app = createBookingGraph();

  // 3. User Message 1: "I want to book a table"
  console.log('\nUser: "I want to book a table"');
  let result = await app.invoke({
    messages: [new HumanMessage('I want to book a table')],
    bookingDetails: {},
    missingFields: [],
    userId: 'mock_userId',
  });
  console.log('Bot:', result.messages[result.messages.length - 1].content);
  console.log('State:', result.bookingDetails);

  // 4. User Message 2: "For tomorrow at 8pm"
  console.log('\nUser: "For tomorrow at 8pm"');
  result = await app.invoke({
    messages: [...result.messages, new HumanMessage('For tomorrow at 8pm')],
    bookingDetails: result.bookingDetails,
    missingFields: [],
    userId: 'mock_userId',
  });
  console.log('Bot:', result.messages[result.messages.length - 1].content);
  console.log('State:', result.bookingDetails);

  // 5. User Message 3: "John Doe, 4 people"
  console.log('\nUser: "John Doe, 4 people"');
  result = await app.invoke({
    messages: [...result.messages, new HumanMessage('John Doe, 4 people')],
    bookingDetails: result.bookingDetails,
    missingFields: [],
    userId: 'mock_userId',
  });
  console.log('Bot:', result.messages[result.messages.length - 1].content);
  console.log('State:', result.bookingDetails);

  // 6. User Message 4: "No allergies"
  console.log('\nUser: "No allergies"'); // Assuming name/contact/pax/time are filled, maybe just contact/allergies left
  result = await app.invoke({
    messages: [...result.messages, new HumanMessage('No allergies, contact is 123456')],
    bookingDetails: result.bookingDetails,
    missingFields: [],
    userId: 'mock_userId',
  });
  console.log('Bot:', result.messages[result.messages.length - 1].content);
  console.log('State:', result.bookingDetails);

  console.log('--- Test Complete ---');
  process.exit(0);
}

runTest().catch(console.error);
