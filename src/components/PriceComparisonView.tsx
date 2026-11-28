import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Plus,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { FH, FHStatus, Offer, TagDefinition } from '../types';
import {
  buildDurationFilterOptions,
  calculateMarkupPercent,
  calculateSellingPrice,
  durationSortRank,
  exportOffersToCsv,
  formatDateShort,
  formatDurationOptionLabel,
  formatOffersAsPricelistText,
  formatRupiah,
  getTagBadgeProps,
  isOfferNeedsReview,
  MarginConfig,
  matchesDurationFilter,
  normalizeDurationKey,
} from '../utils/storage';
import { MarginSimulatorBar } from './MarginSimulatorBar';
import { PriceTrendBadge } from './PriceTrendBadge';

interface PriceComparisonViewProps {
  offers: Offer[];
  fhs: FH[];
  tagDefinitions?: TagDefinition[];
  globalQuery?: string;
  reviewThresholdDays: number;
  onSelectFH: (fhId: string) => void;
  onAddOfferForApp: (appName: string) => void;
  onMarkReviewed: (offer: Offer) => void;
}

type CompareSort = 'price-asc' | 'price-desc' | 'updated' | 'supplier';

export const PriceComparisonView: React.FC<PriceComparisonViewProps> = ({
  offers,
  fhs,
  tagDefinitions = [],
  globalQuery = '',
  reviewThresholdDays,
  onSelectFH,
  onAddOfferForApp,
  onMarkReviewed,
}) => {
  const [appSearch, setAppSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<string>('Semua');
  const [accountTypeFilter, setAccountTypeFilter] = useState('Semua');
  const [durationFilter, setDurationFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | FHStatus>('Semua');
  const [tagFilter, setTagFilter] = useState('Semua');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<CompareSort>('price-asc');
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [marginConfig, setMarginConfig] = useState<MarginConfig>({
    enabled: false,
    mode: 'percent',
    value: 25,
    rounding: '1000',
  });

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  const appChoices = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const o of offers) {
      const name = o.appName.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const curr = counts.get(key);
      if (curr) curr.count += 1;
      else counts.set(key, { name, count: 1 });
    }
    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [offers]);

  const uniqueAccountTypes = useMemo(() => {
    const set = new Set<string>();
    offers.forEach((o) => {
      if (
        selectedApp === 'Semua' ||
        o.appName.toLowerCase() === selectedApp.toLowerCase()
      ) {
        set.add(o.accountType);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [offers, selectedApp]);

  const durationOptions = useMemo(() => {
    const scoped =
      selectedApp === 'Semua'
        ? offers
        : offers.filter((o) => o.appName.toLowerCase() === selectedApp.toLowerCase());
    return buildDurationFilterOptions(scoped);
  }, [offers, selectedApp]);

  const uniqueTags = useMemo(() => {
    const set = new Set<string>();
    tagDefinitions.forEach((t) => set.add(t.name));
    fhs.forEach((f) => f.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [fhs, tagDefinitions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    appSearch,
    selectedApp,
    accountTypeFilter,
    durationFilter,
    statusFilter,
    tagFilter,
    onlyFavorites,
    globalQuery,
    sortBy,
    pageSize,
  ]);

  const filteredOffers = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    const gq = globalQuery.trim().toLowerCase();

    return offers
      .filter((offer) => {
        const fh = fhMap.get(offer.fhId);
        if (
          selectedApp !== 'Semua' &&
          offer.appName.toLowerCase() !== selectedApp.toLowerCase()
        ) {
          return false;
        }
        if (accountTypeFilter !== 'Semua' && offer.accountType !== accountTypeFilter) {
          return false;
        }
        if (!matchesDurationFilter(offer.duration, durationFilter)) {
          return false;
        }
        if (statusFilter !== 'Semua' && fh?.status !== statusFilter) {
          return false;
        }
        if (tagFilter !== 'Semua' && (!fh || !fh.tags.includes(tagFilter))) {
          return false;
        }
        if (onlyFavorites && !fh?.isFavorite) {
          return false;
        }
        if (q) {
          const matchesLocal =
            offer.appName.toLowerCase().includes(q) ||
            offer.accountType.toLowerCase().includes(q) ||
            offer.duration.toLowerCase().includes(q) ||
            (offer.notes && offer.notes.toLowerCase().includes(q)) ||
            Boolean(fh && fh.name.toLowerCase().includes(q));
          if (!matchesLocal) return false;
        }
        if (gq) {
          const matchesGlobal =
            offer.appName.toLowerCase().includes(gq) ||
            offer.accountType.toLowerCase().includes(gq) ||
            offer.duration.toLowerCase().includes(gq) ||
            (offer.notes && offer.notes.toLowerCase().includes(gq)) ||
            Boolean(
              fh &&
                (fh.name.toLowerCase().includes(gq) ||
                  fh.notes.toLowerCase().includes(gq) ||
                  fh.tags.some((t) => t.toLowerCase().includes(gq)))
            );
          if (!matchesGlobal) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (durationFilter === 'Semua') {
          const durA = normalizeDurationKey(a.duration);
          const durB = normalizeDurationKey(b.duration);
          const rankDiff = durationSortRank(durA) - durationSortRank(durB);
          if (rankDiff !== 0) return rankDiff;
          const durCmp = durA.localeCompare(durB);
          if (durCmp !== 0) return durCmp;
        }
        if (sortBy === 'price-asc') return a.costPrice - b.costPrice;
        if (sortBy === 'price-desc') return b.costPrice - a.costPrice;
        if (sortBy === 'updated') return b.updatedAt - a.updatedAt;
        const fhA = fhMap.get(a.fhId)?.name || '';
        const fhB = fhMap.get(b.fhId)?.name || '';
        return fhA.localeCompare(fhB);
      });
  }, [
    offers,
    fhMap,
    selectedApp,
    accountTypeFilter,
    durationFilter,
    statusFilter,
    tagFilter,
    onlyFavorites,
    appSearch,
    globalQuery,
    sortBy,
  ]);

  // Apple-to-apple lowest price key: appName + canonical duration
  const lowestPriceByAppDuration = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of filteredOffers) {
      const durKey = normalizeDurationKey(o.duration).toLowerCase();
      const key = `${o.appName.trim().toLowerCase()}||${durKey}`;
      const prev = map.get(key);
      if (prev === undefined || o.costPrice < prev) {
        map.set(key, o.costPrice);
      }
    }
    return map;
  }, [filteredOffers]);

  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredOffers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedOffers = useMemo(() => {
    if (pageSize === 0) return filteredOffers;
    const start = (safePage - 1) * pageSize;
    return filteredOffers.slice(start, start + pageSize);
  }, [filteredOffers, pageSize, safePage]);

  const durationGroups = useMemo(() => {
    const grouped = new Map<string, { durationKey: string; label: string; items: Offer[] }>();
    for (const offer of paginatedOffers) {
      const canonical = normalizeDurationKey(offer.duration) || offer.duration.trim() || 'Lainnya';
      const mapKey = canonical.toLowerCase();
      const existing = grouped.get(mapKey);
      if (existing) {
        existing.items.push(offer);
      } else {
        grouped.set(mapKey, {
          durationKey: canonical,
          label: formatDurationOptionLabel(canonical),
          items: [offer],
        });
      }
    }
    return Array.from(grouped.values());
  }, [paginatedOffers]);

  const activeAppLabel =
    selectedApp !== 'Semua' ? selectedApp : appSearch.trim() || '';

  const resetFilters = () => {
    setAppSearch('');
    setSelectedApp('Semua');
    setAccountTypeFilter('Semua');
    setDurationFilter('Semua');
    setStatusFilter('Semua');
    setTagFilter('Semua');
    setOnlyFavorites(false);
    setSortBy('price-asc');
  };

  const buildExportRows = () =>
    filteredOffers.map((offer) => ({
      offer,
      fhName: fhMap.get(offer.fhId)?.name || '-',
      estimatedSellingPrice: marginConfig.enabled
        ? calculateSellingPrice(offer.costPrice, marginConfig)
        : undefined,
    }));

  const handleExportCsv = () => {
    exportOffersToCsv(buildExportRows(), 'perbandingan-harga-nana-fh');
  };

  const handleCopyPricelist = async (): Promise<boolean> => {
    const text = formatOffersAsPricelistText(buildExportRows().slice(0, 150));
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A284A]">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Bandingkan Penawaran Modal (Apple-to-Apple per Durasi)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight mt-0.5">
            Price Comparison
          </h1>
          <p className="text-sm text-[#755F6D] mt-0.5">
            Filter aplikasi, durasi, tag, atau supplier favorit untuk membandingkan harga modal secara akurat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddOfferForApp(activeAppLabel)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Penawaran
        </button>
      </div>

      {/* Search & Multi-Filters */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder="Cari nama aplikasi, tipe akun, durasi, atau supplier..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
            />
            {appSearch && (
              <button
                type="button"
                onClick={() => setAppSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Urutkan perbandingan"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CompareSort)}
            className="px-3.5 py-2.5 text-xs font-semibold bg-[#FFF1BD]/70 border border-[#F0D98B] rounded-xl text-[#845900] focus:outline-none cursor-pointer"
          >
            <option value="price-asc">Harga Terendah → Tertinggi</option>
            <option value="price-desc">Harga Tertinggi → Terendah</option>
            <option value="updated">Terbaru Diperbarui</option>
            <option value="supplier">Nama Supplier (A–Z)</option>
          </select>
        </div>

        {/* Apple-to-apple Filter Row: Duration, Account Type, Tag, Favorite, Status */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-xl transition-colors ${
              durationFilter !== 'Semua'
                ? 'bg-[#F8DDE8]/70 border-[#ECA9C4] text-[#7A284A]'
                : 'bg-[#FFFBF7] border-[#EFE1E7] text-[#352630]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#7A284A] shrink-0" />
            <span className="text-[#755F6D] font-medium">Duration:</span>
            <select
              aria-label="Filter durasi paket (Duration)"
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="Semua">Semua Durasi (Per Durasi)</option>
              <optgroup label="Durasi Standar">
                {durationOptions.standard.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </optgroup>
              {durationOptions.other.length > 0 && (
                <optgroup label="Durasi Lainnya">
                  {durationOptions.other.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <select
            aria-label="Filter jenis akun"
            value={accountTypeFilter}
            onChange={(e) => setAccountTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
          >
            <option value="Semua">Semua Tipe Akun</option>
            {uniqueAccountTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630]">
            <Tag className="w-3.5 h-3.5 text-[#7A284A] shrink-0" />
            <select
              aria-label="Filter tag supplier"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="Semua">Semua Tag</option>
              {uniqueTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              onlyFavorites
                ? 'bg-[#F8DDE8] border-[#ECA9C4] text-[#7A284A]'
                : 'bg-[#FFFBF7] border-[#EFE1E7] text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                onlyFavorites ? 'fill-[#ECA9C4] text-[#7A284A]' : ''
              }`}
            />
            <span>Hanya Favorit</span>
          </button>

          <select
            aria-label="Filter status supplier"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | FHStatus)}
            className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Supplier Aktif</option>
            <option value="Nonaktif">Supplier Nonaktif</option>
          </select>
        </div>

        {/* App Quick Filter Buttons */}
        {appChoices.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedApp('Semua')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                selectedApp === 'Semua'
                  ? 'bg-[#7A284A] text-white'
                  : 'bg-[#FFFBF7] border border-[#EFE1E7] text-[#755F6D] hover:bg-[#F8DDE8]/60 hover:text-[#352630]'
              }`}
            >
              Semua Aplikasi ({offers.length})
            </button>
            {appChoices.slice(0, 12).map((app) => {
              const active = selectedApp.toLowerCase() === app.name.toLowerCase();
              return (
                <button
                  key={app.name}
                  type="button"
                  onClick={() => setSelectedApp(app.name)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#7A284A] text-white'
                      : 'bg-[#FFFBF7] border border-[#EFE1E7] text-[#755F6D] hover:bg-[#F8DDE8]/60 hover:text-[#352630]'
                  }`}
                >
                  {app.name} ({app.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Margin Simulator & Export Toolbar */}
      <MarginSimulatorBar
        marginConfig={marginConfig}
        onMarginConfigChange={setMarginConfig}
        totalExportCount={filteredOffers.length}
        onExportCsv={handleExportCsv}
        onCopyPricelist={handleCopyPricelist}
      />

      {/* Results */}
      {filteredOffers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
          <p className="text-sm text-[#755F6D]">
            Tidak ada penawaran yang cocok dengan pencarian atau filter saat ini.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
          >
            Reset Filter Perbandingan
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#755F6D] px-1">
            <span className="tabular-nums">
              Menampilkan <strong className="text-[#352630]">{paginatedOffers.length}</strong> dari{' '}
              <strong className="text-[#352630]">{filteredOffers.length}</strong> penawaran
            </span>
            <span className="inline-flex items-center gap-1 text-[#845900]">
              <Sparkles className="w-3.5 h-3.5" />
              {durationFilter === 'Semua'
                ? 'Perbandingan dipisah per durasi yang sama (apple-to-apple)'
                : `Membandingkan khusus durasi ${formatDurationOptionLabel(durationFilter)} (apple-to-apple)`}
            </span>
          </div>

          <div className="space-y-6">
            {durationGroups.map((group) => {
              const groupMinCost = group.items.reduce(
                (min, o) => Math.min(min, o.costPrice),
                Infinity
              );
              return (
                <section key={group.durationKey} className="space-y-3">
                  {durationFilter === 'Semua' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7]">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Clock className="w-3.5 h-3.5 text-[#7A284A]" />
                        <span className="font-display text-sm font-bold text-[#7A284A]">
                          Durasi: {group.label}
                        </span>
                        <span className="text-[#755F6D] tabular-nums">
                          · {group.items.length} penawaran
                        </span>
                        {Number.isFinite(groupMinCost) && (
                          <span className="text-[#845900] font-mono font-semibold tabular-nums">
                            · Mulai {formatRupiah(groupMinCost)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDurationFilter(group.durationKey)}
                        className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Fokus durasi ini →
                      </button>
                    </div>
                  )}

                  {/* Desktop Comparison Table */}
                  <div className="hidden md:block overflow-x-auto rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)]">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#FFFBF7] border-b border-[#EFE1E7] text-xs font-semibold text-[#755F6D]">
                          <th className="py-3.5 px-4">Supplier</th>
                          <th className="py-3.5 px-4">Aplikasi</th>
                          <th className="py-3.5 px-4">Tipe &amp; Durasi</th>
                          <th className="py-3.5 px-4">Catatan Penawaran</th>
                          <th className="py-3.5 px-4">Diperbarui</th>
                          <th className="py-3.5 px-4 text-right">Harga Modal</th>
                          <th className="py-3.5 px-4 text-right text-[#7A284A]">
                            {marginConfig.enabled ? 'Saran Harga Jual' : 'Harga Jual'}
                          </th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE1E7]">
                        {group.items.map((offer) => {
                          const fh = fhMap.get(offer.fhId);
                          const durKey = normalizeDurationKey(offer.duration).toLowerCase();
                          const minKey = `${offer.appName.trim().toLowerCase()}||${durKey}`;
                          const minPrice = lowestPriceByAppDuration.get(minKey);
                          const isLowest = minPrice !== undefined && offer.costPrice === minPrice;
                          const needsReview = isOfferNeedsReview(offer, reviewThresholdDays);
                          const suggestedPrice = marginConfig.enabled
                            ? calculateSellingPrice(offer.costPrice, marginConfig)
                            : null;
                          const displayedSellPrice =
                            suggestedPrice !== null
                              ? suggestedPrice
                              : typeof offer.sellingPrice === 'number'
                              ? offer.sellingPrice
                              : null;
                          const displayedProfit =
                            displayedSellPrice !== null ? displayedSellPrice - offer.costPrice : null;
                          const displayedMarginPct =
                            displayedSellPrice !== null
                              ? calculateMarkupPercent(offer.costPrice, displayedSellPrice)
                              : null;

                          return (
                            <tr
                              key={offer.id}
                              className={`transition-colors ${
                                isLowest
                                  ? 'bg-[#FFF1BD]/30 hover:bg-[#FFF1BD]/45'
                                  : 'hover:bg-[#F8DDE8]/25'
                              }`}
                            >
                              <td className="py-3.5 px-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    {fh ? (
                                      <button
                                        type="button"
                                        onClick={() => onSelectFH(fh.id)}
                                        className="font-semibold text-[#7A284A] hover:underline inline-flex items-center gap-1 cursor-pointer text-left"
                                      >
                                        {fh.name}
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                      </button>
                                    ) : (
                                      <span className="text-[#755F6D]">-</span>
                                    )}
                                    {fh?.isFavorite && (
                                      <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A] shrink-0" />
                                    )}
                                  </div>
                                  {fh && fh.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {fh.tags.slice(0, 3).map((tag) => {
                                        const badge = getTagBadgeProps(tag, tagDefinitions);
                                        return (
                                          <span
                                            key={tag}
                                            style={badge.style}
                                            className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-md border ${badge.className}`}
                                          >
                                            {tag}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-[#352630]">
                                {offer.appName}
                              </td>
                              <td className="py-3.5 px-4 text-[#352630]">
                                <div>{offer.accountType}</div>
                                <div className="text-xs text-[#755F6D]">
                                  <span className="font-semibold text-[#7A284A]">
                                    {offer.duration}
                                  </span>
                                  {offer.warranty ? ` · ${offer.warranty}` : ''}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#755F6D] max-w-[240px]">
                                {offer.notes || '-'}
                              </td>
                              <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                                <div className="text-[#352630] tabular-nums">
                                  {formatDateShort(offer.updatedAt)}
                                </div>
                                {needsReview && (
                                  <span className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900] border border-[#F0D98B]">
                                    <Clock className="w-2.5 h-2.5" />
                                    Needs Review
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex flex-col items-end gap-0.5">
                                  <div className="font-mono font-bold text-[#352630] tabular-nums">
                                    {formatRupiah(offer.costPrice)}
                                  </div>
                                  <div className="inline-flex items-center gap-1">
                                    <PriceTrendBadge offer={offer} />
                                    {isLowest && (
                                      <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900] border border-[#F0D98B]">
                                        Terendah ({normalizeDurationKey(offer.duration)})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                {displayedSellPrice !== null ? (
                                  <div>
                                    <div className="font-mono font-bold text-[#7A284A] tabular-nums">
                                      {formatRupiah(displayedSellPrice)}
                                    </div>
                                    <div className="text-[10px] font-medium text-[#1C5480] tabular-nums">
                                      {displayedProfit !== null && displayedProfit >= 0 ? '+' : ''}
                                      {displayedProfit !== null ? formatRupiah(displayedProfit) : ''} (
                                      {displayedMarginPct}%)
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-xs text-[#B39CA9]">-</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {needsReview && (
                                    <button
                                      type="button"
                                      onClick={() => onMarkReviewed(offer)}
                                      title="Tandai sudah dicek hari ini"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-lg cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      Reviewed
                                    </button>
                                  )}
                                  {fh && (
                                    <button
                                      type="button"
                                      onClick={() => onSelectFH(fh.id)}
                                      className="px-2.5 py-1.5 text-[11px] font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-lg cursor-pointer"
                                    >
                                      Detail FH
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Comparison Cards */}
                  <div className="md:hidden space-y-3">
                    {group.items.map((offer) => {
                      const fh = fhMap.get(offer.fhId);
                      const durKey = normalizeDurationKey(offer.duration).toLowerCase();
                      const minKey = `${offer.appName.trim().toLowerCase()}||${durKey}`;
                      const minPrice = lowestPriceByAppDuration.get(minKey);
                      const isLowest = minPrice !== undefined && offer.costPrice === minPrice;
                      const needsReview = isOfferNeedsReview(offer, reviewThresholdDays);
                      const suggestedPrice = marginConfig.enabled
                        ? calculateSellingPrice(offer.costPrice, marginConfig)
                        : null;
                      const displayedSellPrice =
                        suggestedPrice !== null
                          ? suggestedPrice
                          : typeof offer.sellingPrice === 'number'
                          ? offer.sellingPrice
                          : null;
                      const displayedMarginPct =
                        displayedSellPrice !== null
                          ? calculateMarkupPercent(offer.costPrice, displayedSellPrice)
                          : null;

                      return (
                        <article
                          key={offer.id}
                          className={`p-4 rounded-2xl border space-y-2.5 ${
                            isLowest
                              ? 'bg-[#FFF1BD]/30 border-[#F0D98B]'
                              : 'bg-white border-[#EFE1E7]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-base text-[#352630] truncate">
                                {offer.appName}
                              </div>
                              <div className="text-xs text-[#755F6D]">
                                {offer.accountType} ·{' '}
                                <span className="font-semibold text-[#7A284A]">
                                  {offer.duration}
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-0.5">
                              <div className="font-mono font-bold text-base text-[#352630] tabular-nums">
                                {formatRupiah(offer.costPrice)}
                              </div>
                              <div className="flex items-center justify-end gap-1">
                                <PriceTrendBadge offer={offer} />
                                {isLowest && (
                                  <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                                    Terendah
                                  </span>
                                )}
                              </div>
                              {displayedSellPrice !== null && (
                                <div className="text-[11px] font-mono font-semibold text-[#7A284A] tabular-nums">
                                  Jual: {formatRupiah(displayedSellPrice)} (+{displayedMarginPct}%)
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {fh && (
                              <button
                                type="button"
                                onClick={() => onSelectFH(fh.id)}
                                className="font-semibold text-[#7A284A] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {fh.name}
                                {fh.isFavorite && (
                                  <Heart className="w-3 h-3 fill-[#ECA9C4] text-[#7A284A]" />
                                )}
                              </button>
                            )}
                            <span className="text-[#755F6D] tabular-nums">
                              · Update {formatDateShort(offer.updatedAt)}
                            </span>
                            {needsReview && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                                Needs Review
                              </span>
                            )}
                          </div>

                          {offer.notes && (
                            <p className="text-xs text-[#755F6D] italic">{offer.notes}</p>
                          )}

                          {needsReview && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => onMarkReviewed(offer)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] rounded-lg cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Tandai Reviewed
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Pagination Bar */}
          {filteredOffers.length > 25 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-[#EFE1E7] text-xs">
              <div className="flex items-center gap-2 text-[#755F6D]">
                <span>Tampilkan per halaman:</span>
                <select
                  aria-label="Jumlah baris per halaman"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-2.5 py-1 font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg text-[#352630] cursor-pointer"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={0}>Semua ({filteredOffers.length})</option>
                </select>
              </div>

              {pageSize > 0 && totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg hover:bg-[#F8DDE8]/50 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="font-mono font-semibold text-[#7A284A] tabular-nums px-1">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg hover:bg-[#F8DDE8]/50 cursor-pointer disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
