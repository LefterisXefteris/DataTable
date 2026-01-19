// src/libs/SubscriptionHelpers.ts
import { eq } from 'drizzle-orm';
import { subscriptions } from '@/models/Schema';
import { db } from './DB';

export async function getUserSubscription(userId: string) {
  try {
    const result = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error('Error fetching user subscription:', error);
    return null;
  }
}

export async function createFreeSubscription(userId: string) {
  try {
    await db.insert(subscriptions).values({
      userId,
      plan: 'free',
      status: 'active',
    });
  } catch (error) {
    console.error('Error creating free subscription:', error);
  }
}

export function formatPlanName(plan: string): string {
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

export function getPlanColor(plan: string): string {
  switch (plan.toLowerCase()) {
    case 'free':
      return 'text-zinc-400';
    case 'basic':
      return 'text-blue-400';
    case 'pro':
      return 'text-red-400';
    case 'enterprise':
      return 'text-purple-400';
    default:
      return 'text-zinc-400';
  }
}

export function isSubscriptionActive(subscription: any): boolean {
  if (!subscription) {
    return false;
  }
  if (subscription.plan === 'free') {
    return true;
  }
  return subscription.status === 'active';
}
