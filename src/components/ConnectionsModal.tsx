'use client';

import { useState } from 'react';
import { IntegrationCard } from '@/components/integrations/IntegrationCard';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Define available integrations directly here or import
const AVAILABLE_INTEGRATIONS = [
  {
    provider: 'opentable',
    name: 'OpenTable',
    description: 'Connect your restaurant to manage reservations and guest data.',
    icon: '/icons/opentable.svg',
    requiredFields: ['restaurantId'],
    placeholder: { restaurantId: '123456' },
  },
];

type ConnectionsModalProps = {
  isOpen: boolean;
  onCloseAction: () => void;
  userIntegrations?: any[]; // Pass existing connections to show status
};

export function ConnectionsModal({ isOpen, onCloseAction, userIntegrations = [] }: ConnectionsModalProps) {
  const [activeTab, setActiveTab] = useState('browse');

  const connectedProviders = new Set(userIntegrations.map((i: any) => i.provider));

  return (
    <Dialog open={isOpen} onOpenChange={onCloseAction}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Connections</DialogTitle>
          <DialogDescription>
            Manage your integrations with third-party services.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="browse" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="browse">Browse Integrations</TabsTrigger>
            <TabsTrigger value="connected">
              My Connections (
              {userIntegrations.length}
              )
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="mt-4 max-h-[60vh] space-y-4 overflow-y-auto p-1">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {AVAILABLE_INTEGRATIONS.map(integration => (
                <IntegrationCard
                  key={integration.provider}
                  integration={integration}
                  connected={connectedProviders.has(integration.provider)}
                  connectionData={userIntegrations.find((i: any) => i.provider === integration.provider)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="connected" className="mt-4 space-y-4">
            {userIntegrations.length === 0
              ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No active connections. Go to &quot;Browse Integrations&quot; to get started.
                  </div>
                )
              : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Re-using integration card for display, or could make a simpler list */}
                    {userIntegrations.map((conn: any) => {
                      const def = AVAILABLE_INTEGRATIONS.find(d => d.provider === conn.provider) || {
                        provider: conn.provider,
                        name: conn.provider,
                        description: 'Custom integration',
                        icon: null,
                      };
                      return (
                        <IntegrationCard
                          key={conn.id}
                          integration={def}
                          connected
                          connectionData={conn}
                        />
                      );
                    })}
                  </div>
                )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
