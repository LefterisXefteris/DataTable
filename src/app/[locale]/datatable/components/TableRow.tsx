import type { ColumnDefinition, EditableRow, EditingCell, Sheet } from '../types';
import React from 'react';
import { TableCell } from './TableCell';

type TableRowProps = {
  row: EditableRow;
  columns: ColumnDefinition[];
  editingCell: EditingCell;
  isPending: boolean;
  onCellChange: (rowId: string | number, column: string, value: string | number) => void;
  onStartEditing: (rowId: string | number, column: string) => void;
  onStopEditing: () => void;
  onDeleteRow: (rowId: string | number) => void;
  sheets?: Sheet[];
  allSheets?: Sheet[]; // All sheets for autocomplete
  currentSheetId?: string | number; // Current sheet ID
  onNavigate: (rowId: string | number, columnId: string, direction: 'next' | 'prev' | 'up' | 'down') => void;
  onContextMenu: (e: React.MouseEvent, rowId: string | number, columnId: string) => void;
  onColorChange: (rowId: string | number, columnId: string, color: string) => void;
  formulas?: Record<string, string>;
  rowNumber: number;
};

const TableRowComponent = ({
  rowNumber,
  row,
  columns,
  editingCell,
  isPending,
  onCellChange,
  onStartEditing,
  onStopEditing,
  onDeleteRow,
  sheets,
  allSheets,
  currentSheetId,
  onNavigate,
  onContextMenu,
  onColorChange,
  formulas,
}: TableRowProps) => {
  return (
    <tr className="group transition-colors hover:bg-muted/40">
      <td className="border-r border-b border-border/30 bg-muted/20 px-2 py-2.5 text-center text-xs font-medium text-muted-foreground/70">
        {rowNumber}
      </td>
      {(Array.isArray(columns) ? columns : []).map((column) => {
        const isEditing = editingCell?.rowId === row.id && editingCell?.column === column.id;
        return (
          <TableCell
            key={column.id}
            rowId={row.id}
            value={row[column.id]}
            isDeleted={!!row.isDeleted}
            column={column}
            isEditing={isEditing}
            onCellChange={onCellChange}
            onStartEditing={onStartEditing}
            onStopEditing={onStopEditing}
            sheets={sheets}
            allSheets={allSheets}
            currentSheetId={currentSheetId}
            onNavigate={direction => onNavigate(row.id, column.id, direction)}
            onContextMenu={onContextMenu}
            onColorChange={onColorChange}
            backgroundColor={row._cellColors?.[column.id]}
            formula={formulas?.[column.id]}
            optimizationTimestamp={row._optimizationTimestamps?.[column.id]}
          />
        );
      })}
      <td className="border-b border-border/30 px-6 py-2.5">
        <button
          onClick={() => onDeleteRow(row.id)}
          disabled={isPending}
          className="group/btn flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Delete
        </button>
      </td>
    </tr>
  );
};

export const TableRow = React.memo(TableRowComponent, (prevProps, nextProps) => {
  // Custom comparison for performance
  const isRowChanged = prevProps.row !== nextProps.row; // Row data ref changed
  const isEditingChanged
    = (prevProps.editingCell?.rowId === prevProps.row.id) !== (nextProps.editingCell?.rowId === nextProps.row.id)
      || (prevProps.editingCell?.column !== nextProps.editingCell?.column && nextProps.editingCell?.rowId === nextProps.row.id);
  const isPendingChanged = prevProps.isPending !== nextProps.isPending;
  const isColumnsChanged = prevProps.columns !== nextProps.columns;
  // Deep compare cell colors if rows are same reference but internal colors changed?
  // Ideally immutable updates should change row ref context.

  return !isRowChanged && !isEditingChanged && !isPendingChanged && !isColumnsChanged;
});
