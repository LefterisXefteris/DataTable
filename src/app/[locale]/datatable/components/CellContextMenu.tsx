import { useEffect, useRef } from 'react';
import { CELL_COLORS } from '../constants/colors';

type CellContextMenuProps = {
  x: number;
  y: number;
  onSelectColor: (color: string) => void;
  onClose: () => void;
};

export const CellContextMenu = ({ x, y, onSelectColor, onClose }: CellContextMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 flex flex-col gap-2 rounded-lg border border-zinc-800/50 bg-black/80 px-4 py-3 shadow-[0_4px_24px_-1px_rgba(0,0,0,0.5)] backdrop-blur-xl"
      style={{ top: y, left: x }}
    >
      <div className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        Cell Color
      </div>
      <div className="grid grid-cols-5 gap-2">
        {CELL_COLORS.map(color => (
          <button
            key={color.name}
            onClick={() => onSelectColor(color.value)}
            className="group relative h-6 w-6 rounded-full border border-white/10 transition-transform hover:scale-125 hover:border-white/40 focus:outline-none"
            style={{ backgroundColor: color.value }}
            title={color.name}
          >
            {/* Glow effect on hover */}
            <div
              className="absolute inset-0 -z-10 rounded-full opacity-0 blur-md transition-opacity group-hover:opacity-100"
              style={{ backgroundColor: color.value }}
            />
          </button>
        ))}
        {/* Reset Option */}
        <button
          onClick={() => onSelectColor('')}
          className="group relative flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-zinc-900 transition-transform hover:scale-125 hover:border-white/40 focus:outline-none"
          title="Reset Color"
        >
          <svg className="h-3 w-3 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};
