'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type DeleteConfirmationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  sheetName: string;
  rowCount: number;
};

export function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  sheetName,
  rowCount,
}: DeleteConfirmationModalProps) {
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
            <DialogPrimitive.Title className="text-lg leading-none font-semibold text-white">
              Delete Sheet
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-zinc-400">
              Are you sure you want to delete
              {' '}
              <span className="font-medium text-zinc-200">{sheetName}</span>
              ?
            </DialogPrimitive.Description>
          </div>

          <div className="rounded-lg border border-red-900/30 bg-red-900/10 p-3">
            <p className="flex items-center justify-center gap-2 text-xs text-red-200/80">
              <Trash2 className="h-4 w-4" />
              This will permanently delete
              {' '}
              <strong>
                {rowCount}
                {' '}
                rows
              </strong>
              .
            </p>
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
              variant="destructive"
              size="sm"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="h-9 bg-red-600/90 text-white hover:bg-red-600"
            >
              Delete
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
