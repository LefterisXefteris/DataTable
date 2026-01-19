/**
 * Custom Error Classes for WhatsApp Integration
 *
 * These custom errors make it easier to handle different types of failures
 * and provide better error messages to users.
 */

/**
 * Base error class for all WhatsApp-related errors
 */
export class WhatsAppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WhatsAppError';
  }
}

/**
 * Thrown when Vonage API credentials are missing or invalid
 *
 * Example:
 * ```ts
 * if (!apiKey) {
 *   throw new VonageConfigError('Missing API key');
 * }
 * ```
 */
export class VonageConfigError extends WhatsAppError {
  constructor(message: string) {
    super(message);
    this.name = 'VonageConfigError';
  }
}

/**
 * Thrown when a phone number is invalid
 *
 * Example:
 * ```ts
 * if (!phoneNumber.startsWith('+')) {
 *   throw new InvalidPhoneNumberError('Phone number must start with +');
 * }
 * ```
 */
export class InvalidPhoneNumberError extends WhatsAppError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPhoneNumberError';
  }
}

/**
 * Thrown when sending a message fails
 *
 * Example:
 * ```ts
 * try {
 *   await sendMessage();
 * } catch (error) {
 *   throw new MessageSendError('Failed to send message', error);
 * }
 * ```
 */
export class MessageSendError extends WhatsAppError {
  /** Original error that caused the failure */
  public override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'MessageSendError';
    this.cause = cause;
  }
}
