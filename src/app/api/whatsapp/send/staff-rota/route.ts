/**
 * Send Staff Rota to WhatsApp Group API
 *
 * POST /api/whatsapp/send/staff-rota
 * Sends staff rota image to user's linked WhatsApp group
 *
 * Security: Fetches linked group from database (filtered by userId)
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { sendStaffRotaToGroup, whatsappCloudConfig } from '@/lib/whatsapp-cloud';
import { getUserWhatsAppGroup, updateWhatsAppGroupId } from '@/libs/WhatsAppGroupHelpers';

/**
 * POST /api/whatsapp/send/staff-rota
 *
 * Body:
 * - imageUrl: string (required) - Public HTTPS URL to staff rota image
 * - weekStart: string (required) - ISO date string (YYYY-MM-DD)
 * - weekEnd: string (required) - ISO date string (YYYY-MM-DD)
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
    const { imageUrl, weekStart, weekEnd } = body;

    // Validate required fields
    if (!imageUrl || !weekStart || !weekEnd) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields',
          details: 'imageUrl, weekStart, and weekEnd are required',
        },
        { status: 400 },
      );
    }

    // Validate image URL is HTTPS
    if (!imageUrl.startsWith('https://')) {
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

    // Get group ID (use stored ID or fallback to invite code format)
    // Note: First send may use invite code, then we'll get actual group ID from API
    const groupId = group.groupId || `${group.inviteCode}`;

    // Send staff rota to WhatsApp group
    const result = await sendStaffRotaToGroup(groupId, {
      imageUrl,
      weekStart,
      weekEnd,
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

    // If this is the first successful send and we got a group ID, update it in the database
    if (result.groupId && result.groupId !== group.groupId) {
      await updateWhatsAppGroupId(userId, result.groupId);
    }

    return NextResponse.json({
      success: true,
      message: 'Staff rota sent to WhatsApp group successfully',
      data: {
        messageId: result.messageId,
        groupName: group.groupName || 'WhatsApp Group',
      },
    });
  } catch (error) {
    console.error('Error sending staff rota to WhatsApp:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send staff rota',
      },
      { status: 500 },
    );
  }
}
