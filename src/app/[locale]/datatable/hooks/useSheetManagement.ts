/**
 * useSheetManagement Hook
 *
 * Manages sheet operations including:
 * - Creating, deleting, and renaming sheets
 * - Loading custom sheets from database
 * - Switching between sheets
 */

import type { Sheet, TableRow } from '../types';
import { useEffect, useRef, useState } from 'react';

type UseSheetManagementProps = {
  initialSheets: Sheet[];
};

type UseSheetManagementReturn = {
  sheets: Sheet[];
  activeSheetId: number | string;
  activeSheet: Sheet;
  editingSheetId: number | string | null;
  editingSheetName: string;
  renameInputRef: React.RefObject<HTMLInputElement | null>;
  setActiveSheetId: (id: number | string) => void;
  handleStartRenameSheet: (sheetId: number | string, currentName: string) => void;
  handleRenameSheet: (sheetId: number | string) => void;
  handleCancelRename: () => void;
  handleDeleteSheet: (sheetId: number | string) => void;
  setSheets: React.Dispatch<React.SetStateAction<Sheet[]>>;
  setEditingSheetName: (name: string) => void;
};

/**
 * Custom hook for managing sheet operations
 */
export const useSheetManagement = ({
  initialSheets,
}: UseSheetManagementProps): UseSheetManagementReturn => {
  // State
  const [sheets, setSheets] = useState<Sheet[]>(initialSheets);
  const [activeSheetId, setActiveSheetId] = useState<number | string>(initialSheets[0]?.id || 1);
  const [editingSheetId, setEditingSheetId] = useState<number | string | null>(null);
  const [editingSheetName, setEditingSheetName] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Get the currently active sheet
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0]!;

  /**
   * Load custom sheets from database on mount
   */
  useEffect(() => {
    // Optimization: Skip fetching if we already have custom sheets from SSR (initialSheets)
    const hasCustomSheets = initialSheets.some(s => s.sheetType === 'custom');
    if (hasCustomSheets) {
      return;
    }

    const loadCustomSheets = async () => {
      try {
        const response = await fetch('/api/custom-sheets');
        if (!response.ok) {
          return;
        }

        const result = await response.json();
        const customSheetsData = result.data;

        // Convert database sheets to UI format
        const customSheets: Sheet[] = customSheetsData.map((dbSheet: any) => {
          const displayRows: TableRow[] = (dbSheet.rows || []).map((row: Record<string, any>, index: number) => ({
            id: -(Date.now() + index + Math.random() * 1000),
            isNew: false,
            isDeleted: false,
            ...row,
          }));

          return {
            id: dbSheet.id,
            name: dbSheet.sheetName,
            data: displayRows,
            columns: dbSheet.columns || [],
            sheetType: 'custom',
            isCore: false,
          };
        });

        // Add custom sheets to the existing core sheets
        setSheets((prevSheets) => {
          const coreSheets = prevSheets.filter(s => s.isCore);
          return [...coreSheets, ...customSheets];
        });
      } catch (error) {
        console.error('Error loading custom sheets:', error);
      }
    };

    // Delay loading to avoid race conditions
    const timer = setTimeout(loadCustomSheets, 500);
    return () => clearTimeout(timer);
  }, [initialSheets]);

  /**
   * Start renaming a sheet
   */
  const handleStartRenameSheet = (sheetId: number | string, currentName: string) => {
    const sheet = sheets.find(s => s.id === sheetId);
    // Only allow renaming non-core sheets
    if (sheet && !sheet.isCore) {
      setEditingSheetId(sheetId);
      setEditingSheetName(currentName);
      // Focus the input after it renders
      setTimeout(() => renameInputRef.current?.focus(), 0);
    }
  };

  /**
   * Cancel sheet rename
   */
  const handleCancelRename = () => {
    setEditingSheetId(null);
    setEditingSheetName('');
  };

  /**
   * Submit sheet rename
   */
  const handleRenameSheet = async (sheetId: number | string) => {
    if (!editingSheetName.trim()) {
      handleCancelRename();
      return;
    }

    try {
      const sheet = sheets.find(s => s.id === sheetId);
      if (!sheet || sheet.isCore) {
        return;
      }

      // Update custom sheet name in database
      if (sheet.sheetType === 'custom') {
        await fetch(`/api/custom-sheets/${sheetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sheetName: editingSheetName.trim() }),
        });
      }

      // Update in local state
      setSheets(prevSheets =>
        prevSheets.map(s =>
          s.id === sheetId ? { ...s, name: editingSheetName.trim() } : s,
        ),
      );
    } catch (error) {
      console.error('Error renaming sheet:', error);
    } finally {
      setEditingSheetId(null);
      setEditingSheetName('');
    }
  };

  /**
   * Delete a sheet
   */
  const handleDeleteSheet = async (sheetId: number | string) => {
    const sheet = sheets.find(s => s.id === sheetId);
    if (!sheet || sheet.isCore) {
      return;
    }

    try {
      // Delete from database if it's a custom sheet
      if (sheet.sheetType === 'custom') {
        await fetch(`/api/custom-sheets/${sheetId}`, { method: 'DELETE' });
      }

      // Remove from local state
      setSheets(prevSheets => prevSheets.filter(s => s.id !== sheetId));

      // Switch to first sheet if we deleted the active sheet
      if (activeSheetId === sheetId) {
        setActiveSheetId(sheets[0]!.id);
      }
    } catch (error) {
      console.error('Error deleting sheet:', error);
    }
  };

  return {
    sheets,
    activeSheetId,
    activeSheet,
    editingSheetId,
    editingSheetName,
    renameInputRef,
    setActiveSheetId,
    handleStartRenameSheet,
    handleRenameSheet,
    handleCancelRename,
    handleDeleteSheet,
    setSheets,
    setEditingSheetName,
  };
};
