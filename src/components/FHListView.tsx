import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Edit2, Heart, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { ContactPlatform, FH, FHStatus, Offer, TagDefinition } from '../types';
import { getTagBadgeProps } from '../utils/storage';

interface FHListViewProps {
  fhs: FH[];
  offers: Offer[];
  tagDefinitions?: TagDefinition[];
  globalQuery?: string;
  quickFavoriteSignal?: number;
  onSelectFH: (fhId: string) => void;
  onEditFH: (fh: FH) => void;
  onDeleteFH: (fh: FH) => void;
  onAddOfferForFH: (fhId: string) => void;
  onToggleFavorite: (fhId: string) => void;
  onAddFH: () => void;
}

type FHSortMode = 'favorite' | 'name' | 'updated' | 'offers';

export const FHListView: React.FC<FHListViewProps> = ({
  fhs,
  offers,
  tagDefinitions = [],
  globalQuery = '',
  quickFavoriteSignal = 0,
  onSelectFH,
  onEditFH,
  onDeleteFH,
  onAddOfferForFH,
  onToggleFavorite,
  onAddFH,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | FHStatus>('Semua');
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<'Semua' | ContactPlatform>('Semua');
  const [tagFilter, setTagFilter] = useState<string>('Semua');
  const [sortMode, setSortMode] = useState<FHSortMode>('favorite');

  useEffect(() => {
    if (quickFavoriteSignal > 0) {
      setOnlyFavorite(true);
    }
  }, [quickFavoriteSignal]);

  const offerCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of offers) {
      map.set(o.fhId, (map.get(o.fhId) || 0) + 1);
    }
    return map;
  }, [offers]);

  const offersByFh = useMemo(() => {
    const map = new Map<string, Offer[]>();
    for (const o of offers) {
      const list = map.get(o.fhId) || [];
      list.push(o);
      map.set(o.fhId, list);
    }
    return map;
  }, [offers]);

  const platforms = useMemo(() => {
    const set = new Set<ContactPlatform>();
    fhs.forEach((f) => set.add(f.contactPlatform));
    return Array.from(set);
  }, [fhs]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    tagDefinitions.forEach((t) => set.add(t.name));
    fhs.forEach((f) => f.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [fhs, tagDefinitions]);

  const filteredFHs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gq = globalQuery.trim().toLowerCase();

    const matchesTerm = (fh: FH, term: string) => {
      if (
        fh.name.toLowerCase().includes(term) ||
        fh.adminName.toLowerCase().includes(term) ||
        fh.adminUsername.toLowerCase().includes(term) ||
        fh.notes.toLowerCase().includes(term) ||
        fh.tags.some((t) => t.toLowerCase().includes(term))
      ) {
        return true;
      }
      const fhOffers = offersByFh.get(fh.id) || [];
      return fhOffers.some(
        (o) =>
          o.appName.toLowerCase().includes(term) ||
          (o.notes && o.notes.toLowerCase().includes(term))
      );
    };

    return fhs
      .filter((fh) => {
        if (statusFilter !== 'Semua' && fh.status !== statusFilter) return false;
        if (onlyFavorite && !fh.isFavorite) return false;
        if (platformFilter !== 'Semua' && fh.contactPlatform !== platformFilter) return false;
        if (tagFilter !== 'Semua' && !fh.tags.includes(tagFilter)) return false;
        if (gq && !matchesTerm(fh, gq)) return false;
        if (q && !matchesTerm(fh, q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortMode === 'name') {
          return a.name.localeCompare(b.name);
        }
        if (sortMode === 'updated') {
          return b.updatedAt - a.updatedAt;
        }
        if (sortMode === 'offers') {
          return (offerCounts.get(b.id) || 0) - (offerCounts.get(a.id) || 0);
        }
        return Number(b.isFavorite) - Number(a.isFavorite) || b.createdAt - a.createdAt;
      });
  }, [
    fhs,
    offersByFh,
    offerCounts,
    search,
    globalQuery,
    statusFilter,
    onlyFavorite,
    platformFilter,
    tagFilter,
    sortMode,
  ]);

  const hasActiveFilter =
    Boolean(search) ||
    statusFilter !== 'Semua' ||
    onlyFavorite ||
    platformFilter !== 'Semua' ||
    tagFilter !== 'Semua';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('Semua');
    setOnlyFavorite(false);
    setPlatformFilter('Semua');
    setTagFilter('Semua');
    setSortMode('favorite');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight">
            Database Supplier (FH)
          </h1>
          <p className="text-sm text-[#755F6D] mt-0.5 tabular-nums">
            {filteredFHs.length !== fhs.length
              ? `${filteredFHs.length} dari ${fhs.length} supplier ditampilkan`
              : `${fhs.length} supplier tersimpan`}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddFH}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Supplier
        </button>
      </div>

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama supplier, admin, tag, atau catatan..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 bg-[#F8DDE8]/45 border border-[#EFE1E7] rounded-xl">
              {(['Semua', 'Aktif', 'Nonaktif'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-[#7A284A] shadow-xs'
                      : 'text-[#755F6D] hover:text-[#352630]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorite((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                onlyFavorite
                  ? 'bg-[#F8DDE8] border-[#ECA9C4] text-[#7A284A]'
                  : 'bg-[#FFFBF7] border-[#EFE1E7] text-[#755F6D] hover:text-[#352630]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  onlyFavorite ? 'fill-[#ECA9C4] text-[#7A284A]' : ''
                }`}
              />
              Favorit
            </button>

            <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630]">
              <Tag className="w-3.5 h-3.5 text-[#7A284A] shrink-0" />
              <select
                aria-label="Filter tag supplier"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="Semua">Semua Tag</option>
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filter platform kontak"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as 'Semua' | ContactPlatform)}
              className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
            >
              <option value="Semua">Semua Platform</option>
              {platforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FFF1BD]/70 border border-[#F0D98B] rounded-xl text-[#845900]">
              <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
              <select
                aria-label="Urutkan supplier"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as FHSortMode)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="favorite">Favorit &amp; Terbaru</option>
                <option value="name">Nama Supplier (A–Z)</option>
                <option value="updated">Terbaru Diperbarui</option>
                <option value="offers">Penawaran Terbanyak</option>
              </select>
            </div>
          </div>
        </div>

        {hasActiveFilter && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        )}
      </div>

      {/* FH Card Grid */}
      {filteredFHs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
          <p className="text-sm text-[#755F6D]">
            {fhs.length === 0
              ? 'Belum ada data supplier yang disimpan.'
              : 'Tidak ada supplier yang sesuai dengan filter atau pencarian.'}
          </p>
          {fhs.length === 0 ? (
            <button
              type="button"
              onClick={onAddFH}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Supplier Pertama
            </button>
          ) : (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFHs.map((fh) => {
            const count = offerCounts.get(fh.id) || 0;
            return (
              <article
                key={fh.id}
                className="p-5 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] flex flex-col justify-between gap-4 hover:border-[#ECA9C4] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(122,40,74,0.14)] transition-all duration-150"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold text-[#352630] truncate">
                        {fh.name}
                      </h2>
                      <p className="text-sm text-[#755F6D] mt-0.5 truncate">
                        Admin: <span className="text-[#352630] font-medium">{fh.adminName}</span>
                        {fh.adminUsername ? ` · ${fh.adminUsername}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(fh.id)}
                      aria-label={fh.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                      className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#F8DDE8] transition-colors shrink-0 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          fh.isFavorite
                            ? 'fill-[#ECA9C4] text-[#7A284A]'
                            : 'text-[#B39CA9]'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Tag Badges */}
                  {fh.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {fh.tags.map((tag) => {
                        const badge = getTagBadgeProps(tag, tagDefinitions);
                        return (
                          <span
                            key={tag}
                            style={badge.style}
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-lg border ${badge.className}`}
                          >
                            {tag}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Personal Note Snippet */}
                  {fh.notes && (
                    <p className="text-xs text-[#755F6D] line-clamp-2 bg-[#FFFBF7] px-3 py-2 rounded-xl border border-[#EFE1E7]">
                      {fh.notes}
                    </p>
                  )}

                  <div className="pt-3 border-t border-[#EFE1E7] flex items-center justify-between text-xs text-[#755F6D]">
                    <span className="tabular-nums">
                      <strong className="font-semibold text-[#352630]">{count}</strong> penawaran
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{fh.contactPlatform}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        fh.status === 'Aktif' ? 'text-[#1C5480]' : 'text-[#7A284A]'
                      }`}
                    >
                      {fh.status}
                    </span>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectFH(fh.id)}
                    className="flex-1 py-2.5 px-3 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/70 rounded-xl transition-colors cursor-pointer"
                  >
                    Detail
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddOfferForFH(fh.id)}
                    title="Tambah penawaran untuk supplier ini"
                    className="py-2.5 px-3 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Offer
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditFH(fh)}
                    aria-label={`Edit ${fh.name}`}
                    title="Edit supplier"
                    className="p-2.5 text-[#755F6D] hover:text-[#7A284A] bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#ECA9C4] rounded-xl transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFH(fh)}
                    aria-label={`Hapus ${fh.name}`}
                    title="Hapus supplier"
                    className="p-2.5 text-[#755F6D] hover:text-[#7A284A] bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#ECA9C4] hover:bg-[#F8DDE8]/60 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
