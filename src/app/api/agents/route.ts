import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { db } from '@/libs/DB';
import { agents } from '@/models/Schema';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const userAgents = await db.select().from(agents).where(eq(agents.userId, userId));
  return NextResponse.json(userAgents);
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const body = await request.json();
  const { name, description, templateId, integrationIds, config, systemPrompt } = body;

  try {
    const [newAgent] = await db.insert(agents).values({
      userId,
      name,
      description,
      templateId,
      integrationIds, // Ensure this array is passed correctly
      config,
      systemPrompt,
      isActive: true,
    }).returning();

    return NextResponse.json(newAgent);
  } catch (error) {
    console.error('Create agent error:', error);
    return NextResponse.json({ error: 'Failed to create agent' }, { status: 500 });
  }
}
