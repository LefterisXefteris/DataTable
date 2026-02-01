import { Check, Loader2, MessageSquare, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ConnectWhatsAppModalProps = {
  isOpen: boolean;
  onCloseAction: () => void;
};

export function ConnectWhatsAppModal({ isOpen, onCloseAction }: ConnectWhatsAppModalProps) {
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/whatsapp/config');
      if (res.ok) {
        const data = await res.json();
        if (data?.phoneNumberId) {
          setPhoneNumberId(data.phoneNumberId);
        }
      }
    } catch (error) {
      console.error('Failed to load WhatsApp config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  const handleSave = async () => {
    if (!phoneNumberId) {
      toast.error('Please enter a Phone Number ID');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/whatsapp/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumberId }),
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || 'Failed to save configuration');
      }

      toast.success('WhatsApp connected successfully!');
      onCloseAction();
    } catch (error) {
      console.error('Error saving config:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save configuration');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onCloseAction}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-green-600" />
            Connect WhatsApp Business
          </DialogTitle>
          <DialogDescription>
            Link your WhatsApp Business Phone Number to receive bookings directly in your dashboard.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="phoneId">Phone Number ID</Label>
            <div className="relative">
              <Input
                id="phoneId"
                placeholder="e.g., 100561234567890"
                value={phoneNumberId}
                onChange={e => setPhoneNumberId(e.target.value)}
                className="pl-3"
                disabled={isLoading || isSaving}
              />
              {isLoading && (
                <div className="absolute top-1/2 right-3 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              <details className="group cursor-pointer">
                <summary className="flex items-center gap-1 font-medium text-primary hover:underline">
                  Where do I find this ID?
                </summary>
                <div className="mt-2 rounded-md border border-border bg-muted/30 p-3">
                  <ol className="list-decimal space-y-1 pl-4">
                    <li>
                      Go to the
                      {' '}
                      <a
                        href="https://developers.facebook.com/apps/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        Meta Developer Console
                      </a>
                      .
                    </li>
                    <li>
                      Select your
                      <strong>WhatsApp Business App</strong>
                      .
                    </li>
                    <li>
                      In the left sidebar, click
                      <strong>WhatsApp</strong>
                      {' '}
                      {'>'}
                      {' '}
                      <strong>API Setup</strong>
                      .
                    </li>
                    <li>
                      Copy the
                      <strong>Phone number ID</strong>
                      {' '}
                      (Example:
                      <code>100561234567890</code>
                      ).
                    </li>
                  </ol>
                </div>
              </details>
            </div>
          </div>

          <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <Check className="h-4 w-4 text-green-500" />
              Why connect?
            </div>
            <ul className="mt-1 ml-6 list-disc space-y-1">
              <li>Receive booking requests automatically</li>
              <li>AI agent handles conversations for you</li>
              <li>Bookings appear instantly in your tables</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCloseAction} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isLoading} className="bg-green-600 hover:bg-green-700">
            {isSaving
              ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                )
              : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Configuration
                  </>
                )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
