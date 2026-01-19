import { AlertCircle, Camera, CheckCircle2, Download, Loader2, Lock, LockOpen, MessageCircle, Plus, Save, Settings, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';

type TableHeaderProps = {
  hasChanges: boolean;
  isItemNameLocked: boolean;
  isPending: boolean;
  error: string | null;
  success: boolean;
  onLockToggle: () => void;
  onAddRow: () => void;
  onSave: () => void;
  onExport?: () => void;
  onSendWhatsApp?: () => void;
  onImageUpload?: () => void;
  onManageColumns?: () => void;
  onChatToggle?: () => void;
  isStaffRota?: boolean;
};

export const TableHeader = ({
  hasChanges,
  isItemNameLocked,
  isPending,
  error,
  success,
  onLockToggle,
  onAddRow,
  onSave,
  onExport,
  onSendWhatsApp,
  onImageUpload,
  onManageColumns,
  onChatToggle,
  isStaffRota,
}: TableHeaderProps) => {
  return (
    <div className="sticky top-0 z-10 border-b border-zinc-800/50 bg-zinc-900/95 px-4 py-2 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3">
        {hasChanges && (
          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
            Unsaved
          </span>
        )}
        <div className={`flex flex-wrap items-center gap-2 ${!hasChanges ? 'ml-auto' : ''}`}>
          <Button
            variant="outline"
            size="sm"
            onClick={onLockToggle}
            className={`h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 ${
              isItemNameLocked ? '' : 'text-amber-500/70 hover:text-amber-500'
            }`}
          >
            {isItemNameLocked ? <Lock className="mr-2 h-3.5 w-3.5" /> : <LockOpen className="mr-2 h-3.5 w-3.5" />}
            <span className="hidden text-xs sm:inline">{isItemNameLocked ? 'Locked' : 'Unlocked'}</span>
          </Button>

          {onManageColumns && (
            <Button
              variant="outline"
              size="sm"
              onClick={onManageColumns}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Settings className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Columns</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={onAddRow}
            disabled={isPending}
            className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            <span className="hidden text-xs sm:inline">Add Row</span>
          </Button>

          {onImageUpload && (
            <Button
              variant="outline"
              size="sm"
              onClick={onImageUpload}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Camera className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Photo</span>
            </Button>
          )}

          {isStaffRota && onSendWhatsApp && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSendWhatsApp}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <MessageCircle className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">WhatsApp</span>
            </Button>
          )}

          {onExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onExport}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Download className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Export</span>
            </Button>
          )}

          {onChatToggle && (
            <Button
              variant="outline"
              size="sm"
              onClick={onChatToggle}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Sparkles className="mr-2 h-3.5 w-3.5 text-purple-400" />
              <span className="hidden text-xs sm:inline">AI Chat</span>
            </Button>
          )}

          <Button
            size="sm"
            onClick={onSave}
            disabled={!hasChanges || isPending}
            className="h-8 bg-zinc-100 text-zinc-900 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-600"
          >
            {isPending ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-2 h-3.5 w-3.5" />}
            <span className="hidden text-xs sm:inline">{isPending ? 'Saving...' : 'Save'}</span>
          </Button>
        </div>
        {(error || success) && (
          <div className="flex items-center">
            {error && (
              <div className="flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs text-red-400">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                Saved
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
