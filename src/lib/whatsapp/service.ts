/**
 * WhatsApp Service - Main API for sending WhatsApp messages
 *
 * This is the main file you'll use to send WhatsApp messages.
 * All the complex Vonage API logic is handled here.
 *
 * Quick Start:
 * ```ts
 * import { sendWhatsAppMessage } from '@/lib/whatsapp/service';
 *
 * await sendWhatsAppMessage({
 *   to: '+12025551234',
 *   body: 'Hello from WhatsApp!',
 * });
 * ```
 */

import type { SendMessageOptions, SendMessageResponse } from './types';
import { Vonage } from '@vonage/server-sdk';
import { getVonageConfig } from './config';
import { ERROR_MESSAGES, MESSAGE_TEMPLATES } from './constants';
import { MessageSendError } from './errors';
import { stripPlusSign, validatePhoneNumber } from './validation';

// Singleton Vonage client instance
// We reuse the same client for all requests for better performance
let vonageClient: Vonage | null = null;

/**
 * Gets or creates a Vonage client instance
 *
 * This function ensures we only create one Vonage client
 * and reuse it for all API calls.
 *
 * @returns Configured Vonage client
 * @throws {VonageConfigError} If configuration is missing
 *
 * @internal
 */
function getVonageClient(): Vonage {
  // Return existing client if already created
  if (vonageClient) {
    return vonageClient;
  }

  // Load and validate configuration
  const config = getVonageConfig();

  // Create new Vonage client
  vonageClient = new Vonage({
    apiKey: config.apiKey,
    apiSecret: config.apiSecret,
  });

  return vonageClient;
}

/**
 * Sends a WhatsApp message (text or image)
 *
 * This is the main function for sending WhatsApp messages.
 * It handles validation, formatting, and error handling automatically.
 *
 * @param options - Message options (recipient, text, media)
 * @returns Success response with message ID
 * @throws {InvalidPhoneNumberError} If phone number is invalid
 * @throws {VonageConfigError} If configuration is missing
 * @throws {MessageSendError} If sending fails
 *
 * @example Send a text message
 * ```ts
 * const result = await sendWhatsAppMessage({
 *   to: '+12025551234',
 *   body: 'Hello from WhatsApp!',
 * });
 * console.log('Message ID:', result.messageId);
 * ```
 *
 * @example Send an image with caption
 * ```ts
 * const result = await sendWhatsAppMessage({
 *   to: '+12025551234',
 *   body: 'Check out this image!',
 *   mediaUrl: 'https://example.com/image.png',
 * });
 * ```
 */
export async function sendWhatsAppMessage(
  options: SendMessageOptions,
): Promise<SendMessageResponse> {
  // Step 1: Validate the phone number
  validatePhoneNumber(options.to);

  // Step 2: Get configured Vonage client
  const client = getVonageClient();
  const config = getVonageConfig();

  // Step 3: Format phone number for Vonage (remove + sign)
  const recipientNumber = stripPlusSign(options.to);

  // Step 4: Build message data for Vonage API
  const messageData: any = {
    from: config.whatsappNumber,
    to: recipientNumber,
    channel: 'whatsapp',
    message_type: options.mediaUrl ? 'image' : 'text',
  };

  // Add content based on message type
  if (options.mediaUrl) {
    // Image message with optional caption
    messageData.image = {
      url: options.mediaUrl,
      caption: options.body || '',
    };
  } else if (options.body) {
    // Text-only message
    messageData.text = options.body;
  }

  // Step 5: Send the message
  try {
    const response = await client.messages.send(messageData);

    return {
      success: true,
      messageId: response.messageUUID,
      status: 'sent',
    };
  } catch (error) {
    // Wrap the error in a custom error for better debugging
    throw new MessageSendError(ERROR_MESSAGES.SEND_FAILED, error);
  }
}

/**
 * Sends a staff rota image to WhatsApp
 *
 * This is a convenience function specifically for sending staff rotas.
 * It uses a predefined message template.
 *
 * @param phoneNumber - Recipient phone number in E.164 format
 * @param imageUrl - URL of the staff rota image
 * @param customCaption - Optional custom caption (uses default if not provided)
 * @returns Success response with message ID
 *
 * @example
 * ```ts
 * const result = await sendStaffRotaToWhatsApp(
 *   '+12025551234',
 *   'https://yourapp.com/api/staff-rota/image.png'
 * );
 * ```
 */
export async function sendStaffRotaToWhatsApp(
  phoneNumber: string,
  imageUrl: string,
  customCaption?: string,
): Promise<SendMessageResponse> {
  // Generate timestamp for default message
  const timestamp = new Date().toLocaleString();

  // Use custom caption or default template
  const caption = customCaption || MESSAGE_TEMPLATES.STAFF_ROTA(timestamp);

  // Send the message
  return sendWhatsAppMessage({
    to: phoneNumber,
    body: caption,
    mediaUrl: imageUrl,
  });
}
