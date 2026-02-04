import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

import { OpenTableIntegration } from '@/lib/integrations/opentable';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { restaurantId } = await req.json();
    if (!restaurantId) {
      return new NextResponse('Restaurant ID is required', { status: 400 });
    }

    const integration = new OpenTableIntegration();
    const state = Math.random().toString(36).substring(7);

    // Pass restaurantId through state or query param for our mock callback to use
    const authUrl = `${integration.getAuthUrl(state)}&restaurantId=${restaurantId}`;

    return NextResponse.json({ authUrl });
  } catch (error) {
    console.error('Error initiating OpenTable auth:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
