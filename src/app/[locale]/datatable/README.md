# DataTable Module

A comprehensive spreadsheet-like interface for managing inventory, staff schedules, and custom data sheets.

## 📁 File Structure

```
datatable/
├── README.md                    # This file - Start here!
├── types.ts                     # TypeScript type definitions
├── components/                  # UI Components
│   ├── TableHeader.tsx         # Top toolbar with action buttons
│   ├── TableBody.tsx           # Main table with pagination
│   ├── TableCell.tsx           # Editable table cells
│   ├── TableColumnHeaders.tsx  # Column headers with sorting
│   ├── SheetTabs.tsx           # Sheet switching tabs
│   └── WeekNavigation.tsx      # Week picker for Staff Rota
├── hooks/                       # Custom React hooks
│   ├── useTableActions.ts      # Save/delete/update operations
│   ├── useTableState.ts        # Table state management
│   └── useSheetManagement.ts   # Sheet CRUD operations
└── utils/                       # Utility functions
    └── dateHelpers.ts          # Date formatting utilities
```

## 🎯 Core Concepts

### 1. Sheets
A **Sheet** is like a tab in Excel - each one contains its own data and columns.

**Types of Sheets:**
- **Inventory** (Core) - Track restaurant inventory items
- **Staff Rota** (Core) - Manage weekly staff schedules
- **Custom** - User-created sheets with flexible columns

**Core Sheets** are protected and cannot be deleted or renamed.

```typescript
type Sheet = {
  id: number;
  name: string;
  data: TableRow[]; // The actual row data
  columns: ColumnDefinition[]; // Column configuration
  sheetType: 'inventory' | 'staffRota' | 'custom';
  weekStartDate?: string; // For Staff Rota only
  isCore?: boolean; // true = protected system sheet
};
```

### 2. Rows
Each **Row** represents one entry in the sheet (e.g., one inventory item, one shift).

```typescript
type TableRow = {
  id: number;
  isNew: boolean; // Just created, not yet saved
  isDeleted: boolean; // Marked for deletion
  [key: string]: any; // Dynamic fields based on columns
};
```

**Row Lifecycle:**
1. User clicks "Add Row" → `isNew: true` (yellow highlight)
2. User edits data → tracked in state
3. User clicks "Save" → `isNew: false`, saved to database
4. User clicks "Delete" → `isDeleted: true`, removed on save

### 3. Columns
**Columns** define what data fields exist in a sheet.

```typescript
type ColumnDefinition = {
  id: string; // Field name (camelCase)
  name: string; // Display name
  type: string; // 'text' | 'number' | 'date' | 'select'
  width?: number; // Column width in pixels
  options?: string[]; // For 'select' type only
};
```

**Example:**
```typescript
const INVENTORY_COLUMNS: ColumnDefinition[] = [
  { id: 'itemName', name: 'Item Name', type: 'text', width: 200 },
  { id: 'quantity', name: 'Quantity', type: 'number', width: 120 },
  { id: 'unit', name: 'Unit', type: 'select', width: 120, options: ['kg', 'lbs', 'pieces'] },
];
```

## 🔧 How to Add Features

### Adding a New Column Type

1. **Update the ColumnDefinition type** in `types.ts`:
```typescript
type: 'text' | 'number' | 'date' | 'select' | 'email'; // Add 'email'
```

2. **Add rendering logic** in `TableCell.tsx`:
```typescript
if (column.type === 'email') {
  return (
    <input
      type="email"
      value={cellValue}
      onChange={(e) => onCellChange(row.id, column.id, e.target.value)}
    />
  );
}
```

### Adding a New Core Sheet

1. **Define columns** in `DataTableUI.tsx`:
```typescript
const MENU_COLUMNS: ColumnDefinition[] = [
  { id: 'dishName', name: 'Dish Name', type: 'text' },
  { id: 'price', name: 'Price', type: 'number' },
  { id: 'category', name: 'Category', type: 'select', options: ['Appetizer', 'Main', 'Dessert'] },
];
```

2. **Add to initial sheets**:
```typescript
const [sheets, setSheets] = useState<Sheet[]>([
  { id: 1, name: 'Inventory', columns: INVENTORY_COLUMNS, ... },
  { id: 2, name: 'Staff Rota', columns: STAFF_ROTA_COLUMNS, ... },
  { id: 3, name: 'Menu', columns: MENU_COLUMNS,
    data: menuData, sheetType: 'menu', isCore: true },
]);
```

3. **Create database table** in `Schema.ts` and server actions in `DataTable.ts`

## 🎨 Component Guide

### TableHeader
The top toolbar with all action buttons.

