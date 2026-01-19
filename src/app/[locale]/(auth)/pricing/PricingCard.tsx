// src/app/[locale]/(auth)/pricing/PricingCard.tsx
'use client';

import { Check, Loader2 } from 'lucide-react';
import { useState } from 'react';

type PricingCardProps = {
  plan: string;
  name: string;
  price: number;
  interval?: 'month' | 'year';
  priceId?: string;
  features: readonly string[];
  currentPlan: string;
  isPopular?: boolean;
};

export function PricingCard({
  plan,
  name,
  price,
  interval = 'month',
  priceId,
  features,
  currentPlan,
  isPopular = false,
}: PricingCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const isCurrentPlan = currentPlan.toUpperCase() === plan;

  const handleSubscribe = async () => {
    if (!priceId) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          plan,
        }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error creating checkout session:', error);
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-zinc-900/50 p-8 backdrop-blur-xl transition-all hover:scale-105 ${
        isPopular
          ? 'border-red-500/50 shadow-2xl shadow-red-500/30'
          : 'border-red-500/30 hover:border-red-500/50'
      }`}
    >
      {/* Popular badge */}
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 transform">
          <span className="rounded-full bg-linear-to-r from-red-600 to-red-700 px-4 py-1 text-sm font-medium text-white shadow-lg shadow-red-500/50">
            Most Popular
          </span>
        </div>
      )}

      {/* Neon glow effect */}
      {isPopular && (
        <div className="absolute inset-0 -z-10 animate-pulse rounded-2xl bg-red-500/20 blur-xl" />
      )}

      {/* Current plan badge */}
      {isCurrentPlan && (
        <div className="mb-4 inline-flex w-fit rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400">
          Current Plan
        </div>
      )}

      <h3 className="text-2xl font-bold text-zinc-100">{name}</h3>

      <div className="mt-4 flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="text-5xl font-bold text-zinc-100">
            £
            {price}
          </span>
          <span className="text-zinc-400">/month</span>
        </div>
        {interval === 'year' && price > 0 && (
          <span className="mt-1 text-xs text-green-400">
            Billed £
            {price * 12}
            {' '}
            yearly
          </span>
        )}
      </div>

      <ul className="mt-8 flex-1 space-y-4">
        {features.map(feature => (
          <li key={feature} className="flex items-start gap-3">
            <Check className="mt-0.5 size-5 shrink-0 text-red-400" />
            <span className="text-sm text-zinc-300">{feature}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={handleSubscribe}
        disabled={isLoading || isCurrentPlan || !priceId}
        className={`mt-8 w-full rounded-lg px-6 py-3 font-medium transition-all ${
          isCurrentPlan
            ? 'cursor-not-allowed bg-zinc-800 text-zinc-500'
            : isPopular
              ? 'bg-linear-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-500/30 hover:from-red-500 hover:to-red-600'
              : 'border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20'
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {isLoading
          ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="size-5 animate-spin" />
                Loading...
              </span>
            )
          : isCurrentPlan
            ? (
                'Current Plan'
              )
            : plan === 'FREE'
              ? (
                  'Get Started'
                )
              : (
                  'Subscribe'
                )}
      </button>
    </div>
  );
}
