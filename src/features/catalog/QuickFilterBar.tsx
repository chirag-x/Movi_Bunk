import { QUICK_FILTER_PILLS } from '../../lib/filterConstants';

interface QuickFilterBarProps {
  activePill: string;
  onSelectPill: (pillId: string) => void;
}

export function QuickFilterBar({
  activePill,
  onSelectPill,
}: QuickFilterBarProps) {
  return (
    <nav
      aria-label="Quick filters"
      className="border-b border-white/5 bg-[#09090B]"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
        {QUICK_FILTER_PILLS.map((pill) => {
          const isActive = activePill === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectPill(pill.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                isActive
                  ? 'bg-[#E11D48] text-white'
                  : 'border border-white/10 bg-[#18181B] text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
