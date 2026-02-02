import type { ColumnDefinition, ColumnType } from '../types';
import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { clsx } from 'clsx';
import {
  Calendar,
  CheckSquare,
  Hash,
  Link as LinkIcon,
  List,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Type,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

type TableColumnHeadersProps = {
  columns: ColumnDefinition[];
  onAddColumn?: () => void;
  onColumnTypeChange?: (columnId: string, newType: ColumnType) => void;
  onColumnNameChange?: (columnId: string, newName: string) => void;
  onColumnResize?: (columnId: string, width: number) => void;
};

// Helper to get icon for column type
const getColumnIcon = (type: ColumnType) => {
  switch (type) {
    case 'number': return <Hash className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'date': return <Calendar className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'checkbox': return <CheckSquare className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'dropdown': return <List className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'url': return <LinkIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'email': return <Mail className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'phone': return <Phone className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
    case 'text':
    default: return <Type className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />;
  }
};

// Define column widths based on type
const getColumnWidth = (column: ColumnDefinition): string => {
  // First column (usually name/title) gets more space
  if (column.locked) {
    return 'w-[20%]'; // 20% for locked columns (like Item Name)
  }

  switch (column.type) {
    case 'number':
      return 'w-[10%]'; // 10% for numbers
    case 'date':
      return 'w-[12%]'; // 12% for dates
    case 'dropdown':
      return 'w-[12%]'; // 12% for dropdowns
    default:
      return 'w-[15%]'; // 15% for text fields
  }
};

type DraggableHeaderProps = {
  column: ColumnDefinition;
  editingColumnId: string | null;
  onStartEdit: (column: ColumnDefinition) => void;
  onColumnNameChange?: (columnId: string, newName: string) => void;
  onColumnTypeChange?: (columnId: string, newType: ColumnType) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  tempName: string;
  setTempName: (value: string) => void;
  handleSaveEdit: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  onResize?: (columnId: string, width: number) => void;
};

const DraggableHeader = ({
  column,
  editingColumnId,
  onStartEdit,
  onColumnNameChange,
  onColumnTypeChange,
  inputRef,
  tempName,
  setTempName,
  handleSaveEdit,
  handleKeyDown,
  onResize,
}: DraggableHeaderProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, disabled: column.locked });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 999 : 'auto',
    position: 'relative' as const,
    cursor: isDragging ? 'grabbing' : 'auto',
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.pageX;
    const startWidth = column.width || 150;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      const currentX = moveEvent.pageX;
      const diff = currentX - startX;
      // Define a minimum width to prevent collapse
      const newWidth = Math.max(50, startWidth + diff);

      if (onResize) {
        onResize(column.id, newWidth);
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx('group relative flex h-7 items-center justify-between', isDragging && 'z-50')}
      {...attributes}
    >
      <div className="flex w-full items-center gap-2 overflow-hidden" {...listeners}>
        {editingColumnId === column.id
          ? (
              <Input
                ref={inputRef}
                value={tempName}
                onChange={e => setTempName(e.target.value)}
                onBlur={handleSaveEdit}
                onKeyDown={handleKeyDown}
                className="h-7 px-2 text-[11px]"
                onMouseDown={e => e.stopPropagation()}
                onPointerDown={e => e.stopPropagation()}
              />
            )
          : (
              <>
                {getColumnIcon(column.type)}
                <button
                  type="button"
                  className="cursor-pointer truncate border-none bg-transparent p-0 text-[11px] font-medium tracking-wide text-muted-foreground hover:text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                  title={column.name}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (!column.locked && onColumnNameChange) {
                      onStartEdit(column);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !column.locked && onColumnNameChange) {
                      onStartEdit(column);
                    }
                  }}
                >
                  {column.name}
                </button>
                {column.locked && (
                  <span className="shrink-0 text-[10px] font-normal text-muted-foreground/70" title="Read-only for existing items">
                    (locked)
                  </span>
                )}
              </>
            )}
      </div>

      {/* Column Actions Menu */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div onMouseDown={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        {!column.locked && (onColumnTypeChange || onColumnNameChange) && editingColumnId !== column.id && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100"
              >
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Column Options</DropdownMenuLabel>
              <DropdownMenuSeparator />

              {onColumnNameChange && (
                <DropdownMenuItem onSelect={() => onStartEdit(column)}>
                  <Pencil className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                  <span>Rename</span>
                </DropdownMenuItem>
              )}

              {onColumnTypeChange && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Type className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>Change Type</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup value={column.type} onValueChange={val => onColumnTypeChange(column.id, val as ColumnType)}>
                      <DropdownMenuRadioItem value="text">
                        <Type className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Text
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="number">
                        <Hash className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Number
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="date">
                        <Calendar className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Date
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="checkbox">
                        <CheckSquare className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Checkbox
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="dropdown">
                        <List className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Dropdown
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="email">
                        <Mail className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Email
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="phone">
                        <Phone className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        Phone
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="url">
                        <LinkIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                        {' '}
                        URL
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Resize Handle */}
      <button
        type="button"
        className="absolute top-0 right-[-8px] z-10 h-full w-4 cursor-col-resize opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none"
        onMouseDown={handleMouseDown}
        onClick={e => e.stopPropagation()}
        onKeyDown={() => {}} // Dummy listener to satisfy linter
        aria-label="Resize column"
      />
    </div>
  );
};

export const TableColumnHeaders = ({
  columns,
  onAddColumn,
  onColumnTypeChange,
  onColumnNameChange,
  onColumnResize,
}: TableColumnHeadersProps) => {
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingColumnId && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingColumnId]);

  const handleStartEdit = (column: ColumnDefinition) => {
    setEditingColumnId(column.id);
    setTempName(column.name);
  };

  const handleSaveEdit = () => {
    if (editingColumnId && onColumnNameChange && tempName.trim()) {
      onColumnNameChange(editingColumnId, tempName);
    }
    setEditingColumnId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      setEditingColumnId(null);
    }
  };

  return (
    <>
      <colgroup>
        <col className="w-[50px] min-w-[50px]" />
        {(Array.isArray(columns) ? columns : []).map((column, index) => (
          <col
            key={column.id || `col-${index}`}
            style={{ width: column.width ? `${column.width}px` : undefined }}
            className={!column.width ? getColumnWidth(column) : undefined}
          />
        ))}
        <col className="w-32" />
        {/* Actions column */}
      </colgroup>
      <thead className="sticky top-0 z-20 bg-muted/95 backdrop-blur-sm">
        <tr className="border-b border-border">
          <th className="border-r border-border/30 bg-muted/50 px-2 py-3 text-center text-xs font-medium text-muted-foreground">
            #
          </th>
          <SortableContext
            items={columns.map(c => c.id)}
            strategy={horizontalListSortingStrategy}
          >
            {(Array.isArray(columns) ? columns : []).map((column, index) => (
              <th
                key={column.id || `th-${index}`}
                className="border-r border-border/30 bg-muted/50 px-2 py-3 text-left focus:ring-2 focus:ring-primary/20 focus:outline-none focus:ring-inset"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' && !e.shiftKey) {
                    const isLastColumn = index === columns.length - 1;
                    if (isLastColumn && onAddColumn) {
                      e.preventDefault();
                      onAddColumn();
                    }
                  }
                }}
              >
                <DraggableHeader
                  column={column}
                  editingColumnId={editingColumnId}
                  onStartEdit={handleStartEdit}
                  onColumnNameChange={onColumnNameChange}
                  onColumnTypeChange={onColumnTypeChange}
                  inputRef={inputRef}
                  tempName={tempName}
                  setTempName={setTempName}
                  handleSaveEdit={handleSaveEdit}
                  handleKeyDown={handleKeyDown}
                  onResize={onColumnResize}
                />
              </th>
            ))}
          </SortableContext>
          <th className="bg-muted/50 px-6 py-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground">Actions</span>
              {onAddColumn && (
                <button
                  onClick={onAddColumn}
                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  title="Add Column"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
};
