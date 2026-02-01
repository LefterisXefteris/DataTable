import type { ColumnDefinition, ColumnType } from '../types';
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

export const TableColumnHeaders = ({
  columns,
  onAddColumn,
  onColumnTypeChange,
  onColumnNameChange,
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
          <col key={column.id || `col-${index}`} className={getColumnWidth(column)} />
        ))}
        <col className="w-32" />
        {/* Actions column */}
      </colgroup>
      <thead className="sticky top-0 z-20 bg-muted/95 backdrop-blur-sm">
        <tr className="border-b border-border">
          <th className="border-r border-border/30 bg-muted/50 px-2 py-3 text-center text-xs font-medium text-muted-foreground">
            #
          </th>
          {(Array.isArray(columns) ? columns : []).map((column, index) => (
            <th
              key={column.id || `th-${index}`}
              className="border-r border-border/30 bg-muted/50 px-2 py-3 text-left focus:ring-2 focus:ring-primary/20 focus:outline-none focus:ring-inset"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && !e.shiftKey) {
                  // If it's the last column and we have an add column handler
                  const isLastColumn = index === columns.length - 1;
                  if (isLastColumn && onAddColumn) {
                    e.preventDefault();
                    onAddColumn();
                  }
                }
              }}
            >
              <div className="group flex h-7 items-center justify-between">
                {editingColumnId === column.id
                  ? (
                      <Input
                        ref={inputRef}
                        value={tempName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTempName(e.target.value)}
                        onBlur={handleSaveEdit}
                        onKeyDown={handleKeyDown}
                        className="h-7 px-2 text-[11px]"
                      />
                    )
                  : (
                      <div className="flex w-full items-center gap-2 overflow-hidden">
                        {getColumnIcon(column.type)}
                        <span
                          className="cursor-pointer truncate text-[11px] font-medium tracking-wide text-muted-foreground hover:text-foreground"
                          title={column.name}
                          onDoubleClick={() => !column.locked && onColumnNameChange && handleStartEdit(column)}
                        >
                          {column.name}
                        </span>
                        {column.locked && (
                          <span className="shrink-0 text-[10px] font-normal text-muted-foreground/70" title="Read-only for existing items">
                            (locked)
                          </span>
                        )}
                      </div>
                    )}

                {/* Column Actions Menu */}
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
                        <DropdownMenuItem onSelect={() => handleStartEdit(column)}>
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
                                Text
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="number">
                                <Hash className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Number
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="date">
                                <Calendar className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Date
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="checkbox">
                                <CheckSquare className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Checkbox
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="dropdown">
                                <List className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Dropdown
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="email">
                                <Mail className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Email
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="phone">
                                <Phone className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                                Phone
                              </DropdownMenuRadioItem>
                              <DropdownMenuRadioItem value="url">
                                <LinkIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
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
            </th>
          ))}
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
