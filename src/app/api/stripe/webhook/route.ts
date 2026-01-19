import type Stripe from 'stripe';
// src/app/api/stripe/webhook/route.ts
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { getPlanFromPriceId, stripe } from '@/libs/Stripe';
import { subscriptions } from '@/models/Schema';

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET || '',
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan;

        if (!userId || !plan) {
          console.error('Missing userId or plan in session metadata');
          break;
        }

        // Get subscription details
        const subscriptionId = session.subscription as string;
        const subscriptionData = await stripe.subscriptions.retrieve(subscriptionId);

        await db
          .update(subscriptions)
          .set({
            stripeSubscriptionId: subscriptionId,
            stripePriceId: (subscriptionData as any).items.data[0]?.price.id,
            stripeCurrentPeriodEnd: new Date(((subscriptionData as any).current_period_end || 0) * 1000),
            plan: plan.toLowerCase(),
            status: 'active',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, userId));

        // console.log(`✅ Subscription activated for user ${userId}`);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;

        if (!subscriptionId) {
          break;
        }

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const userId = (subscription as any).metadata?.userId;

        if (!userId) {
          // Try to find by subscription ID
          const existingSub = await db
            .select()
            .from(subscriptions)
            .where(eq(subscriptions.stripeSubscriptionId, subscriptionId))
            .limit(1);

          if (existingSub.length === 0) {
            break;
          }

          await db
            .update(subscriptions)
            .set({
              stripeCurrentPeriodEnd: new Date(((subscription as any).current_period_end || 0) * 1000),
              status: 'active',
              updatedAt: new Date(),
            })
            .where(eq(subscriptions.stripeSubscriptionId, subscriptionId));
        }

        // console.log(`✅ Payment succeeded for subscription ${subscriptionId}`);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;

        if (!subscriptionId) {
          break;
        }

        await db
          .update(subscriptions)
          .set({
            status: 'past_due',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.stripeSubscriptionId, subscriptionId));

        // console.log(`⚠️ Payment failed for subscription ${subscriptionId}`);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const priceId = subscription.items.data[0]?.price.id;
        const plan = priceId ? getPlanFromPriceId(priceId) : null;

        await db
          .update(subscriptions)
          .set({
            stripePriceId: priceId,
            stripeCurrentPeriodEnd: new Date(((subscription as any).current_period_end || 0) * 1000),
            plan: plan?.toLowerCase() || 'free',
            status: (subscription as any).status === 'active' ? 'active' : 'inactive',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.stripeSubscriptionId, (subscription as any).id));

        // console.log(`✅ Subscription updated: ${subscription.id}`);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;

        await db
          .update(subscriptions)
          .set({
            plan: 'free',
            status: 'canceled',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.stripeSubscriptionId, subscription.id));

        // console.log(`❌ Subscription canceled: ${subscription.id}`);
        break;
      }

      default:
        // console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
