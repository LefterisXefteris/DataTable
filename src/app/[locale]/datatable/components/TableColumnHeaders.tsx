import type { ColumnDefinition } from '../types';

type TableColumnHeadersProps = {
  columns: ColumnDefinition[];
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

export const TableColumnHeaders = ({ columns }: TableColumnHeadersProps) => {
  return (
    <>
      <colgroup>
        {(Array.isArray(columns) ? columns : []).map(column => (
          <col key={column.id} className={getColumnWidth(column)} />
        ))}
        <col className="w-32" />
        {/* Actions column */}
      </colgroup>
      <thead className="sticky top-0 z-20 bg-zinc-900/95 backdrop-blur-sm">
        <tr className="border-b border-zinc-800">
          {(Array.isArray(columns) ? columns : []).map(column => (
            <th key={column.id} className="border-r border-zinc-800/30 bg-zinc-900 px-6 py-3 text-left">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium tracking-wide text-zinc-400">{column.name}</span>
                {column.locked && (
                  <span className="text-[10px] font-normal text-zinc-600" title="Read-only for existing items">
                    (locked)
                  </span>
                )}
              </div>
            </th>
          ))}
          <th className="bg-zinc-900 px-6 py-3 text-left">
            <span className="text-[11px] font-medium tracking-wide text-zinc-400">Actions</span>
          </th>
        </tr>
      </thead>
    </>
  );
};
