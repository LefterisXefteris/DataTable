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
    <div className="border-t border-zinc-800/50 bg-zinc-900/95 px-4 py-2 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        {/* Previous week button */}
        <button
          onClick={onPreviousWeek}
          disabled={isLoading}
          className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          aria-label="Go to previous week"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Current week display */}
        <div className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5">
          <Calendar className="h-3.5 w-3.5 text-red-500" />
          <span className="text-xs font-semibold text-white">
            {formattedWeekRange}
            {isCurrentWeek && (
              <span className="ml-1.5 text-xs text-red-400">(Current)</span>
            )}
          </span>
          <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-xs font-medium text-red-400">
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
