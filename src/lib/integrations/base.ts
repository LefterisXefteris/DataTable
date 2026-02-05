export type Integration = {
  provider: string;
  getAuthUrl: (state: string, context?: string) => string;
  handleCallback: (code: string, context?: string) => Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    metadata?: Record<string, unknown>;
  }>;
  refreshToken?: (refreshToken: string) => Promise<{ accessToken: string; expiresAt?: Date }>;
  getTools: () => Tool[];
};

export type Tool = {
  name: string;
  displayName: string;
  description: string;
  parametersSchema: Record<string, unknown>;
  execute: (params: Record<string, unknown>, accessToken: string, metadata: Record<string, unknown>) => Promise<unknown>;
};
