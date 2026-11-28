import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Edit2, Heart, Plus, Search, Trash2, X } from 'lucide-react';
import { APP_CATALOG } from '../data/appCatalog';
import { AppCatalogItem, AppCategory, FH, Offer } from '../types';
import { calculateMarkupPercent, formatDateShort, formatRupiah } from '../utils/storage';

interface AppsDatabaseViewProps {
  offers: Offer[];
  fhs: FH[];
  globalQuery?: string;
  onSelectFH: (fhId: string) => void;
  onAddOfferForApp: (appName: string) => void;
  onEditOffer: (offer: Offer) => void;
  onDeleteOffer: (offer: Offer) => void;
}

const CATEGORY_TABS: { id: 'Semua' | AppCategory; label: string }[] = [
  { id: 'Semua', label: 'Semua' },
  { id: 'Streaming App', label: 'Streaming' },
  { id: 'Music App', label: 'Music' },
  { id: 'Editing App', label: 'Editing' },
  { id: 'Edu App', label: 'Edu' },
  { id: 'Ceki & Lain-lain', label: 'Ceki & Lain-lain' },
];

interface CombinedAppEntry {
  name: string;
  category: AppCategory;
  plans: AppCatalogItem['plans'];
  notes?: string;
  offers: Offer[];
  fhCount: number;
  minCostPrice: number | null;
}

