import React from 'react';
import {
  ArrowLeftRight,
  Building2,
  Grid2x2,
  Heart,
  LayoutDashboard,
  LogOut,
  Palette,
  Sparkles,
  Tags,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  favoriteCount: number;
  needsReviewCount: number;
  userEmail?: string | null;
  onNavigate: (section: NavSection) => void;
  onQuickFilterFavorites?: () => void;
  onSignOut?: () => void;
}

const SIDEBAR_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fh-list', label: 'Database FH', icon: Building2 },
  { id: 'compare', label: 'Price Comparison', icon: ArrowLeftRight },
  { id: 'offers', label: 'Semua Penawaran', icon: Tags },
  { id: 'apps', label: 'Database Aplikasi', icon: Grid2x2 },
  { id: 'tag-manager', label: 'Tag Manager', icon: Palette },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  favoriteCount,
  needsReviewCount,
  userEmail,
  onNavigate,
  onQuickFilterFavorites,
  onSignOut,
}) => {
  const effectiveActive = activeSection === 'fh-detail' ? 'fh-list' : activeSection;

  return (
    <aside
      aria-label="Sidebar navigasi"
      className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#EFE1E7] sticky top-0 h-screen"
    >
      {/* Brand */}
      <div className="h-16 px-5 border-b border-[#EFE1E7] flex items-center">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2.5 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A284A] rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-[#F8DDE8] text-[#7A284A] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-[#7A284A] whitespace-nowrap">
            Nana&apos;s FH DB
          </span>
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = effectiveActive === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#7A284A] text-white shadow-xs font-semibold'
                    : 'text-[#755F6D] hover:bg-[#F8DDE8]/55 hover:text-[#352630]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'offers' && needsReviewCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-semibold rounded-md tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FFF1BD] text-[#845900]'
                    }`}
                  >
                    {needsReviewCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Workspace Summary */}
        <div className="px-3.5 py-3.5 rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7] space-y-2.5">
          <div className="text-xs font-semibold text-[#7A284A]">Ringkasan Cepat</div>
          <button
            type="button"
            onClick={() => {
              if (onQuickFilterFavorites) {
                onQuickFilterFavorites();
              } else {
                onNavigate('fh-list');
              }
            }}
            className="w-full flex items-center justify-between text-xs text-[#755F6D] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A]" />
              Supplier Favorit
            </span>
            <span className="font-mono font-semibold text-[#352630] tabular-nums">
              {favoriteCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('offers')}
            className="w-full flex items-center justify-between text-xs text-[#755F6D] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <span>Perlu Review Harga</span>
            <span className="font-mono font-semibold text-[#845900] tabular-nums">
              {needsReviewCount}
            </span>
          </button>
        </div>
      </div>

      {/* Footer / Account */}
      {onSignOut && (
        <div className="p-3.5 border-t border-[#EFE1E7] bg-[#FFFBF7]/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#755F6D] truncate">
              {userEmail || 'Pemilik Database'}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar"
              aria-label="Keluar"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#7A284A] hover:bg-[#F8DDE8] rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
