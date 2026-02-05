import { AlertCircle, CalendarDays, CheckCircle2, Cloud, Download, LayoutTemplate, Loader2, Sparkles, Table as TableIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

type TableHeaderProps = {
  hasChanges: boolean;
  isPending: boolean;
  error: string | null;
  success: boolean;
  onSave: () => void;
  onExport?: () => void;
  onImageUpload?: () => void;
  onChatToggle?: () => void;

  onOpenTemplates?: () => void;
  onOpenConnections?: () => void;

  viewMode?: 'table' | 'calendar';
  onViewModeChange?: (mode: 'table' | 'calendar') => void;
  onOptimize?: () => void;
  isOptimizing?: boolean;
};

export const TableHeader = ({
  hasChanges,
  isPending,
  error,
  success,
  onSave: _onSave,
  onExport,
  onImageUpload,
  onChatToggle,
  onOptimize,
  isOptimizing = false,

  ...props
}: TableHeaderProps) => {
  return (
    <div className="sticky top-0 z-10 border-b border-border/50 bg-background/95 px-4 py-2 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3">
        {hasChanges && (
          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
            Unsaved
          </span>
        )}
        <div className={`flex flex-wrap items-center gap-2 ${!hasChanges ? 'ml-auto' : ''}`}>
          {props.onViewModeChange && props.viewMode && (
            <div className="mr-2 flex items-center rounded-lg border border-border bg-muted/20 p-1">
              <button
                onClick={() => props.onViewModeChange?.('table')}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  props.viewMode === 'table'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                onClick={() => props.onViewModeChange?.('calendar')}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  props.viewMode === 'calendar'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Calendar
              </button>
            </div>
          )}

          {props.onOpenTemplates && (
            <Button
              variant="outline"
              size="sm"
              onClick={props.onOpenTemplates}
              className="h-8 border-neutral-200 bg-neutral-50/50 text-neutral-600 hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200"
            >
              <LayoutTemplate className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs font-medium sm:inline">Templates</span>
            </Button>
          )}

          {onImageUpload && (
            <Button
              variant="outline"
              size="sm"
              onClick={onImageUpload}
              className="group h-8 border-zinc-200 bg-zinc-50/50 text-zinc-600 shadow-sm hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
            >
              <Sparkles className="mr-2 h-3.5 w-3.5 transition-transform group-hover:scale-110" />
              <span className="hidden text-xs font-medium sm:inline">AI Import</span>
            </Button>
          )}

          {onExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onExport}
              className="h-8 border-neutral-200 bg-neutral-50/50 text-neutral-600 hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200"
            >
              <Download className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs font-medium sm:inline">Export</span>
            </Button>
          )}

          {onOptimize && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOptimize}
              disabled={isOptimizing}
              title="Optimize Sheet with AI"
              className="h-8 border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-900/50 dark:text-stone-400 dark:hover:bg-stone-900 dark:hover:text-stone-200"
            >
              {isOptimizing
                ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  )
                : (
                    <Sparkles className="mr-2 h-3.5 w-3.5" />
                  )}
              <span className="hidden text-xs font-medium sm:inline">{isOptimizing ? 'Optimizing...' : 'Optimize'}</span>
            </Button>
          )}

          {props.onOpenConnections && (
            <Button
              variant="outline"
              size="sm"
              onClick={props.onOpenConnections}
              className="h-8 border-slate-200 bg-slate-50/50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            >
              <span className="mr-2 text-lg leading-none">🔌</span>
              <span className="hidden text-xs font-medium sm:inline">Connections</span>
            </Button>
          )}

          {onChatToggle && (
            <Button
              variant="outline"
              size="sm"
              onClick={onChatToggle}
              className="h-8 border-gray-200 bg-gray-50/50 text-gray-600 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:border-gray-800 dark:bg-gray-900/50 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-200"
            >
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs font-medium sm:inline">AI Chat</span>
            </Button>
          )}

          <div className="flex h-8 items-center gap-2 px-2 text-xs font-medium text-muted-foreground">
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
