import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';

import { IntegrationCard } from '@/components/integrations/IntegrationCard';
import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

const AVAILABLE_INTEGRATIONS = [
  {
    provider: 'opentable',
    name: 'OpenTable',
    description: 'Connect your restaurant to manage reservations and guest data.',
    icon: '/icons/opentable.svg',
    status: 'available',
  },
];

export default async function IntegrationsPage() {
  const { userId } = await auth();

  if (!userId) {
    return <div>Unauthorized</div>;
  }

  const userIntegrations = await db.select().from(integrations).where(eq(integrations.userId, userId));

  const connectedProviders = new Set(userIntegrations.map(i => i.provider));

  return (
    <div className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">Integrations</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {AVAILABLE_INTEGRATIONS.map((integration) => {
          const connected = connectedProviders.has(integration.provider);
          const connectionData = userIntegrations.find(
            i => i.provider === integration.provider,
          );

          return (
            <IntegrationCard
              key={integration.provider}
              integration={integration}
              connected={connected}
              connectionData={connectionData}
            />
          );
        })}
      </div>
    </div>
  );
}
