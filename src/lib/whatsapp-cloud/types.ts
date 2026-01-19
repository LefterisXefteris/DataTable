/**
 * TypeScript type definitions for WhatsApp Cloud API
 *
 * References:
 * - Official API Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
 * - Message Types: https://developers.facebook.com/docs/whatsapp/cloud-api/messages
 */

/**
 * WhatsApp Group ID format
 * Example: 12036318651735114940g.us
 */
export type WhatsAppGroupId = string;

/**
 * WhatsApp invite link format
 * Example: https://chat.whatsapp.com/InviteCodeHere
 */
export type WhatsAppInviteLink = string;

/**
 * WhatsApp invite code extracted from link
 * Example: InviteCodeHere
 */
export type WhatsAppInviteCode = string;

/**
 * Text message payload for WhatsApp Cloud API
 */
export type WhatsAppTextMessage = {
  messaging_product: 'whatsapp';
  recipient_type: 'group';
  to: WhatsAppGroupId;
  type: 'text';
  text: {
    preview_url?: boolean; // Show link preview
    body: string; // Message content (max 4096 chars)
  };
};

/**
 * Image message payload for WhatsApp Cloud API
 */
export type WhatsAppImageMessage = {
  messaging_product: 'whatsapp';
  recipient_type: 'group';
  to: WhatsAppGroupId;
  type: 'image';
  image: {
    link: string; // Public URL to image (HTTPS required)
    caption?: string; // Optional caption (max 1024 chars)
  };
};

/**
 * Union type for all supported message types
 */
export type WhatsAppMessage = WhatsAppTextMessage | WhatsAppImageMessage;

/**
 * Response from WhatsApp Cloud API after sending a message
 */
export type WhatsAppApiResponse = {
  messaging_product: 'whatsapp';
  contacts: Array<{
    input: string; // Group ID that was sent to
    wa_id: string; // WhatsApp ID
  }>;
  messages: Array<{
    id: string; // Message ID (wamid.XXX)
    message_status?: string; // Optional status
  }>;
};

/**
 * Error response from WhatsApp Cloud API
 */
export type WhatsAppApiError = {
  error: {
    message: string;
    type: string;
    code: number;
    error_data?: {
      messaging_product: string;
      details: string;
    };
    error_subcode?: number;
    fbtrace_id: string;
  };
};

/**
 * Parsed invite link information
 */
export type ParsedInviteLink = {
  isValid: boolean;
  inviteCode?: string;
  originalUrl: string;
  error?: string;
};

/**
 * Group link data stored in database
 */
export type WhatsAppGroupData = {
  groupId?: string; // Obtained after first successful send
  inviteCode: string; // Extracted from invite link
  groupName?: string; // User-provided display name
  linkedAt: Date;
};

/**
 * Parameters for sending staff rota to WhatsApp
 */
export type SendStaffRotaParams = {
  imageUrl: string; // Public URL to staff rota image
  weekStart: string; // ISO date string (YYYY-MM-DD)
  weekEnd: string; // ISO date string (YYYY-MM-DD)
};

/**
 * Parameters for sending inventory update to WhatsApp
 */
export type SendInventoryUpdateParams = {
  message: string;
  itemCount?: number;
  criticalItems?: string[];
};

/**
 * Parameters for sending custom notification to WhatsApp
 */
export type SendCustomNotificationParams = {
  message: string;
  imageUrl?: string; // Optional image attachment
};

/**
 * Result from sending a WhatsApp message
 */
export type SendMessageResult = {
  success: boolean;
  messageId?: string; // WhatsApp message ID
  groupId?: string; // Group ID (for updating database)
  error?: string;
};
