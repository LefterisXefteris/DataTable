import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const userIntegrations = await db.query.integrations.findMany({
      where: eq(integrations.userId, userId),
    });

    return NextResponse.json(userIntegrations);
  } catch (error) {
    console.error('Error fetching integrations:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
