/**
 * SheetTabs Component
 *
 * Displays tabs for switching between different sheets (Inventory, Staff Rota, Custom Sheets)
 * Features:
 * - Click to switch sheets
 * - Double-click to rename (non-core sheets only)
 * - Delete custom sheets (core sheets are protected)
 */

import type { Sheet } from '../types';

type SheetTabsProps = {
  sheets: Sheet[];
  activeSheetId: string | number;
  editingSheetId: string | number | null;
  editingSheetName: string;
  renameInputRef: React.RefObject<HTMLInputElement>;
  onSheetSelect: (sheetId: string | number) => void;
  onStartRename: (sheetId: string | number, currentName: string) => void;
  onRenameChange: (newName: string) => void;
  onRenameSubmit: (sheetId: string | number) => void;
  onRenameCancel: () => void;
  onDeleteSheet: (sheetId: string | number) => void;
  onAddSheet: () => void;
};

export const SheetTabs = ({
  sheets,
  activeSheetId,
  editingSheetId,
  editingSheetName,
  renameInputRef,
  onSheetSelect,
  onStartRename,
  onRenameChange,
  onRenameSubmit,
  onRenameCancel,
  onDeleteSheet,
  onAddSheet,
}: SheetTabsProps) => {
  return (
    <div className="border-t border-zinc-800/50 bg-zinc-900/95 backdrop-blur-sm">
      <div className="flex items-center gap-0.5 overflow-x-auto px-4 py-1.5">
        {/* Render each sheet tab */}
        {sheets.map(sheet => (
          <div
            key={sheet.id}
            className={`group flex items-center gap-1 border-b-2 transition-all ${
              activeSheetId === sheet.id
                ? 'border-blue-500'
                : 'border-transparent hover:border-zinc-600'
            }`}
          >
            {/* Editing mode: Show input field */}
            {editingSheetId === sheet.id
              ? (
                  <input
                    ref={renameInputRef}
                    type="text"
                    value={editingSheetName}
                    onChange={e => onRenameChange(e.target.value)}
                    onBlur={() => onRenameSubmit(sheet.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onRenameSubmit(sheet.id);
                      } else if (e.key === 'Escape') {
                        onRenameCancel();
                      }
                    }}
                    className="border-blue-500 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                )
              : (
                  // Normal mode: Show button
                  <button
                    onClick={() => onSheetSelect(sheet.id)}
                    onDoubleClick={() => onStartRename(sheet.id, sheet.name)}
                    className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeSheetId === sheet.id
                        ? 'text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title={sheet.isCore ? 'Core sheet - Essential for hospitality' : 'Double-click to rename'}
                  >
                    {sheet.name}
                    {/* Core sheet indicator */}
                    {sheet.isCore && (
                      <svg className="h-3 w-3 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                )}

            {/* Delete button (only for non-core sheets) */}
            {sheets.length > 1 && !sheet.isCore && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSheet(sheet.id);
                }}
                className="mr-2 rounded-sm p-0.5 text-zinc-500 opacity-0 transition-all group-hover:opacity-100 hover:bg-zinc-800 hover:text-red-400"
                title="Delete this sheet"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        ))}

        {/* Add new sheet button */}
        <button
          onClick={onAddSheet}
          className="ml-2 flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800/50 px-2 py-1 text-xs text-zinc-400 transition-all hover:border-zinc-600 hover:bg-zinc-800 hover:text-white"
          title="Create a new custom sheet"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="hidden sm:inline">Add Sheet</span>
          <span className="sm:hidden">+</span>
        </button>
      </div>
    </div>
  );
};
