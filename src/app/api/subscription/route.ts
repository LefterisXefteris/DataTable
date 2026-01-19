// src/app/api/subscription/route.ts
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { getUserSubscription } from '@/libs/SubscriptionHelpers';

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const subscription = await getUserSubscription(userId);

    if (!subscription) {
      return NextResponse.json({
        plan: 'free',
        status: 'active',
        stripeCurrentPeriodEnd: null,
      });
    }

    return NextResponse.json({
      plan: subscription.plan,
      status: subscription.status,
      stripeCurrentPeriodEnd: subscription.stripeCurrentPeriodEnd,
    });
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription' },
      { status: 500 },
    );
  }
}
