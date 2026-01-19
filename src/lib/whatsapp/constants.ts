/**
 * WhatsApp Integration Constants
 *
 * All configuration values, error messages, and constants
 * are defined here for easy maintenance.
 */

/**
 * Environment variable keys used for Vonage configuration
 */
export const ENV_KEYS = {
  API_KEY: 'VONAGE_API_KEY',
  API_SECRET: 'VONAGE_API_SECRET',
  WHATSAPP_NUMBER: 'VONAGE_WHATSAPP_NUMBER',
} as const;

/**
 * Error messages used throughout the WhatsApp integration
 * Centralized here so they can be easily updated
 */
export const ERROR_MESSAGES = {
  // Configuration errors
  MISSING_CREDENTIALS: 'Missing Vonage credentials. Please set VONAGE_API_KEY and VONAGE_API_SECRET in your environment variables.',
  MISSING_WHATSAPP_NUMBER: 'Missing VONAGE_WHATSAPP_NUMBER environment variable. This should be your Vonage WhatsApp number (e.g., 14155238886)',

  // Validation errors
  INVALID_PHONE_NUMBER: 'Invalid phone number format. Please use E.164 format (e.g., +1234567890)',
  PHONE_NUMBER_REQUIRED: 'Phone number is required in E.164 format (e.g., +1234567890)',
  PHONE_NUMBER_TOO_SHORT: 'Phone number is too short',

  // Send errors
  SEND_FAILED: 'Failed to send WhatsApp message',
} as const;

/**
 * Regular expressions used for validation
 */
export const REGEX = {
  /** E.164 phone number format: +[country code][number] */
  E164_PHONE: /^\+[1-9]\d{1,14}$/,
} as const;

/**
 * Default message templates
 */
export const MESSAGE_TEMPLATES = {
  STAFF_ROTA: (timestamp: string) =>
    `📅 Staff Rota Schedule\n\nGenerated: ${timestamp}\n\n✨ Stay updated with the latest shifts!`,
} as const;

/**
 * Phone number format requirements
 */
export const PHONE_NUMBER = {
  /** Minimum length for a valid phone number */
  MIN_LENGTH: 8,
  /** Maximum length for E.164 format */
  MAX_LENGTH: 16,
} as const;
