import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BellRing, ChevronDown, ChevronUp } from 'lucide-react';
import { FH, Offer } from '../types';
import { formatRupiah } from '../utils/storage';

interface SmartPriceAlertProps {
  offers: Offer[];
  fhs: FH[];
  onSelectFH: (fhId: string) => void;
  onCompareApp: (appName: string) => void;
}

interface PriceAlertItem {
  appName: string;
  cheapestOffer: Offer;
  cheapestFH: FH;
  fhCount: number;
  offerCount: number;
  highestPrice: number;
  savings: number;
}

export const SmartPriceAlert: React.FC<SmartPriceAlertProps> = ({
  offers,
  fhs,
  onSelectFH,
  onCompareApp,
}) => {
  const [onlyActiveFH, setOnlyActiveFH] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  const alerts = useMemo<PriceAlertItem[]>(() => {
    const groups = new Map<string, { displayName: string; entries: { offer: Offer; fh: FH }[] }>();

    for (const offer of offers) {
      const fh = fhMap.get(offer.fhId);
      if (!fh) continue;
      if (onlyActiveFH && fh.status !== 'Aktif') continue;

      const key = offer.appName.trim().toLowerCase();
      if (!key) continue;

      let group = groups.get(key);
      if (!group) {
        group = { displayName: offer.appName.trim(), entries: [] };
        groups.set(key, group);
      }
      group.entries.push({ offer, fh });
    }

    const items: PriceAlertItem[] = [];
    groups.forEach((group) => {
      const sorted = [...group.entries].sort(
        (a, b) => a.offer.costPrice - b.offer.costPrice
      );
      const cheapest = sorted[0];
      const highestPrice = sorted[sorted.length - 1].offer.costPrice;
      const fhIds = new Set(sorted.map((item) => item.fh.id));
      const savings = highestPrice - cheapest.offer.costPrice;

      items.push({
        appName: group.displayName,
        cheapestOffer: cheapest.offer,
        cheapestFH: cheapest.fh,
        fhCount: fhIds.size,
        offerCount: sorted.length,
        highestPrice,
        savings,
      });
    });

    return items.sort((a, b) => {
      const multiDiff = Number(b.fhCount > 1) - Number(a.fhCount > 1);
      if (multiDiff !== 0) return multiDiff;
      if (b.savings !== a.savings) return b.savings - a.savings;
      return a.cheapestOffer.costPrice - b.cheapestOffer.costPrice;
    });
  }, [offers, fhMap, onlyActiveFH]);

  const visibleAlerts = showAll ? alerts : alerts.slice(0, 6);

  return (
    <section
      aria-label="Smart Price Alert"
      className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFF1BD] text-[#845900] flex items-center justify-center shrink-0 mt-0.5">
            <BellRing className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#7A284A]">
              Smart Price Alert
            </h2>
            <p className="text-xs text-[#755F6D] mt-0.5">
              Menyorot harga modal terendah yang tercatat untuk setiap aplikasi sebagai referensi cepat
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 bg-[#F8DDE8]/45 border border-[#EFE1E7] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setOnlyActiveFH(true)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              onlyActiveFH
                ? 'bg-white text-[#7A284A] shadow-xs'
                : 'text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            Supplier Aktif
          </button>
          <button
            type="button"
            onClick={() => setOnlyActiveFH(false)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              !onlyActiveFH
                ? 'bg-white text-[#7A284A] shadow-xs'
                : 'text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            Semua Supplier
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#755F6D]">
          Belum ada penawaran yang dapat dibandingkan.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleAlerts.map((item) => {
              const hasComparison = item.fhCount > 1 || item.offerCount > 1;
              return (
                <article
                  key={item.appName}
                  className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all duration-150 hover:-translate-y-0.5 ${
                    item.savings > 0
                      ? 'bg-[#FFF1BD]/45 border-[#F0D98B]'
                      : 'bg-[#FFFBF7] border-[#EFE1E7]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onCompareApp(item.appName)}
                        className="font-display text-base font-bold text-[#352630] hover:text-[#7A284A] hover:underline text-left cursor-pointer"
                      >
                        {item.appName}
                      </button>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900] shrink-0">
                        Harga Terendah
                      </span>
                    </div>

                    <div className="text-xs text-[#755F6D]">
                      <span>{item.cheapestOffer.accountType}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.cheapestOffer.duration}</span>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectFH(item.cheapestFH.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
                      >
                        {item.cheapestFH.name}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs text-[#755F6D]">
                        {' · Admin '}
                        {item.cheapestFH.adminName}
                        {!onlyActiveFH && ` · ${item.cheapestFH.status}`}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFE1E7] flex items-end justify-between gap-2">
                    <div>
                      <span className="block text-[11px] text-[#755F6D]">Modal terendah</span>
                      <span className="font-mono text-base font-bold text-[#352630] tabular-nums">
                        {formatRupiah(item.cheapestOffer.costPrice)}
                      </span>
                    </div>

                    <div className="text-right text-[11px] tabular-nums">
                      {item.savings > 0 ? (
                        <span className="font-semibold text-[#845900]">
                          Selisih {formatRupiah(item.savings)}
                        </span>
                      ) : (
                        <span className="text-[#755F6D]">
                          {hasComparison ? `Dari ${item.offerCount} varian` : '1 penawaran'}
                        </span>
                      )}
                      <span className="block text-[#755F6D]">
                        {item.fhCount} FH tersedia
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {alerts.length > 6 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer"
              >
                {showAll ? (
                  <>
                    Tampilkan Lebih Sedikit
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Lihat Semua ({alerts.length} Aplikasi)
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
