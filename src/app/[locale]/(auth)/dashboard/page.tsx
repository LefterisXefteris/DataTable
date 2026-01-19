import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';

import { desc, eq } from 'drizzle-orm';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';

import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';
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

// ... other imports

export default async function Dashboard() {
  // Get the current user from Clerk
  const { userId } = await auth();

  // Redirect to sign-in if not authenticated
  if (!userId) {
    redirect('/sign-in');
  }

  // Fetch sheets server-side
  const userSheets = await db
    .select()
    .from(customSheets)
    .where(eq(customSheets.userId, userId))
    .orderBy(desc(customSheets.createdAt));

  // Transform for UI
  const initialSheets = userSheets.map((dbSheet: any) => {
    const displayRows = (dbSheet.rows || []).map((row: Record<string, any>, index: number) => ({
      id: -(Date.now() + index), // Simple negative ID generation for display
      isNew: false,
      isDeleted: false,
      ...row,
    }));

    return {
      id: Number(dbSheet.id), // Ensure number
      name: dbSheet.sheetName,
      data: displayRows,
      columns: dbSheet.columns || [],
      sheetType: 'custom',
      isCore: false,
      pagination: { pageSize: 50, currentPage: 1, type: 'none' }, // Default pagination
    };
  });

  return (
    <SpreadSheet initialSheets={initialSheets as any} />
  );
}
