'use client';

import { useRouter } from 'next/navigation';

import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

export function TemplateCard({ template, canActivate, missingIntegrations }: {
  template: any;
  canActivate: boolean;
  missingIntegrations?: string[];
}) {
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `My ${template.name}`,
          description: template.description,
          templateId: template.id,
          integrationIds: [], // This logic is simplified; needs real integration IDs
          config: template.defaultConfig,
          systemPrompt: template.systemPrompt,
        }),
      });

      if (!res.ok) {
        throw new Error('Creation failed');
      }

      toast.success('Agent created!');
      router.refresh(); // Refresh to show new agent
    } catch {
      toast.error('Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card className={!canActivate ? 'opacity-70' : ''}>
      <CardHeader>
        <h3 className="font-semibold">{template.name}</h3>
        <Badge variant="outline">{template.category || 'General'}</Badge>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">{template.description}</p>

        {!canActivate && (
          <div className="rounded bg-red-50 p-2 text-xs text-red-500">
            Missing integrations:
            {' '}
            {missingIntegrations?.join(', ')}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button
          onClick={handleCreate}
          disabled={!canActivate || creating}
          className="w-full"
          variant={canActivate ? 'default' : 'secondary'}
        >
          {canActivate ? (creating ? 'Creating...' : 'Use Template') : 'Connect Integrations first'}
        </Button>
      </CardFooter>
    </Card>
  );
}
