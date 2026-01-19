/**
 * Send Custom Message to WhatsApp Group API
 *
 * POST /api/whatsapp/send/custom-message
 * Sends custom text or image messages to user's linked WhatsApp group
 *
 * Security: Fetches linked group from database (filtered by userId)
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { sendCustomNotificationToGroup, whatsappCloudConfig } from '@/lib/whatsapp-cloud';
import { getUserWhatsAppGroup, updateWhatsAppGroupId } from '@/libs/WhatsAppGroupHelpers';

/**
 * POST /api/whatsapp/send/custom-message
 *
 * Body:
 * - message: string (required) - Message text
 * - imageUrl: string (optional) - Public HTTPS URL to image attachment
 */
export async function POST(request: Request) {
  try {
    // Authenticate user
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 },
      );
    }

    // Check if WhatsApp Cloud API is configured
    if (!whatsappCloudConfig.isConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: 'WhatsApp Cloud API not configured',
          details: 'Please configure WHATSAPP_CLOUD_ACCESS_TOKEN and WHATSAPP_CLOUD_PHONE_NUMBER_ID',
        },
        { status: 503 },
      );
    }

    // Parse request body
    const body = await request.json();
    const { message, imageUrl } = body;

    // Validate required fields
    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'Message is required',
        },
        { status: 400 },
      );
    }

    // Validate image URL if provided
    if (imageUrl && !imageUrl.startsWith('https://')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid image URL',
          details: 'Image URL must be HTTPS',
        },
        { status: 400 },
      );
    }

    // Fetch user's linked WhatsApp group
    const group = await getUserWhatsAppGroup(userId);

    if (!group || !group.isLinked) {
      return NextResponse.json(
        {
          success: false,
          error: 'NO_GROUP_LINKED',
          message: 'No WhatsApp group linked. Please link a group first.',
        },
        { status: 400 },
      );
    }

    // Get group ID
    const groupId = group.groupId || `${group.inviteCode}`;

    // Send custom message to WhatsApp group
    const result = await sendCustomNotificationToGroup(groupId, {
      message,
      imageUrl: imageUrl || undefined,
    });

    // If send failed
    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to send to WhatsApp',
          details: result.error,
        },
        { status: 500 },
      );
    }

    // Update group ID if received from API
    if (result.groupId && result.groupId !== group.groupId) {
      await updateWhatsAppGroupId(userId, result.groupId);
    }

    return NextResponse.json({
      success: true,
      message: 'Message sent to WhatsApp group successfully',
      data: {
        messageId: result.messageId,
        groupName: group.groupName || 'WhatsApp Group',
      },
    });
  } catch (error) {
    console.error('Error sending custom message to WhatsApp:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send custom message',
      },
      { status: 500 },
    );
  }
}
