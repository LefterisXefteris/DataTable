import { getTranslations, setRequestLocale } from 'next-intl/server';
import Image from 'next/image';
import Link from 'next/link';

import { DashboardNav } from '@/components/DashboardNav';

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
            <Image
              src="/logo.png"
              alt="DataTable"
              width={140}
              height={40}
              className="h-10 w-auto object-contain"
              priority
            />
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
