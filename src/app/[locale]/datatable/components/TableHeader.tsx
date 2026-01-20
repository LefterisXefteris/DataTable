import { AlertCircle, Camera, CheckCircle2, Cloud, Download, LayoutTemplate, Loader2, Mail, Settings, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';

type TableHeaderProps = {
  hasChanges: boolean;
  isPending: boolean;
  error: string | null;
  success: boolean;
  onSave: () => void;
  onExport?: () => void;
  onImageUpload?: () => void;
  onManageColumns?: () => void;
  onChatToggle?: () => void;
  onSendEmail?: () => void;
  onOpenTemplates?: () => void;
};

export const TableHeader = ({
  hasChanges,
  isPending,
  error,
  success,
  onSave: _onSave,
  onExport,
  onImageUpload,
  onManageColumns,
  onChatToggle,
  onSendEmail,
  ...props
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

          {props.onOpenTemplates && (
            <Button
              variant="outline"
              size="sm"
              onClick={props.onOpenTemplates}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <LayoutTemplate className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Templates</span>
            </Button>
          )}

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

          {onSendEmail && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSendEmail}
              className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Mail className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Send Email</span>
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

          <div className="flex h-8 items-center gap-2 px-2 text-xs font-medium text-zinc-400">
            {isPending || (hasChanges && !success)
              ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                    <span className="text-amber-500">Saving...</span>
                  </>
                )
              : success
                ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-emerald-500">Saved</span>
                    </>
                  )
                : (
                    <>
                      <Cloud className="h-3.5 w-3.5" />
                      <span>All changes saved</span>
                    </>
                  )}
          </div>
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
