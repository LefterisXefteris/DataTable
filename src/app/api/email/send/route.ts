import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { to, subject, sheetName, columns, rows } = await req.json();

    if (!to || !rows) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Configure Transporter (Gmail)
    // Note: User must provide GMAIL_USER and GMAIL_PASS (App Password) in .env
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER, // Your Gmail address
        pass: process.env.GMAIL_PASS, // Your Gmail App Password
      },
    });

    // 2. Format Data as HTML Table
    // Filter out deleted rows
    const validRows = rows.filter((r: any) => !r.isDeleted);

    // Sort columns if they have order? Assuming array order is display order.
    // We only care about visible data.

    const tableHeader = (Array.isArray(columns) ? columns : []).map((col: { name: string; id: string }) =>
      `<th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2; text-align: left;">${col.name}</th>`,
    ).join('');

    const tableRows = validRows.map((row: Record<string, unknown>) => {
      const cells = (Array.isArray(columns) ? columns : []).map((col: { id: string }) => {
        const value = row[col.id] ?? '';
        return `<td style="border: 1px solid #ddd; padding: 8px;">${value}</td>`;
      }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    const htmlContent = `
      <h2>${sheetName}</h2>
      <p>Here is the rota/sheet data you requested.</p>
      <table style="border-collapse: collapse; width: 100%; font-family: Arial, sans-serif;">
        <thead>
          <tr>${tableHeader}</tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
      <p style="margin-top: 20px; font-size: 12px; color: #888;">Sent via DataTable AI Assistant</p>
    `;

    // 3. Send Email
    await transporter.sendMail({
      from: process.env.GMAIL_USER, // Sender address
      to, // List of receivers
      subject: subject || 'Sheet Data',
      html: htmlContent,
    });

    return NextResponse.json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Email API Error:', error);
    return NextResponse.json(
      { error: 'Failed to send email. Ensure GMAIL_USER and GMAIL_PASS are set in .env' },
      { status: 500 },
    );
  }
}
