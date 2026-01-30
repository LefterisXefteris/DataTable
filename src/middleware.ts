import type { NextFetchEvent, NextRequest } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';
import { routing } from './libs/I18nRouting';

const handleI18nRouting = createMiddleware(routing);

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/:locale/dashboard(.*)',
  '/pricing(.*)',
  '/:locale/pricing(.*)',
]);

const isAuthPage = createRouteMatcher([
  '/sign-in(.*)',
  '/:locale/sign-in(.*)',
  '/sign-up(.*)',
  '/:locale/sign-up(.*)',
]);

export default async function middleware(
  request: NextRequest,
  event: NextFetchEvent,
) {
  // For API routes, run Clerk middleware but skip i18n routing
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Explicitly pass context and allow request to proceed
    return clerkMiddleware((_auth, _req) => {
      return NextResponse.next();
    })(request, event);
  }

  // Note: Arcjet bot protection removed to reduce middleware bundle size
  // It was causing the Edge Function to exceed the 1MB limit on Vercel free tier
  // Re-enable by adding @arcjet/next if you upgrade to a paid plan

  // Clerk keyless mode doesn't work with i18n, conditional checks
  if (isAuthPage(request) || isProtectedRoute(request)) {
    return clerkMiddleware(async (auth, req) => {
      if (req.nextUrl.pathname.includes('/dashboard')) {
        const authObj = await auth();
        if (!authObj.userId) {
          return authObj.redirectToSignIn({ returnBackUrl: req.url });
        }
      }

      return handleI18nRouting(req);
    })(request, event);
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: '/((?!_next|_vercel|monitoring|.*\\..*).*)',
};
