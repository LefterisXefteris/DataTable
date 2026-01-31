import { Loader2, MessageCircle, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type SendWhatsAppModalProps = {
  isOpen: boolean;
  onCloseAction: () => void;
  sheetName: string;
};

export function SendWhatsAppModal({ isOpen, onCloseAction, sheetName }: SendWhatsAppModalProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState(`Check out the "${sheetName}" sheet.`);
  const [isSending, setIsSending] = useState(false);

  const handleSend = async (isTemplate = false) => {
    if (!phoneNumber) {
      toast.error('Please enter a phone number');
      return;
    }

    if (!isTemplate && !message) {
      toast.error('Please enter a message');
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          message: isTemplate ? 'Template' : message,
          isTemplate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      toast.success(isTemplate ? 'Template message sent!' : 'WhatsApp message sent successfully');
      if (!isTemplate) {
        onCloseAction();
        setPhoneNumber('');
      }
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to send WhatsApp message');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onCloseAction}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-green-500" />
            Send WhatsApp Message
          </DialogTitle>
          <DialogDescription>
            Send a WhatsApp message about
            {' '}
            <strong>{sheetName}</strong>
            .
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="phone" className="text-right">
              Phone
            </Label>
            <Input
              id="phone"
              placeholder="e.g., 15551234567"
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="message" className="text-right">
              Message
            </Label>
            <Textarea
              id="message"
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="col-span-3"
              rows={4}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCloseAction} disabled={isSending}>
            Cancel
          </Button>
          <Button onClick={() => handleSend(false)} disabled={isSending} className="bg-green-600 hover:bg-green-700">
            {isSending
              ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                )
              : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Message
                  </>
                )}
          </Button>
          <Button onClick={() => handleSend(true)} disabled={isSending} variant="secondary">
            {isSending
              ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )
              : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
            Send Test Template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
