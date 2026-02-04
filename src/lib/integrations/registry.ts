import type { Integration } from './base';
import { OpenTableIntegration } from './opentable';

// Map provider strings to Integration classes
export const integrationRegistry: Record<string, new () => Integration> = {
  opentable: OpenTableIntegration,
};

export function getIntegration(provider: string): Integration | null {
  const IntegrationClass = integrationRegistry[provider];
  return IntegrationClass ? new IntegrationClass() : null;
}
