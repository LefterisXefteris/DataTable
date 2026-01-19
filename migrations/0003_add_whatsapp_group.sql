-- Migration: Add WhatsApp Group Integration Fields
-- Description: Adds WhatsApp group linking capabilities to Subscriptions table
-- Date: 2026-01-18

-- Add WhatsApp group fields to Subscriptions table
ALTER TABLE "Subscriptions"
ADD COLUMN IF NOT EXISTS "whatsappGroupId" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "whatsappGroupInviteCode" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "whatsappGroupName" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "whatsappGroupLinkedAt" TIMESTAMP;

-- Create index for efficient lookups
CREATE INDEX IF NOT EXISTS "idx_subscriptions_whatsapp_group"
ON "Subscriptions"("userId", "whatsappGroupId");

-- Add comments for documentation
COMMENT ON COLUMN "Subscriptions"."whatsappGroupId" IS 'WhatsApp group ID (format: 12036318651735114940g.us)';
COMMENT ON COLUMN "Subscriptions"."whatsappGroupInviteCode" IS 'Invite code extracted from https://chat.whatsapp.com/XXX';
COMMENT ON COLUMN "Subscriptions"."whatsappGroupName" IS 'Display name for the linked WhatsApp group';
COMMENT ON COLUMN "Subscriptions"."whatsappGroupLinkedAt" IS 'Timestamp when the group was linked';
