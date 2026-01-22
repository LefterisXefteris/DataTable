import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';

import { desc, eq, inArray } from 'drizzle-orm';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';

import { db } from '@/libs/DB';
import { customSheets, teamMembers } from '@/models/Schema';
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

  // Fetch user's sheets and team sheets in parallel
  const [userSheets, teamMembership] = await Promise.all([
    db
      .select()
      .from(customSheets)
      .where(eq(customSheets.userId, userId))
      .orderBy(desc(customSheets.createdAt)),
    db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1),
  ]);

  let teamSheets: typeof userSheets = [];

  // If user is in a team, fetch team sheets
  if (teamMembership[0]) {
    const allMembers = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamMembership[0].teamId));

    const teamMemberIds = allMembers
      .map(m => m.userId)
      .filter(id => id !== userId); // Exclude current user (already fetched)

    if (teamMemberIds.length > 0) {
      teamSheets = await db
        .select()
        .from(customSheets)
        .where(inArray(customSheets.userId, teamMemberIds))
        .orderBy(desc(customSheets.createdAt));
    }
  }

  // Combine and transform for UI
  const allSheets = [...userSheets, ...teamSheets];

  const initialSheets = allSheets.map((dbSheet: any) => {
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
