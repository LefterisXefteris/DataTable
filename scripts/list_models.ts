import process from 'node:process';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('No GEMINI_API_KEY found in .env.local');
    return;
  }

  // Use fetch directly to list models
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`HTTP error! status: ${response.status} - ${txt}`);
    }
    const data = await response.json();
    console.log('Available Models:');
    if (data.models) {
      data.models.forEach((m: any) => {
        if (m.name.includes('gemini')) {
          console.log(`- ${m.name} (${m.supportedGenerationMethods.join(', ')})`);
        }
      });
    }
  } catch (error) {
    console.error('Error listing models:', error);
  }
}

listModels();
