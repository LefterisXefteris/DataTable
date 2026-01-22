// src/app/[locale]/(auth)/pricing/page.tsx
'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SUBSCRIPTION_PLANS } from '@/libs/Stripe';
import { PricingCard } from './PricingCard';

export default function PricingPage() {
  const t = useTranslations('Pricing');
  const [billingInterval, setBillingInterval] = useState<'month' | 'year'>('month');

  // We can't fetch subscription server-side easily in client component
  // For now, we'll assume no active subscription or let the webhook handle upgrades
  // In a real app, you'd fetch this via API or pass as prop from layout
  const currentPlan = 'free'; // Default for display purposes

  return (
    <div className="min-h-screen bg-linear-to-br from-zinc-950 via-zinc-900 to-zinc-950">
      {/* Animated background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-red-900/20 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,var(--tw-gradient-stops))] from-red-950/20 via-transparent to-transparent" />

      {/* Floating orbs */}
      <div className="absolute top-1/4 left-1/4 h-96 w-96 animate-pulse rounded-full bg-red-500/10 blur-3xl" />
      <div className="absolute right-1/4 bottom-1/4 h-96 w-96 animate-pulse rounded-full bg-red-500/10 blur-3xl [animation-delay:2s]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-zinc-100 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-4 text-lg text-zinc-400">
            {t('description')}
          </p>

          {/* Billing Toggle */}
          <div className="mt-8 flex justify-center">
            <div className="relative flex items-center rounded-full bg-zinc-900 p-1 ring-1 ring-white/10">
              <button
                type="button"
                onClick={() => setBillingInterval('month')}
                className={`flex items-center gap-2 rounded-full px-6 py-2 text-sm font-medium transition-all ${
                  billingInterval === 'month'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('monthly')}
              </button>
              <button
                type="button"
                onClick={() => setBillingInterval('year')}
                className={`flex items-center gap-2 rounded-full px-6 py-2 text-sm font-medium transition-all ${
                  billingInterval === 'year'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('yearly')}
                <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] text-red-400">
                  {t('save_text')}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="mt-16 grid gap-8 md:grid-cols-3 lg:mx-auto lg:max-w-6xl">
          {/* Free Plan */}
          <PricingCard
            plan="FREE"
            name={SUBSCRIPTION_PLANS.FREE.name}
            price={SUBSCRIPTION_PLANS.FREE.price}
            features={SUBSCRIPTION_PLANS.FREE.features}
            currentPlan={currentPlan}
            isPopular={false}
          />

          {/* Pro Plan */}
          <PricingCard
            plan="PRO"
            name={SUBSCRIPTION_PLANS.PRO.name}
            price={billingInterval === 'year' ? 20 : SUBSCRIPTION_PLANS.PRO.price}
            interval={billingInterval}
            priceId={
              billingInterval === 'year'
                ? SUBSCRIPTION_PLANS.PRO.priceIdYearly
                : SUBSCRIPTION_PLANS.PRO.priceId
            }
            features={SUBSCRIPTION_PLANS.PRO.features}
            currentPlan={currentPlan}
            isPopular={false}
          />

          {/* Teams Plan */}
          <PricingCard
            plan="TEAMS"
            name={SUBSCRIPTION_PLANS.TEAMS.name}
            price={billingInterval === 'year' ? 41 : SUBSCRIPTION_PLANS.TEAMS.price}
            interval={billingInterval}
            priceId={
              billingInterval === 'year'
                ? SUBSCRIPTION_PLANS.TEAMS.priceIdYearly
                : SUBSCRIPTION_PLANS.TEAMS.priceId
            }
            features={SUBSCRIPTION_PLANS.TEAMS.features}
            currentPlan={currentPlan}
            isPopular={true}
          />
        </div>

        {/* FAQ or Additional Info */}
        <div className="mt-16 rounded-2xl border border-red-500/30 bg-zinc-900/50 p-8 backdrop-blur-xl">
          <h2 className="text-2xl font-bold text-zinc-100">
            {t('faq_title')}
          </h2>
          <div className="mt-6 space-y-4">
            <div>
              <h3 className="font-semibold text-zinc-200">{t('faq_1_q')}</h3>
              <p className="mt-1 text-zinc-400">
                {t('faq_1_a')}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-zinc-200">{t('faq_2_q')}</h3>
              <p className="mt-1 text-zinc-400">
                {t('faq_2_a')}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-zinc-200">{t('faq_3_q')}</h3>
              <p className="mt-1 text-zinc-400">
                {t('faq_3_a')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
