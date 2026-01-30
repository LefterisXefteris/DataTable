/**
 * API Request Validators
 *
 * Zod schemas for validating API request bodies.
 * Provides type-safe validation with helpful error messages.
 */

import { z } from 'zod';

// ============================================
// Custom Sheets Validators
// ============================================

/**
 * Schema for column definitions
 * ID is optional - will be generated from name if not provided
 */
export const columnSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  name: z.string().min(1).max(100),
  type: z.enum(['text', 'number', 'date', 'select', 'checkbox', 'currency', 'email', 'url', 'link']).default('text'),
  options: z.array(z.string()).optional(),
}).transform(col => ({
  ...col,
  // Generate ID from name if not provided
  id: col.id || col.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
}));

/**
 * Schema for creating a new custom sheet
 */
export const createSheetSchema = z.object({
  sheetName: z.string().min(1, 'Sheet name is required').max(100, 'Sheet name too long'),
  sheetType: z.string().max(50).default('custom'),
  columns: z.array(columnSchema).max(50, 'Maximum 50 columns allowed').default([]),
  rows: z.array(z.record(z.string(), z.unknown())).max(10000, 'Maximum 10,000 rows allowed').default([]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Schema for updating a custom sheet (all fields optional)
 */
export const updateSheetSchema = z.object({
  sheetName: z.string().min(1).max(100).optional(),
  sheetType: z.string().max(50).optional(),
  columns: z.array(columnSchema).max(50).optional(),
  rows: z.array(z.record(z.string(), z.unknown())).max(10000).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// ============================================
// AI Chat Validators
// ============================================

/**
 * Schema for chat message
 */
export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().max(50000, 'Message too long'),
  images: z.array(z.string().max(5_000_000)).max(5).optional(), // Max 5 images, 5MB each (base64)
});

/**
 * Schema for AI chat request
 */
export const aiChatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1, 'At least one message required').max(100),
  context: z.object({
    sheetId: z.union([z.string(), z.number()]).optional(),
    sheetName: z.string().max(100).optional(),
    sheetType: z.string().max(50).optional(),
    columns: z.array(columnSchema).optional(),
    data: z.array(z.record(z.string(), z.unknown())).optional(),
  }).optional(),
});

// ============================================
// Teams Validators
// ============================================

/**
 * Schema for creating a team
 */
export const createTeamSchema = z.object({
  name: z.string().min(2, 'Team name must be at least 2 characters').max(50, 'Team name too long'),
});

/**
 * Schema for inviting a team member
 */
export const inviteMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'member']).default('member'),
});

// ============================================
// Helper: Validate Request Body
// ============================================

/**
 * Validates a request body against a Zod schema.
 * Returns the parsed data or throws a formatted error.
 *
 * @example
 * ```ts
 * const body = await req.json();
 * const data = validateBody(body, createSheetSchema);
 * ```
 */
export function validateBody<T extends z.ZodSchema>(
  body: unknown,
  schema: T,
): z.infer<T> {
  const result = schema.safeParse(body);

  if (!result.success) {
    const errorMessage = result.error.issues
      .map((e: z.ZodIssue) => `${e.path.join('.')}: ${e.message}`)
      .join('; ');
    throw new Error(`Validation failed: ${errorMessage}`);
  }

  return result.data;
}

// ============================================
// Type Exports
// ============================================

export type CreateSheetInput = z.infer<typeof createSheetSchema>;
export type UpdateSheetInput = z.infer<typeof updateSheetSchema>;
export type AiChatRequestInput = z.infer<typeof aiChatRequestSchema>;
export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
