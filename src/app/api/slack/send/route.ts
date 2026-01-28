import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { webhookUrl, message, sheetName } = await req.json();

    if (!webhookUrl) {
      return NextResponse.json({ error: 'Webhook URL is required' }, { status: 400 });
    }

    const payload = {
      text: `*Sheet Shared:* ${sheetName}\n${message ? `*Message:* ${message}` : ''}`,
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Slack API error:', errorText);
      return NextResponse.json({ error: 'Failed to send to Slack' }, { status: response.status });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in slack route:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
