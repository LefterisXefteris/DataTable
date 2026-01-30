/**
 * Error Handling Utilities
 *
 * Provides consistent error handling across the application.
 * Use these to standardize error responses.
 */

/**
 * Standard error response format
 */
export type ErrorResponse = {
  success: false;
  error: string;
};

/**
 * Standard success response format
 */
export type SuccessResponse<T = unknown> = {
  success: true;
  data?: T;
};

/**
 * Combined response type (success or error)
 */
export type ApiResponse<T = unknown> = SuccessResponse<T> | ErrorResponse;

/**
 * Wraps an async function with try-catch and returns standardized response
 *
 * This eliminates the need for try-catch blocks everywhere.
 *
 * @param fn - Async function to execute
 * @param errorMessage - Custom error message (optional)
 * @returns Success response with data or error response
 *
 * @example
 * ```ts
 * export async function saveData(data: MyData) {
 *   return withErrorHandling(async () => {
 *     const result = await db.insert(table).values(data);
 *     return result;
 *   }, 'Failed to save data');
 * }
 *
 * // Usage:
 * const response = await saveData(myData);
 * if (response.success) {
 *   console.log('Saved!', response.data);
 * } else {
 *   console.error('Error:', response.error);
 * }
 * ```
 */
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  errorMessage?: string,
): Promise<ApiResponse<T>> {
  try {
    const data = await fn();
    return {
      success: true,
      data,
    };
  } catch (error) {
    // Log the actual error for debugging
    console.error('Error in withErrorHandling:', error);

    // Return user-friendly error message
    return {
      success: false,
      error: errorMessage || (error instanceof Error ? error.message : 'An unexpected error occurred'),
    };
  }
}

/**
 * Creates a success response
 *
 * @param data - Optional data to include
 * @returns Success response
 *
 * @example
 * ```ts
 * return success({ id: 123, name: 'John' });
 * // { success: true, data: { id: 123, name: 'John' } }
 * ```
 */
export function success<T>(data?: T): SuccessResponse<T> {
  return {
    success: true,
    ...(data !== undefined && { data }),
  };
}

/**
 * Creates an error response
 *
 * @param message - Error message
 * @returns Error response
 *
 * @example
 * ```ts
 * if (!userId) {
 *   return error('User not found');
 * }
 * // { success: false, error: 'User not found' }
 * ```
 */
export function error(message: string): ErrorResponse {
  return {
    success: false,
    error: message,
  };
}

/**
 * Type guard to check if response is successful
 *
 * @param response - API response to check
 * @returns true if success, false if error
 *
 * @example
 * ```ts
 * const response = await fetchData();
 * if (isSuccess(response)) {
 *   // TypeScript knows response.data exists here
 *   console.log(response.data);
 * } else {
 *   // TypeScript knows response.error exists here
 *   console.error(response.error);
 * }
 * ```
 */
export function isSuccess<T>(response: ApiResponse<T>): response is SuccessResponse<T> {
  return response.success === true;
}

/**
 * Type guard to check if response is an error
 *
 * @param response - API response to check
 * @returns true if error, false if success
 */
export function isError<T>(response: ApiResponse<T>): response is ErrorResponse {
  return response.success === false;
}

/**
 * Safe error messages that can be shown to users
 */
const SAFE_ERROR_PATTERNS = [
  'Unauthorized',
  'Not found',
  'Invalid',
  'Missing required',
  'Validation failed',
  'Rate limit',
  'already exists',
  'not allowed',
  'subscription required',
  'limit reached',
];

/**
 * Sanitizes an error message to prevent leaking internal details.
 * Only returns the message if it matches known safe patterns.
 *
 * @param err - The error to sanitize
 * @param fallbackMessage - Message to return if error is not safe (default: 'An error occurred')
 * @returns Safe error message
 *
 * @example
 * ```ts
 * catch (err) {
 *   return NextResponse.json(
 *     error(sanitizeError(err, 'Failed to fetch data')),
 *     { status: 500 }
 *   );
 * }
 * ```
 */
export function sanitizeError(
  err: unknown,
  fallbackMessage = 'An error occurred',
): string {
  const message = err instanceof Error ? err.message : String(err);

  // Check if the message contains any safe patterns
  const isSafe = SAFE_ERROR_PATTERNS.some(pattern =>
    message.toLowerCase().includes(pattern.toLowerCase()),
  );

  if (isSafe) {
    // Remove any file paths or stack traces
    return message.split('\n')[0]?.trim() || fallbackMessage;
  }

  // Log the actual error for debugging (server-side only)
  console.error('[Sanitized Error]', err);

  return fallbackMessage;
}
