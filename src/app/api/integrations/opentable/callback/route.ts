import type { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';

import { OpenTableIntegration } from '@/lib/integrations/opentable';
import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams;
  const restaurantId = searchParams.get('restaurantId') || 'mock_rid';

  try {
    const integration = new OpenTableIntegration();
    // Simulate callback handling
    const tokens = await integration.handleCallback('mock_code');

    // Override metadata with the user-provided restaurant ID for our mock
    tokens.metadata = { ...tokens.metadata, restaurantId };

    await db.insert(integrations).values({
      userId,
      provider: 'opentable',
      name: `OpenTable (${restaurantId})`,
      externalId: restaurantId,
      accessToken: tokens.accessToken,
      metadata: tokens.metadata || {},
      isActive: true,
    }).onConflictDoUpdate({
      target: [integrations.provider, integrations.userId, integrations.externalId],
      set: {
        accessToken: tokens.accessToken,
        metadata: tokens.metadata || {},
        updatedAt: new Date(),
        isActive: true,
      },
    });

    redirect('/dashboard?success=opentable_connected');
  } catch (error) {
    console.error('OpenTable callback error:', error);
    return new NextResponse('Error connecting OpenTable', { status: 500 });
  }
}
