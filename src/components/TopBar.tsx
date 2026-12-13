import React from 'react';

export type AppView = 'studio' | 'simulations' | 'algebra' | 'linter' | 'delta';

interface TopBarProps {
  readonly activeView: AppView;
  readonly onSelectView: (view: AppView) => void;
  readonly onRunAllTests: () => void;
}

const NAV_ITEMS: readonly { id: AppView; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'simulations', label: 'Simulations' },
  { id: 'algebra', label: 'Algebra & Lattice' },
  { id: 'linter', label: 'STE1 Linter' },
  { id: 'delta', label: 'r4 Delta' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onRunAllTests,
}) => {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-[#3D3100] bg-black/95 px-4 py-3 backdrop-blur-sm md:flex-nowrap md:px-6 md:py-3.5">
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectView('studio');
        }}
        className="font-display text-lg font-bold tracking-wider text-[#FFD700] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFEE00]"
      >
        NEMESIS-R256
      </a>

      <nav
        aria-label="Primary sections"
        className="order-3 flex w-full items-center justify-between gap-2 border-t border-[#1E1800] pt-2 sm:gap-4 md:order-2 md:w-auto md:justify-center md:gap-6 md:border-t-0 md:pt-0"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`border-b-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors sm:text-xs md:py-1.5 md:text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFEE00] ${
                isActive
                  ? 'border-[#FFD700] text-[#FFEE00]'
                  : 'border-transparent text-[#CCA300] hover:text-[#FFD700]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="order-2 flex items-center shrink-0 md:order-3">
        <button
          type="button"
          onClick={onRunAllTests}
          className="border border-[#FFD700] bg-[#FFD700] px-3 py-1.5 text-xs font-bold text-black whitespace-nowrap shrink-0 transition-colors hover:bg-[#FFEE00] md:px-4 md:py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFEE00]"
        >
          Run All Tests
        </button>
      </div>
    </header>
  );
};
