/**
 * WhatsApp Configuration Status API
 *
 * GET /api/whatsapp/config
 * Check if WhatsApp Cloud API is properly configured
 *
 * Useful for showing setup instructions in UI when not configured.
 */

import { NextResponse } from 'next/server';
import { whatsappCloudConfig } from '@/lib/whatsapp-cloud';

/**
 * GET /api/whatsapp/config
 * Check WhatsApp Cloud API configuration status
 */
export async function GET() {
  try {
    const status = whatsappCloudConfig.getStatus();

    return NextResponse.json({
      success: true,
      data: {
        isConfigured: status.isConfigured,
        hasAccessToken: status.hasAccessToken,
        hasPhoneNumberId: status.hasPhoneNumberId,
        apiVersion: status.apiVersion,
      },
      message: status.isConfigured
        ? 'WhatsApp Cloud API is configured'
        : 'WhatsApp Cloud API is not configured',
    });
  } catch (error) {
    console.error('Error checking WhatsApp config:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to check configuration',
      },
      { status: 500 },
    );
  }
}
