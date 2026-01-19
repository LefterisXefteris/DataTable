// src/hooks/useSubscription.ts
'use client';

import { useEffect, useState } from 'react';

type Subscription = {
  plan: string;
  status: string;
  stripeCurrentPeriodEnd: string | null;
};

export function useSubscription() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/subscription')
      .then(res => res.json())
      .then((data) => {
        setSubscription(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching subscription:', err);
        setError('Failed to load subscription');
        setLoading(false);
      });
  }, []);

  const hasFeature = (feature: 'unlimited_inventory' | 'unlimited_staff' | 'unlimited_bookings' | 'whatsapp' | 'analytics' | 'multi_location'): boolean => {
    if (!subscription) {
      return false;
    }

    const plan = subscription.plan.toUpperCase();

    switch (feature) {
      case 'unlimited_inventory':
        return ['PRO', 'ENTERPRISE'].includes(plan);
      case 'unlimited_staff':
        return ['PRO', 'ENTERPRISE'].includes(plan);
      case 'unlimited_bookings':
        return ['BASIC', 'PRO', 'ENTERPRISE'].includes(plan);
      case 'whatsapp':
        return ['BASIC', 'PRO', 'ENTERPRISE'].includes(plan);
      case 'analytics':
        return ['PRO', 'ENTERPRISE'].includes(plan);
      case 'multi_location':
        return ['PRO', 'ENTERPRISE'].includes(plan);
      default:
        return false;
    }
  };

  const canAddItem = (currentCount: number): boolean => {
    if (!subscription) {
      return false;
    }

    const plan = subscription.plan.toUpperCase();

    switch (plan) {
      case 'FREE':
        return currentCount < 50;
      case 'BASIC':
        return currentCount < 500;
      case 'PRO':
      case 'ENTERPRISE':
        return true; // unlimited
      default:
        return false;
    }
  };

  return {
    subscription,
    loading,
    error,
    hasFeature,
    canAddItem,
    isActive: subscription?.status === 'active' || subscription?.plan === 'free',
  };
}
