import type { ColumnDefinition, EditableRow, EditingCell, Sheet } from '../types';
import { Plus } from 'lucide-react';
import React from 'react';

import { TableRow } from './TableRow';

type TableBodyProps = {
  rows: EditableRow[];
  columns: ColumnDefinition[];
  editingCell: EditingCell;
  isPending: boolean;
  onCellChange: (rowId: string | number, column: string, value: string | number) => void;
  onStartEditing: (rowId: string | number, column: string) => void;
  onStopEditing: () => void;
  onDeleteRow: (rowId: string | number) => void;
  onAddRow: () => void;
  onReaction?: (emoji: string) => void;
  sheets?: Sheet[];
  allSheets?: Sheet[]; // All sheets for autocomplete
  currentSheetId?: string | number; // Current sheet ID
};

export const TableBody = ({
  rows,
  columns,
  editingCell,
  isPending,
  onCellChange,
  onStartEditing,
  onStopEditing,
  onDeleteRow,
  onAddRow,
  onReaction,
  sheets,
  allSheets,
  currentSheetId,
}: TableBodyProps) => {
  // Filter out deleted rows - pagination is now handled by parent component
  const visibleRows = rows.filter(r => !r.isDeleted);

  // Store the column ID to focus after adding a row
  const autoAddFocusRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (autoAddFocusRef.current && visibleRows.length > 0) {
      const lastRow = visibleRows[visibleRows.length - 1];
      // Keep strictly to the requested column, but ensure it exists and isn't locked (though locking is checked before setting)
      const targetColumn = columns.find(c => c.id === autoAddFocusRef.current);

      if (lastRow && targetColumn) {
        onStartEditing(lastRow.id, targetColumn.id);
      }
      autoAddFocusRef.current = null;
    }
  }, [visibleRows, columns, onStartEditing]);

  const handleCellNavigation = React.useCallback((
    currentRowId: string | number,
    currentColumnId: string,
    direction: 'next' | 'prev' | 'up' | 'down',
  ) => {
    // Navigation should happen within visible rows and columns
    const validColumns = columns.filter(c => !c.locked);
    const currentRowIndex = visibleRows.findIndex(r => r.id === currentRowId);
    const currentColumnIndex = validColumns.findIndex(c => c.id === currentColumnId);

    if (currentRowIndex === -1 || currentColumnIndex === -1) {
      return;
    }

    let nextRowIndex = currentRowIndex;
    let nextColumnIndex = currentColumnIndex;

    switch (direction) {
      case 'next':
        nextColumnIndex++;

        // Check if we are at the last cell of the last row
        if (currentRowIndex === visibleRows.length - 1 && nextColumnIndex >= validColumns.length) {
          onAddRow();
          // Focus the first column of the new row
          autoAddFocusRef.current = validColumns[0]?.id || null;
          return;
        }

        // Handle wrapping for next
        if (nextColumnIndex >= validColumns.length) {
          nextRowIndex++;
          nextColumnIndex = 0;
        }
        break;
      case 'prev':
        nextColumnIndex--;
        // Handle wrapping for prev
        if (nextColumnIndex < 0) {
          nextRowIndex--;
          nextColumnIndex = validColumns.length - 1;
        }
        break;
      case 'down':
        nextRowIndex++;
        // Check if we are at the last row
        if (currentRowIndex === visibleRows.length - 1) {
          onAddRow();
          // Focus the SAME column in the new row
          autoAddFocusRef.current = currentColumnId;
          return;
        }
        break;
      case 'up':
        nextRowIndex--;
        break;
    }

    // Check bounds
    if (nextRowIndex >= 0 && nextRowIndex < visibleRows.length) {
      const nextRow = visibleRows[nextRowIndex];
      // Ensure column index is valid for up/down
      if (nextColumnIndex >= 0 && nextColumnIndex < validColumns.length) {
        const nextColumn = validColumns[nextColumnIndex];
        if (nextRow && nextColumn) {
          onStartEditing(nextRow.id, nextColumn.id);
        }
      }
    }
  }, [visibleRows, columns, onStartEditing, onAddRow]);

  return (
    <>
      <tbody className="bg-background">
        {visibleRows.length === 0
          ? (
              <tr>
                <td colSpan={(columns?.length || 0) + 1} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <svg className="h-10 w-10 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-[13px] text-muted-foreground">No data</p>
                    <p className="text-[11px] text-muted-foreground/80">Click "Add Row" to get started</p>
                  </div>
                </td>
              </tr>
            )
          : (
              visibleRows.map(row => (
                <TableRow
                  key={row.id}
                  row={row}
                  columns={columns}
                  editingCell={editingCell}
                  isPending={isPending}
                  onCellChange={onCellChange}
                  onStartEditing={onStartEditing}
                  onStopEditing={onStopEditing}
                  onDeleteRow={onDeleteRow}
                  sheets={sheets}
                  allSheets={allSheets}
                  currentSheetId={currentSheetId}
                  onNavigate={handleCellNavigation}
                />
              ))
            )}

        <tr>
          <td colSpan={(columns?.length || 0) + 1} className="border-t border-border/30 p-0">
            <div className="flex items-center justify-between pr-4 transition-colors hover:bg-accent/5">
              <button
                onClick={onAddRow}
                disabled={isPending}
                className="flex flex-1 items-center gap-2 px-6 py-2.5 text-left text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>

              <div className="flex items-center gap-1 opacity-50 transition-opacity hover:opacity-100">
                {['👍', '❤️', '🎉', '🤔', '🚀'].map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onReaction?.(emoji)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-base transition-transform hover:scale-110 hover:bg-accent"
                    title={`React with ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </>
  );
};
