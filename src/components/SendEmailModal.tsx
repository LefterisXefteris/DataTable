import { useUser } from '@clerk/nextjs';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Mail, Plus, Send, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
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
  const { user } = useUser();
  const [currentEmail, setCurrentEmail] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [savedRecipients, setSavedRecipients] = useState<string[]>([]);
  const [replyTo, setReplyTo] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Sender Configuration State
  const [showSenderSettings, setShowSenderSettings] = useState(false);
  const [senderPassword, setSenderPassword] = useState('');
  const [saveCredentials, setSaveCredentials] = useState(true);

  const [emailService, setEmailService] = useState<'gmail' | 'outlook'>('gmail');

  // Derived sender email (Always matches logged-in user)
  const senderEmail = user?.primaryEmailAddress?.emailAddress || '';

  // Helper to auto-detect service based on email domain
  const detectAndSetService = (email: string) => {
    const lower = email.toLowerCase();
    if (lower.includes('outlook') || lower.includes('hotmail') || lower.includes('live') || lower.includes('office')) {
      setEmailService('outlook'); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
    } else if (lower.includes('gmail') || lower.includes('google')) {
      setEmailService('gmail'); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
    }
    // For custom domains, keep the current selection (don't force change)
  };

  // Load saved data from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dataTable_savedRecipients');
      if (saved) {
        setSavedRecipients(JSON.parse(saved)); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
      }

      // 1. Try to load saved Reply-To
      let initialReplyTo = localStorage.getItem('dataTable_lastReplyTo') || '';
      if (!initialReplyTo && senderEmail) {
        initialReplyTo = senderEmail;
      }
      setReplyTo(initialReplyTo); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect

      // 2. Load saved sender credentials (Password & Service only)
      // We ignore saved Email because we enforce the current user.
      const savedSenderPass = localStorage.getItem('dataTable_senderPass');
      const savedService = localStorage.getItem('dataTable_emailService') as 'gmail' | 'outlook';

      if (senderEmail) {
        let serviceToUse = savedService;

        // Auto-correct service if it mismatches fixed email
        const lowerEmail = senderEmail.toLowerCase();
        const isOutlookDomain = lowerEmail.includes('outlook') || lowerEmail.includes('hotmail') || lowerEmail.includes('live') || lowerEmail.includes('office');
        const isGmailDomain = lowerEmail.includes('gmail') || lowerEmail.includes('google');

        if (isOutlookDomain && savedService !== 'outlook') {
          serviceToUse = 'outlook';
        } else if (isGmailDomain && savedService !== 'gmail') {
          serviceToUse = 'gmail';
        }

        if (serviceToUse) {
          setEmailService(serviceToUse); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
        } else {
          detectAndSetService(senderEmail);
        }
      }

      if (savedSenderPass) {
        setSenderPassword(savedSenderPass); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
        setSaveCredentials(true); // eslint-disable-line react-hooks-extra/no-direct-set-state-in-use-effect
      }
    } catch (e) {
      console.error('Failed to load saved data', e);
    }
  }, [user, senderEmail]); // Re-run when user loads

  const validateEmail = (email: string) => {
    return email.match(/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/);
  };

  const traverseAndAddEmail = () => {
    const emailToAdd = currentEmail.trim();
    if (!emailToAdd) {
      return;
    }

    if (!validateEmail(emailToAdd)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (recipients.includes(emailToAdd)) {
      setCurrentEmail('');
      return;
    }

    if (recipients.length >= 5) {
      toast.warning('You can only send to up to 5 recipients at a time.');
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
      toast.error('Please add at least one recipient.');
      return;
    }

    if (replyTo && !validateEmail(replyTo)) {
      toast.error('Please enter a valid "Reply-To" email address.');
      return;
    }

    if (senderEmail && !validateEmail(senderEmail)) {
      toast.error('Please enter a valid sender email address.');
      return;
    }

    if (senderEmail && !senderPassword) {
      toast.error('Please enter your App Password in Sender Settings.');
      setShowSenderSettings(true); // Auto-open settings to help user
      return;
    }

    // Payload size check (approximate)
    const payload = {
      to: recipients.join(', '),
      replyTo,
      senderEmail, // Optional: User provided sender
      senderPassword, // Optional: User provided app password
      service: emailService, // 'gmail' or 'outlook'
      subject: `DataTable Export: ${sheetName}`,
      sheetName,
      columns,
      rows: sheetData,
    };

    const payloadSize = new TextEncoder().encode(JSON.stringify(payload)).length;
    const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4MB safe limit

    if (payloadSize > MAX_SIZE_BYTES) {
      toast.error(`Sheet is too large to email (${(payloadSize / 1024 / 1024).toFixed(1)}MB). Limit is 4MB.`);
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to send email');
      }

      // Save successful recipients
      const newSaved = Array.from(new Set([...savedRecipients, ...recipients])).slice(0, 10);
      localStorage.setItem('dataTable_savedRecipients', JSON.stringify(newSaved));

      if (replyTo) {
        localStorage.setItem('dataTable_lastReplyTo', replyTo);
      }

      // Handle Credential Saving
      if (saveCredentials && senderEmail && senderPassword) {
        localStorage.setItem('dataTable_senderEmail', senderEmail);
        localStorage.setItem('dataTable_senderPass', senderPassword);
        localStorage.setItem('dataTable_emailService', emailService);
      } else if (!saveCredentials) {
        // If user unchecked save, remove them
        localStorage.removeItem('dataTable_senderEmail');
        localStorage.removeItem('dataTable_senderPass');
        localStorage.removeItem('dataTable_emailService');
      }

      setSavedRecipients(newSaved);

      toast.success(`Email sent successfully to ${recipients.length} recipients.`);
      onCloseAction();
      setRecipients([]);
      setCurrentEmail('');
    } catch (error) {
      console.error('Email error:', error);
      toast.error(`Failed to send using ${emailService}. Check credentials.`);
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
            <div className="flex flex-col gap-4">

              {/* Sender Configuration Toggle */}
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <button
                  type="button"
                  onClick={() => setShowSenderSettings(!showSenderSettings)}
                  className="flex w-full items-center justify-between text-xs font-medium text-foreground hover:text-blue-500"
                >
                  <span>Sender Settings (Optional)</span>
                  <span className="text-muted-foreground">{showSenderSettings ? 'Hide' : 'Show'}</span>
                </button>

                {showSenderSettings && (
                  <div className="mt-3 flex flex-col gap-3 animate-in fade-in slide-in-from-top-1">
                    <p className="text-[10px] leading-tight text-muted-foreground">
                      Use your own email to send. Requires an App Password.
                    </p>

                    {/* Service Selector */}
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setEmailService('gmail')}
                        className={cn(
                          'flex-1 rounded border px-2 py-1.5 transition-colors',
                          emailService === 'gmail'
                            ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                            : 'border-input bg-background text-muted-foreground hover:bg-accent',
                        )}
                      >
                        Gmail
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmailService('outlook')}
                        className={cn(
                          'flex-1 rounded border px-2 py-1.5 transition-colors',
                          emailService === 'outlook'
                            ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                            : 'border-input bg-background text-muted-foreground hover:bg-accent',
                        )}
                      >
                        Outlook / 365
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="senderEmail" className="text-[11px] font-medium text-muted-foreground">Your Email (Linked to Login)</label>
                      <input
                        id="senderEmail"
                        type="email"
                        value={user?.primaryEmailAddress?.emailAddress || ''}
                        readOnly
                        disabled
                        className="h-8 cursor-not-allowed rounded-md border border-input bg-muted px-2 text-xs text-muted-foreground opacity-100"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="senderPass" className="text-[11px] font-medium text-muted-foreground">App Password</label>
                      <input
                        id="senderPass"
                        type="password"
                        placeholder="xxxx xxxx xxxx xxxx"
                        value={senderPassword}
                        onChange={e => setSenderPassword(e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="saveCreds"
                        checked={saveCredentials}
                        onChange={e => setSaveCredentials(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="saveCreds" className="cursor-pointer text-[10px] text-muted-foreground select-none">
                        Remember credentials (saved in browser)
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Reply-To Field */}
              <div className="flex flex-col gap-2">
                <label htmlFor="replyTo" className="text-sm font-medium text-muted-foreground">
                  Reply-To Email (Optional)
                </label>
                <input
                  id="replyTo"
                  type="email"
                  placeholder="your-email@example.com"
                  value={replyTo}
                  onChange={e => setReplyTo(e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-[10px] text-muted-foreground">
                  Recipients will reply to this address instead of the system email.
                </p>
              </div>

              {/* Recipient Input */}
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-medium text-muted-foreground">
                  Add Recipient (Max 5)
                </label>
                <div className="flex gap-2">
                  <input
                    id="email"
                    type="email"
                    placeholder="recipient@example.com"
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
