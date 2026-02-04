'use client';

import { CheckCircle } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function IntegrationCard({ integration, connected, connectionData }: { integration: any; connected: boolean; connectionData: any }) {
  const [params, setParams] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/integrations/${integration.provider}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const { authUrl } = await response.json();
      if (authUrl) {
        window.location.href = authUrl;
      } else {
        console.error('No authUrl returned');
      }
    } catch (error) {
      console.error('Failed to initiate OAuth:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleParamChange = (field: string, value: string) => {
    setParams(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        {integration.icon
          ? (
              <Image src={integration.icon} alt={integration.name} width={40} height={40} className="h-10 w-10" />
            )
          : (
              <div className="h-10 w-10 rounded-full bg-gray-200" />
            )}
        <div>
          <h3 className="font-semibold">{integration.name}</h3>
          {connected && (
            <span className="flex items-center gap-1 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              Connected
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <p className="text-sm text-muted-foreground">{integration.description}</p>

        {connected && connectionData && (
          <div className="mt-4 rounded-md bg-muted p-3">
            <p className="text-sm font-medium">{connectionData.name || connectionData.externalId}</p>
            <p className="text-xs text-muted-foreground">
              Connected
              {' '}
              {new Date(connectionData.createdAt).toLocaleDateString()}
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter>
        {!connected
          ? (
              <div className="w-full space-y-2">
                {integration.requiredFields?.map((field: string) => (
                  <div key={field} className="flex gap-2">
                    <Input
                      placeholder={`Enter ${field}`}
                      value={params[field] || ''}
                      onChange={e => handleParamChange(field, e.target.value)}
                    />
                  </div>
                ))}

                <Button
                  className="w-full"
                  onClick={handleConnect}
                  disabled={loading || (integration.requiredFields && integration.requiredFields.some((f: string) => !params[f]))}
                >
                  {loading ? 'Connecting...' : 'Connect'}
                </Button>
              </div>
            )
          : (
              <Button variant="outline" className="w-full">
                Manage
              </Button>
            )}
      </CardFooter>
    </Card>
  );
}
