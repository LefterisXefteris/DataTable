import { AlertCircle, CalendarDays, Camera, CheckCircle2, Cloud, Download, LayoutTemplate, Loader2, MessageCircle, Settings, Sparkles, Table as TableIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CELL_COLORS } from '../constants/colors';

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

  onOpenTemplates?: () => void;
  onSelectColor?: (color: string) => void;
  onSendWhatsApp?: () => void;

  viewMode?: 'table' | 'calendar';
  onViewModeChange?: (mode: 'table' | 'calendar') => void;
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

          {onManageColumns && (
            <Button
              variant="outline"
              size="sm"
              onClick={onManageColumns}
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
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
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <LayoutTemplate className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">Templates</span>
            </Button>
          )}

          {props.onSelectColor && (
            <div className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/20 px-2">
              <div className="mr-1 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">Colors</div>
              {CELL_COLORS.map(color => (
                <div
                  key={color.name}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copy';
                    e.dataTransfer.setData('text/plain', color.value);
                    e.dataTransfer.setData('application/x-cell-color', color.value);
                  }}
                  onMouseDown={(e) => {
                    if (e.target === e.currentTarget) {
                      e.preventDefault();
                      props.onSelectColor?.(color.value);
                    }
                  }}
                  onClick={() => props.onSelectColor?.(color.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      props.onSelectColor?.(color.value);
                    }
                  }}
                  className="h-4 w-4 shrink-0 cursor-grab rounded-full ring-1 ring-white/10 transition-transform hover:scale-125 focus:outline-none active:cursor-grabbing"
                  style={{ backgroundColor: color.value }}
                  title={`${color.name} (Drag to cell)`}
                />
              ))}
              <div className="mx-1 h-4 w-px bg-border/50" />
              <div
                role="button"
                tabIndex={0}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'copy';
                  e.dataTransfer.setData('text/plain', '');
                  e.dataTransfer.setData('application/x-cell-color', '');
                }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) {
                    e.preventDefault();
                    props.onSelectColor?.('');
                  }
                }}
                onClick={() => props.onSelectColor?.('')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    props.onSelectColor?.('');
                  }
                }}
                className="flex h-4 w-4 shrink-0 cursor-grab items-center justify-center rounded-full border border-white/10 bg-zinc-900 transition-transform hover:scale-125 hover:bg-zinc-800 active:cursor-grabbing"
                title="Reset (Drag to cell)"
              >
                <div className="h-0.5 w-2.5 rotate-45 bg-red-500" />
              </div>
            </div>
          )}

          {onImageUpload && (
            <Button
              variant="outline"
              size="sm"
              onClick={onImageUpload}
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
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
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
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
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <Sparkles className="mr-2 h-3.5 w-3.5 text-purple-400" />
              <span className="hidden text-xs sm:inline">AI Chat</span>
            </Button>
          )}

          {props.onSendWhatsApp && (
            <Button
              variant="outline"
              size="sm"
              onClick={props.onSendWhatsApp}
              className="h-8 border-border bg-muted/20 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <MessageCircle className="mr-2 h-3.5 w-3.5" />
              <span className="hidden text-xs sm:inline">WhatsApp</span>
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
