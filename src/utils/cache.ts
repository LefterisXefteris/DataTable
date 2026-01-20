/**
 * Cache Utilities
 *
 * Helpers for implementing caching throughout the application.
 * Uses Next.js built-in caching mechanisms.
 */

/**
 * Cache duration constants (in seconds)
 *
 * Use these for consistent cache times across the app
 */
export const CACHE_TIMES = {
  NONE: 0,
  SHORT: 60, // 1 minute - for frequently changing data
  MEDIUM: 300, // 5 minutes - for moderately stable data
  LONG: 3600, // 1 hour - for rarely changing data
  DAY: 86400, // 24 hours - for very stable data
} as const;

/**
 * Cache-Control header configurations
 *
 * Use these for API route responses
 */
export const CACHE_HEADERS = {
  /**
   * No caching - always fetch fresh data
   */
  NONE: {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  },

  /**
   * Short cache - 30 seconds for frequently changing data
   * Reduces DB load while keeping data reasonably fresh
   */
  SHORT: {
    'Cache-Control': 'private, s-maxage=30, stale-while-revalidate=60',
  },

  /**
   * Medium cache (Disabled)
   */
  MEDIUM: {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },

  /**
   * Long cache (Disabled)
   */
  LONG: {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },

  /**
   * Day cache (Disabled)
   */
  DAY: {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },
} as const;

/**
 * Example usage in API routes:
 *
 * ```typescript
 * import { CACHE_HEADERS } from '@/utils/cache';
 *
 * export async function GET() {
 *   const data = await fetchData();
 *   return NextResponse.json(data, {
 *     headers: CACHE_HEADERS.MEDIUM
 *   });
 * }
 * ```
 */

/**
 * Example usage in server components:
 *
 * ```typescript
 * import { CACHE_TIMES } from '@/utils/cache';
 *
 * export const revalidate = CACHE_TIMES.MEDIUM;
 *
 * export default async function Page() {
 *   // Component code
 * }
 * ```
 */
