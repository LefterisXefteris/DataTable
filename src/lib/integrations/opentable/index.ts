import type { Integration, Tool } from '../base';
import { getOpenTableTools } from './tools';

export class OpenTableIntegration implements Integration {
  provider = 'opentable';

  getAuthUrl(state: string): string {
    // OpenTable Partner API doesn't have a standard public OAuth flow we can easily link to without credentials.
    // For this mock implementation, we'll redirect to a local callback simulating a successful "connect"
    // In a real scenario, this would redirect to OpenTable's OAuth consent page.
    return `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/opentable/callback?state=${state}&mock_flow=true`;
  }

  async handleCallback(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    metadata?: Record<string, unknown>;
  }> {
    // MOCK: Simulate token exchange
    if (!code) {
      throw new Error('No code provided');
    }

    return {
      accessToken: `mock_opentable_token_${Math.random().toString(36).substring(7)}`,
      metadata: {
        // In a real flow, we'd fetch this from the token response or a user/profile endpoint
        restaurantId: 'mock_restaurant_id',
      },
    };
  }

  getTools(): Tool[] {
    return getOpenTableTools();
  }
}
