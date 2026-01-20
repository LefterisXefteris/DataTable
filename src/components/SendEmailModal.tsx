'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Mail, Plus, Send, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SendEmailModalProps = {
  isOpen: boolean;
  onCloseAction: () => void; // Renamed to satisfy server action serialization rule
  sheetName: string;
  sheetData: any[];
  columns: any[];
};

export function SendEmailModal({
  isOpen,
  onCloseAction,
  sheetName,
  sheetData,
  columns,
}: SendEmailModalProps) {
  const [currentEmail, setCurrentEmail] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [savedRecipients, setSavedRecipients] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Load saved recipients from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dataTable_savedRecipients');
      if (saved) {
        setSavedRecipients(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load saved recipients', e);
    }
  }, []);

  const validateEmail = (email: string) => {
    return email.match(/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/);
  };

  const traverseAndAddEmail = () => {
    const emailToAdd = currentEmail.trim();
    if (!emailToAdd) {
      return;
    }

    if (!validateEmail(emailToAdd)) {
      // eslint-disable-next-line no-alert
      alert('Please enter a valid email address');
      return;
    }

    if (recipients.includes(emailToAdd)) {
      setCurrentEmail('');
      return;
    }

    if (recipients.length >= 5) {
      // eslint-disable-next-line no-alert
      alert('You can only send to up to 5 recipients at a time.');
      return;
    }

    setRecipients([...recipients, emailToAdd]);
    setCurrentEmail('');
  };

  const removeRecipient = (email: string) => {
    setRecipients(recipients.filter(r => r !== email));
  };

  const handleSend = async () => {
    if (recipients.length === 0) {
      // eslint-disable-next-line no-alert
      alert('Please add at least one recipient.');
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipients.join(', '), // Send as comma-separated string
          subject: `DataTable Export: ${sheetName}`,
          sheetName,
          columns,
          rows: sheetData,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      // Save successful recipients to localStorage
      const newSaved = Array.from(new Set([...savedRecipients, ...recipients])).slice(0, 10); // Keep last 10 unique
      localStorage.setItem('dataTable_savedRecipients', JSON.stringify(newSaved));
      setSavedRecipients(newSaved);

      // eslint-disable-next-line no-console
      console.info(`Email sent successfully to ${recipients.length} recipients.`);
      onCloseAction();
      setRecipients([]);
      setCurrentEmail('');
    } catch (error) {
      console.error('Email error:', error);

      console.error('Failed to send email. Please check your server configuration.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onCloseAction}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-[50%] top-[50%] z-50 grid w-full max-w-md translate-x-[-50%] translate-y-[-50%] gap-4 border border-border bg-background p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-xl',
          )}
        >
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <DialogPrimitive.Title className="flex items-center gap-2 text-lg leading-none font-semibold text-foreground">
              <Mail className="h-5 w-5 text-blue-500" />
              Send Rota via Email
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-muted-foreground">
              Send a copy of
              {' '}
              <span className="font-medium text-foreground">{sheetName}</span>
              .
            </DialogPrimitive.Description>
          </div>

          <div className="grid gap-4 py-2">

            {/* Input Area */}
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-medium text-muted-foreground">
                Add Recipient (Max 5)
              </label>
              <div className="flex gap-2">
                <input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={currentEmail}
                  onChange={e => setCurrentEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      traverseAndAddEmail();
                    }
                  }}
                  disabled={recipients.length >= 5}
                  className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:opacity-50"
                  // autoFocus removed for accessibility
                />
                <Button
                  onClick={traverseAndAddEmail}
                  disabled={!currentEmail || recipients.length >= 5}
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Recipients List */}
            {recipients.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {recipients.map(r => (
                  <div key={r} className="flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-600 dark:text-blue-200">
                    <span>{r}</span>
                    <button onClick={() => removeRecipient(r)} className="ml-1 rounded-full p-0.5 hover:bg-blue-500/20 hover:text-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Saved Recipients */}
            {savedRecipients.length > 0 && (
              <div className="mt-2">
                <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Saved Recipients</p>
                <div className="flex flex-wrap gap-2">
                  {savedRecipients.map(r => (
                    <button
                      key={r}
                      onClick={() => {
                        if (recipients.length < 5 && !recipients.includes(r)) {
                          setRecipients([...recipients, r]);
                        }
                      }}
                      disabled={recipients.includes(r) || recipients.length >= 5}
                      className="rounded-md border border-border bg-secondary px-2 py-1 text-xs text-secondary-foreground hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {r}
                    </button>
                  ))}
                  {savedRecipients.length > 0 && (
                    <button
                      onClick={() => {
                        localStorage.removeItem('dataTable_savedRecipients');
                        setSavedRecipients([]);
                      }}
                      className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-red-400"
                      title="Clear saved"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="text-xs text-muted-foreground">
              {recipients.length}
              /5 recipients selected
            </div>

          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onCloseAction}
              className="h-9 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isSending || recipients.length === 0}
              className="h-9 bg-blue-600 text-white hover:bg-blue-700"
            >
              {isSending
                ? (
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Sending...
                    </span>
                  )
                : (
                    <span className="flex items-center gap-2">
                      <Send className="h-4 w-4" />
                      Send Email
                    </span>
                  )}
            </Button>
          </div>

          <DialogPrimitive.Close className="absolute top-4 right-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:outline-none disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
