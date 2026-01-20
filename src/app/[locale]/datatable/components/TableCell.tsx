import type { ColumnDefinition, EditableRow } from '../types';
import React, { useEffect, useRef } from 'react';

type TableCellProps = {
  row: EditableRow;
  column: ColumnDefinition;
  isEditing: boolean;
  onCellChange: (rowId: number, column: string, value: string | number) => void;
  onStartEditing: (rowId: number, column: string) => void;
  onStopEditing: () => void;
};

export const TableCell = React.memo(({
  row,
  column,
  isEditing,
  onCellChange,
  onStartEditing,
  onStopEditing,
}: TableCellProps) => {
  const value = row[column.id];
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  if (row.isDeleted) {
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
              onCellChange(row.id, column.id, Number.parseFloat(e.target.value) || 0)}
            onBlur={onStopEditing}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                onStopEditing();
              }
            }}
            className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          />
        </td>
      );
    }

    if (column.type === 'date') {
      return (
        <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="date"
            value={value ? String(value).split('T')[0] : ''}
            onChange={e => onCellChange(row.id, column.id, e.target.value || '')}
            onBlur={onStopEditing}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                onStopEditing();
              }
            }}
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
            onChange={e => onCellChange(row.id, column.id, e.target.value)}
            onBlur={onStopEditing}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onStopEditing();
              }
            }}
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

    // Default text input
    return (
      <td className="border-r border-b border-zinc-800/30 bg-blue-500/5 px-6 py-2.5">
        <input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="text"
          value={String(value || '')}
          onChange={e => onCellChange(row.id, column.id, e.target.value)}
          onBlur={onStopEditing}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') {
              onStopEditing();
            }
          }}
          className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
        />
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
      onClick={() => !isColumnReadOnly && onStartEditing(row.id, column.id)}
      onDoubleClick={() => !isColumnReadOnly && onStartEditing(row.id, column.id)}
      title={isColumnReadOnly ? `${column.name} is read-only` : undefined}
    >
      <div className="flex items-center gap-2">
        {isColumnReadOnly && (
          <svg className="h-3 w-3 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        )}
        <span
          className={`wrap-break-word whitespace-normal ${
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
