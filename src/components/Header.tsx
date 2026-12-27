import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView } from '../types/digest';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  queueCount: number;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'edition', label: 'Edition' },
  { id: 'library', label: 'Library' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'exam', label: 'Exam Lab' },
  { id: 'diagnostics', label: 'Diagnostics' },
];

export function Header({ activeView, onNavigate, queueCount }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E5DFD5] bg-[#FBF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('edition')}
          className="font-serif text-xl font-bold tracking-tight text-[#14213d] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14213d]"
        >
          CSS Digest
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14213d] ${
                  isActive ? 'text-[#14213d]' : 'text-[#5a5f6b] hover:text-[#14213d]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[21px] left-0 h-[2px] bg-[#9b2226]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('builder')}
            className="hidden sm:inline-flex items-center justify-center rounded-sm bg-[#14213d] px-4 py-2 text-xs font-semibold tracking-wide text-[#FBF9F5] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f3157] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b2226]"
          >
            {queueCount > 0 ? `Build PDF (${queueCount})` : 'Build PDF'}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm text-[#14213d] hover:bg-[#F3EFE8] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[#E5DFD5] bg-[#FBF9F5] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center justify-between py-2.5 text-left text-sm font-medium border-b border-[#E5DFD5]/60 ${
                    isActive ? 'text-[#9b2226]' : 'text-[#14213d]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs font-mono">Active</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('builder')}
              className="mt-3 w-full rounded-sm bg-[#14213d] px-4 py-3 text-center text-sm font-semibold text-[#FBF9F5]"
            >
              {queueCount > 0 ? `Build PDF (${queueCount})` : 'Build PDF'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
