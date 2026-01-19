/**
 * Send Inventory Update to WhatsApp Group API
 *
 * POST /api/whatsapp/send/inventory
 * Sends inventory update notifications to user's linked WhatsApp group
 *
 * Security: Fetches linked group from database (filtered by userId)
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { sendInventoryUpdateToGroup, whatsappCloudConfig } from '@/lib/whatsapp-cloud';
import { getUserWhatsAppGroup, updateWhatsAppGroupId } from '@/libs/WhatsAppGroupHelpers';

/**
 * POST /api/whatsapp/send/inventory
 *
 * Body:
 * - message: string (required) - Inventory update message
 * - itemCount: number (optional) - Total number of items
 * - criticalItems: string[] (optional) - List of critical/low stock items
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
    const { message, itemCount, criticalItems } = body;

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

    // Send inventory update to WhatsApp group
    const result = await sendInventoryUpdateToGroup(groupId, {
      message,
      itemCount,
      criticalItems,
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
      message: 'Inventory update sent to WhatsApp group successfully',
      data: {
        messageId: result.messageId,
        groupName: group.groupName || 'WhatsApp Group',
      },
    });
  } catch (error) {
    console.error('Error sending inventory update to WhatsApp:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send inventory update',
      },
      { status: 500 },
    );
  }
}