**Props:**
- `hasChanges` - Shows "Unsaved" badge when true
- `isItemNameLocked` - Lock icon state
- `onSave` - Called when user clicks Save button

**When to use:** This component is already used in DataTableUI. You shouldn't need to modify it unless adding new global actions.

### TableBody
Renders all rows with pagination.

**Key Features:**
- Pagination (50 rows per page)
- Click cells to edit
- Delete row buttons
- Empty state message

**Props:**
- `currentPage` - Current page number (starts at 1)
- `pageSize` - Rows per page (default: 50)
- `onPageChange` - Callback when user changes page

### TableCell
Individual editable cell.

**Editing Modes:**
- **Text:** Input field
- **Number:** Number input
- **Date:** Date picker
- **Select:** Dropdown menu

**Special States:**
- New rows: Yellow highlight
- Editing: Blue border
- Locked: Gray background, not editable

## 🔄 Data Flow

```
User Action → Component → Hook → Server Action → Database
     ↓                                              ↓
UI Update ← State Update ← Response ← API Route ←
```

**Example: Saving a Row**

1. User edits cell → `TableCell` calls `onCellChange(rowId, column, value)`
2. `useTableState` updates local state → marks row as changed
3. User clicks Save → `TableHeader` calls `onSave()`
4. `useTableActions` batches changes → calls server action
5. Server action updates database → returns success/error
6. Hook updates state → `TableHeader` shows "Saved!" message
7. Router refresh → loads fresh data from database

## 🪝 Custom Hooks

### useTableState
Manages local table state (editing, changes, errors).

```typescript
const state = useTableState({
  initialRows: inventoryData,
  isItemNameLocked: false,
});

// Access state
state.rows; // Current row data
state.hasChanges; // Are there unsaved changes?
state.editingCell; // Which cell is being edited?
```

### useTableActions
Handles save, delete, and add row operations.

```typescript
const actions = useTableActions({
  rows: state.rows,
  setRows: state.setRows,
  sheetType: 'inventory',
  // ... other props
});

// Call actions
actions.handleSave(); // Save all changes
actions.handleAddRow(); // Add new row
actions.handleDeleteRow(5); // Delete row with id 5
```

### useSheetManagement
Manages sheet tabs (create, rename, delete, switch).

```typescript
const {
  sheets,
  activeSheet,
  setActiveSheetId,
  handleDeleteSheet,
} = useSheetManagement({ initialSheets });
```

## 🛠️ Utility Functions

### Date Helpers (`utils/dateHelpers.ts`)

```typescript
import { addWeeks, formatWeekRange, getWeekStartDate } from './utils/dateHelpers';

// Get this week's Monday
const weekStart = getWeekStartDate(); // '2024-01-15'

// Format for display
const display = formatWeekRange('2024-01-15'); // 'Jan 15 - 21, 2024'

// Navigate weeks
const nextWeek = addWeeks('2024-01-15', 1); // '2024-01-22'
const lastWeek = addWeeks('2024-01-15', -1); // '2024-01-08'
```

## 🐛 Common Issues

### "Changes not saving"
- Check: Is `hasChanges` true? (Should show "Unsaved" badge)
- Check: Are you calling `markAsChanged()` when editing cells?
- Check: Is the server action receiving the correct data?

### "New column not appearing"
- Add column to `ColumnDefinition` array
- Add rendering logic in `TableCell.tsx`
- Add to database schema if it's a core sheet

### "Pagination not working"
- Ensure `currentPage` state is being updated
- Check `onPageChange` prop is passed to `TableBody`
- Verify `pageSize` is set (default: 50)

## 📚 Further Reading

- **types.ts** - All TypeScript type definitions
- **DataTable.ts** - Server actions for database operations
- **Schema.ts** - Database table schemas
- **API Routes** (`/api/custom-sheets`) - REST endpoints for custom sheets

## 💡 Best Practices

1. **Always use types** - Import types from `types.ts`, never use `any`
2. **Keep components small** - Extract logic into hooks when a component grows >200 lines
3. **Use utility functions** - Don't duplicate date logic, use `dateHelpers`
4. **Test with console.log** - Add logs to hooks to trace data flow
5. **Read error messages** - TypeScript errors usually tell you exactly what's wrong

## 🚀 Quick Start for Junior Devs

1. **Start with `types.ts`** - Understand the core data structures
2. **Read `TableCell.tsx`** - See how cells render based on column type
3. **Study `useTableState.ts`** - Learn how local state is managed
4. **Trace a save operation** - Follow the flow from button click to database
5. **Make a small change** - Add a new column type or modify a style

Good luck! 🎉
