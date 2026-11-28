import React, { useState } from 'react';
import { History, TrendingDown, TrendingUp, X } from 'lucide-react';
import { Offer } from '../types';
import { formatDateShort, formatRupiah } from '../utils/storage';

interface PriceTrendBadgeProps {
  offer: Offer;
}

export const PriceTrendBadge: React.FC<PriceTrendBadgeProps> = ({ offer }) => {
  const [open, setOpen] = useState(false);
  const history = offer.priceHistory;
  if (!history || history.length === 0) return null;

  const prev = history[0];
  const diff = offer.costPrice - prev.price;
  if (diff === 0 && history.length === 1) return null;

  const isUp = diff > 0;
  const isDown = diff < 0;

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title={
          isUp
            ? `Naik ${formatRupiah(diff)} dari ${formatRupiah(prev.price)} (klik untuk riwayat)`
            : isDown
            ? `Turun ${formatRupiah(Math.abs(diff))} dari ${formatRupiah(prev.price)} (klik untuk riwayat)`
            : 'Lihat riwayat perubahan harga'
        }
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
          isUp
            ? 'bg-[#F8DDE8] text-[#7A284A] border-[#ECA9C4] hover:bg-[#ECA9C4]/50'
            : isDown
            ? 'bg-[#DCEEFF] text-[#1C5480] border-[#B6D9FA] hover:bg-[#B6D9FA]/60'
            : 'bg-[#FFFBF7] text-[#755F6D] border-[#EFE1E7]'
        }`}
      >
        {isUp ? (
          <TrendingUp className="w-2.5 h-2.5 shrink-0" />
        ) : isDown ? (
          <TrendingDown className="w-2.5 h-2.5 shrink-0" />
        ) : (
          <History className="w-2.5 h-2.5 shrink-0" />
        )}
        <span>
          {isUp
            ? `+${formatRupiah(diff).replace('Rp\u00a0', 'Rp').replace('Rp ', 'Rp')}`
            : isDown
            ? `-${formatRupiah(Math.abs(diff)).replace('Rp\u00a0', 'Rp').replace('Rp ', 'Rp')}`
            : `${history.length}x`}
        </span>
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-full mt-1.5 z-30 w-56 p-3 rounded-xl bg-white border border-[#EFE1E7] shadow-[0_12px_28px_-8px_rgba(53,38,48,0.22)] text-left"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#EFE1E7]">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A284A]">
              <History className="w-3 h-3" />
              Riwayat Harga Modal
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup riwayat harga"
              className="p-0.5 text-[#755F6D] hover:text-[#352630] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between font-semibold text-[#352630]">
              <span>Sekarang</span>
              <span className="font-mono tabular-nums">{formatRupiah(offer.costPrice)}</span>
            </div>
            {history.slice(0, 5).map((entry, idx) => (
              <div
                key={`${entry.changedAt}-${idx}`}
                className="flex items-center justify-between text-[#755F6D]"
              >
                <span className="tabular-nums">{formatDateShort(entry.changedAt)}</span>
                <span className="font-mono tabular-nums line-through decoration-[#ECA9C4]">
                  {formatRupiah(entry.price)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
