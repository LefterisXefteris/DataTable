/**
 * API Route: Send Staff Rota to WhatsApp
 *
 * This endpoint sends a staff rota image to a WhatsApp number.
 *
 * Request body:
 * - phoneNumber: Recipient phone number in E.164 format (required)
 * - imageUrl: URL of the image to send (optional, generates one if not provided)
 */

import { NextResponse } from 'next/server';
import {
  InvalidPhoneNumberError,
  sendStaffRotaToWhatsApp,
  VonageConfigError,
} from '@/lib/whatsapp';

export async function POST(request: Request) {
  try {
    // Parse request body
    const { phoneNumber, imageUrl } = await request.json();

    // Validate phone number is provided
    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required in E.164 format (e.g., +1234567890)' },
        { status: 400 },
      );
    }

    // Determine image URL - use provided URL or generate one
    const finalImageUrl = imageUrl
      || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/staff-rota/generate-image`;

    // Send the staff rota via WhatsApp
    // The sendStaffRotaToWhatsApp function handles validation and error handling
    const result = await sendStaffRotaToWhatsApp(phoneNumber, finalImageUrl);

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Staff rota sent to WhatsApp successfully',
      messageId: result.messageId,
      status: result.status,
      phoneNumber,
    });
  } catch (error) {
    // Handle specific error types with appropriate status codes
    if (error instanceof InvalidPhoneNumberError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }, // Bad Request
      );
    }

    if (error instanceof VonageConfigError) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }, // Internal Server Error
      );
    }

    // Log unexpected errors for debugging
    console.error('Error sending to WhatsApp:', error);

    // Return generic error for unknown errors
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send to WhatsApp' },
      { status: 500 },
    );
  }
}
