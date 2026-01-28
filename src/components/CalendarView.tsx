import type { ColumnDefinition, TableRow } from '@/app/[locale]/datatable/types';
import { format, getDay, parse, startOfWeek } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import { useMemo } from 'react';

import { Calendar, dateFnsLocalizer } from 'react-big-calendar';

// Style import must be after internal imports to allow override, but for libs it's fine.
// Linter complained about order.
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

type CalendarViewProps = {
  rows: TableRow[];
  columns: ColumnDefinition[];
  onSelectEvent?: (event: any) => void;
};

export const CalendarView = ({ rows, columns, onSelectEvent }: CalendarViewProps) => {
  // Map rows to calendar events
  const events = useMemo(() => {
    return rows.map((row) => {
      // Find columns for Start Date and End Date
      // We assume column names "Start Date" and "End Date" or match by type if not found?
      // For the template, we know the IDs are 'startDate' and 'endDate' (generated from "Start Date").
      // But let's look for columns with those names or fallback to first 2 date columns.

      const startDateCol = columns.find(c => c.name === 'Start Date' || c.id === 'startDate')
        || columns.find(c => c.type === 'date');
      const endDateCol = columns.find(c => c.name === 'End Date' || c.id === 'endDate')
        || columns.filter(c => c.type === 'date')[1];
      const titleCol = columns.find(c => c.name === 'Event Title' || c.id === 'eventTitle')
        || columns.find(c => c.type === 'text');

      const startVal = startDateCol ? row[startDateCol.id] : null;
      const endVal = endDateCol ? row[endDateCol.id] : startVal; // Fallback to start if no end
      const title = titleCol ? row[titleCol.id] : 'Untitled';

      if (!startVal) {
        return null;
      }

      return {
        id: row.id,
        title,
        start: new Date(startVal as string),
        end: endVal ? new Date(endVal as string) : new Date(startVal as string),
        allDay: true, // Default to all day for now as we use 'date' type
        resource: row,
      };
    }).filter(Boolean);
  }, [rows, columns]);

  return (
    <div className="h-full w-full bg-background p-4 text-foreground">
      <style jsx global>
        {`
        .rbc-calendar {
          font-family: inherit;
          color: inherit;
        }
        .rbc-toolbar button {
          color: inherit;
          border-color: hsl(var(--border));
        }
        .rbc-toolbar button:active, .rbc-toolbar button.rbc-active {
          background-color: hsl(var(--accent));
          color: hsl(var(--accent-foreground));
        }
        .rbc-header {
          border-bottom-color: hsl(var(--border));
        }
        .rbc-month-view, .rbc-time-view, .rbc-agenda-view {
          border-color: hsl(var(--border));
        }
        .rbc-day-bg + .rbc-day-bg {
          border-left-color: hsl(var(--border));
        }
        .rbc-off-range-bg {
          background-color: hsl(var(--muted) / 0.3);
        }
        .rbc-event {
          background-color: hsl(var(--primary));
          color: hsl(var(--primary-foreground));
        }
      `}
      </style>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: 'calc(100vh - 200px)' }}
        views={['month', 'week', 'day', 'agenda']}
        onSelectEvent={onSelectEvent}
      />
    </div>
  );
};
