import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';

import { IntegrationCard } from '@/components/integrations/IntegrationCard';
import { db } from '@/libs/DB';
import { integrations } from '@/models/Schema';

const AVAILABLE_INTEGRATIONS = [
  // {
  //   provider: 'shopify',
  //   name: 'Shopify',
  //   description: 'Connect your Shopify store to access orders, products, and inventory',
  //   icon: '/icons/shopify.svg', // Ensure these icons exist or use placeholders
  //   requiredFields: ['shop'], // shop domain needed before OAuth
  // },
  {
    provider: 'gorgias',
    name: 'Gorgias',
    description: 'Connect Gorgias to automate customer support responses',
    icon: '/icons/gorgias.svg',
  },
  {
    provider: 'klaviyo',
    name: 'Klaviyo',
    description: 'Connect Klaviyo for email marketing automation and analytics',
    icon: '/icons/klaviyo.svg',
  },
  {
    provider: 'shipstation',
    name: 'ShipStation',
    description: 'Connect ShipStation for shipping and tracking information',
    icon: '/icons/shipstation.svg',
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
