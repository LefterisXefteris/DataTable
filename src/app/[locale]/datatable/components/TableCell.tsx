import type { ColumnDefinition, Sheet } from '../types';
import React, { useEffect, useRef } from 'react';
import { useAutocomplete } from '../hooks/useAutocomplete';

type TableCellProps = {
  rowId: string | number;
  value: any;
  isDeleted: boolean;
  column: ColumnDefinition;
  isEditing: boolean;
  onCellChange: (rowId: string | number, column: string, value: string | number) => void;
  onStartEditing: (rowId: string | number, column: string) => void;
  onStopEditing: () => void;
  onNavigate: (direction: 'next' | 'prev' | 'up' | 'down') => void;
  sheets?: Sheet[];
  allSheets?: Sheet[]; // All sheets for autocomplete
  currentSheetId?: string | number; // Current sheet ID for autocomplete
};

export const TableCell = React.memo(({
  rowId,
  value,
  isDeleted,
  column,
  isEditing,
  onCellChange,
  onStartEditing,
  onStopEditing,
  onNavigate,
  sheets = [],
  allSheets = [],
  currentSheetId = '',
}: TableCellProps) => {
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(null);

  // Autocomplete suggestion (only for text columns when editing)
  const suggestion = useAutocomplete(
    isEditing && column.type === 'text' ? String(value || '') : '',
    column.id,
    column.name,
    allSheets,
    currentSheetId,
  );

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLTextAreaElement) {
        // Reset height to shrink if needed
        inputRef.current.style.height = 'auto';
        // Set to scrollHeight
        inputRef.current.style.height = `${inputRef.current.scrollHeight}px`;
      }
    }
  }, [isEditing, value]); // Added value dependency to resize on typing

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle Tab key - accept suggestion or navigate
    if (e.key === 'Tab') {
      e.preventDefault();

      // If there's a suggestion, accept it
      if (suggestion && !e.shiftKey) {
        onCellChange(rowId, column.id, suggestion);
        return; // Stay in edit mode so user can see the filled value
      }

      // Otherwise, navigate
      onStopEditing();
      onNavigate(e.shiftKey ? 'prev' : 'next');
      return;
    }

    if (e.key === 'Enter') {
      if (e.altKey) {
        // Allow Alt+Enter for new line in textarea
        return;
      }
      if (!e.shiftKey) { // Normal Enter -> Down
        e.preventDefault();
        onStopEditing();
        onNavigate('down');
        return;
      } else { // Shift+Enter -> Up
        e.preventDefault();
        onStopEditing();
        onNavigate('up');
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      onStopEditing();
      return;
    }

    if (e.key === 'Escape') {
      onStopEditing();
    }
  };

  if (isDeleted) {
    return (
      <td className="border-r border-b border-border/30 bg-muted/20 px-6 py-2.5 text-muted-foreground line-through">
        <span className="text-[13px]">{String(value || '')}</span>
      </td>
    );
  }

  if (isEditing) {
    if (column.type === 'number') {
      return (
        <td className="border-r border-b border-border/30 bg-accent/10 px-6 py-2.5">
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="number"
            value={value as number}
            onChange={e =>
              onCellChange(rowId, column.id, Number.parseFloat(e.target.value) || 0)}
            onBlur={onStopEditing}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          />
        </td>
      );
    }

    // ... (keeping date, dropdown, relation checks)
    if (column.type === 'date') {
      return (
        <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="date"
            value={value ? String(value).split('T')[0] : ''}
            onChange={e => onCellChange(rowId, column.id, e.target.value || '')}
            onBlur={onStopEditing}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          />
        </td>
      );
    }

    if (column.type === 'dropdown') {
      return (
        <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
          <select
            ref={inputRef as React.RefObject<HTMLSelectElement>}
            value={String(value || '')}
            onChange={e => onCellChange(rowId, column.id, e.target.value)}
            onBlur={onStopEditing}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full cursor-pointer border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          >
            <option value="" className="bg-background">
              Select
              {column.name.toLowerCase()}
            </option>
            {column.options?.map(option => (
              <option key={option} value={option} className="bg-background">{option}</option>
            ))}
          </select>
        </td>
      );
    }

    if (column.type === 'relation') {
      const targetSheet = sheets.find(s => String(s.id) === String(column.targetSheetId));
      const targetRows = targetSheet?.data || [];
      const displayCol = column.displayColumnId || 'id'; // Fallback

      return (
        <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
          <select
            ref={inputRef as React.RefObject<HTMLSelectElement>}
            value={String(value || '')}
            onChange={e => onCellChange(rowId, column.id, e.target.value)}
            onBlur={onStopEditing}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full cursor-pointer border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          >
            <option value="" className="bg-background">Select...</option>
            {targetRows.map((targetRow) => {
              const displayValue = String(targetRow[displayCol] || '');
              // Using display value as the stored value (V1 simplicity)
              return (
                <option key={targetRow.id} value={displayValue} className="bg-background">
                  {displayValue}
                </option>
              );
            })}
          </select>
        </td>
      );
    }

    // Default text input -> Textarea with autocomplete
    return (
      <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
        <div className="relative">
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={String(value || '')}
            onChange={(e) => {
              onCellChange(rowId, column.id, e.target.value);
              // Auto-resize immediately
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onBlur={onStopEditing}
            onKeyDown={handleKeyDown}
            rows={1}
            className="w-full max-w-full min-w-[100px] resize-none overflow-hidden border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
            style={{ height: 'auto' }}
          />
          {/* Ghost text suggestion */}
          {suggestion && (
            <div className="pointer-events-none absolute inset-0 flex items-start px-0 py-0">
              <span className="text-[13px] text-transparent">{String(value || '')}</span>
              <span className="text-[13px] text-muted-foreground/40">
                {suggestion.slice(String(value || '').length)}
              </span>
            </div>
          )}
        </div>
      </td>
    );
  }

  // Display mode
  const isColumnReadOnly = false; // Always allow editing
  const isLockedColumn = false; // Disable special styling for locked columns

  return (
    <td
      className={`border-r border-b border-border/30 px-6 py-2.5 text-[13px] text-foreground ${
        isColumnReadOnly
          ? 'cursor-not-allowed bg-muted/50'
          : 'group cursor-cell transition-colors hover:bg-accent/40'
      }`}
      onClick={() => !isColumnReadOnly && onStartEditing(rowId, column.id)}
      onDoubleClick={() => !isColumnReadOnly && onStartEditing(rowId, column.id)}
      title={isColumnReadOnly ? `${column.name} is read-only` : undefined}
    >
      <div className="flex items-center gap-2">
        {isColumnReadOnly && (
          <svg className="h-3 w-3 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        )}
        <span
          className={`break-all whitespace-pre-wrap ${
            isLockedColumn
              ? `font-semibold tracking-wide ${
                isColumnReadOnly
                  ? 'text-rose-400/60'
                  : 'text-rose-400 transition-all group-hover:text-rose-300 group-hover:drop-shadow-[0_0_8px_rgba(251,113,133,0.5)]'
              }`
              : isColumnReadOnly
                ? 'text-muted-foreground'
                : 'transition-colors group-hover:text-foreground'
          }`}
          style={
            isLockedColumn && !isColumnReadOnly
              ? { textShadow: '0 0 10px rgba(251, 113, 133, 0.3)' }
              : undefined
          }
          title={String(value || '')}
        >
          {value !== null && value !== undefined && String(value) !== ''
            ? String(value)
            : (
                <span className="text-muted-foreground/70 italic">—</span>
              )}
        </span>
      </div>
    </td>
  );
});
