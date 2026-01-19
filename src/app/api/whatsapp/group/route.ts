/**
 * WhatsApp Group Management API
 *
 * Endpoints:
 * - GET: Fetch user's linked WhatsApp group
 * - POST: Link a new WhatsApp group
 * - DELETE: Unlink WhatsApp group
 *
 * Security: All operations filtered by userId (Clerk auth)
 */

import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { parseInviteLink } from '@/lib/whatsapp-cloud';
import {
  getUserWhatsAppGroup,
  linkWhatsAppGroup,
  unlinkWhatsAppGroup,
} from '@/libs/WhatsAppGroupHelpers';

/**
 * GET /api/whatsapp/group
 * Fetch user's linked WhatsApp group
 */
export async function GET() {
  try {
    // Authenticate user
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 },
      );
    }

    // Fetch linked group
    const group = await getUserWhatsAppGroup(userId);

    if (!group || !group.isLinked) {
      return NextResponse.json({
        success: true,
        data: null,
        message: 'No WhatsApp group linked',
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        groupId: group.groupId,
        inviteCode: group.inviteCode,
        groupName: group.groupName,
        linkedAt: group.linkedAt,
        isLinked: group.isLinked,
      },
    });
  } catch (error) {
    console.error('Error fetching WhatsApp group:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch WhatsApp group',
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/whatsapp/group
 * Link a new WhatsApp group
 *
 * Body:
 * - inviteLink: string (required) - WhatsApp group invite link
 * - groupName: string (optional) - Display name for the group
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

    // Parse request body
    const body = await request.json();
    const { inviteLink, groupName } = body;

    // Validate invite link
    if (!inviteLink || typeof inviteLink !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'Invite link is required',
        },
        { status: 400 },
      );
    }

    // Parse and validate invite link
    const parsed = parseInviteLink(inviteLink);

    if (!parsed.isValid || !parsed.inviteCode) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error || 'Invalid invite link',
          details: 'Expected format: https://chat.whatsapp.com/XXX',
        },
        { status: 400 },
      );
    }

    // Link group to user's subscription
    const linkedGroup = await linkWhatsAppGroup({
      userId,
      inviteCode: parsed.inviteCode,
      groupName: groupName || undefined,
    });

    return NextResponse.json({
      success: true,
      data: linkedGroup,
      message: 'WhatsApp group linked successfully',
    });
  } catch (error) {
    console.error('Error linking WhatsApp group:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to link WhatsApp group',
      },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/whatsapp/group
 * Unlink WhatsApp group
 */
export async function DELETE() {
  try {
    // Authenticate user
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 },
      );
    }

    // Unlink group
    const success = await unlinkWhatsAppGroup(userId);

    if (!success) {
      return NextResponse.json(
        {
          success: false,
          error: 'No WhatsApp group to unlink',
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: 'WhatsApp group unlinked successfully',
    });
  } catch (error) {
    console.error('Error unlinking WhatsApp group:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to unlink WhatsApp group',
      },
      { status: 500 },
    );
  }
}
