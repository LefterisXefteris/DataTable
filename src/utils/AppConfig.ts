import type { LocalizationResource } from '@clerk/types';
import type { LocalePrefixMode } from 'next-intl/routing';
import { enUS, frFR } from '@clerk/localizations';

const localePrefix: LocalePrefixMode = 'as-needed';

// FIXME: Update this configuration file based on your project information
export const AppConfig = {
  name: 'Nextjs Starter',
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  localePrefix,
};

// Custom Clerk localizations with DataTable branding
const customEnUS: LocalizationResource = {
  ...enUS,
  signIn: {
    ...enUS.signIn,
    start: {
      ...enUS.signIn?.start,
      title: 'Sign in to DataTable',
      subtitle: 'Welcome back! Please sign in to continue',
    },
  },
  signUp: {
    ...enUS.signUp,
    start: {
      ...enUS.signUp?.start,
      title: 'Create your DataTable account',
      subtitle: 'Welcome! Please fill in the details to get started',
    },
  },
};

const customFrFR: LocalizationResource = {
  ...frFR,
  signIn: {
    ...frFR.signIn,
    start: {
      ...frFR.signIn?.start,
      title: 'Connexion à DataTable',
      subtitle: 'Bon retour! Veuillez vous connecter pour continuer',
    },
  },
  signUp: {
    ...frFR.signUp,
    start: {
      ...frFR.signUp?.start,
      title: 'Créez votre compte DataTable',
      subtitle: 'Bienvenue! Veuillez remplir les détails pour commencer',
    },
  },
};

const supportedLocales: Record<string, LocalizationResource> = {
  en: customEnUS,
  fr: customFrFR,
};

export const ClerkLocalizations = {
  defaultLocale: customEnUS,
  supportedLocales,
};
