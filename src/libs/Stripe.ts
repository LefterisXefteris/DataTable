// src/libs/Stripe.ts
import Stripe from 'stripe';

// Initialize Stripe - default to empty string during build if not available
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2025-12-15.clover',
  typescript: true,
});

// Subscription plan configurations
export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: 'Free',
    price: 0,
    priceId: '', // No Stripe price ID for free plan
    features: [
      'Export data to Excel',
      'Basic inventory management',
      'No AI features',
      'No WhatsApp integration',
    ],
    limits: {
      inventoryItems: 50,
      staffMembers: 5,
      bookingsPerMonth: 10,
    },
  },
  PRO: {
    name: 'Pro',
    price: 29, // Monthly price
    priceYearly: 240, // Annual price (£20 * 12)
    priceId: process.env.STRIPE_PRICE_ID_PRO_MONTHLY || '',
    priceIdYearly: process.env.STRIPE_PRICE_ID_PRO_YEARLY || '',
    features: [
      'Everything in Free',
      'AI-powered insights',
      'WhatsApp integration',
      'Advanced analytics',
      'Unlimited inventory',
      'Priority support',
    ],
    limits: {
      inventoryItems: -1, // unlimited
      staffMembers: -1, // unlimited
      bookingsPerMonth: -1, // unlimited
    },
  },
  TEAMS: {
    name: 'Teams',
    price: 49, // Monthly price
    priceYearly: 490, // Annual price (~10 months)
    priceId: process.env.STRIPE_PRICE_ID_TEAMS_MONTHLY || '',
    priceIdYearly: process.env.STRIPE_PRICE_ID_TEAMS_YEARLY || '',
    features: [
      'Everything in Pro',
      'Up to 5 team members',
      'Shared sheets & collaboration',
      'Team management dashboard',
      'Activity logs',
      'Priority support',
    ],
    limits: {
      inventoryItems: -1,
      staffMembers: -1,
      bookingsPerMonth: -1,
      teamMembers: 5,
    },
  },
} as const;

export type PlanType = keyof typeof SUBSCRIPTION_PLANS;

export const getPlanFromPriceId = (priceId: string): PlanType | null => {
  const entry = Object.entries(SUBSCRIPTION_PLANS).find(
    ([, plan]) => plan.priceId === priceId,
  );
  return entry ? (entry[0] as PlanType) : null;
};
