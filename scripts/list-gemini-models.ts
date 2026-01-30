import path from 'node:path';
import dotenv from 'dotenv';

// Load env vars
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('❌ No GEMINI_API_KEY found in .env.local');
    process.exit(1);
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

  console.log(`fetching models from: ${url.replace(apiKey, 'HIDDEN_KEY')}...`);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.error('❌ API Error:', data.error);
      return;
    }

    if (data.models) {
      console.log('✅ Available Models:');
      data.models.forEach((m: any) => {
        if (m.supportedGenerationMethods?.includes('generateContent')) {
          console.log(` - ${m.name} (${m.displayName})`);
        }
      });
    } else {
      console.log('⚠️ No models returned. Raw response:', data);
    }
  } catch (error) {
    console.error('Fatal fetch error:', error);
  }
}

main();
