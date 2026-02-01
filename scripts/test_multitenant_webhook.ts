async function main() {
  const payload = {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: '123456789',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '15551234567',
                phone_number_id: '1001', // <--- MOCK PHONE ID LINKED TO LEFTERIS
              },
              messages: [
                {
                  from: '447700900123', // Fake customer
                  id: 'wamid.mock123',
                  timestamp: Math.floor(Date.now() / 1000).toString(),
                  text: {
                    body: 'I want to book a table for 2 people',
                  },
                  type: 'text',
                },
              ],
            },
            field: 'messages',
          },
        ],
      },
    ],
  };

  console.log('Sending multi-tenant webhook simulation...');

  try {
    const response = await fetch('http://localhost:3000/api/whatsapp/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    console.log('Response Status:', response.status);
    const data = await response.json().catch(() => null);
    console.log('Response Data:', data);
  } catch (e) {
    console.error('Failed to send webhook:', e);
  }
}

main();
