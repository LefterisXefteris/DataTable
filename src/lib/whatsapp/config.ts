/**
 * Configuration Utility for WhatsApp Integration
 *
 * Handles loading and validating environment variables.
 * All config logic is centralized here.
 */

import type { VonageConfig } from './types';
import { ENV_KEYS, ERROR_MESSAGES } from './constants';
import { VonageConfigError } from './errors';

/**
 * Loads Vonage configuration from environment variables
 *
 * This function reads the necessary environment variables and validates them.
 * If any required variables are missing, it throws a clear error.
 *
 * @returns Validated Vonage configuration
 * @throws {VonageConfigError} If required environment variables are missing
 *
 * @example
 * ```ts
 * try {
 *   const config = getVonageConfig();
 *   console.log('API Key:', config.apiKey);
 * } catch (error) {
 *   console.error('Configuration error:', error.message);
 * }
 * ```
 */
export function getVonageConfig(): VonageConfig {
  const apiKey = process.env[ENV_KEYS.API_KEY];
  const apiSecret = process.env[ENV_KEYS.API_SECRET];
  const whatsappNumber = process.env[ENV_KEYS.WHATSAPP_NUMBER];

  // Validate API credentials
  if (!apiKey || !apiSecret) {
    throw new VonageConfigError(ERROR_MESSAGES.MISSING_CREDENTIALS);
  }

  // Validate WhatsApp number
  if (!whatsappNumber) {
    throw new VonageConfigError(ERROR_MESSAGES.MISSING_WHATSAPP_NUMBER);
  }

  return {
    apiKey,
    apiSecret,
    whatsappNumber,
  };
}

/**
 * Checks if Vonage is properly configured
 *
 * Use this for non-critical checks where you don't want to throw an error.
 *
 * @returns true if all required config is present, false otherwise
 *
 * @example
 * ```ts
 * if (isVonageConfigured()) {
 *   console.log('WhatsApp is ready!');
 * } else {
 *   console.log('Please configure Vonage credentials');
 * }
 * ```
 */
export function isVonageConfigured(): boolean {
  try {
    getVonageConfig();
    return true;
  } catch {
    return false;
  }
}
