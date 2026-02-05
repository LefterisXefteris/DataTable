/**
 * Rate Limiting Middleware
 *
 * Simple in-memory rate limiter for API routes.
 * For production, consider using @upstash/ratelimit with Redis.
 */

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

// In-memory store (cleared on server restart)
const rateLimitStore = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt < now) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export type RateLimitConfig = {
  /** Maximum number of requests allowed in the window */
  maxRequests: number;
  /** Time window in seconds */
  windowSeconds: number;
};

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds?: number;
};

/**
 * Check if a request should be rate limited
 *
 * @param identifier - Unique identifier (e.g., userId, IP address)
 * @param config - Rate limit configuration
 * @returns Result indicating if request is allowed
 *
 * @example
 * ```ts
 * const result = checkRateLimit(userId, { maxRequests: 10, windowSeconds: 60 });
 * if (!result.success) {
 *   return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
 * }
 * ```
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
): RateLimitResult {
  const now = Date.now();
  const windowMs = config.windowSeconds * 1000;
  const key = identifier;

  const entry = rateLimitStore.get(key);

  // No existing entry or expired - create new
  if (!entry || entry.resetAt < now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      success: true,
      remaining: config.maxRequests - 1,
      resetAt: now + windowMs,
    };
  }

  // Check if limit exceeded
  if (entry.count >= config.maxRequests) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  // Increment count
  entry.count += 1;
  rateLimitStore.set(key, entry);

  return {
    success: true,
    remaining: config.maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * Rate limit configurations for different endpoints
 */
export const RATE_LIMITS = {
  /** AI Chat - 10 requests per minute */
  AI_CHAT: { maxRequests: 10, windowSeconds: 60 },

  /** Stripe Checkout - 5 requests per minute */
  STRIPE_CHECKOUT: { maxRequests: 5, windowSeconds: 60 },

  /** General API - 100 requests per minute */
  GENERAL: { maxRequests: 100, windowSeconds: 60 },

  /** Sheet Creation - 20 per minute */
  SHEET_CREATE: { maxRequests: 20, windowSeconds: 60 },

  /** AI Sheet Optimization - 10 per minute */
  OPTIMIZE_SHEET: { maxRequests: 10, windowSeconds: 60 },
} as const;
