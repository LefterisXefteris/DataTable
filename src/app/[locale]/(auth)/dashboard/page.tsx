import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';

import { and, eq, gte, lte } from 'drizzle-orm';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from '@/libs/DB';
import { staffRota } from '@/models/Schema';
import { SpreadSheet } from '../../DataTableUI';

// Enable caching for this route - revalidate every 5 minutes
// export const revalidate = CACHE_TIMES.MEDIUM;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'Dashboard',
  });

  return {
    title: t('meta_title'),
  };
}

// Cached database query for staff rota
const getStaffRotaData = cache(async (userId: string, weekStart: string, weekEnd: string) => {
  return await db
    .select()
    .from(staffRota)
    .where(
      and(
        eq(staffRota.userId, userId),
        gte(staffRota.shiftDate, weekStart),
        lte(staffRota.shiftDate, weekEnd),
      ),
    );
});

export default async function Dashboard() {
  // Get the current user from Clerk
  const { userId } = await auth();

  // Redirect to sign-in if not authenticated
  if (!userId) {
    redirect('/sign-in');
  }

  // Get current week start date (Monday) for staff rota
  const getWeekStartDate = (date = new Date()) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    d.setDate(diff);
    return d.toISOString().split('T')[0] as string;
  };

  const weekStart = getWeekStartDate();
  const weekStartDate = new Date(weekStart);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekEndDate.getDate() + 6);
  const weekEnd = weekEndDate.toISOString().split('T')[0] as string;

  // Only load Staff Rota - users can create custom sheets for everything else
  // This query is cached using React's cache() function
  const staffRotaData = await getStaffRotaData(userId, weekStart, weekEnd);

  return (
    <SpreadSheet
      staffRotaData={staffRotaData}
    />
  );
}
