/**
 * WhatsApp Integration - Main Export File
 *
 * This file exports everything you need to use the WhatsApp integration.
 * Import from here to keep your code clean.
 *
 * @example
 * ```ts
 * // Import what you need
 * import { sendWhatsAppMessage, isValidPhoneNumber } from '@/lib/whatsapp';
 *
 * // Use it
 * if (isValidPhoneNumber(phoneNumber)) {
 *   await sendWhatsAppMessage({ to: phoneNumber, body: 'Hello!' });
 * }
 * ```
 */

// Configuration helpers - Check if WhatsApp is set up
export { getVonageConfig, isVonageConfigured } from './config';

// Constants - Useful for building UI or validation
export { ERROR_MESSAGES, MESSAGE_TEMPLATES, PHONE_NUMBER, REGEX } from './constants';

// Errors - Use these for error handling
export {
  InvalidPhoneNumberError,
  MessageSendError,
  VonageConfigError,
  WhatsAppError,
} from './errors';

// Main service functions - These are what you'll use most
export { sendStaffRotaToWhatsApp, sendWhatsAppMessage } from './service';

// Types - Use these for TypeScript type safety
export type {
  PhoneNumber,
  SendMessageError,
  SendMessageOptions,
  SendMessageResponse,
  VonageConfig,
} from './types';

// Validation utilities - Use these to validate phone numbers
export {
  formatPhoneNumber,
  isValidPhoneNumber,
  stripPlusSign,
  validatePhoneNumber,
} from './validation';
