import { jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Maps a WhatsApp Phone Number ID (from Meta) to a system User ID
export const whatsappConfig = pgTable('whatsapp_config', {
  id: serial('id').primaryKey(),
  phoneNumberId: text('phone_number_id').notNull().unique(), // The ID from Meta Webhook (e.g. "1002")
  userId: text('user_id').notNull(), // The system user who owns this number
  accessToken: text('access_token'), // Optional: Per-user access token if needed later
  createdAt: timestamp('created_at').defaultNow(),
});

export const whatsappConversations = pgTable('whatsapp_conversations', {
  id: serial('id').primaryKey(),
  phoneNumber: text('phone_number').notNull().unique(), // The user's phone number
  userId: text('user_id'), // Linked system user (for multi-tenant data isolation)
  bookingState: text('booking_state').default('idle'), // idle, collecting_details, confirming
  bookingData: jsonb('booking_data').default({}), // Collected fields: { name, time, pax, allergies, etc. }
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const whatsappMessages = pgTable('whatsapp_messages', {
  id: serial('id').primaryKey(),
  phoneNumber: text('phone_number').notNull(),
  role: text('role').notNull(), // 'user' or 'assistant'
  content: text('content').notNull(),
  metaData: jsonb('meta_data'), // For storing message IDs or extra info
  createdAt: timestamp('created_at').defaultNow(),
});
