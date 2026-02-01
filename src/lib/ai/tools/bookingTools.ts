import { eq } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';

// Default Booking Sheet Structure
const BOOKING_COLUMNS = [
  { id: 'date', name: 'Date', type: 'date', width: 150 },
  { id: 'time', name: 'Time', type: 'text', width: 100 },
  { id: 'name', name: 'Guest Name', type: 'text', width: 200 },
  { id: 'contact', name: 'Contact', type: 'text', width: 150 },
  { id: 'pax', name: 'Pax', type: 'number', width: 80 },
  { id: 'allergies', name: 'Allergies', type: 'text', width: 200 },
  { id: 'status', name: 'Status', type: 'dropdown', width: 120, options: ['Confirmed', 'Pending', 'Cancelled'] },
  { id: 'source', name: 'Source', type: 'text', width: 100 },
];

export const ensureBookingSheet = async (userId: string) => {
  // Check if "Bookings" sheet exists
  const sheets = await db
    .select()
    .from(customSheets)
    .where(eq(customSheets.userId, userId));

  let bookingSheet = sheets.find(s => s.sheetName === 'Bookings');

  if (!bookingSheet) {
    const [newSheet] = await db
      .insert(customSheets)
      .values({
        userId,
        sheetName: 'Bookings',
        sheetType: 'custom',
        columns: BOOKING_COLUMNS,
        rows: [],
      })
      .returning();
    bookingSheet = newSheet;
  }

  return bookingSheet;
};

export const addBookingRow = async (userId: string, bookingDetails: any) => {
  const sheet = await ensureBookingSheet(userId);

  if (!sheet) {
    throw new Error('Failed to access Bookings sheet');
  }

  const newRow = {
    id: Math.random().toString(36).substring(7), // Simple ID generation
    date: new Date().toISOString().split('T')[0], // Default to today if not provided
    time: bookingDetails.time || 'Pending',
    name: bookingDetails.name || 'Unknown',
    contact: bookingDetails.contact || 'Unknown',
    pax: bookingDetails.pax || 1,
    allergies: bookingDetails.allergies || 'None',
    status: 'Confirmed',
    source: 'WhatsApp',
  };

  // Append new row to existing rows
  const updatedRows = [...(sheet.rows || []), newRow];

  await db
    .update(customSheets)
    .set({
      rows: updatedRows,
      updatedAt: new Date(),
    })
    .where(eq(customSheets.id, sheet.id));

  return newRow;
};
