'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Mail, Send, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SendEmailModalProps = {
  isOpen: boolean;
  onClose: () => void;
  sheetName: string;
  sheetData: any[]; // Or specific type if available
  columns: any[];
};

export function SendEmailModal({
  isOpen,
  onClose,
  sheetName,
  sheetData,
  columns,
}: SendEmailModalProps) {
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSend = async () => {
    if (!email || !email.includes('@')) {
      // eslint-disable-next-line no-alert
      alert('Please enter a valid email address');
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          subject: `DataTable Export: ${sheetName}`,
          sheetName,
          columns,
          rows: sheetData,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      // eslint-disable-next-line no-alert
      alert(`✅ Email sent successfully to ${email}!`);
      onClose();
      setEmail('');
    } catch (error) {
      console.error('Email error:', error);
      // eslint-disable-next-line no-alert
      alert('❌ Failed to send email. Please check your server configuration.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onClose}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-[50%] top-[50%] z-50 grid w-full max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border border-zinc-800 bg-zinc-950 p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-xl',
          )}
        >
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <DialogPrimitive.Title className="flex items-center gap-2 text-lg leading-none font-semibold text-white">
              <Mail className="h-5 w-5 text-blue-500" />
              Send Rota via Email
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-zinc-400">
              Send a copy of
              {' '}
              <span className="font-medium text-zinc-200">{sheetName}</span>
              {' '}
              to a recipient.
            </DialogPrimitive.Description>
          </div>

          <div className="grid gap-4 py-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-medium text-zinc-300">
                Recipient Email (Gmail, etc.)
              </label>
              <input
                id="email"
                type="email"
                placeholder="colleague@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-9 text-zinc-400 hover:bg-zinc-900 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isSending}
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

          <DialogPrimitive.Close className="absolute top-4 right-4 rounded-sm opacity-70 ring-offset-zinc-950 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-zinc-500 focus:outline-none disabled:pointer-events-none data-[state=open]:bg-zinc-800 data-[state=open]:text-zinc-400">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
