import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Outfit } from 'next/font/google';

import Link from 'next/link';

import { DashboardNav } from '@/components/DashboardNav';

const outfit = Outfit({ subsets: ['latin'] });

export default async function DashboardLayout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations({
    locale,
    namespace: 'DashboardLayout',
  });

  return (
    <div className="flex h-screen flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-border bg-background px-4 py-3 shadow-md md:px-6">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/dashboard/" className="mr-6 flex items-center gap-2 transition-opacity hover:opacity-80">
            <div className="flex items-center gap-2">
              <span className={`${outfit.className} text-3xl font-bold tracking-tight text-foreground`}>
                DataTable
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <DashboardNav
            userProfileText={t('user_profile_link')}
          />
        </div>
      </header>

      {/* Main Content - Full Width */}
      <main className="flex-1 overflow-hidden">
        {props.children}
      </main>
    </div>
  );
}
