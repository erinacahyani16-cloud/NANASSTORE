import React, { useState } from 'react';
import { LogOut, Menu, Plus, Search, Sparkles, X } from 'lucide-react';
import { NavSection } from '../types';

interface TopNavProps {
  activeSection: NavSection;
  globalQuery: string;
  userEmail?: string | null;
  onGlobalQueryChange: (value: string) => void;
  onNavigate: (section: NavSection) => void;
  onAddFH: () => void;
  onAddOffer: () => void;
  onSignOut?: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'fh-list', label: 'Database FH' },
  { id: 'compare', label: 'Price Comparison' },
  { id: 'offers', label: 'Semua Penawaran' },
  { id: 'apps', label: 'Database Aplikasi' },
  { id: 'tag-manager', label: 'Tag Manager' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  globalQuery,
  userEmail,
  onGlobalQueryChange,
  onNavigate,
  onAddFH,
  onAddOffer,
  onSignOut,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const effectiveActive = activeSection === 'fh-detail' ? 'fh-list' : activeSection;

  const handleNavClick = (section: NavSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FFFBF7]/95 backdrop-blur-sm border-b border-[#EFE1E7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-5">
        {/* Mobile Brand Wordmark (desktop uses Sidebar) */}
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="lg:hidden inline-flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#7A284A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A284A] rounded-md"
        >
          <Sparkles className="w-4 h-4 text-[#ECA9C4]" />
          Nana&apos;s FH DB
        </button>

        {/* Global Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalQuery}
            onChange={(e) => onGlobalQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && globalQuery) {
                onGlobalQueryChange('');
              }
            }}
            placeholder="Filter supplier, aplikasi, tag, atau catatan..."
            aria-label="Pencarian global"
            className="w-full pl-10 pr-8 py-2 text-xs sm:text-sm bg-white border border-[#EFE1E7] rounded-xl text-[#352630] placeholder:text-[#9D8795] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
          />
          {globalQuery && (
            <button
              type="button"
              onClick={() => onGlobalQueryChange('')}
              aria-label="Hapus filter global"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Primary Actions + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={onAddFH}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A284A]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Supplier
            </button>
            <button
              type="button"
              onClick={onAddOffer}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A284A] focus-visible:ring-offset-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Offer
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#352630] hover:bg-[#F8DDE8] transition-colors shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#EFE1E7] bg-white px-4 py-4 space-y-3 shadow-lg">
          <nav aria-label="Navigasi mobile" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveActive === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3 py-2.5 text-xs sm:text-sm font-medium rounded-xl text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#7A284A] text-white font-semibold'
                      : 'text-[#755F6D] hover:bg-[#F8DDE8]/50 hover:text-[#352630]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EFE1E7] md:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onAddFH();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Supplier
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onAddOffer();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#7A284A] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Offer
            </button>
          </div>

          {onSignOut && (
            <div className="pt-2 border-t border-[#EFE1E7] flex items-center justify-between gap-2 text-xs text-[#755F6D]">
              <span className="truncate">{userEmail || 'Pemilik Database'}</span>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-lg cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
