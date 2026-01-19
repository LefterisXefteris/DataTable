/**
 * WhatsApp Cloud API Configuration
 *
 * Environment variables required:
 * - WHATSAPP_CLOUD_ACCESS_TOKEN: Permanent access token from Meta Business App
 * - WHATSAPP_CLOUD_PHONE_NUMBER_ID: Phone number ID from WhatsApp Business
 * - WHATSAPP_CLOUD_API_VERSION: API version (default: v21.0)
 * - WHATSAPP_MOCK_MODE: Set to 'true' for testing without real API calls
 *
 * Setup Instructions:
 * 1. Go to https://developers.facebook.com/apps/
 * 2. Create Meta Business App
 * 3. Add WhatsApp product
 * 4. Get Phone Number ID and permanent access token
 * 5. Add to .env.local
 */

export const whatsappCloudConfig = {
  /**
   * WhatsApp Cloud API Access Token
   * Get from: Meta Business App > WhatsApp > API Setup
   */
  accessToken: process.env.WHATSAPP_CLOUD_ACCESS_TOKEN || '',

  /**
   * Phone Number ID (NOT the phone number itself)
   * Format: 123456789012345
   * Get from: Meta Business App > WhatsApp > API Setup > Phone Number ID
   */
  phoneNumberId: process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID || '',

  /**
   * WhatsApp Cloud API Version
   * Default: v21.0 (supports group messaging since October 2024)
   */
  apiVersion: process.env.WHATSAPP_CLOUD_API_VERSION || 'v21.0',

  /**
   * Mock mode for testing without real API calls
   * Set WHATSAPP_MOCK_MODE=true in .env.local for development
   */
  mockMode: process.env.WHATSAPP_MOCK_MODE === 'true',

  /**
   * Base URL for WhatsApp Cloud API
   */
  get baseUrl() {
    return `https://graph.facebook.com/${this.apiVersion}`;
  },

  /**
   * Full messages endpoint URL
   */
  get messagesUrl() {
    return `${this.baseUrl}/${this.phoneNumberId}/messages`;
  },

  /**
   * Check if WhatsApp Cloud API is properly configured
   * In mock mode, always returns true
   */
  isConfigured(): boolean {
    if (this.mockMode) {
      return true; // Mock mode doesn't require credentials
    }
    return Boolean(this.accessToken && this.phoneNumberId);
  },

  /**
   * Get configuration status for debugging
   */
  getStatus() {
    return {
      isConfigured: this.isConfigured(),
      mockMode: this.mockMode,
      hasAccessToken: Boolean(this.accessToken),
      hasPhoneNumberId: Boolean(this.phoneNumberId),
      apiVersion: this.apiVersion,
      messagesUrl: this.phoneNumberId
        ? this.messagesUrl
        : '[Phone Number ID not configured]',
    };
  },
};

/**
 * Validate configuration and throw error if not properly set up
 * In mock mode, this passes validation
 */
export function validateWhatsAppConfig() {
  if (whatsappCloudConfig.mockMode) {
    // eslint-disable-next-line no-console
    console.log('WhatsApp config validated successfully');
    return;
  }

  if (!whatsappCloudConfig.isConfigured()) {
    throw new Error(
      'WhatsApp Cloud API is not configured. '
      + 'Please set WHATSAPP_CLOUD_ACCESS_TOKEN and WHATSAPP_CLOUD_PHONE_NUMBER_ID in .env.local '
      + 'OR set WHATSAPP_MOCK_MODE=true for testing',
    );
  }
}
