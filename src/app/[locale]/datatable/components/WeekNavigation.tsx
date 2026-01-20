/**
 * WeekNavigation Component
 *
 * Navigation controls for the Staff Rota sheet to switch between weeks
 * Features:
 * - Previous/Next week buttons
 * - Current week indicator
 * - Shift count display
 */

import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

type WeekNavigationProps = {
  shiftCount: number;
  isLoading: boolean;
  isCurrentWeek: boolean;
  formattedWeekRange: string;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
};

export const WeekNavigation = ({
  shiftCount,
  isLoading,
  isCurrentWeek,
  formattedWeekRange,
  onPreviousWeek,
  onNextWeek,
}: WeekNavigationProps) => {
  return (
    <div className="border-t border-border/50 bg-background/95 px-4 py-2 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        {/* Previous week button */}
        <button
          onClick={onPreviousWeek}
          disabled={isLoading}
          className="flex items-center gap-1.5 rounded-md border border-border bg-muted/20 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          aria-label="Go to previous week"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Current week display */}
        <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5">
          <Calendar className="h-3.5 w-3.5 text-destructive" />
          <span className="text-xs font-semibold text-foreground">
            {formattedWeekRange}
            {isCurrentWeek && (
              <span className="ml-1.5 text-xs text-destructive">(Current)</span>
            )}
          </span>
          <span className="rounded-full bg-destructive/20 px-1.5 py-0.5 text-xs font-medium text-destructive">
            {shiftCount}
          </span>
        </div>

        {/* Next week button */}
        <button
          onClick={onNextWeek}
          disabled={isLoading}
          className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          aria-label="Go to next week"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
