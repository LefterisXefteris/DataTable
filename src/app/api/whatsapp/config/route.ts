import { currentUser } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { whatsappConfig } from '@/models/Schema';

export async function GET() {
  const user = await currentUser();

  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const config = await db.query.whatsappConfig.findFirst({
      where: eq(whatsappConfig.userId, user.id),
    });

    return NextResponse.json(config || null);
  } catch (error) {
    console.error('Error fetching WhatsApp config:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await currentUser();

  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const body = await req.json();
    const { phoneNumberId } = body;

    if (!phoneNumberId) {
      return new NextResponse('Phone Number ID is required', { status: 400 });
    }

    // Upsert logic: Check if user already has a config, update it.
    // Or check if this Phone ID is already taken by ANOTHER user.

    // 1. Check if Phone ID belongs to someone else
    const existingConfig = await db.query.whatsappConfig.findFirst({
      where: eq(whatsappConfig.phoneNumberId, phoneNumberId),
    });

    if (existingConfig && existingConfig.userId !== user.id) {
      return new NextResponse('This Phone ID is already linked to another account.', { status: 409 });
    }

    // 2. Check if User already has a config (update it) OR this is a new config
    // For simplicity, we assume 1 User = 1 Phone ID for now, or we just insert a new mapping.
    // Let's support 1 Phone ID per User for this UI (Simple version).

    // Check existing User Config
    const userConfig = await db.query.whatsappConfig.findFirst({
      where: eq(whatsappConfig.userId, user.id),
    });

    if (userConfig) {
      // Update existing
      await db.update(whatsappConfig)
        .set({ phoneNumberId })
        .where(eq(whatsappConfig.id, userConfig.id));
    } else {
      // Insert new
      await db.insert(whatsappConfig).values({
        userId: user.id,
        phoneNumberId,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving WhatsApp config:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
