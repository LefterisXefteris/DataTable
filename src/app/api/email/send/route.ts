import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { to, replyTo, subject, sheetName, columns, rows, senderEmail, senderPassword, service } = await req.json();

    if (!to || !rows) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!Array.isArray(rows)) {
      return NextResponse.json({ error: 'Rows must be an array' }, { status: 400 });
    }

    // 1. Configure Transporter
    let user, pass;
    let transportConfig: any = {};

    // Strict separation: Use Custom OR Env, never mix.
    if (senderEmail || senderPassword) {
      if (!senderEmail || !senderPassword) {
        return NextResponse.json(
          { error: 'Both Email and App Password are required when using custom credentials.' },
          { status: 400 },
        );
      }
      user = senderEmail;
      pass = senderPassword;
    } else {
      // Fallback to Environment Variables
      user = process.env.GMAIL_USER;
      pass = process.env.GMAIL_PASS;
      // Default fallback matches Gmail if using ENV vars
    }

    if (!user || !pass) {
      return NextResponse.json(
        { error: 'No email credentials found. Please set them in "Sender Settings".' },
        { status: 400 },
      );
    }

    // Configure Service
    if (service === 'outlook') {
      transportConfig = {
        host: 'smtp-mail.outlook.com', // Office 365 / Outlook / Hotmail standard
        port: 587,
        secure: false, // TLS
        auth: {
          user,
          pass,
        },
        tls: {
          ciphers: 'SSLv3',
        },
      };
    } else {
      // Default to Gmail
      transportConfig = {
        service: 'gmail',
        auth: {
          user,
          pass,
        },
      };
    }

    const transporter = nodemailer.createTransport(transportConfig);

    // 2. Format Data as HTML Table
    // Filter out deleted rows
    const validRows = rows.filter((r: any) => !r.isDeleted);

    // Sort columns if they have order? Assuming array order is display order.
    // We only care about visible data.
    const safeColumns = Array.isArray(columns) ? columns : [];

    const tableHeader = safeColumns.map((col: { name: string; id: string }) =>
      `<th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2; text-align: left;">${col.name}</th>`,
    ).join('');

    const tableRows = validRows.map((row: Record<string, unknown>) => {
      const cells = safeColumns.map((col: { id: string }) => {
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
      from: user, // Use the resolved user (env or custom)
      to, // List of receivers
      replyTo, // User's email if provided
      subject: subject || 'Sheet Data',
      html: htmlContent,
    });

    return NextResponse.json({ success: true, message: 'Email sent successfully' });
  } catch (error: any) {
    console.error('Email API Error:', error);
    // Return specific error message to help debugging
    return NextResponse.json(
      { error: error.message || 'Failed to send email.' },
      { status: 500 },
    );
  }
}
