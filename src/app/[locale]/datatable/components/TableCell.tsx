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
  onContextMenu: (e: React.MouseEvent, rowId: string | number, columnId: string) => void;
  backgroundColor?: string;
  onColorChange: (rowId: string | number, columnId: string, color: string) => void;
  formula?: string;
  optimizationTimestamp?: number;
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
  onContextMenu,
  backgroundColor,
  onColorChange,
  formula,
  optimizationTimestamp,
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

  const [isOptimizedRecently, setIsOptimizedRecently] = React.useState(false);

  useEffect(() => {
    if (optimizationTimestamp) {
      // Use requestAnimationFrame to avoid "synchronous state update" warning
      // while ensuring the update happens as soon as possible after render.
      const frameId = requestAnimationFrame(() => {
        const now = Date.now();
        const diff = now - optimizationTimestamp;
        setIsOptimizedRecently(diff < 15 * 60 * 1000);
      });
      return () => cancelAnimationFrame(frameId);
    }

    // If no timestamp, ensure it's false
    const frameId = requestAnimationFrame(() => {
      setIsOptimizedRecently(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [optimizationTimestamp]);

  // Local state for editing
  const initialValue = formula !== undefined && formula !== null ? formula : (value || '');
  const [localValue, setLocalValue] = React.useState<string>(String(initialValue));

  // Track previous props for derived state pattern
  // This allows us to reset local state when we enter edit mode
  const [prevIsEditing, setPrevIsEditing] = React.useState(isEditing);

  if (isEditing !== prevIsEditing) {
    setPrevIsEditing(isEditing);
    if (isEditing) {
      // Just entered edit mode, sync local value
      const newValue = formula !== undefined && formula !== null ? formula : (value || '');
      setLocalValue(String(newValue));
    }
  }

  const commitChange = () => {
    // Only commit if changed
    const currentValueStr = String(value || '');
    if (localValue !== currentValueStr) {
      onCellChange(rowId, column.id, localValue);
    }
  };

  const handleBlur = () => {
    commitChange(); // Commit whatever is in local state
    onStopEditing();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle Tab key - accept suggestion or navigate
    if (e.key === 'Tab') {
      e.preventDefault();

      // If there's a suggestion, accept it
      if (suggestion && !e.shiftKey) {
        // Update local value to suggested value then commit
        setLocalValue(suggestion);
        onCellChange(rowId, column.id, suggestion);
        return; // Stay in edit mode
      }

      // Otherwise, commit and navigate
      commitChange();
      onStopEditing();
      onNavigate(e.shiftKey ? 'prev' : 'next');
      return;
    }

    if (e.key === 'Enter') {
      if (e.altKey) {
        // Allow Alt+Enter for new line in textarea
        return;
      }
      e.preventDefault();
      commitChange();
      onStopEditing();
      onNavigate(e.shiftKey ? 'up' : 'down');
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      commitChange();
      onStopEditing();
      return;
    }

    if (e.key === 'Escape') {
      onStopEditing();
    }
  };

  if (isDeleted) {
    return (
      <td
        className="border-r border-b border-border/30 px-6 py-2.5 text-muted-foreground line-through"
        style={{ backgroundColor: backgroundColor ? `${backgroundColor}20` : undefined }} // Dim color for deleted
        onContextMenu={e => onContextMenu(e, rowId, column.id)}
        onDragOver={(e) => {
          e.preventDefault(); // allow dropping
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={(e) => {
          e.preventDefault();
          const color = e.dataTransfer.getData('application/x-cell-color');
          // Allow empty string for reset
          if (color !== undefined) {
            onColorChange(rowId, column.id, color);
          }
        }}
      >
        <span className="text-[13px]">{String(value || '')}</span>
      </td>
    );
  }

  if (isEditing) {
    // Style for editing cell - Use clean background for visibility
    const editingStyle = { backgroundColor: undefined }; // Let class handle it

    // Unified editing class
    const editingCellClass = 'border-r border-b border-border/30 bg-background px-6 py-2.5 ring-1 ring-primary/20 inset-ring';

    if (column.type === 'number') {
      return (
        <td
          className={editingCellClass}
          style={editingStyle}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
            if (color !== undefined) {
              onColorChange(rowId, column.id, color);
            }
          }}
        >
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text" // Use text for flexibility (formulas, mixed content) - Excel style!
            inputMode="decimal" // Hint for mobile keyboards
            value={localValue} // Use local state
            onChange={e => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          />
        </td>
      );
    }

    // ... (keeping date, dropdown, relation checks)
    if (column.type === 'date') {
      return (
        <td
          className={editingCellClass}
          style={editingStyle}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
            if (color !== undefined) {
              onColorChange(rowId, column.id, color);
            }
          }}
        >
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="date"
            value={localValue} // Use local state (ensure date format?)
            onChange={e => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full max-w-full border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
          />
        </td>
      );
    }

    if (column.type === 'dropdown') {
      // Dropdowns usually commit on change, but let's stick to local state to be consistent,
      // OR commit on change for better UX. Let's allowing selecting then clicking away or Enter.
      return (
        <td
          className={editingCellClass}
          style={editingStyle}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
            if (color !== undefined) {
              onColorChange(rowId, column.id, color);
            }
          }}
        >
          <select
            ref={inputRef as React.RefObject<HTMLSelectElement>}
            value={localValue}
            onChange={(e) => {
              setLocalValue(e.target.value);
              // Optional: Auto-commit for dropdowns?
              // onCellChange(rowId, column.id, e.target.value);
            }}
            onBlur={handleBlur}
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
        <td
          className={editingCellClass}
          style={editingStyle}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
            if (color !== undefined) {
              onColorChange(rowId, column.id, color);
            }
          }}
        >
          <select
            ref={inputRef as React.RefObject<HTMLSelectElement>}
            value={localValue}
            onChange={e => setLocalValue(e.target.value)}
            onBlur={handleBlur}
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
      <td
        className={editingCellClass}
        style={editingStyle}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={(e) => {
          e.preventDefault();
          const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
          if (color !== undefined) {
            onColorChange(rowId, column.id, color);
          }
        }}
      >
        <div className="relative">
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={localValue}
            onChange={(e) => {
              setLocalValue(e.target.value);
              // Auto-resize immediately
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            rows={1}
            className="w-full max-w-full min-w-[100px] resize-none overflow-hidden border-0 bg-transparent px-0 py-0 text-[13px] text-foreground focus:ring-0 focus:outline-none"
            style={{ height: 'auto' }}
          />
          {/* Ghost text suggestion */}
          {suggestion && localValue && (
            <div className="pointer-events-none absolute inset-0 flex items-start px-0 py-0">
              <span className="text-[13px] text-transparent">{String(localValue || '')}</span>
              <span className="text-[13px] text-muted-foreground/40">
                {suggestion.slice(String(localValue || '').length)}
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
      onContextMenu={e => !isColumnReadOnly && onContextMenu(e, rowId, column.id)}
      title={isColumnReadOnly ? `${column.name} is read-only` : undefined}
      style={{
        backgroundColor: isOptimizedRecently
          ? 'rgba(187, 247, 208, 0.8)' // Priority to optimization highlight (Green)
          : backgroundColor
            ? `${backgroundColor}30`
            : undefined,
        boxShadow: isOptimizedRecently
          ? 'inset 0 0 15px rgba(187, 247, 208, 0.4)' // Stronger glow for optimization (Green)
          : backgroundColor
            ? `inset 0 0 15px ${backgroundColor}10`
            : undefined,
      }}
      onDragOver={(e) => {
        if (!isColumnReadOnly) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        if (!isColumnReadOnly) {
          e.preventDefault();
          const color = e.dataTransfer.getData('application/x-cell-color') || e.dataTransfer.getData('text/plain');
          if (color !== undefined) {
            onColorChange(rowId, column.id, color);
          }
        }
      }}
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
}, (prevProps, nextProps) => {
  // Custom comparison to prevent re-renders unless specifically needed
  if (prevProps.isEditing !== nextProps.isEditing) {
    return false;
  }
  if (prevProps.value !== nextProps.value) {
    return false;
  }
  if (prevProps.backgroundColor !== nextProps.backgroundColor) {
    return false;
  }
  if (prevProps.formula !== nextProps.formula) {
    return false;
  }
  if (prevProps.optimizationTimestamp !== nextProps.optimizationTimestamp) {
    return false;
  }
  // If editing, re-render if other critical props change
  if (nextProps.isEditing) {
    if (prevProps.allSheets !== nextProps.allSheets) {
      return false;
    }
  }
  return true;
});
