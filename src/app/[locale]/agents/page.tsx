import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';

import { AgentCard } from '@/components/agents/AgentCard';
import { TemplateCard } from '@/components/agents/TemplateCard';
import { db } from '@/libs/DB';
import { agents, agentTemplates, integrations } from '@/models/Schema';

export default async function AgentsPage() {
  const { userId } = await auth();

  if (!userId) {
    return <div>Unauthorized</div>;
  }

  const [userAgents, templates, userIntegrations] = await Promise.all([
    db.select().from(agents).where(eq(agents.userId, userId)),
    db.select().from(agentTemplates),
    db.select().from(integrations).where(eq(integrations.userId, userId)),
  ]);

  const connectedProviders = new Set(userIntegrations.map(i => i.provider));

  return (
    <div className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">AI Agents</h1>

      {/* User's configured agents */}
      {userAgents.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold">Your Agents</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {userAgents.map(agent => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>
        </section>
      )}

      {/* Available templates */}
      <section>
        <h2 className="mb-4 text-lg font-semibold">Agent Templates</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => {
            const hasRequiredIntegrations = (template.requiredIntegrations as string[]).every(
              provider => connectedProviders.has(provider),
            );

            const missing = (template.requiredIntegrations as string[]).filter(
              provider => !connectedProviders.has(provider),
            );

            return (
              <TemplateCard
                key={template.id}
                template={template}
                canActivate={hasRequiredIntegrations}
                missingIntegrations={missing}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
