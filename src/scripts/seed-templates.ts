// import { inventoryAgentTemplate } from '@/lib/agents/templates/inventory';
// import { wismoAgentTemplate } from '@/lib/agents/templates/wismo';
import { db } from '@/libs/DB';
import { agentTemplates } from '@/models/Schema';

async function main() {
  console.log('Seeding agent templates...');
  const templates: any[] = []; // [wismoAgentTemplate, inventoryAgentTemplate];

  for (const t of templates) {
    console.log(`Seeding ${t.slug}...`);
    try {
      await db.insert(agentTemplates).values(t as any).onConflictDoNothing({ target: agentTemplates.slug });
    } catch (e) {
      console.error(`Error seeding ${t.slug}:`, e);
    }
  }
  console.log('Done.');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
