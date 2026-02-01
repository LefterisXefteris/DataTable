'use client';

import { FileSpreadsheet, X } from 'lucide-react';
import { Button } from './ui/button';

export type Template = {
  id: string;
  name: string;
  description: string;
  icon?: React.ReactNode;
};

const TEMPLATES: Template[] = [
  {
    id: 'inventory',
    name: 'Inventory Management',
    description: 'Track stock levels, suppliers, and reorder points.',
  },
  {
    id: 'staff-rota',
    name: 'Staff Rota',
    description: 'Weekly schedule for staff shifts and roles.',
  },
  {
    id: 'hotel-bookings',
    name: 'Hotel Bookings',
    description: 'Manage guest reservations, rooms, and check-in/out dates.',
  },
  {
    id: 'crm',
    name: 'Simple CRM',
    description: 'Track leads, contacts, and deal status.',
  },
  {
    id: 'project-tracker',
    name: 'Project Tracker',
    description: 'Monitor task progress, assignees, and deadlines.',
  },
  {
    id: 'payroll',
    name: 'Payroll Calculator',
    description: 'Calculate staff pay based on Rota shifts.',
  },
  {
    id: 'calendar',
    name: 'Meetings Calendar',
    description: 'Schedule meetings and events.',
  },
  {
    id: 'smb-finance',
    name: 'Small Business Finance',
    description: 'Track Revenue, Expenses, Profit, Margin % and VAT with automatic formulas.',
  },
];

type TemplatesModalProps = {
  onCloseAction: () => void;
  onSelectTemplateAction: (templateId: string) => void;
};

export function TemplatesModal({ onCloseAction, onSelectTemplateAction }: TemplatesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div className="relative flex h-auto max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        {/* Header */}
        <div className="shrink-0 border-b border-border bg-muted/20 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Templates</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Start with a pre-built template to save time.
              </p>
            </div>
            <button
              onClick={onCloseAction}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Templates List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {TEMPLATES.map(template => (
              <button
                key={template.id}
                onClick={() => onSelectTemplateAction(template.id)}
                className="flex flex-col items-start gap-2 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-blue-500 hover:bg-muted/50"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="rounded-md bg-blue-500/20 p-2 text-blue-500 dark:text-blue-400">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                </div>
                <div>
                  <h3 className="font-medium text-foreground">{template.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{template.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border bg-muted/20 p-6">
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onCloseAction}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
