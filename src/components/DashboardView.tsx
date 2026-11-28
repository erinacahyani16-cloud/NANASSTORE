import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Heart,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  Store,
  Upload,
  X,
} from 'lucide-react';
import { DatabaseState, FH, NavSection, Offer, TagDefinition } from '../types';
import {
  exportDatabaseToFile,
  formatRupiah,
  getTagBadgeProps,
  isOfferNeedsReview,
  parseBackupJson,
} from '../utils/storage';
import { OfferPieChart } from './OfferPieChart';
import { SmartPriceAlert } from './SmartPriceAlert';

interface DashboardViewProps {
  fhs: FH[];
  offers: Offer[];
  tagDefinitions?: TagDefinition[];
  globalQuery?: string;
  reviewThresholdDays: number;
  onReviewThresholdChange: (days: number) => void;
  onNavigate: (section: NavSection) => void;
  onSelectFH: (fhId: string) => void;
  onCompareApp: (appName: string) => void;
  onAddFH: () => void;
  onAddOffer: () => void;
  onOpenImportPricelist: () => void;
  onImportDatabase: (data: DatabaseState, mode: 'replace' | 'merge') => void;
  onQuickFilterFavorites?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  fhs,
  offers,
  tagDefinitions = [],
  globalQuery = '',
  reviewThresholdDays,
  onReviewThresholdChange,
  onNavigate,
  onSelectFH,
  onCompareApp,
  onAddFH,
  onAddOffer,
  onOpenImportPricelist,
  onImportDatabase,
  onQuickFilterFavorites,
}) => {
  const [query, setQuery] = useState('');
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    data: DatabaseState;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    exportDatabaseToFile({ fhs, offers, tagDefinitions });
    setBackupNotice({
      type: 'success',
      text: `Berhasil mengekspor ${fhs.length} supplier dan ${offers.length} penawaran ke file JSON.`,
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      setBackupNotice(null);
      setPendingImport({ fileName: file.name, data: parsed });
    } catch (err) {
      setPendingImport(null);
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca file JSON.',
      });
    }
  };

  const confirmImport = (mode: 'replace' | 'merge') => {
    if (!pendingImport) return;
    onImportDatabase(pendingImport.data, mode);
    setBackupNotice({
      type: 'success',
      text:
        mode === 'replace'
          ? `Database diganti dengan ${pendingImport.data.fhs.length} supplier dan ${pendingImport.data.offers.length} penawaran dari "${pendingImport.fileName}".`
          : `Data dari "${pendingImport.fileName}" berhasil digabungkan ke database saat ini.`,
    });
    setPendingImport(null);
  };

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  const gq = globalQuery.trim().toLowerCase();

  const visibleFHs = useMemo(() => {
    if (!gq) return fhs;
    const fhIdsFromOffers = new Set(
      offers
        .filter(
          (o) =>
            o.appName.toLowerCase().includes(gq) ||
            (o.notes && o.notes.toLowerCase().includes(gq))
        )
        .map((o) => o.fhId)
    );
    return fhs.filter(
      (f) =>
        f.name.toLowerCase().includes(gq) ||
        f.adminName.toLowerCase().includes(gq) ||
        f.adminUsername.toLowerCase().includes(gq) ||
        f.notes.toLowerCase().includes(gq) ||
        f.tags.some((t) => t.toLowerCase().includes(gq)) ||
        fhIdsFromOffers.has(f.id)
    );
  }, [fhs, offers, gq]);

  const visibleOffers = useMemo(() => {
    if (!gq) return offers;
    return offers.filter((o) => {
      const fh = fhMap.get(o.fhId);
      return (
        o.appName.toLowerCase().includes(gq) ||
        o.accountType.toLowerCase().includes(gq) ||
        (o.notes && o.notes.toLowerCase().includes(gq)) ||
        (fh &&
          (fh.name.toLowerCase().includes(gq) ||
            fh.adminName.toLowerCase().includes(gq) ||
            fh.notes.toLowerCase().includes(gq) ||
            fh.tags.some((t) => t.toLowerCase().includes(gq))))
      );
    });
  }, [offers, fhMap, gq]);

  const offerCountByFh = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of offers) {
      counts.set(o.fhId, (counts.get(o.fhId) || 0) + 1);
    }
    return counts;
  }, [offers]);

  const activeSuppliersCount = useMemo(
    () => fhs.filter((f) => f.status === 'Aktif').length,
    [fhs]
  );

  const activeAppsStats = useMemo(() => {
    const activeFhIds = new Set(
      fhs.filter((f) => f.status === 'Aktif').map((f) => f.id)
    );
    const activeOffers = offers.filter((o) => activeFhIds.has(o.fhId));
    const uniqueActiveApps = new Set(
      activeOffers.map((o) => o.appName.trim().toLowerCase()).filter(Boolean)
    );
    return {
      appsCount: uniqueActiveApps.size,
      offersCount: activeOffers.length,
    };
  }, [fhs, offers]);

  const totalFavoritesCount = useMemo(
    () => fhs.filter((f) => f.isFavorite).length,
    [fhs]
  );

  const favoriteFHs = useMemo(
    () => visibleFHs.filter((f) => f.isFavorite),
    [visibleFHs]
  );

  const needsReviewOffers = useMemo(
    () => offers.filter((o) => isOfferNeedsReview(o, reviewThresholdDays)),
    [offers, reviewThresholdDays]
  );

  const recentFHs = useMemo(
    () => [...visibleFHs].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4),
    [visibleFHs]
  );

  const activeSearchTerm = query.trim() || globalQuery.trim();

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const effectiveTerm = q || gq;
    if (!effectiveTerm) return null;

    const matchesTerm = (fh: FH, term: string) =>
      fh.name.toLowerCase().includes(term) ||
      fh.adminName.toLowerCase().includes(term) ||
      fh.adminUsername.toLowerCase().includes(term) ||
      fh.notes.toLowerCase().includes(term) ||
      fh.tags.some((t) => t.toLowerCase().includes(term));

    const offerMatchesTerm = (o: Offer, fh: FH | undefined, term: string) =>
      o.appName.toLowerCase().includes(term) ||
      o.accountType.toLowerCase().includes(term) ||
      (o.notes && o.notes.toLowerCase().includes(term)) ||
      Boolean(
        fh &&
          (fh.name.toLowerCase().includes(term) ||
            fh.adminName.toLowerCase().includes(term) ||
            fh.notes.toLowerCase().includes(term) ||
            fh.tags.some((t) => t.toLowerCase().includes(term)))
      );

    const matchedFHs = fhs.filter((f) => {
      if (gq && !visibleFHs.some((vf) => vf.id === f.id)) return false;
      if (q) {
        const hasOfferMatch = offers.some(
          (o) =>
            o.fhId === f.id &&
            (o.appName.toLowerCase().includes(q) ||
              (o.notes && o.notes.toLowerCase().includes(q)))
        );
        return matchesTerm(f, q) || hasOfferMatch;
      }
      return true;
    });

    const matchedOffers = visibleOffers
      .filter((o) => {
        if (!q) return true;
        return offerMatchesTerm(o, fhMap.get(o.fhId), q);
      })
      .sort((a, b) => a.costPrice - b.costPrice);

    return { matchedFHs, matchedOffers };
  }, [query, gq, fhs, offers, visibleFHs, visibleOffers, fhMap]);

  return (
    <div className="space-y-8">
      {/* Header Intro & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A284A]">
            <Sparkles className="w-3.5 h-3.5 text-[#ECA9C4]" />
            <span>Workspace Supplier Pribadi</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight">
            Ringkasan Database FH
          </h1>
          <p className="text-sm text-[#755F6D]">
            Kelola supplier aplikasi, bandingkan harga modal, simpan catatan pribadi, dan pantau pembaruan harga.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenImportPricelist}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import Pricelist
          </button>
          <button
            type="button"
            onClick={() => onNavigate('compare')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Price Comparison
          </button>

          <div className="flex flex-1 items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={onAddFH}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Supplier
            </button>
            <button
              type="button"
              onClick={onAddOffer}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#7A284A] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Offer
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <section
        aria-label="Statistik ringkasan dashboard"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Total Supplier */}
        <button
          type="button"
          onClick={() => onNavigate('fh-list')}
          className="group text-left p-5 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] hover:border-[#ECA9C4] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-[#755F6D]">
              Total Supplier
            </span>
            <span className="w-10 h-10 rounded-xl bg-[#F8DDE8] text-[#7A284A] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <Store className="w-5 h-5" />
            </span>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-[#352630] tabular-nums">
              {fhs.length}
            </div>
            <span className="mt-1 inline-block text-xs font-medium text-[#7A284A] tabular-nums">
              {activeSuppliersCount} supplier aktif
            </span>
          </div>
        </button>

        {/* Total Aplikasi Aktif */}
        <button
          type="button"
          onClick={() => onNavigate('apps')}
          className="group text-left p-5 rounded-2xl bg-[#DCEEFF]/40 border border-[#B9DCFA] shadow-[0_4px_18px_-6px_rgba(28,84,128,0.06)] hover:border-[#8DC5F5] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-[#1C5480]">
              Total Aplikasi Aktif
            </span>
            <span className="w-10 h-10 rounded-xl bg-[#DCEEFF] text-[#1C5480] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <LayoutGrid className="w-5 h-5" />
            </span>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-[#352630] tabular-nums">
              {activeAppsStats.appsCount}
            </div>
            <span className="mt-1 inline-block text-xs font-medium text-[#1C5480] tabular-nums">
              Dari {activeAppsStats.offersCount} penawaran aktif
            </span>
          </div>
        </button>

        {/* Supplier Favorit */}
        <button
          type="button"
          onClick={() =>
            onQuickFilterFavorites ? onQuickFilterFavorites() : onNavigate('fh-list')
          }
          className="group text-left p-5 rounded-2xl bg-[#F8DDE8]/45 border border-[#ECA9C4]/75 shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] hover:border-[#ECA9C4] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-[#7A284A]">
              Supplier Favorit
            </span>
            <span className="w-10 h-10 rounded-xl bg-white/90 text-[#7A284A] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <Heart className="w-5 h-5 fill-[#ECA9C4] text-[#7A284A]" />
            </span>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-[#352630] tabular-nums">
              {totalFavoritesCount}
            </div>
            <span className="mt-1 inline-block text-xs font-medium text-[#7A284A]">
              Lihat supplier favorit
            </span>
          </div>
        </button>

        {/* Penawaran Perlu Ditinjau */}
        <button
          type="button"
          onClick={() => onNavigate('offers')}
          className={`group text-left p-5 rounded-2xl border shadow-[0_4px_18px_-6px_rgba(132,89,0,0.06)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3 ${
            needsReviewOffers.length > 0
              ? 'bg-[#FFF1BD]/65 border-[#F0D98B] hover:border-[#E2C25E]'
              : 'bg-white border-[#EFE1E7] hover:border-[#B9DCFA]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <span
              className={`text-xs font-semibold ${
                needsReviewOffers.length > 0 ? 'text-[#845900]' : 'text-[#755F6D]'
              }`}
            >
              Perlu Ditinjau
            </span>
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                needsReviewOffers.length > 0
                  ? 'bg-[#FFF1BD] text-[#845900]'
                  : 'bg-[#DCEEFF] text-[#1C5480]'
              }`}
            >
              <Clock className="w-5 h-5" />
            </span>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-[#352630] tabular-nums">
              {needsReviewOffers.length}
            </div>
            <span
              className={`mt-1 inline-block text-xs font-medium tabular-nums ${
                needsReviewOffers.length > 0 ? 'text-[#845900]' : 'text-[#1C5480]'
              }`}
            >
              {needsReviewOffers.length > 0
                ? `> ${reviewThresholdDays} hari belum update`
                : 'Semua harga terpantau'}
            </span>
          </div>
        </button>
      </section>

      {/* Price Review Period Bar */}
      <section
        aria-label="Status review harga penawaran"
        className="px-5 py-4 rounded-2xl bg-white border border-[#EFE1E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              needsReviewOffers.length > 0
                ? 'bg-[#FFF1BD] text-[#845900]'
                : 'bg-[#DCEEFF] text-[#1C5480]'
            }`}
          >
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#352630]">
              {needsReviewOffers.length > 0
                ? `${needsReviewOffers.length} penawaran belum diperbarui lebih dari ${reviewThresholdDays} hari`
                : `Semua penawaran sudah dicek dalam ${reviewThresholdDays} hari terakhir`}
            </div>
            <p className="text-xs text-[#755F6D]">
              Tandai penawaran sebagai &ldquo;Reviewed&rdquo; di menu Penawaran atau Price Comparison setelah mengecek ulang harga ke supplier.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="dash-review-days" className="text-xs font-medium text-[#755F6D]">
            Batas review:
          </label>
          <select
            id="dash-review-days"
            value={reviewThresholdDays}
            onChange={(e) => onReviewThresholdChange(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 cursor-pointer"
          >
            <option value={7}>7 hari</option>
            <option value={14}>14 hari</option>
            <option value={30}>30 hari</option>
            <option value={60}>60 hari</option>
          </select>
          {needsReviewOffers.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('offers')}
              className="px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Cek Sekarang
            </button>
          )}
        </div>
      </section>

      {/* Quick Search Bar */}
      <section aria-label="Pencarian cepat" className="space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-[#755F6D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama aplikasi, supplier, admin, tag, atau catatan..."
            className="w-full pl-12 pr-11 py-3.5 text-sm sm:text-base bg-white border border-[#EFE1E7] rounded-2xl shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] text-[#352630] placeholder:text-[#9D8795] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live Search Results */}
        {searchResults && (
          <div className="p-5 rounded-2xl bg-white border border-[#EFE1E7] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#352630]">
                Hasil Pencarian &ldquo;{activeSearchTerm}&rdquo;
              </h2>
              <span className="text-xs text-[#755F6D] tabular-nums">
                {searchResults.matchedFHs.length} Supplier · {searchResults.matchedOffers.length} Penawaran
              </span>
            </div>

            {searchResults.matchedFHs.length === 0 &&
            searchResults.matchedOffers.length === 0 ? (
              <p className="text-sm text-[#755F6D] py-4 text-center">
                Tidak ada supplier, admin, atau aplikasi yang cocok dengan kata kunci tersebut.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Matched FHs */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#755F6D]">
                    Supplier &amp; Admin ({searchResults.matchedFHs.length})
                  </h3>
                  {searchResults.matchedFHs.length === 0 ? (
                    <p className="text-xs text-[#755F6D]">Tidak ada supplier yang cocok.</p>
                  ) : (
                    <div className="divide-y divide-[#EFE1E7] border border-[#EFE1E7] rounded-xl overflow-hidden">
                      {searchResults.matchedFHs.map((fh) => (
                        <button
                          key={fh.id}
                          type="button"
                          onClick={() => onSelectFH(fh.id)}
                          className="w-full px-4 py-3 text-left bg-white hover:bg-[#F8DDE8]/30 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-sm text-[#352630] truncate">
                                {fh.name}
                              </span>
                              {fh.isFavorite && (
                                <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A] shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-[#755F6D] truncate">
                              {fh.adminName} · {fh.contactPlatform} · {fh.status}
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#7A284A] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Matched Offers */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#755F6D]">
                    Penawaran Aplikasi ({searchResults.matchedOffers.length})
                  </h3>
                  {searchResults.matchedOffers.length === 0 ? (
                    <p className="text-xs text-[#755F6D]">Tidak ada penawaran yang cocok.</p>
                  ) : (
                    <div className="divide-y divide-[#EFE1E7] border border-[#EFE1E7] rounded-xl overflow-hidden">
                      {searchResults.matchedOffers.slice(0, 8).map((offer) => {
                        const fh = fhMap.get(offer.fhId);
                        return (
                          <div
                            key={offer.id}
                            className="px-4 py-3 bg-white hover:bg-[#F8DDE8]/30 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onCompareApp(offer.appName)}
                                className="font-semibold text-sm text-[#7A284A] hover:underline truncate block cursor-pointer"
                              >
                                {offer.appName}
                              </button>
                              <div className="text-xs text-[#755F6D] truncate">
                                <button
                                  type="button"
                                  onClick={() => fh && onSelectFH(fh.id)}
                                  className="hover:text-[#352630] hover:underline cursor-pointer"
                                >
                                  {fh ? fh.name : '-'}
                                </button>
                                {' · '}
                                {offer.accountType} · {offer.duration}
                              </div>
                            </div>
                            <div className="font-mono text-sm font-semibold text-[#352630] tabular-nums shrink-0">
                              {formatRupiah(offer.costPrice)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Smart Price Alert */}
      <SmartPriceAlert
        offers={visibleOffers}
        fhs={visibleFHs}
        onSelectFH={onSelectFH}
        onCompareApp={onCompareApp}
      />

      {/* Pie Chart Distribusi Penawaran */}
      <OfferPieChart offers={visibleOffers} onSelectApp={onCompareApp} />

      {/* Two-Column Showcase: Supplier Favorit & Baru Ditambahkan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supplier Favorit */}
        <section className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 fill-[#ECA9C4] text-[#7A284A]" />
              <h2 className="font-display text-lg font-semibold text-[#7A284A]">
                Supplier Favorit
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onQuickFilterFavorites ? onQuickFilterFavorites() : onNavigate('fh-list')
              }
              className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          </div>

          {favoriteFHs.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#755F6D]">
              Belum ada supplier favorit. Klik ikon hati pada kartu supplier untuk menyimpannya di sini.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE1E7]">
              {favoriteFHs.map((fh) => (
                <button
                  key={fh.id}
                  type="button"
                  onClick={() => onSelectFH(fh.id)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 text-left flex items-center justify-between gap-3 hover:bg-[#FFFBF7] transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="font-semibold text-sm text-[#352630] group-hover:text-[#7A284A] transition-colors truncate">
                      {fh.name}
                    </div>
                    <div className="text-xs text-[#755F6D] truncate">
                      Admin {fh.adminName} · {fh.contactPlatform} ·{' '}
                      <span className="tabular-nums">
                        {offerCountByFh.get(fh.id) || 0} penawaran
                      </span>
                    </div>
                    {fh.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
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
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-semibold ${
                        fh.status === 'Aktif' ? 'text-[#1C5480]' : 'text-[#7A284A]'
                      }`}
                    >
                      {fh.status}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#755F6D] group-hover:text-[#7A284A]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Baru Ditambahkan */}
        <section className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#7A284A]">
              Baru Ditambahkan
            </h2>
            <button
              type="button"
              onClick={onAddFH}
              className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
            >
              + Tambah Supplier
            </button>
          </div>

          {recentFHs.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#755F6D]">
              Belum ada data supplier tersimpan.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE1E7]">
              {recentFHs.map((fh) => (
                <button
                  key={fh.id}
                  type="button"
                  onClick={() => onSelectFH(fh.id)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 text-left flex items-center justify-between gap-3 hover:bg-[#FFFBF7] transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-[#352630] group-hover:text-[#7A284A] transition-colors truncate">
                        {fh.name}
                      </span>
                      {fh.isFavorite && (
                        <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A] shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-[#755F6D] truncate">
                      Admin {fh.adminName} · {fh.contactPlatform} ·{' '}
                      <span className="tabular-nums">
                        {offerCountByFh.get(fh.id) || 0} penawaran
                      </span>
                    </div>
                    {fh.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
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
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-semibold ${
                        fh.status === 'Aktif' ? 'text-[#1C5480]' : 'text-[#7A284A]'
                      }`}
                    >
                      {fh.status}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#755F6D] group-hover:text-[#7A284A]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Backup & Restore JSON */}
      <section
        aria-label="Cadangan data JSON"
        className="p-5 sm:p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#7A284A]">
              Backup &amp; Restore Data (JSON)
            </h2>
            <p className="text-xs sm:text-sm text-[#755F6D]">
              Ekspor seluruh data supplier, tag, catatan, QRIS, dan harga modal ke JSON, atau pulihkan dengan layar konfirmasi aman.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#7A284A] hover:text-[#7A284A] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFilePick}
              className="sr-only"
            />
          </div>
        </div>

        {backupNotice && (
          <div
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
              backupNotice.type === 'success'
                ? 'bg-[#DCEEFF] text-[#1C5480]'
                : 'bg-[#F8DDE8] text-[#7A284A]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {backupNotice.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {backupNotice.text}
            </span>
            <button
              type="button"
              onClick={() => setBackupNotice(null)}
              aria-label="Tutup notifikasi"
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {pendingImport && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF1BD]/65 border border-[#F0D98B] space-y-3.5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#845900] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#352630]">
                  Konfirmasi Restore File &ldquo;{pendingImport.fileName}&rdquo;
                </p>
                <p className="text-xs text-[#845900] tabular-nums">
                  File backup berisi <strong>{pendingImport.data.fhs.length} supplier</strong> dan{' '}
                  <strong>{pendingImport.data.offers.length} penawaran</strong> (saat ini tersimpan{' '}
                  {fhs.length} supplier &amp; {offers.length} penawaran).
                </p>
                <p className="text-xs text-[#7A284A] font-medium">
                  Perhatian: Memilih &ldquo;Ganti Semua Data&rdquo; akan menimpa seluruh data saat ini secara permanen.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => confirmImport('replace')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer"
              >
                Ganti Semua Data
              </button>
              <button
                type="button"
                onClick={() => confirmImport('merge')}
                className="px-3.5 py-2 text-xs font-semibold text-[#352630] bg-white border border-[#EFE1E7] hover:border-[#7A284A] rounded-xl transition-colors cursor-pointer"
              >
                Gabungkan dengan Data Saat Ini
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3 py-2 text-xs font-medium text-[#755F6D] hover:text-[#352630] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
