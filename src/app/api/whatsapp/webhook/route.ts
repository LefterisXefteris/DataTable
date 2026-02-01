import { AIMessage, HumanMessage } from '@langchain/core/messages';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
// ... imports
import { createBookingGraph } from '@/lib/ai/bookingAgent';
import { db } from '@/libs/DB';
import { whatsappConfig, whatsappConversations, whatsappMessages } from '@/models/Schema';

// ... GET handler ...

// 2. POST: Message Handling
export async function POST(req: Request) {
  try {
    const body = await req.json();

    console.warn('Incoming Webhook:', JSON.stringify(body, null, 2));

    // Handle incoming messages
    if (body.object === 'whatsapp_business_account') {
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      // Extract Receiver Phone ID (The business number receiving the msg)
      const phoneNumberId = value?.metadata?.phone_number_id;

      if (message) {
        const from = message.from; // User's Phone number
        const textBody = message.text?.body;

        // Skip status updates or non-text messages for now
        if (!textBody) {
          return NextResponse.json({ status: 'ignored' });
        }

        console.warn(`Received message from ${from} to Business ID ${phoneNumberId}: ${textBody}`);

        // A. Resolve System User (Multi-Tenant Routing)
        // ---------------------------------------------------------
        let systemUserId = 'user_fallback_dev'; // Default

        if (phoneNumberId) {
          // Use db.select() to avoid issues if 'whatsappConfig' isn't in the global schema instance yet
          // This bypasses the HMR cache issue for the new table
          const configs = await db.select().from(whatsappConfig).where(eq(whatsappConfig.phoneNumberId, phoneNumberId)).limit(1);
          const config = configs[0];

          if (config) {
            systemUserId = config.userId;
            console.warn(`Routed to System User: ${systemUserId}`);
          } else {
            console.warn(`No config found for Phone ID ${phoneNumberId}, using fallback/discovery.`);
            // Fallback: Try to find ANY user (Legacy Mode)
            const subs = await db.query.subscriptions.findFirst();
            if (subs?.userId) {
              systemUserId = subs.userId;
            } else {
              const anySheet = await db.query.customSheets.findFirst();
              if (anySheet?.userId) {
                systemUserId = anySheet.userId;
              }
            }
          }
        }

        // B. Load or Initialize Conversation State
        // ---------------------------------------------------------
        // Scope conversation by UserID AND Phone Number to allow same user to msg multiple businesses?
        // Actually, 'phoneNumber' (sender) is unique per user.
        // But if I text Biz A and Biz B, those are separate convos.
        // So we should probably check userId too?
        // For simplicity now, we assume one convo per sender per system.
        // Better: Update conversation to include userId.

        let conversation = await db.query.whatsappConversations.findFirst({
          where: eq(whatsappConversations.phoneNumber, from),
        });

        // Create if new
        if (!conversation) {
          const [newConv] = await db.insert(whatsappConversations).values({
            phoneNumber: from,
            userId: systemUserId, // Link to specific tenant
            bookingState: 'idle',
            bookingData: {},
          }).returning();
          conversation = newConv;
        } else {
          // Ensure userId is set if it was legacy
          if (!conversation.userId || conversation.userId !== systemUserId) {
            await db.update(whatsappConversations)
              .set({ userId: systemUserId })
              .where(eq(whatsappConversations.id, conversation.id));
          }
        }

        // C. Load Message History
        // Fetch last 10 messages for context (in a real app, strict ordering and limit is needed)
        const history = await db.query.whatsappMessages.findMany({
          where: eq(whatsappMessages.phoneNumber, from),
          orderBy: (messages, { asc }) => [asc(messages.createdAt)],
          limit: 10,
        });

        const langChainHistory = history.map(m =>
          m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content),
        );

        // Add current user message to DB
        await db.insert(whatsappMessages).values({
          phoneNumber: from,
          role: 'user',
          content: textBody,
        });

        // Add to runtime history for the agent
        langChainHistory.push(new HumanMessage(textBody));

        // D. Run Agent
        const app = createBookingGraph();

        const result = await app.invoke({
          messages: langChainHistory,
          bookingDetails: conversation?.bookingData || {},
          missingFields: [], // Agent will re-calculate
          userId: systemUserId, // CRITICAL: Use resolved tenant ID
        });

        const lastAgentMessage = result.messages[result.messages.length - 1];
        const responseText = lastAgentMessage?.content || 'I\'m having trouble processing that right now.';
        const newBookingDetails = result.bookingDetails;

        // E. Save Agent Response & State
        await db.insert(whatsappMessages).values({
          phoneNumber: from,
          role: 'assistant',
          content: typeof responseText === 'string' ? responseText : JSON.stringify(responseText),
        });

        await db.update(whatsappConversations)
          .set({ bookingData: newBookingDetails, updatedAt: new Date() })
          .where(eq(whatsappConversations.phoneNumber, from));

        // F. Send WhatsApp Reply
        await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/whatsapp/send`, {
          method: 'POST',
          body: JSON.stringify({
            phoneNumber: from,
            message: responseText,
          }),
        });
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook Error:', error);
    // Don't leak internal errors to Meta, just 500
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
