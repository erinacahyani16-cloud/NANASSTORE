import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Heart, X } from 'lucide-react';
import { FH, Offer, TagDefinition } from '../types';
import {
  buildDurationFilterOptions,
  durationSortRank,
  formatDateShort,
  formatDurationOptionLabel,
  formatRupiah,
  getTagBadgeProps,
  matchesDurationFilter,
  normalizeDurationKey,
} from '../utils/storage';

interface AppComparisonModalProps {
  appName: string | null;
  offers: Offer[];
  fhs: FH[];
  tagDefinitions?: TagDefinition[];
  onClose: () => void;
  onSelectFH: (fhId: string) => void;
}

export const AppComparisonModal: React.FC<AppComparisonModalProps> = ({
  appName,
  offers,
  fhs,
  tagDefinitions = [],
  onClose,
  onSelectFH,
}) => {
  const [durationFilter, setDurationFilter] = useState('Semua');

  useEffect(() => {
    setDurationFilter('Semua');
  }, [appName]);

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  const appOffers = useMemo(() => {
    if (!appName) return [];
    return offers.filter((o) => o.appName.toLowerCase() === appName.toLowerCase());
  }, [offers, appName]);

  const durationOptions = useMemo(() => buildDurationFilterOptions(appOffers), [appOffers]);

  const matchingOffers = useMemo(() => {
    return appOffers
      .filter((o) => matchesDurationFilter(o.duration, durationFilter))
      .sort((a, b) => {
        const durA = normalizeDurationKey(a.duration);
        const durB = normalizeDurationKey(b.duration);
        const rankDiff = durationSortRank(durA) - durationSortRank(durB);
        if (rankDiff !== 0) return rankDiff;
        const durCmp = durA.localeCompare(durB);
        if (durCmp !== 0) return durCmp;
        return a.costPrice - b.costPrice;
      });
  }, [appOffers, durationFilter]);

  const groupedByDuration = useMemo(() => {
    const groups = new Map<string, { durationKey: string; label: string; items: Offer[]; minPrice: number }>();
    for (const offer of matchingOffers) {
      const canonical = normalizeDurationKey(offer.duration) || offer.duration.trim() || 'Lainnya';
      const key = canonical.toLowerCase();
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(offer);
        existing.minPrice = Math.min(existing.minPrice, offer.costPrice);
      } else {
        groups.set(key, {
          durationKey: canonical,
          label: formatDurationOptionLabel(canonical),
          items: [offer],
          minPrice: offer.costPrice,
        });
      }
    }
    return Array.from(groups.values());
  }, [matchingOffers]);

  if (!appName) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-app-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-3xl border border-[#EFE1E7] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE1E7] flex flex-wrap items-center justify-between gap-3 bg-[#FFFBF7]">
          <div>
            <h2 id="compare-app-title" className="font-display text-xl font-bold text-[#7A284A]">
              Perbandingan Harga: {appName}
            </h2>
            <p className="text-xs text-[#755F6D] mt-0.5 tabular-nums">
              {matchingOffers.length} penawaran ditemukan · Dibandingkan per durasi yang sama
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-xl ${
                durationFilter !== 'Semua'
                  ? 'bg-[#F8DDE8]/70 border-[#ECA9C4] text-[#7A284A]'
                  : 'bg-white border-[#EFE1E7] text-[#352630]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#7A284A] shrink-0" />
              <span className="text-[#755F6D] font-medium">Duration:</span>
              <select
                aria-label="Filter durasi perbandingan"
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="Semua">Semua Durasi</option>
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
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup perbandingan"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          {matchingOffers.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#755F6D]">
              Belum ada penawaran untuk aplikasi dan durasi ini.
            </div>
          ) : (
            groupedByDuration.map((group) => (
              <div key={group.durationKey} className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-1 text-xs">
                  <span className="font-display text-sm font-bold text-[#7A284A]">
                    Durasi: {group.label}
                  </span>
                  <span className="text-[#755F6D] tabular-nums">
                    {group.items.length} penawaran · Terendah {formatRupiah(group.minPrice)}
                  </span>
                </div>
                <div className="divide-y divide-[#EFE1E7] border border-[#EFE1E7] rounded-2xl overflow-hidden">
                  {group.items.map((offer, idx) => {
                    const fh = fhMap.get(offer.fhId);
                    const isCheapest = offer.costPrice === group.minPrice;
                    return (
                      <div
                        key={offer.id}
                        className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                          isCheapest ? 'bg-[#FFF1BD]/35' : 'bg-white hover:bg-[#FFFBF7]'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono text-[#755F6D] tabular-nums">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (fh) {
                                  onClose();
                                  onSelectFH(fh.id);
                                }
                              }}
                              className="font-display text-base font-semibold text-[#7A284A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              {fh ? fh.name : 'FH Tidak Diketahui'}
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                            {fh?.isFavorite && (
                              <Heart className="w-3.5 h-3.5 fill-[#ECA9C4] text-[#7A284A]" />
                            )}
                            {fh && (
                              <span
                                className={`text-xs font-medium ${
                                  fh.status === 'Aktif' ? 'text-[#1C5480]' : 'text-[#7A284A]'
                                }`}
                              >
                                · {fh.status}
                              </span>
                            )}
                          </div>

                          {fh && fh.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {fh.tags.map((tag) => {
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

                          <div className="text-xs text-[#755F6D] flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span>Admin: {fh?.adminName || '-'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#352630] font-medium">{offer.accountType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{offer.duration}</span>
                            {offer.warranty && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{offer.warranty}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Update {formatDateShort(offer.updatedAt)}
                            </span>
                          </div>

                          {offer.notes && (
                            <p className="text-xs text-[#755F6D] italic pt-0.5">{offer.notes}</p>
                          )}
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-right">
                            <div className="font-mono text-base sm:text-lg font-semibold text-[#352630] tabular-nums">
                              {formatRupiah(offer.costPrice)}
                            </div>
                            {isCheapest && (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                                Terendah ({group.durationKey})
                              </span>
                            )}
                          </div>
                          {fh && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectFH(fh.id);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Detail FH
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
