import type { Metadata } from 'next';
import { SignIn } from '@clerk/nextjs';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getI18nPath } from '@/utils/Helpers';

type ISignInPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: ISignInPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'SignIn',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function SignInPage(props: ISignInPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <div className="relative">
      {/* Neon glow container */}
      <div className="absolute inset-0 -z-10 animate-pulse rounded-2xl bg-indigo-500/20 blur-2xl" />

      <SignIn
        path={getI18nPath('/sign-in', locale)}
        appearance={{
          elements: {
            rootBox: 'mx-auto',
            card: 'bg-zinc-900/60 backdrop-blur-xl border border-white/10 shadow-2xl shadow-indigo-500/10',
            headerTitle: 'text-zinc-100',
            headerSubtitle: 'text-zinc-400',
            socialButtonsBlockButton: 'bg-zinc-800/50 border border-white/5 text-zinc-100 hover:bg-white/5 hover:border-indigo-500/30 transition-all duration-300',
            socialButtonsBlockButtonText: 'text-zinc-100 font-medium',
            dividerLine: 'bg-white/10',
            dividerText: 'text-zinc-500',
            formFieldLabel: 'text-zinc-300',
            formFieldInput: 'bg-zinc-950/50 border-white/10 text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all',
            formButtonPrimary: 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all duration-300',
            footerActionLink: 'text-indigo-400 hover:text-indigo-300 transition-colors',
            identityPreviewText: 'text-zinc-300',
            identityPreviewEditButtonIcon: 'text-indigo-400',
            formFieldInputShowPasswordButton: 'text-zinc-400 hover:text-indigo-400',
            otpCodeFieldInput: 'bg-zinc-950/50 border-white/10 text-zinc-100 focus:border-indigo-500/50',
            formResendCodeLink: 'text-indigo-400 hover:text-indigo-300',
            footer: 'bg-transparent',
            footerActionText: 'text-zinc-400',
          },
        }}
      />
    </div>
  );
};
