'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import html2canvas from 'html2canvas';
import { ExternalLink, ImageIcon, Loader2, MessageCircle, Share2, Type, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type WhatsAppModalProps = {
  isOpen: boolean;
  onCloseAction: () => void;
  sheetName: string;
  sheetData: any[];
  columns: any[];
};

export function WhatsAppModal({
  isOpen,
  onCloseAction,
  sheetName,
  sheetData,
  columns,
}: WhatsAppModalProps) {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  // Format data for WhatsApp Text
  const formattedMessage = (() => {
    let text = `*Sheet: ${sheetName}*\n\n`;
    const rowsToSend = sheetData.slice(0, 20);
    rowsToSend.forEach((row, index) => {
      text += `*Row ${index + 1}:*\n`;
      columns.forEach((col) => {
        const val = row[col.id];
        if (val) {
          text += `- ${col.name}: ${val}\n`;
        }
      });
      text += '\n';
    });
    if (sheetData.length > 20) {
      text += `...(and ${sheetData.length - 20} more rows)`;
    }
    return text;
  })();

  const handleSendText = () => {
    if (!phoneNumber) {
      return;
    }
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    const encodedText = encodeURIComponent(formattedMessage);
    window.open(`https://wa.me/${cleanNumber}?text=${encodedText}`, '_blank');
    onCloseAction();
  };

  const handleShareImage = async () => {
    if (!tableRef.current) {
      return;
    }
    setIsGenerating(true);

    try {
      // Small delay to ensure render
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(tableRef.current, {
        backgroundColor: null,
        scale: 2, // Better quality
        logging: false,
      } as any);

      canvas.toBlob(async (blob) => {
        if (!blob) {
          setIsGenerating(false);
          return;
        }

        const cleanSheetName = sheetName.replace(/\s+/g, '_');
        const fileName = `${cleanSheetName}_data.png`;
        const file = new File([blob], fileName, { type: 'image/png' });

        // Check for Web Share API support
        if (navigator.share && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: `${sheetName} Data`,
              text: `Here is the data from ${sheetName}`,
            });
            onCloseAction();
          } catch (error) {
            console.error('Share failed:', error);
            // Fallback to download if share is cancelled or fails
          }
        } else {
          // Fallback: Download the image
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          // eslint-disable-next-line no-alert
          alert('Image downloaded! You can now attach it to WhatsApp.');
          onCloseAction();
        }
        setIsGenerating(false);
      }, 'image/png');
    } catch (error) {
      console.error('Generation failed:', error);
      setIsGenerating(false);
    }
  };

  const renderTextMode = () => (
    <div className="grid gap-4 py-2">
      <div className="flex flex-col gap-2">
        <label htmlFor="phone" className="text-sm font-medium text-muted-foreground">
          Phone Number (with Country Code)
        </label>
        <input
          id="phone"
          type="tel"
          placeholder="e.g. 15551234567"
          value={phoneNumber}
          onChange={e => setPhoneNumber(e.target.value)}
          className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-green-500 focus:ring-1 focus:ring-green-500 focus:outline-none"
        />
        <p className="text-xs text-muted-foreground">
          Do not include + signs or brackets. Just digits.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="message-preview" className="text-sm font-medium text-muted-foreground">
          Message Preview
        </label>
        <div
          id="message-preview"
          className="max-h-[150px] overflow-y-auto rounded-md border border-border bg-muted/20 p-3 font-mono text-xs whitespace-pre-wrap text-muted-foreground"
        >
          {formattedMessage}
        </div>
      </div>
    </div>
  );

  const renderImageMode = () => (
    <div className="flex flex-col gap-4 py-2">
      <div className="rounded-md border border-border bg-muted/20 p-4">
        <div className="mb-2 text-xs text-muted-foreground">Preview:</div>
        <div className="max-h-[300px] overflow-auto rounded border border-border bg-background p-4">
          {/* Capture Area */}
          <div ref={tableRef} className="w-fit min-w-full bg-background p-4 text-foreground">
            <div className="mb-4">
              <h3 className="text-xl font-bold text-foreground">{sheetName}</h3>
              <p className="text-xs text-muted-foreground">Generated via DataTables</p>
            </div>
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  {columns.map(col => (
                    <th key={col.id} className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheetData.slice(0, 50).map((row, i) => (
                  <tr key={String(row.id || i)} className="border-b border-border/50 last:border-0">
                    {columns.map(col => (
                      <td key={col.id} className="px-4 py-2 text-foreground">
                        {row[col.id]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {sheetData.length > 50 && (
              <div className="mt-4 text-center text-xs text-muted-foreground italic">
                ...and
                {' '}
                {sheetData.length - 50}
                {' '}
                more rows
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        This image will be generated and opened in your share menu.
      </p>
    </div>
  );

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onCloseAction}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-[50%] top-[50%] z-50 grid w-full max-w-[600px] translate-x-[-50%] translate-y-[-50%] gap-4 border border-border bg-background p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-xl',
          )}
        >
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <DialogPrimitive.Title className="flex items-center gap-2 text-lg leading-none font-semibold text-foreground">
              <MessageCircle className="h-5 w-5 text-green-500" />
              Share to WhatsApp
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-muted-foreground">
              Choose how you want to share data from
              {' '}
              <span className="font-medium text-foreground">{sheetName}</span>
              .
            </DialogPrimitive.Description>
          </div>

          <div className="flex gap-2 rounded-lg bg-muted p-1">
            <button
              onClick={() => setMode('text')}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
                mode === 'text' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Type className="h-4 w-4" />
              Text Message
            </button>
            <button
              onClick={() => setMode('image')}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
                mode === 'image' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ImageIcon className="h-4 w-4" />
              Image Snapshot
            </button>
          </div>

          {mode === 'text' ? renderTextMode() : renderImageMode()}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onCloseAction}
              className="h-9 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              Cancel
            </Button>
            {mode === 'text'
              ? (
                  <Button
                    size="sm"
                    onClick={handleSendText}
                    disabled={!phoneNumber}
                    className="h-9 bg-green-600 text-white hover:bg-green-700"
                  >
                    <span className="flex items-center gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Open WhatsApp
                    </span>
                  </Button>
                )
              : (
                  <Button
                    size="sm"
                    onClick={handleShareImage}
                    disabled={isGenerating}
                    className="h-9 bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    {isGenerating
                      ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating...
                          </span>
                        )
                      : (
                          <span className="flex items-center gap-2">
                            <Share2 className="h-4 w-4" />
                            Share Image
                          </span>
                        )}
                  </Button>
                )}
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
