import { setRequestLocale } from 'next-intl/server';
import { LandingPage } from '@/components/landing/LandingPage';

export default async function Page(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;

  // Enable static rendering
  setRequestLocale(locale);

  return <LandingPage />;
}
