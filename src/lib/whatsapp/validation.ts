/**
 * Validation Utilities for WhatsApp Integration
 *
 * All validation logic is centralized here for reusability
 * and easier testing.
 */

import type { PhoneNumber } from './types';
import { ERROR_MESSAGES, PHONE_NUMBER, REGEX } from './constants';
import { InvalidPhoneNumberError } from './errors';

/**
 * Validates if a phone number is in E.164 format
 *
 * E.164 format: +[country code][number]
 * Examples:
 * - Valid: +12025551234, +447911123456
 * - Invalid: 1234567890, (123) 456-7890
 *
 * @param phoneNumber - The phone number to validate
 * @returns true if valid, false otherwise
 *
 * @example
 * ```ts
 * if (isValidPhoneNumber('+12025551234')) {
 *   console.log('Valid!');
 * }
 * ```
 */
export function isValidPhoneNumber(phoneNumber: string): phoneNumber is PhoneNumber {
  return REGEX.E164_PHONE.test(phoneNumber);
}

/**
 * Validates a phone number and throws an error if invalid
 *
 * Use this when you want to fail fast if the phone number is invalid.
 *
 * @param phoneNumber - The phone number to validate
 * @throws {InvalidPhoneNumberError} If the phone number is invalid
 *
 * @example
 * ```ts
 * try {
 *   validatePhoneNumber('+12025551234');
 *   // Phone number is valid, continue
 * } catch (error) {
 *   console.error('Invalid phone number:', error.message);
 * }
 * ```
 */
export function validatePhoneNumber(phoneNumber: string): asserts phoneNumber is PhoneNumber {
  // Check if empty
  if (!phoneNumber || !phoneNumber.trim()) {
    throw new InvalidPhoneNumberError(ERROR_MESSAGES.PHONE_NUMBER_REQUIRED);
  }

  // Check if starts with +
  if (!phoneNumber.startsWith('+')) {
    throw new InvalidPhoneNumberError('Phone number must start with + (e.g., +1234567890)');
  }

  // Check minimum length
  if (phoneNumber.length < PHONE_NUMBER.MIN_LENGTH) {
    throw new InvalidPhoneNumberError(ERROR_MESSAGES.PHONE_NUMBER_TOO_SHORT);
  }

  // Check E.164 format
  if (!isValidPhoneNumber(phoneNumber)) {
    throw new InvalidPhoneNumberError(ERROR_MESSAGES.INVALID_PHONE_NUMBER);
  }
}

/**
 * Formats a phone number to E.164 format (basic implementation)
 *
 * Note: For production apps with international users, consider using
 * the libphonenumber-js library for more accurate formatting.
 *
 * @param phoneNumber - The phone number to format
 * @param defaultCountryCode - Default country code if not included (default: '+1')
 * @returns Phone number in E.164 format
 *
 * @example
 * ```ts
 * formatPhoneNumber('2025551234', '+1'); // Returns: '+12025551234'
 * formatPhoneNumber('+447911123456');    // Returns: '+447911123456'
 * ```
 */
export function formatPhoneNumber(
  phoneNumber: string,
  defaultCountryCode = '+1',
): PhoneNumber {
  // Remove all non-digit characters except +
  const cleaned = phoneNumber.replace(/[^\d+]/g, '');

  // If it already starts with +, return as is
  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  // If it starts with country code digits, add +
  if (cleaned.length > 10) {
    return `+${cleaned}`;
  }

  // Otherwise, prepend default country code
  return `${defaultCountryCode}${cleaned}`;
}

/**
 * Removes the + sign from a phone number (used for Vonage API)
 *
 * Vonage expects phone numbers without the + sign in some contexts.
 *
 * @param phoneNumber - Phone number in E.164 format
 * @returns Phone number without + sign
 *
 * @example
 * ```ts
 * stripPlusSign('+12025551234'); // Returns: '12025551234'
 * ```
 */
export function stripPlusSign(phoneNumber: PhoneNumber): string {
  return phoneNumber.replace(/^\+/, '');
}
