import type { EditableRow, EditingCell, TableRow } from '../types';
import { useState } from 'react';

export const useTableState = (initialData: TableRow[], key?: string | number) => {
  const [rows, setRows] = useState<EditableRow[]>(initialData);
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isItemNameLocked, setIsItemNameLocked] = useState(true);

  // Track previous props to detect changes during render
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  const [prevKey, setPrevKey] = useState(key);

  // Adjust state during rendering if props change
  // This avoids cascading renders from useEffect
  if (initialData !== prevInitialData || key !== prevKey) {
    setPrevInitialData(initialData);
    setPrevKey(key);
    setRows(initialData);
    setHasChanges(false);
    setEditingCell(null);
    setError(null);
    setSuccess(false);
  }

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
    isItemNameLocked,
    setIsItemNameLocked,
    markAsChanged,
  };
};
