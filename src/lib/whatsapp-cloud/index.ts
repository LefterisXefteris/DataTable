/**
 * WhatsApp Cloud API Module
 *
 * Exports all configuration, types, and service functions for WhatsApp Business Cloud API integration.
 *
 * Usage:
 * ```typescript
 * import {
 *   whatsappCloudConfig,
 *   parseInviteLink,
 *   sendStaffRotaToGroup
 * } from '@/lib/whatsapp-cloud';
 * ```
 */

// Configuration
export { validateWhatsAppConfig, whatsappCloudConfig } from './config';

// Service functions
export {
  parseInviteLink,
  sendCustomNotificationToGroup,
  sendImageToGroup,
  sendInventoryUpdateToGroup,
  sendMessageToGroup,
  sendStaffRotaToGroup,
  sendTextToGroup,
} from './service';

// Types
export type {
  ParsedInviteLink,
  SendCustomNotificationParams,
  SendInventoryUpdateParams,
  SendMessageResult,
  SendStaffRotaParams,
  WhatsAppApiError,
  WhatsAppApiResponse,
  WhatsAppGroupData,
  WhatsAppGroupId,
  WhatsAppImageMessage,
  WhatsAppInviteCode,
  WhatsAppInviteLink,
  WhatsAppMessage,
  WhatsAppTextMessage,
} from './types';
