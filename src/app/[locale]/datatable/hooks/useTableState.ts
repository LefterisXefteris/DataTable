import type { EditableRow, EditingCell, TableRow } from '../types';
import { useEffect, useState } from 'react';

export const useTableState = (initialData: TableRow[], key?: string | number) => {
  const [rows, setRows] = useState<EditableRow[]>(initialData);
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Adjust state if props change (using useEffect to avoid render loops)
  useEffect(() => {
    const timer = setTimeout(() => {
      setRows(initialData);
      setHasChanges(false);
      setEditingCell(null);
      setError(null);
      setSuccess(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialData, key]);

  const markAsChanged = () => {
    setHasChanges(true);
    setSuccess(false);
    setError(null);
  };

  return {
    rows,
    setRows,
    editingCell,
    setEditingCell,
    hasChanges,
    setHasChanges,
    error,
    setError,
    success,
    setSuccess,
    markAsChanged,
  };
};
