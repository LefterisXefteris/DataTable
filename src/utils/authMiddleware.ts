/**
 * Authentication Middleware Utilities
 *
 * Provides reusable functions for checking user authentication.
 * Use these instead of repeating auth() checks everywhere.
 */

import { auth } from '@clerk/nextjs/server';

/**
 * Gets the currently authenticated user ID
 *
 * @returns User ID if authenticated, null otherwise
 *
 * @example
 * ```ts
 * const userId = await getCurrentUserId();
 * if (!userId) {
 *   return { error: 'Please log in' };
 * }
 * ```
 */
export async function getCurrentUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId;
}

/**
 * Requires authentication and returns user ID or throws error
 *
 * Use this when you want to fail fast if user is not authenticated.
 *
 * @returns Authenticated user ID
 * @throws {Error} If user is not authenticated
 *
 * @example
 * ```ts
 * export async function myServerAction() {
 *   const userId = await requireAuth();
 *   // User is guaranteed to be authenticated here
 *   await db.query().where(eq(table.userId, userId));
 * }
 * ```
 */
export async function requireAuth(): Promise<string> {
  const userId = await getCurrentUserId();

  if (!userId) {
    throw new Error('Unauthorized - Please log in to continue');
  }

  return userId;
}

/**
 * Checks if user is authenticated (boolean check)
 *
 * @returns true if user is authenticated, false otherwise
 *
 * @example
 * ```ts
 * if (await isAuthenticated()) {
 *   console.log('User is logged in!');
 * }
 * ```
 */
export async function isAuthenticated(): Promise<boolean> {
  const userId = await getCurrentUserId();
  return userId !== null;
}
