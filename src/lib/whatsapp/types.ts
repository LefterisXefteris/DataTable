/**
 * WhatsApp Integration Types
 *
 * This file contains all TypeScript types and interfaces used
 * throughout the WhatsApp integration.
 */

/**
 * Represents a phone number in E.164 format
 * Example: "+12025551234"
 */
export type PhoneNumber = string;

/**
 * Options for sending a WhatsApp message
 */
export type SendMessageOptions = {
  /** Recipient phone number in E.164 format (e.g., +1234567890) */
  to: PhoneNumber;
  /** Text message content (optional if sending media) */
  body?: string;
  /** URL to image or media file (optional) */
  mediaUrl?: string;
};

/**
 * Success response from sending a WhatsApp message
 */
export type SendMessageResponse = {
  /** Whether the message was sent successfully */
  success: true;
  /** Unique message identifier from Vonage */
  messageId: string;
  /** Status of the message (usually 'sent' or 'queued') */
  status: string;
};

/**
 * Error response from sending a WhatsApp message
 */
export type SendMessageError = {
  /** Whether the message failed */
  success: false;
  /** Error message describing what went wrong */
  error: string;
  /** Error code (if available) */
  code?: string;
};

/**
 * Vonage API configuration
 */
export type VonageConfig = {
  /** Vonage API Key */
  apiKey: string;
  /** Vonage API Secret */
  apiSecret: string;
  /** WhatsApp sender number (digits only, no +) */
  whatsappNumber: string;
};
