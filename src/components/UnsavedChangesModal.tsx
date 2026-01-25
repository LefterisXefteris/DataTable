'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type UnsavedChangesModalProps = {
  isOpen: boolean;
  onCloseAction: () => void;
  onConfirmAction: () => void;
};

export function UnsavedChangesModal({
  isOpen,
  onCloseAction,
  onConfirmAction,
}: UnsavedChangesModalProps) {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onCloseAction}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-[50%] top-[50%] z-50 grid w-full max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border border-border bg-card p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-xl',
          )}
        >
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <DialogPrimitive.Title className="text-lg leading-none font-semibold text-foreground">
              Unsaved Changes
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-muted-foreground">
              You have unsaved changes in the current sheet.
            </DialogPrimitive.Description>
          </div>

          <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3">
            <p className="flex items-center justify-center gap-2 text-xs text-yellow-500 dark:text-yellow-400">
              <AlertTriangle className="h-4 w-4" />
              Switching sheets will discard your changes.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onCloseAction}
              className="h-9 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              Cancel
            </Button>
            <Button
              variant="default" // Or destructive if we want red, but yellow warning usually implies caution
              size="sm"
              onClick={() => {
                onConfirmAction();
                onCloseAction();
              }}
              className="h-9 bg-yellow-600 text-white hover:bg-yellow-500"
            >
              Discard Changes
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
