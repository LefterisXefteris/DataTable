/**
 * Column Manager Modal
 *
 * Allows users to:
 * - Add new columns
 * - Edit existing columns
 * - Delete columns (if not locked)
 * - Reorder columns
 */

'use client';

import type { Sheet } from '@/app/[locale]/datatable/types';
import type { ColumnDefinition } from '@/models/DynamicSheetSchema';
import { GripVertical, Lock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';

type ColumnManagerModalProps = {
  columns: ColumnDefinition[];
  onClose: () => void;
  onSave: (columns: ColumnDefinition[]) => void;
  sheets?: Sheet[];
};

export function ColumnManagerModal({ columns: initialColumns, onClose, onSave, sheets = [] }: ColumnManagerModalProps) {
  const [columns, setColumns] = useState<ColumnDefinition[]>(Array.isArray(initialColumns) ? initialColumns : []);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);

  // New column form state
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnType, setNewColumnType] = useState<ColumnDefinition['type']>('text');
  const [newColumnRequired, setNewColumnRequired] = useState(false);
  const [newColumnOptions, setNewColumnOptions] = useState('');
  const [newTargetSheetId, setNewTargetSheetId] = useState<string>('');
  const [newDisplayColumnId, setNewDisplayColumnId] = useState<string>('');

  // Edit column form state
  const [editColumnName, setEditColumnName] = useState('');
  const [editColumnType, setEditColumnType] = useState<ColumnDefinition['type']>('text');
  const [editColumnRequired, setEditColumnRequired] = useState(false);
  const [editColumnOptions, setEditColumnOptions] = useState('');
  const [editTargetSheetId, setEditTargetSheetId] = useState<string>('');
  const [editDisplayColumnId, setEditDisplayColumnId] = useState<string>('');

  /**
   * Adds a new column
   */
  const handleAddColumn = () => {
    if (!newColumnName.trim()) {
      return;
    }

    const newColumn: ColumnDefinition = {
      id: generateColumnId(newColumnName),
      name: newColumnName,
      type: newColumnType,
      required: newColumnRequired,
      locked: false,
      options: newColumnType === 'dropdown'
        ? newColumnOptions.split(',').map(o => o.trim()).filter(Boolean)
        : undefined,
      targetSheetId: newColumnType === 'relation' && newTargetSheetId ? Number(newTargetSheetId) : undefined,
      displayColumnId: newColumnType === 'relation' ? newDisplayColumnId : undefined,
    };

    setColumns([...columns, newColumn]);

    // Reset form
    setNewColumnName('');
    setNewColumnType('text');
    setNewColumnRequired(false);
    setNewColumnOptions('');
    setNewTargetSheetId('');
    setNewDisplayColumnId('');
    setIsAddingNew(false);
  };

  /**
   * Starts editing a column
   */
  const handleStartEdit = (column: ColumnDefinition) => {
    setEditingColumnId(column.id);
    setEditColumnName(column.name);
    setEditColumnType(column.type);
    setEditColumnRequired(column.required || false);
    setEditColumnOptions(column.options?.join(', ') || '');
    setEditTargetSheetId(column.targetSheetId ? String(column.targetSheetId) : '');
    setEditDisplayColumnId(column.displayColumnId || '');
    setIsAddingNew(false); // Close add form if open
    setDeletingColumnId(null); // Close delete confirmation if open
  };

  /**
   * Saves edited column
   */
  const handleSaveEdit = () => {
    if (!editColumnName.trim() || !editingColumnId) {
      return;
    }

    setColumns(columns.map((col) => {
      if (col.id === editingColumnId) {
        return {
          ...col,
          name: editColumnName,
          type: editColumnType,
          required: editColumnRequired,
          options: editColumnType === 'dropdown'
            ? editColumnOptions.split(',').map(o => o.trim()).filter(Boolean)
            : undefined,
          targetSheetId: editColumnType === 'relation' && editTargetSheetId ? Number(editTargetSheetId) : undefined,
          displayColumnId: editColumnType === 'relation' ? editDisplayColumnId : undefined,
        };
      }
      return col;
    }));

    // Reset edit state
    setEditingColumnId(null);
    setEditColumnName('');
    setEditColumnType('text');
    setEditColumnRequired(false);
    setEditColumnOptions('');
    setEditTargetSheetId('');
    setEditDisplayColumnId('');
  };

  /**
   * Cancels editing
   */
  const handleCancelEdit = () => {
    setEditingColumnId(null);
    setEditColumnName('');
    setEditColumnType('text');
    setEditColumnRequired(false);
    setEditColumnOptions('');
  };

  /**
   * Initiates column deletion
   */
  const handleInitiateDelete = (columnId: string) => {
    setDeletingColumnId(columnId);
    setEditingColumnId(null); // Close edit if open
  };

  /**
   * Confirms column deletion
   */
  const handleConfirmDelete = (columnId: string) => {
    setColumns(columns.filter(col => col.id !== columnId));
    setDeletingColumnId(null);
  };

  /**
   * Cancels column deletion
   */
  const handleCancelDelete = () => {
    setDeletingColumnId(null);
  };

  /**
   * Saves changes and closes
   */
  const handleSave = () => {
    onSave(columns);
    onClose();
  };

  /**
   * Generates column ID from name
   */
  function generateColumnId(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
      .join('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div className="relative flex h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        {/* Header */}
        <div className="shrink-0 border-b border-border bg-card/95 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Manage Columns</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add, edit, or delete columns. Change column types (text, number, date, dropdown, etc.)
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Columns List - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-2">
            {(Array.isArray(columns) ? columns : []).map(column => (
              <div key={column.id}>
                {editingColumnId === column.id
                  ? (
                    // Edit form for this column
                      <div className="rounded-lg border border-blue-500/50 bg-blue-500/10 p-4">
                        <h3 className="mb-3 font-medium text-foreground">Edit Column</h3>

                        <div className="space-y-3">
                          {/* Column name */}
                          <div>
                            <label htmlFor="colName" className="mb-1 block text-sm text-muted-foreground">
                              Column Name *
                            </label>
                            <input
                              id="colName"
                              type="text"
                              value={editColumnName}
                              onChange={e => setEditColumnName(e.target.value)}
                              className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                            />
                          </div>

                          {/* Column type */}
                          <div>
                            <label htmlFor="colType" className="mb-1 block text-sm text-muted-foreground">
                              Type *
                            </label>
                            <select
                              id="colType"
                              value={editColumnType}
                              onChange={e => setEditColumnType(e.target.value as any)}
                              className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                            >
                              <option value="text">Text</option>
                              <option value="number">Number</option>
                              <option value="date">Date</option>
                              <option value="dropdown">Dropdown</option>
                              <option value="checkbox">Checkbox</option>
                              <option value="email">Email</option>
                              <option value="phone">Phone</option>
                              <option value="url">URL</option>
                              <option value="relation">Relation (Lookup)</option>
                            </select>
                          </div>

                          {/* Dropdown options */}
                          {editColumnType === 'dropdown' && (
                            <div>
                              <label htmlFor="colOptions" className="mb-1 block text-sm text-muted-foreground">
                                Options (comma-separated)
                              </label>
                              <input
                                id="colOptions"
                                type="text"
                                value={editColumnOptions}
                                onChange={e => setEditColumnOptions(e.target.value)}
                                placeholder="Option 1, Option 2, Option 3"
                                className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                              />
                            </div>
                          )}

                          {/* Relation Config */}
                          {editColumnType === 'relation' && (
                            <div className="space-y-3 rounded-md border border-dashed border-border p-3">
                              <div>
                                <label htmlFor="editTargetSheet" className="mb-1 block text-sm text-muted-foreground">
                                  Target Sheet *
                                </label>
                                <select
                                  id="editTargetSheet"
                                  value={editTargetSheetId}
                                  onChange={e => setEditTargetSheetId(e.target.value)}
                                  className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                                >
                                  <option value="">Select a sheet...</option>
                                  {sheets.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                  ))}
                                </select>
                              </div>

                              {editTargetSheetId && (
                                <div>
                                  <label htmlFor="editDisplayColumn" className="mb-1 block text-sm text-muted-foreground">
                                    Display Column *
                                  </label>
                                  <select
                                    id="editDisplayColumn"
                                    value={editDisplayColumnId}
                                    onChange={e => setEditDisplayColumnId(e.target.value)}
                                    className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                                  >
                                    <option value="">Select a column...</option>
                                    {sheets.find(s => String(s.id) === editTargetSheetId)?.columns.map(c => (
                                      <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Required checkbox */}
                          <div className="flex items-center gap-2">
                            <input
                              id="editColRequired"
                              type="checkbox"
                              checked={editColumnRequired}
                              onChange={e => setEditColumnRequired(e.target.checked)}
                              className="rounded border-input text-primary focus:ring-primary"
                            />
                            <label htmlFor="editColRequired" className="text-sm text-muted-foreground">
                              Required field
                            </label>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <Button
                              onClick={handleSaveEdit}
                              disabled={!editColumnName.trim()}
                              className="flex-1 bg-blue-600 text-white hover:bg-blue-500"
                            >
                              Save Changes
                            </Button>
                            <Button
                              onClick={handleCancelEdit}
                              variant="outline"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  : deletingColumnId === column.id
                    ? (
                        // Delete confirmation
                        <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4">
                          <h3 className="mb-2 font-medium text-red-500">Delete Column?</h3>
                          <p className="mb-4 text-sm text-muted-foreground">
                            Are you sure you want to delete
                            {' '}
                            <span className="font-semibold text-foreground">
                              "
                              {column.name}
                              "
                            </span>
                            ?
                            This action cannot be undone.
                          </p>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleConfirmDelete(column.id)}
                              className="flex-1 bg-red-600 text-white hover:bg-red-500"
                              size="sm"
                            >
                              Delete
                            </Button>
                            <Button
                              onClick={handleCancelDelete}
                              variant="outline"
                              size="sm"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )
                    : (
                  // Normal column display
                        <div className="flex items-center gap-3 rounded-lg border border-border bg-card/50 p-4 transition-colors hover:bg-accent/50">
                          {/* Drag handle */}
                          <GripVertical className="h-5 w-5 cursor-move text-muted-foreground" />

                          {/* Column info */}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">{column.name}</span>
                              {column.locked && (
                                <Lock className="h-4 w-4 text-yellow-500" />
                              )}
                              {column.required && (
                                <span className="rounded bg-red-500/10 px-2 py-0.5 text-xs text-red-500">
                                  Required
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                              <span className="capitalize">{column.type}</span>
                              {column.type === 'dropdown' && column.options && (
                                <span className="text-muted-foreground">
                                  •
                                  {' '}
                                  {column.options.length}
                                  {' '}
                                  options
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleStartEdit(column)}
                              className="rounded p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
                              title="Edit column"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            {!column.locked && (
                              <button
                                onClick={() => handleInitiateDelete(column.id)}
                                className="rounded p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                                title="Delete column"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
              </div>
            ))}
          </div>

          {/* Add new column button */}
          {!isAddingNew && (
            <button
              onClick={() => setIsAddingNew(true)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 p-4 text-muted-foreground transition-colors hover:border-blue-500 hover:bg-muted hover:text-blue-500"
            >
              <Plus className="h-5 w-5" />
              <span>Add Column</span>
            </button>
          )}

          {/* Add new column form */}
          {isAddingNew && (
            <div className="mt-4 rounded-lg border border-blue-500/50 bg-blue-500/10 p-4">
              <h3 className="mb-3 font-medium text-foreground">New Column</h3>

              <div className="space-y-3">
                {/* Column name */}
                <div>
                  <label htmlFor="addColumnName" className="mb-1 block text-sm text-muted-foreground">
                    Column Name *
                  </label>
                  <input
                    id="addColumnName"
                    type="text"
                    value={newColumnName}
                    onChange={e => setNewColumnName(e.target.value)}
                    placeholder="e.g., Product SKU"
                    className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Column type */}
                <div>
                  <label htmlFor="addColumnType" className="mb-1 block text-sm text-muted-foreground">
                    Type *
                  </label>
                  <select
                    id="addColumnType"
                    value={newColumnType}
                    onChange={e => setNewColumnType(e.target.value as any)}
                    className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                    <option value="dropdown">Dropdown</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="url">URL</option>
                    <option value="relation">Relation (Lookup)</option>
                  </select>
                </div>

                {/* Dropdown options */}
                {newColumnType === 'dropdown' && (
                  <div>
                    <label htmlFor="addColumnOptions" className="mb-1 block text-sm text-muted-foreground">
                      Options (comma-separated)
                    </label>
                    <input
                      id="addColumnOptions"
                      type="text"
                      value={newColumnOptions}
                      onChange={e => setNewColumnOptions(e.target.value)}
                      placeholder="Option 1, Option 2, Option 3"
                      className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* Relation Config */}
                {newColumnType === 'relation' && (
                  <div className="space-y-3 rounded-md border border-dashed border-border p-3">
                    <div>
                      <label htmlFor="newTargetSheet" className="mb-1 block text-sm text-muted-foreground">
                        Target Sheet *
                      </label>
                      <select
                        id="newTargetSheet"
                        value={newTargetSheetId}
                        onChange={e => setNewTargetSheetId(e.target.value)}
                        className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                      >
                        <option value="">Select a sheet...</option>
                        {sheets.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    {newTargetSheetId && (
                      <div>
                        <label htmlFor="newDisplayColumn" className="mb-1 block text-sm text-muted-foreground">
                          Display Column *
                        </label>
                        <select
                          id="newDisplayColumn"
                          value={newDisplayColumnId}
                          onChange={e => setNewDisplayColumnId(e.target.value)}
                          className="w-full rounded border border-input bg-background px-3 py-2 text-foreground focus:border-blue-500 focus:outline-none"
                        >
                          <option value="">Select a column...</option>
                          {sheets.find(s => String(s.id) === newTargetSheetId)?.columns.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Required checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    id="addColumnRequired"
                    type="checkbox"
                    checked={newColumnRequired}
                    onChange={e => setNewColumnRequired(e.target.checked)}
                    className="rounded border-input text-primary focus:ring-primary"
                  />
                  <label htmlFor="addColumnRequired" className="text-sm text-muted-foreground">
                    Required field
                  </label>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    onClick={handleAddColumn}
                    disabled={!newColumnName.trim()}
                    className="flex-1 bg-blue-600 text-white hover:bg-blue-500"
                  >
                    Add Column
                  </Button>
                  <Button
                    onClick={() => setIsAddingNew(false)}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="shrink-0 border-t border-border bg-card/95 p-6">
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-green-600 text-white hover:bg-green-500">
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
