'use client';

import { Loader2, Play } from 'lucide-react';

import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

export function AgentCard({ agent }: { agent: any }) {
  const [running, setRunning] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await fetch(`/api/agents/${agent.id}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}), // Empty input for now
      });
      if (!res.ok) {
        throw new Error('Run failed');
      }
      const data = await res.json();
      toast.success(`Agent started! Run ID: ${data.runId}`);
    } catch {
      toast.error('Failed to run agent');
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <h3 className="font-semibold">{agent.name}</h3>
          <Badge variant={agent.isActive ? 'default' : 'secondary'}>
            {agent.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <p className="line-clamp-2 text-sm text-muted-foreground">{agent.description}</p>
        <div className="mt-2 text-xs text-muted-foreground">
          Tools:
          {' '}
          {agent.integrationIds.length}
          {' '}
          connected
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleRun} disabled={running} className="w-full">
          {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
          Run Now
        </Button>
      </CardFooter>
    </Card>
  );
}
