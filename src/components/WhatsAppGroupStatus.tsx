/**
 * WhatsApp Group Status Badge
 *
 * Displays a badge showing whether a WhatsApp group is linked.
 * Can be displayed in headers, sidebars, or settings pages.
 */

'use client';

import { Check, X } from 'lucide-react';

type WhatsAppGroupStatusProps = {
  isLinked: boolean;
  groupName?: string | null;
  compact?: boolean; // Show compact version without text
  className?: string;
};

export function WhatsAppGroupStatus({
  isLinked,
  groupName,
  compact = false,
  className = '',
}: WhatsAppGroupStatusProps) {
  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
          isLinked
            ? 'bg-green-100 text-green-800'
            : 'bg-gray-100 text-gray-600'
        } ${className}`}
        title={
          isLinked
            ? `WhatsApp linked: ${groupName || 'Group'}`
            : 'WhatsApp not linked'
        }
      >
        {isLinked
          ? (
              <Check className="h-3 w-3" />
            )
          : (
              <X className="h-3 w-3" />
            )}
        <span>WhatsApp</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 ${
        isLinked
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-gray-200 bg-gray-50 text-gray-600'
      } ${className}`}
    >
      {isLinked
        ? (
            <Check className="h-4 w-4" />
          )
        : (
            <X className="h-4 w-4" />
          )}
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {isLinked ? 'WhatsApp Group Linked' : 'WhatsApp Not Linked'}
        </span>
        {isLinked && groupName && (
          <span className="text-xs opacity-80">{groupName}</span>
        )}
      </div>
    </div>
  );
}
