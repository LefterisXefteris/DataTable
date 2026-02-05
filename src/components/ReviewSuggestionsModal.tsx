import type { OptimizationSuggestion } from '@/app/[locale]/datatable/types';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type ReviewSuggestionsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (acceptedSuggestionIds: string[]) => void;
  suggestions: OptimizationSuggestion[];
};

export function ReviewSuggestionsModal({
  isOpen,
  onClose,
  onConfirm,
  suggestions,
}: ReviewSuggestionsModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    suggestions.map(s => s.id), // Select all by default
  );

  const handleToggle = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(i => i !== id));
    }
  };

  const handleConfirm = () => {
    onConfirm(selectedIds);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            Review Optimization Suggestions
          </DialogTitle>
          <DialogDescription>
            AI found
            {' '}
            {suggestions.length}
            {' '}
            potential improvements for your sheet.
            Review and select the ones you want to apply.
          </DialogDescription>
        </DialogHeader>

        <div className="custom-scrollbar max-h-[60vh] overflow-y-auto pr-2">
          <div className="space-y-4 py-4">
            {suggestions.map(suggestion => (
              <div
                key={suggestion.id}
                className={`flex items-start gap-4 rounded-lg border p-4 transition-colors ${
                  selectedIds.includes(suggestion.id)
                    ? 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/20'
                    : 'border-border bg-card'
                }`}
              >
                <div className="mt-1">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(suggestion.id)}
                    onChange={e => handleToggle(suggestion.id, e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{suggestion.title}</h4>
                      <Badge
                        variant={
                          suggestion.impact === 'high'
                            ? 'destructive'
                            : suggestion.impact === 'medium' ? 'default' : 'secondary'
                        }
                        className="h-5 text-[10px] tracking-wider uppercase"
                      >
                        {suggestion.impact}
                        {' '}
                        Impact
                      </Badge>
                      <Badge variant="outline" className="h-5 text-[10px]">
                        {suggestion.type.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {suggestion.description}
                  </p>

                  {suggestion.data.before && suggestion.data.after && (
                    <div className="mt-3 flex items-center gap-3 rounded-md border border-border/50 bg-muted/40 p-2 text-sm">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">Current</span>
                        <code className="rounded bg-background px-1.5 py-0.5 text-xs text-red-500/80 line-through decoration-red-500/30">
                          {suggestion.data.before}
                        </code>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">Suggested</span>
                        <code className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                          {suggestion.data.after}
                        </code>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <div className="flex flex-1 items-center text-xs text-muted-foreground">
            {selectedIds.length}
            {' '}
            of
            {suggestions.length}
            {' '}
            selected
          </div>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selectedIds.length === 0}
            className="bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Apply Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
