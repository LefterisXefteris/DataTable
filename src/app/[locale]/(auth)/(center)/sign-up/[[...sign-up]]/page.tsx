import type { Metadata } from 'next';
import { SignUp } from '@clerk/nextjs';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getI18nPath } from '@/utils/Helpers';

type ISignUpPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: ISignUpPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'SignUp',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function SignUpPage(props: ISignUpPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <div className="relative">
      {/* Neon glow container */}
      <div className="absolute inset-0 -z-10 animate-pulse rounded-2xl bg-red-500/20 blur-2xl" />

      <SignUp
        path={getI18nPath('/sign-up', locale)}
        appearance={{
          elements: {
            rootBox: 'mx-auto',
            card: 'bg-zinc-900/80 backdrop-blur-xl border border-red-500/30 shadow-2xl shadow-red-500/20',
            headerTitle: 'text-zinc-100',
            headerSubtitle: 'text-zinc-400',
            socialButtonsBlockButton: 'bg-zinc-800/50 border border-red-500/20 text-zinc-100 hover:bg-red-500/10 hover:border-red-500/40 transition-all',
            socialButtonsBlockButtonText: 'text-zinc-100 font-medium',
            dividerLine: 'bg-red-500/20',
            dividerText: 'text-zinc-500',
            formFieldLabel: 'text-zinc-300',
            formFieldInput: 'bg-zinc-800/50 border-red-500/30 text-zinc-100 placeholder:text-zinc-500 focus:border-red-500/60 focus:ring-red-500/20',
            formButtonPrimary: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-medium shadow-lg shadow-red-500/30 transition-all',
            footerActionLink: 'text-red-400 hover:text-red-300 transition-colors',
            identityPreviewText: 'text-zinc-300',
            identityPreviewEditButtonIcon: 'text-red-400',
            formFieldInputShowPasswordButton: 'text-zinc-400 hover:text-red-400',
            otpCodeFieldInput: 'bg-zinc-800/50 border-red-500/30 text-zinc-100 focus:border-red-500/60',
            formResendCodeLink: 'text-red-400 hover:text-red-300',
            footer: 'bg-transparent',
            footerActionText: 'text-zinc-400',
          },
        }}
      />
    </div>
  );
};
