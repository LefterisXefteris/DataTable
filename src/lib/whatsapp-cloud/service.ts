/**
 * WhatsApp Cloud API Service
 *
 * Core functions for sending messages to WhatsApp groups using Meta's official API.
 * Supports text messages, images, and specialized messages (staff rota, inventory).
 *
 * IMPORTANT: WhatsApp Business API limits groups to 8 participants.
 */

import type {
  ParsedInviteLink,
  SendCustomNotificationParams,
  SendInventoryUpdateParams,
  SendMessageResult,
  SendStaffRotaParams,
  WhatsAppApiError,
  WhatsAppApiResponse,
  WhatsAppGroupId,
  WhatsAppMessage,
} from './types';
import { validateWhatsAppConfig, whatsappCloudConfig } from './config';

/**
 * Parse WhatsApp group invite link and extract invite code
 *
 * Supported formats:
 * - https://chat.whatsapp.com/InviteCodeHere
 * - http://chat.whatsapp.com/InviteCodeHere (will be upgraded to HTTPS)
 * - chat.whatsapp.com/InviteCodeHere (missing protocol)
 *
 * @param inviteLink - WhatsApp group invite link
 * @returns Parsed invite link information
 */
export function parseInviteLink(inviteLink: string): ParsedInviteLink {
  try {
    // Normalize the URL
    let normalizedUrl = inviteLink.trim();

    // Add protocol if missing
    if (!normalizedUrl.startsWith('http')) {
      normalizedUrl = `https://${normalizedUrl}`;
    }

    // Upgrade HTTP to HTTPS
    normalizedUrl = normalizedUrl.replace(/^http:/, 'https:');

    // Parse URL
    const url = new URL(normalizedUrl);

    // Validate domain
    if (url.hostname !== 'chat.whatsapp.com') {
      return {
        isValid: false,
        originalUrl: inviteLink,
        error: 'Invalid domain. Must be chat.whatsapp.com',
      };
    }

    // Extract invite code from pathname
    const inviteCode = url.pathname.replace(/^\//, '');

    if (!inviteCode || inviteCode.length < 10) {
      return {
        isValid: false,
        originalUrl: inviteLink,
        error: 'Invalid invite code. Code is too short.',
      };
    }

    return {
      isValid: true,
      inviteCode,
      originalUrl: inviteLink,
    };
  } catch (error) {
    return {
      isValid: false,
      originalUrl: inviteLink,
      error: error instanceof Error ? error.message : 'Failed to parse URL',
    };
  }
}

/**
 * Send a message to a WhatsApp group using Cloud API
 *
 * @param groupId - WhatsApp group ID (format: 12036318651735114940g.us)
 * @param message - Message payload (text or image)
 * @returns Result with success status and message ID
 */
export async function sendMessageToGroup(
  groupId: WhatsAppGroupId,
  message: WhatsAppMessage,
): Promise<SendMessageResult> {
  try {
    // Validate configuration
    validateWhatsAppConfig();

    // Mock mode - simulate successful send
    if (whatsappCloudConfig.mockMode) {
      // eslint-disable-next-line no-console
      console.log('🧪 [MOCK] WhatsApp message would be sent:', {
        to: groupId,
        type: message.type,
        content: message.type === 'text' ? message.text.body : 'Image',
      });

      return {
        success: true,
        messageId: `mock_msg_${Date.now()}`,
        groupId,
      };
    }

    // Send request to WhatsApp Cloud API
    const response = await fetch(whatsappCloudConfig.messagesUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${whatsappCloudConfig.accessToken}`,
      },
      body: JSON.stringify(message),
    });

    const data = await response.json();

    // Handle API errors
    if (!response.ok) {
      const errorData = data as WhatsAppApiError;

      console.error('WhatsApp API Error:', { errorData });

      return {
        success: false,
        error: errorData.error?.message || 'Unknown WhatsApp API error',
      };
    }

    // Success response
    const successData = data as WhatsAppApiResponse;

    return {
      success: true,
      messageId: successData.messages[0]?.id,
      groupId: successData.contacts[0]?.wa_id,
    };
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send message',
    };
  }
}

/**
 * Send text message to WhatsApp group
 *
 * @param groupId - WhatsApp group ID
 * @param text - Message text (max 4096 characters)
 * @param previewUrl - Whether to show link preview (default: false)
 * @returns Result with success status
 */
export async function sendTextToGroup(
  groupId: WhatsAppGroupId,
  text: string,
  previewUrl = false,
): Promise<SendMessageResult> {
  const message: WhatsAppMessage = {
    messaging_product: 'whatsapp',
    recipient_type: 'group',
    to: groupId,
    type: 'text',
    text: {
      body: text,
      preview_url: previewUrl,
    },
  };

  return sendMessageToGroup(groupId, message);
}

/**
 * Send image message to WhatsApp group
 *
 * @param groupId - WhatsApp group ID
 * @param imageUrl - Public HTTPS URL to image
 * @param caption - Optional caption (max 1024 characters)
 * @returns Result with success status
 */
export async function sendImageToGroup(
  groupId: WhatsAppGroupId,
  imageUrl: string,
  caption?: string,
): Promise<SendMessageResult> {
  const message: WhatsAppMessage = {
    messaging_product: 'whatsapp',
    recipient_type: 'group',
    to: groupId,
    type: 'image',
    image: {
      link: imageUrl,
      caption,
    },
  };

  return sendMessageToGroup(groupId, message);
}

/**
 * Send staff rota to WhatsApp group
 *
 * Specialized function for sending staff rota images with formatted caption.
 *
 * @param groupId - WhatsApp group ID
 * @param params - Staff rota parameters
 * @returns Result with success status
 */
export async function sendStaffRotaToGroup(
  groupId: WhatsAppGroupId,
  params: SendStaffRotaParams,
): Promise<SendMessageResult> {
  const { imageUrl, weekStart, weekEnd } = params;

  // Format caption
  const caption = `📅 Staff Rota\nWeek: ${weekStart} to ${weekEnd}`;

  return sendImageToGroup(groupId, imageUrl, caption);
}

/**
 * Send inventory update to WhatsApp group
 *
 * Specialized function for inventory notifications with formatted message.
 *
 * @param groupId - WhatsApp group ID
 * @param params - Inventory update parameters
 * @returns Result with success status
 */
export async function sendInventoryUpdateToGroup(
  groupId: WhatsAppGroupId,
  params: SendInventoryUpdateParams,
): Promise<SendMessageResult> {
  const { message, itemCount, criticalItems } = params;

  let formattedMessage = `📦 Inventory Update\n\n${message}`;

  if (itemCount !== undefined) {
    formattedMessage += `\n\nTotal items: ${itemCount}`;
  }

  if (criticalItems && criticalItems.length > 0) {
    formattedMessage += `\n\n⚠️ Critical items:\n${criticalItems.map(item => `• ${item}`).join('\n')}`;
  }

  return sendTextToGroup(groupId, formattedMessage);
}

/**
 * Send custom notification to WhatsApp group
 *
 * General-purpose function for sending custom messages or images.
 *
 * @param groupId - WhatsApp group ID
 * @param params - Custom notification parameters
 * @returns Result with success status
 */
export async function sendCustomNotificationToGroup(
  groupId: WhatsAppGroupId,
  params: SendCustomNotificationParams,
): Promise<SendMessageResult> {
  const { message, imageUrl } = params;

  if (imageUrl) {
    return sendImageToGroup(groupId, imageUrl, message);
  }

  return sendTextToGroup(groupId, message);
}
