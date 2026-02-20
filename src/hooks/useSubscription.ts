// src/hooks/useSubscription.ts
'use client';

// Agentic mode: All features unlocked by default
export function getSubscription() {
  const hasFeature = (_feature: 'unlimited_inventory' | 'unlimited_staff' | 'unlimited_bookings' | 'analytics' | 'multi_location'): boolean => {
    return true;
  };

  const canAddItem = (_currentCount: number): boolean => {
    return true; // unlimited
  };

  return {
    subscription: {
      plan: 'AGENT',
      status: 'active',
      stripeCurrentPeriodEnd: null,
    },
    loading: false,
    error: null,
    hasFeature,
    canAddItem,
    isActive: true,
  };
}
