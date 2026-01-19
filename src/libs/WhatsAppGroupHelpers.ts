/**
 * WhatsApp Group Database Helpers
 *
 * Helper functions for managing WhatsApp group links in the Subscriptions table.
 * All functions MUST filter by userId for multi-tenant security.
 *
 * IMPORTANT: Each user can only have ONE linked WhatsApp group.
 */

import { eq } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { subscriptions } from '@/models/Schema';

/**
 * User's WhatsApp group information
 */
export type UserWhatsAppGroup = {
  groupId: string | null;
  inviteCode: string | null;
  groupName: string | null;
  linkedAt: Date | null;
  isLinked: boolean;
};

/**
 * Parameters for linking a WhatsApp group
 */
export type LinkWhatsAppGroupParams = {
  userId: string;
  inviteCode: string;
  groupName?: string;
  groupId?: string; // Optional: if known upfront
};

/**
 * Get user's linked WhatsApp group information
 *
 * @param userId - Clerk user ID
 * @returns WhatsApp group info or null if not linked
 */
export async function getUserWhatsAppGroup(
  userId: string,
): Promise<UserWhatsAppGroup | null> {
  try {
    // Query subscriptions table (filtered by userId for multi-tenancy)
    const [subscription] = await db
      .select({
        whatsappGroupId: subscriptions.whatsappGroupId,
        whatsappGroupInviteCode: subscriptions.whatsappGroupInviteCode,
        whatsappGroupName: subscriptions.whatsappGroupName,
        whatsappGroupLinkedAt: subscriptions.whatsappGroupLinkedAt,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    // No subscription found
    if (!subscription) {
      return null;
    }

    // Check if group is linked
    const isLinked = Boolean(subscription.whatsappGroupInviteCode);

    return {
      groupId: subscription.whatsappGroupId,
      inviteCode: subscription.whatsappGroupInviteCode,
      groupName: subscription.whatsappGroupName,
      linkedAt: subscription.whatsappGroupLinkedAt,
      isLinked,
    };
  } catch (error) {
    console.error('Error fetching user WhatsApp group:', error);
    throw error;
  }
}

/**
 * Link a WhatsApp group to user's subscription
 *
 * If user doesn't have a subscription record, creates one.
 * If user already has a group linked, updates it.
 *
 * @param params - Link parameters
 * @returns Updated WhatsApp group info
 */
export async function linkWhatsAppGroup(
  params: LinkWhatsAppGroupParams,
): Promise<UserWhatsAppGroup> {
  const { userId, inviteCode, groupName, groupId } = params;

  try {
    // Check if subscription exists
    const [existingSubscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    const linkedAt = new Date();

    if (existingSubscription) {
      // Update existing subscription with WhatsApp group info
      const [updated] = await db
        .update(subscriptions)
        .set({
          whatsappGroupId: groupId || null,
          whatsappGroupInviteCode: inviteCode,
          whatsappGroupName: groupName || null,
          whatsappGroupLinkedAt: linkedAt,
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.userId, userId))
        .returning({
          whatsappGroupId: subscriptions.whatsappGroupId,
          whatsappGroupInviteCode: subscriptions.whatsappGroupInviteCode,
          whatsappGroupName: subscriptions.whatsappGroupName,
          whatsappGroupLinkedAt: subscriptions.whatsappGroupLinkedAt,
        });

      return {
        groupId: updated?.whatsappGroupId || null,
        inviteCode: updated?.whatsappGroupInviteCode || '',
        groupName: updated?.whatsappGroupName || null,
        linkedAt: updated?.whatsappGroupLinkedAt || null,
        isLinked: true,
      };
    } else {
      // Create new subscription with WhatsApp group info
      const [newSubscription] = await db
        .insert(subscriptions)
        .values({
          userId,
          whatsappGroupId: groupId || null,
          whatsappGroupInviteCode: inviteCode,
          whatsappGroupName: groupName || null,
          whatsappGroupLinkedAt: linkedAt,
          plan: 'free', // Default plan
          status: 'inactive', // Default status
        })
        .returning({
          whatsappGroupId: subscriptions.whatsappGroupId,
          whatsappGroupInviteCode: subscriptions.whatsappGroupInviteCode,
          whatsappGroupName: subscriptions.whatsappGroupName,
          whatsappGroupLinkedAt: subscriptions.whatsappGroupLinkedAt,
        });

      return {
        groupId: newSubscription?.whatsappGroupId || null,
        inviteCode: newSubscription?.whatsappGroupInviteCode || '',
        groupName: newSubscription?.whatsappGroupName || null,
        linkedAt: newSubscription?.whatsappGroupLinkedAt || null,
        isLinked: true,
      };
    }
  } catch (error) {
    console.error('Error linking WhatsApp group:', error);
    throw error;
  }
}

/**
 * Unlink WhatsApp group from user's subscription
 *
 * Removes all WhatsApp group fields but keeps subscription record intact.
 *
 * @param userId - Clerk user ID
 * @returns Success status
 */
export async function unlinkWhatsAppGroup(userId: string): Promise<boolean> {
  try {
    // Update subscription to remove WhatsApp group info
    const [updated] = await db
      .update(subscriptions)
      .set({
        whatsappGroupId: null,
        whatsappGroupInviteCode: null,
        whatsappGroupName: null,
        whatsappGroupLinkedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.userId, userId))
      .returning({ id: subscriptions.id });

    return Boolean(updated);
  } catch (error) {
    console.error('Error unlinking WhatsApp group:', error);
    throw error;
  }
}

/**
 * Update WhatsApp group ID after first successful message send
 *
 * The group ID is obtained from WhatsApp API response after sending the first message.
 * This function updates the stored group ID for future messages.
 *
 * @param userId - Clerk user ID
 * @param groupId - WhatsApp group ID from API response
 * @returns Success status
 */
export async function updateWhatsAppGroupId(
  userId: string,
  groupId: string,
): Promise<boolean> {
  try {
    const [updated] = await db
      .update(subscriptions)
      .set({
        whatsappGroupId: groupId,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.userId, userId))
      .returning({ id: subscriptions.id });

    return Boolean(updated);
  } catch (error) {
    console.error('Error updating WhatsApp group ID:', error);
    throw error;
  }
}

/**
 * Check if user has a WhatsApp group linked
 *
 * Quick check without fetching full group data.
 *
 * @param userId - Clerk user ID
 * @returns True if group is linked
 */
export async function hasWhatsAppGroupLinked(userId: string): Promise<boolean> {
  try {
    const [subscription] = await db
      .select({
        whatsappGroupInviteCode: subscriptions.whatsappGroupInviteCode,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    return Boolean(subscription?.whatsappGroupInviteCode);
  } catch (error) {
    console.error('Error checking WhatsApp group link:', error);
    return false;
  }
}