export const AppsDatabaseView: React.FC<AppsDatabaseViewProps> = ({
  offers,
  fhs,
  globalQuery = '',
  onSelectFH,
  onAddOfferForApp,
  onEditOffer,
  onDeleteOffer,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'Semua' | AppCategory>('Semua');
  const [selectedAppName, setSelectedAppName] = useState<string>(APP_CATALOG[0]?.name || 'Netflix');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  // Combine catalog apps with any custom apps added via offers
  const allApps = useMemo<CombinedAppEntry[]>(() => {
    const offersByAppKey = new Map<string, Offer[]>();
    for (const offer of offers) {
      const key = offer.appName.trim().toLowerCase();
      if (!key) continue;
      const list = offersByAppKey.get(key) || [];
      list.push(offer);
      offersByAppKey.set(key, list);
    }

    const result: CombinedAppEntry[] = [];
    const seenKeys = new Set<string>();

    for (const item of APP_CATALOG) {
      const key = item.name.toLowerCase();
      seenKeys.add(key);
      const appOffers = (offersByAppKey.get(key) || []).sort(
        (a, b) => a.costPrice - b.costPrice
      );
      const fhIds = new Set(appOffers.map((o) => o.fhId).filter((id) => fhMap.has(id)));
      result.push({
        name: item.name,
        category: item.category,
        plans: item.plans,
        notes: item.notes,
        offers: appOffers,
        fhCount: fhIds.size,
        minCostPrice: appOffers.length > 0 ? appOffers[0].costPrice : null,
      });
    }

    // Add any custom apps created in offers that are not in APP_CATALOG
    offersByAppKey.forEach((appOffers, key) => {
      if (seenKeys.has(key)) return;
      const sorted = [...appOffers].sort((a, b) => a.costPrice - b.costPrice);
      const fhIds = new Set(sorted.map((o) => o.fhId).filter((id) => fhMap.has(id)));
      result.push({
        name: sorted[0].appName.trim(),
        category: 'Ceki & Lain-lain',
        plans: [],
        offers: sorted,
        fhCount: fhIds.size,
        minCostPrice: sorted[0].costPrice,
      });
    });

    return result;
  }, [offers, fhMap]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gq = globalQuery.trim().toLowerCase();

    const matchesTerm = (app: CombinedAppEntry, term: string) => {
      if (
        app.name.toLowerCase().includes(term) ||
        app.category.toLowerCase().includes(term) ||
        (app.notes && app.notes.toLowerCase().includes(term))
      ) {
        return true;
      }
      return app.offers.some((o) => {
        const fh = fhMap.get(o.fhId);
        return (
          (o.notes && o.notes.toLowerCase().includes(term)) ||
          Boolean(
            fh &&
              (fh.name.toLowerCase().includes(term) ||
                fh.notes.toLowerCase().includes(term))
          )
        );
      });
    };

    return allApps.filter((app) => {
      if (activeCategory !== 'Semua' && app.category !== activeCategory) return false;
      if (gq && !matchesTerm(app, gq)) return false;
      if (q && !matchesTerm(app, q)) return false;
      return true;
    });
  }, [allApps, activeCategory, search, globalQuery, fhMap]);

  const selectedApp = useMemo(() => {
    return (
      filteredApps.find((a) => a.name.toLowerCase() === selectedAppName.toLowerCase()) ||
      filteredApps[0] ||
      null
    );
  }, [filteredApps, selectedAppName]);

  const handleSelectApp = (appName: string) => {
    setSelectedAppName(appName);
    setMobileShowDetail(true);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight">
            Database Aplikasi
          </h1>
          <p className="text-sm text-[#755F6D] mt-0.5 tabular-nums">
            {allApps.length} aplikasi tersimpan · Pilih aplikasi untuk melihat harga modal supplier &amp; daftar paket
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddOfferForApp(selectedApp?.name || '')}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Harga Supplier
        </button>
      </div>

      {/* Simple Search + Category Tabs */}
      <div className="p-4 rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama aplikasi (mis. Netflix, Canva, Spotify, ChatGPT)..."
            className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#7A284A] text-white'
                    : 'bg-[#FFFBF7] border border-[#EFE1E7] text-[#755F6D] hover:text-[#352630] hover:bg-[#F8DDE8]/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Master-Detail Split: Simple List + Clear Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List (Apps) */}
        <section
          aria-label="Daftar aplikasi"
          className={`lg:col-span-4 bg-white rounded-2xl border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] overflow-hidden ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="px-4 py-3 border-b border-[#EFE1E7] bg-[#FFFBF7] flex items-center justify-between text-xs font-semibold text-[#755F6D]">
            <span>Pilih Aplikasi</span>
            <span className="tabular-nums">{filteredApps.length}</span>
          </div>

          {filteredApps.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#755F6D]">
              Aplikasi tidak ditemukan.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE1E7] max-h-[65vh] overflow-y-auto">
              {filteredApps.map((app) => {
                const isSelected = selectedApp?.name.toLowerCase() === app.name.toLowerCase();
                return (
                  <button
                    key={app.name}
                    type="button"
                    onClick={() => handleSelectApp(app.name)}
                    className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F8DDE8]/70'
                        : 'bg-white hover:bg-[#FFFBF7]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-[#7A284A]' : 'text-[#352630]'
                        }`}
                      >
                        {app.name}
                      </div>
                      <div className="text-xs text-[#755F6D] truncate mt-0.5">
                        {app.category}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {app.minCostPrice !== null ? (
                        <>
                          <div className="font-mono text-xs font-semibold text-[#352630] tabular-nums">
                            {formatRupiah(app.minCostPrice)}
                          </div>
                          <div className="text-[11px] text-[#1C5480] tabular-nums">
                            {app.fhCount} FH
                          </div>
                        </>
                      ) : (
                        <span className="text-[11px] text-[#B39CA9]">Belum ada FH</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Detail Panel */}
        <section
          aria-label="Detail aplikasi"
          className={`lg:col-span-8 space-y-5 ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {selectedApp ? (
            <>
              {/* Mobile Back Button */}
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Semua Aplikasi
              </button>

              {/* App Header Card */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE1E7]">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#7A284A]">
                      {selectedApp.name}
                    </h2>
                    <p className="text-xs text-[#755F6D] mt-0.5 tabular-nums">
                      {selectedApp.category} · {selectedApp.fhCount} FH supplier · {selectedApp.offers.length} penawaran modal
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddOfferForApp(selectedApp.name)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Harga FH
                  </button>
                </div>

                {/* Section 1: Supplier FH Comparison */}
                <div className="space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#352630]">
                    Perbandingan Harga Modal Supplier
                  </h3>

                  {selectedApp.offers.length === 0 ? (
                    <div className="p-5 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-sm text-[#755F6D]">
                        Belum ada data harga modal supplier untuk {selectedApp.name}.
                      </p>
                      <button
                        type="button"
                        onClick={() => onAddOfferForApp(selectedApp.name)}
                        className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer text-left shrink-0"
                      >
                        + Catat harga supplier sekarang
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EFE1E7] border border-[#EFE1E7] rounded-xl overflow-hidden">
                      {selectedApp.offers.map((offer, idx) => {
                        const fh = fhMap.get(offer.fhId);
                        const isCheapest = idx === 0;
                        return (
                          <div
                            key={offer.id}
                            className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isCheapest ? 'bg-[#FFF1BD]/35' : 'bg-white'
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {fh ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectFH(fh.id)}
                                    className="font-semibold text-sm text-[#7A284A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    {fh.name}
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="font-semibold text-sm text-[#352630]">
                                    Supplier Tidak Diketahui
                                  </span>
                                )}
                                {fh?.isFavorite && (
                                  <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A]" />
                                )}
                                {isCheapest && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                                    Harga Terendah
                                  </span>
                                )}
                              </div>

                              <div className="text-xs text-[#755F6D] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-medium text-[#352630]">
                                  {offer.accountType}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{offer.duration}</span>
                                <span aria-hidden="true">·</span>
                                <span>Admin {fh?.adminName || '-'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  Update {formatDateShort(offer.updatedAt)}
                                </span>
                                {offer.warranty && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{offer.warranty}</span>
                                  </>
                                )}
                              </div>

                              {offer.notes && (
                                <p className="text-xs text-[#755F6D] italic">{offer.notes}</p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="sm:text-right">
                                <div className="font-mono text-sm sm:text-base font-bold text-[#352630] tabular-nums">
                                  {formatRupiah(offer.costPrice)}
                                </div>
                                {typeof offer.sellingPrice === 'number' && (
                                  <div className="font-mono text-[11px] font-semibold text-[#7A284A] tabular-nums">
                                    Jual: {formatRupiah(offer.sellingPrice)} (+
                                    {calculateMarkupPercent(offer.costPrice, offer.sellingPrice)}%)
                                  </div>
                                )}
                              </div>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEditOffer(offer)}
                                  aria-label={`Edit ${offer.appName}`}
                                  className="p-1.5 text-[#755F6D] hover:text-[#352630] hover:bg-[#F8DDE8]/60 rounded-lg cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteOffer(offer)}
                                  aria-label={`Hapus ${offer.appName}`}
                                  className="p-1.5 text-[#755F6D] hover:text-[#7A284A] hover:bg-[#F8DDE8] rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Section 2: Store Pricelist & Variants Reference */}
                {selectedApp.plans.length > 0 && (
                  <div className="pt-5 border-t border-[#EFE1E7] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-[#352630]">
                        Daftar Varian &amp; Pricelist Store
                      </h3>
                      <span className="text-xs text-[#755F6D]">Referensi paket jual</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedApp.plans.map((plan) => (
                        <div
                          key={plan.planName}
                          className="p-4 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] space-y-2.5"
                        >
                          <div className="text-xs font-bold text-[#7A284A]">
                            {plan.planName}
                          </div>
                          <ul className="space-y-1.5 text-sm">
                            {plan.items.map((item) => (
                              <li
                                key={`${plan.planName}-${item.duration}`}
                                className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                              >
                                <span className="text-[#352630]">{item.duration}</span>
                                <span className="font-mono font-semibold text-[#352630] tabular-nums">
                                  {item.priceLabel}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    {selectedApp.notes && (
                      <div className="p-3.5 rounded-xl bg-[#DCEEFF]/60 border border-[#B9DCFA] text-xs text-[#1C5480] leading-relaxed">
                        <strong className="font-semibold">Catatan:</strong> {selectedApp.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-10 text-center rounded-2xl bg-white border border-[#EFE1E7] text-sm text-[#755F6D]">
              Pilih aplikasi di sebelah kiri untuk melihat detailnya.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
