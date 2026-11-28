import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Copy, History, Sparkles, X } from 'lucide-react';
import { FH, Offer } from '../types';
import {
  calculateMarkupPercent,
  calculateSuggestedSellingPrice,
  formatDateShort,
  formatRupiah,
  MarginConfig,
} from '../utils/storage';

export type OfferFormSavePayload = Omit<
  Offer,
  'id' | 'createdAt' | 'updatedAt' | 'sellingPrice' | 'markupPercent'
> & {
  sellingPrice?: number | null;
  markupPercent?: number | null;
  autoCalculateSellingPrice?: boolean;
};

interface OfferFormModalProps {
  isOpen: boolean;
  editingOffer: Offer | null;
  duplicatingOffer?: Offer | null;
  defaultFhId?: string;
  defaultAppName?: string;
  fhs: FH[];
  existingAppNames: string[];
  onClose: () => void;
  onSave: (data: OfferFormSavePayload) => void;
  onRequestAddFH: () => void;
}

const ACCOUNT_TYPE_SUGGESTIONS = [
  'Sharing 1P1U',
  'Sharing 1P2U',
  'Private',
  'Famplan',
  'Famplan Invite',
  'Indplan',
  'Invite Team',
  'Head / Admin',
];

const DURATION_SUGGESTIONS = [
  '7 Hari',
  '14 Hari',
  '1 Bulan',
  '2 Bulan',
  '3 Bulan',
  '6 Bulan',
  '1 Tahun',
  'Lifetime',
];

const MARKUP_PERCENT_PRESETS = [10, 15, 20, 25, 30, 50];

export const OfferFormModal: React.FC<OfferFormModalProps> = ({
  isOpen,
  editingOffer,
  duplicatingOffer = null,
  defaultFhId,
  defaultAppName,
  fhs,
  existingAppNames,
  onClose,
  onSave,
  onRequestAddFH,
}) => {
  const [appName, setAppName] = useState('');
  const [fhId, setFhId] = useState('');
  const [accountType, setAccountType] = useState('');
  const [duration, setDuration] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [markupPercent, setMarkupPercent] = useState('25');
  const [autoCalculate, setAutoCalculate] = useState(true);
  const [rounding, setRounding] = useState<MarginConfig['rounding']>('500');
  const [devicePlatform, setDevicePlatform] = useState('');
  const [warranty, setWarranty] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const source = editingOffer || duplicatingOffer;
    if (source) {
      setAppName(source.appName);
      setFhId(source.fhId);
      setAccountType(source.accountType);
      setDuration(source.duration);
      setCostPrice(String(source.costPrice));

      const hasSavedSelling = typeof source.sellingPrice === 'number' && source.sellingPrice > 0;
      const shouldAuto = Boolean(source.autoCalculateSellingPrice);
      const initialMarkup =
        typeof source.markupPercent === 'number'
          ? source.markupPercent
          : hasSavedSelling && source.costPrice > 0
          ? calculateMarkupPercent(source.costPrice, source.sellingPrice!)
          : 25;

      setMarkupPercent(String(initialMarkup));
      setAutoCalculate(shouldAuto);
      setRounding('none');
      if (hasSavedSelling) {
        setSellingPrice(String(source.sellingPrice));
      } else if (shouldAuto && source.costPrice > 0) {
        setSellingPrice(
          String(calculateSuggestedSellingPrice(source.costPrice, initialMarkup, 'none'))
        );
      } else {
        setSellingPrice('');
      }

      setDevicePlatform(source.devicePlatform || '');
      setWarranty(source.warranty || '');
      setNotes(source.notes || '');
    } else {
      setAppName(defaultAppName || '');
      setFhId(defaultFhId || fhs[0]?.id || '');
      setAccountType('');
      setDuration('1 Bulan');
      setCostPrice('');
      setSellingPrice('');
      setMarkupPercent('25');
      setAutoCalculate(true);
      setRounding('500');
      setDevicePlatform('');
      setWarranty('');
      setNotes('');
    }
    setError('');
  }, [isOpen, editingOffer, duplicatingOffer, defaultFhId, defaultAppName, fhs]);

  const parsedCostPrice = useMemo(() => {
    const n = Number(costPrice.replace(/[^0-9]/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [costPrice]);

  const parsedMarkupPercent = useMemo(() => {
    const n = Number(markupPercent);
    return Number.isFinite(n) && n >= 0 ? Math.min(1000, n) : 0;
  }, [markupPercent]);

  const suggestedSellingPrice = useMemo(() => {
    if (parsedCostPrice <= 0) return 0;
    return calculateSuggestedSellingPrice(parsedCostPrice, parsedMarkupPercent, rounding);
  }, [parsedCostPrice, parsedMarkupPercent, rounding]);

  // Keep Harga Jual synced automatically when autoCalculate is ON
  useEffect(() => {
    if (!isOpen || !autoCalculate) return;
    if (parsedCostPrice > 0) {
      setSellingPrice(String(suggestedSellingPrice));
    } else {
      setSellingPrice('');
    }
  }, [isOpen, autoCalculate, parsedCostPrice, suggestedSellingPrice]);

  const parsedSellingPrice = useMemo(() => {
    const n = Number(sellingPrice.replace(/[^0-9]/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [sellingPrice]);

  const liveProfit = parsedSellingPrice > 0 && parsedCostPrice > 0 ? parsedSellingPrice - parsedCostPrice : 0;
  const liveMarginPct =
    parsedSellingPrice > 0 && parsedCostPrice > 0
      ? calculateMarkupPercent(parsedCostPrice, parsedSellingPrice)
      : 0;

  const selectedFH = useMemo(
    () => fhs.find((fh) => fh.id === fhId) || null,
    [fhs, fhId]
  );

  if (!isOpen) return null;

  const handleManualSellingPriceChange = (val: string) => {
    setSellingPrice(val);
    if (autoCalculate) {
      setAutoCalculate(false);
    }
    const cleanSell = Number(val.replace(/[^0-9]/g, ''));
    if (parsedCostPrice > 0 && Number.isFinite(cleanSell) && cleanSell > 0) {
      setMarkupPercent(String(calculateMarkupPercent(parsedCostPrice, cleanSell)));
    }
  };

  const handleApplyMarkupPreset = (pct: number) => {
    setMarkupPercent(String(pct));
    if (parsedCostPrice > 0) {
      const nextSell = calculateSuggestedSellingPrice(parsedCostPrice, pct, rounding);
      setSellingPrice(String(nextSell));
    }
  };

  const handleToggleAutoCalculate = () => {
    setAutoCalculate((prev) => {
      const next = !prev;
      if (next && parsedCostPrice > 0) {
        const nextSell = calculateSuggestedSellingPrice(
          parsedCostPrice,
          parsedMarkupPercent,
          rounding
        );
        setSellingPrice(String(nextSell));
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fhId) {
      setError('Silakan pilih supplier (FH) terlebih dahulu.');
      return;
    }
    if (!appName.trim()) {
      setError('Nama aplikasi wajib diisi.');
      return;
    }
    if (!accountType.trim()) {
      setError('Jenis akun wajib diisi.');
      return;
    }
    if (!duration.trim()) {
      setError('Durasi wajib diisi.');
      return;
    }
    if (!parsedCostPrice || parsedCostPrice <= 0) {
      setError('Harga modal harus berupa angka lebih dari 0.');
      return;
    }

    const hasSellingInput = sellingPrice.trim() !== '';
    if (hasSellingInput && parsedSellingPrice <= 0) {
      setError('Harga jual harus berupa angka lebih dari 0 atau kosongkan jika belum diisi.');
      return;
    }

    const finalSellingPrice = hasSellingInput ? parsedSellingPrice : null;
    const finalMarkupPercent =
      hasSellingInput && parsedSellingPrice > 0
        ? autoCalculate
          ? parsedMarkupPercent
          : calculateMarkupPercent(parsedCostPrice, parsedSellingPrice)
        : autoCalculate
        ? parsedMarkupPercent
        : null;

    onSave({
      fhId,
      appName: appName.trim(),
      accountType: accountType.trim(),
      duration: duration.trim(),
      costPrice: parsedCostPrice,
      sellingPrice: editingOffer ? finalSellingPrice : finalSellingPrice ?? undefined,
      markupPercent: editingOffer ? finalMarkupPercent : finalMarkupPercent ?? undefined,
      autoCalculateSellingPrice: autoCalculate,
      devicePlatform: devicePlatform.trim() || undefined,
      warranty: warranty.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-3xl border border-[#EFE1E7] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE1E7] flex items-center justify-between bg-[#FFFBF7]">
          <h2 id="offer-modal-title" className="font-display text-lg font-bold text-[#7A284A]">
            {editingOffer
              ? 'Edit Penawaran'
              : duplicatingOffer
              ? 'Duplikat Penawaran'
              : 'Tambah Penawaran Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {fhs.length === 0 ? (
          <div className="p-6 text-center space-y-4">
            <p className="text-sm text-[#755F6D]">
              Belum ada data supplier tersimpan. Tambahkan data supplier terlebih dahulu sebelum menambah penawaran aplikasi.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestAddFH();
              }}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl cursor-pointer"
            >
              Tambah Supplier Sekarang
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
            {error && (
              <div className="px-4 py-3 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-sm font-medium">
                {error}
              </div>
            )}

            {!editingOffer && duplicatingOffer && (
              <div className="px-4 py-2.5 rounded-xl bg-[#DCEEFF]/70 border border-[#B6D9FA] text-[#1C5480] text-xs font-medium flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Menyalin dari penawaran sebelumnya. Ubah durasi atau harga modal lalu simpan sebagai item baru.
                </span>
              </div>
            )}

            {editingOffer?.priceHistory && editingOffer.priceHistory.length > 0 && (
              <div className="p-3 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A284A]">
                  <History className="w-3.5 h-3.5" />
                  <span>Riwayat Harga Modal Sebelumnya</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editingOffer.priceHistory.slice(0, 5).map((entry, idx) => (
                    <span
                      key={`${entry.changedAt}-${idx}`}
                      className="px-2 py-0.5 text-[11px] rounded-lg bg-white border border-[#EFE1E7] text-[#755F6D] tabular-nums"
                    >
                      {formatDateShort(entry.changedAt)}:{' '}
                      <strong className="font-mono text-[#352630]">
                        {formatRupiah(entry.price)}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="offer-fh" className="block text-xs font-semibold text-[#352630]">
                Pilih Supplier (FH) <span className="text-[#7A284A]">*</span>
              </label>
              <select
                id="offer-fh"
                value={fhId}
                onChange={(e) => setFhId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              >
                {fhs.map((fh) => (
                  <option key={fh.id} value={fh.id}>
                    {fh.name} ({fh.status})
                  </option>
                ))}
              </select>
              {selectedFH && (
                <p className="text-xs text-[#755F6D] pt-0.5">
                  Admin: <span className="font-semibold text-[#352630]">{selectedFH.adminName}</span>
                  {selectedFH.adminUsername ? ` · ${selectedFH.adminUsername}` : ''}
                  {` · ${selectedFH.contactPlatform}`}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="offer-app" className="block text-xs font-semibold text-[#352630]">
                  Nama Aplikasi <span className="text-[#7A284A]">*</span>
                </label>
                <input
                  id="offer-app"
                  type="text"
                  list="existing-apps-list"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Contoh: Netflix, Spotify, Canva Pro"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
                <datalist id="existing-apps-list">
                  {existingAppNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="offer-type" className="block text-xs font-semibold text-[#352630]">
                  Jenis Akun <span className="text-[#7A284A]">*</span>
                </label>
                <input
                  id="offer-type"
                  type="text"
                  list="account-types-list"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  placeholder="Contoh: Sharing 1P1U, Private, Famplan"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
                <datalist id="account-types-list">
                  {ACCOUNT_TYPE_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="offer-duration" className="block text-xs font-semibold text-[#352630]">
                  Durasi <span className="text-[#7A284A]">*</span>
                </label>
                <input
                  id="offer-duration"
                  type="text"
                  list="duration-list"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Contoh: 1 Bulan, 1 Tahun"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
                <datalist id="duration-list">
                  {DURATION_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="offer-price" className="block text-xs font-semibold text-[#352630]">
                  Harga Modal (Rp) <span className="text-[#7A284A]">*</span>
                </label>
                <input
                  id="offer-price"
                  type="number"
                  min={0}
                  step={500}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="Contoh: 22000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
              </div>
            </div>

            {/* Margin Calculator & Harga Jual */}
            <div className="p-4 rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A284A]">
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span>Kalkulator Margin &amp; Harga Jual</span>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <span className="text-xs font-medium text-[#352630]">
                    Hitung otomatis
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoCalculate}
                    aria-label="Hitung otomatis saran harga jual dari harga modal"
                    onClick={handleToggleAutoCalculate}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      autoCalculate ? 'bg-[#7A284A]' : 'bg-[#DFC7D2]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        autoCalculate ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="offer-markup-percent"
                    className="block text-xs font-semibold text-[#352630]"
                  >
                    Markup Persentase (%)
                  </label>
                  <div className="flex items-center bg-white border border-[#EFE1E7] rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-[#7A284A]/25 focus-within:border-[#7A284A]">
                    <span className="text-xs font-semibold text-[#755F6D] mr-1.5">+</span>
                    <input
                      id="offer-markup-percent"
                      type="number"
                      min={0}
                      max={1000}
                      step={1}
                      value={markupPercent}
                      onChange={(e) => setMarkupPercent(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-sm font-mono font-semibold text-[#7A284A] tabular-nums focus:outline-none"
                    />
                    <span className="text-xs font-semibold text-[#755F6D] ml-1">%</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="offer-selling-price"
                      className="block text-xs font-semibold text-[#352630]"
                    >
                      Harga Jual (Rp)
                    </label>
                    {!autoCalculate && suggestedSellingPrice > 0 && parsedSellingPrice !== suggestedSellingPrice && (
                      <button
                        type="button"
                        onClick={() => setSellingPrice(String(suggestedSellingPrice))}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A284A] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        Pakai Saran ({formatRupiah(suggestedSellingPrice)})
                      </button>
                    )}
                  </div>
                  <input
                    id="offer-selling-price"
                    type="number"
                    min={0}
                    step={500}
                    value={sellingPrice}
                    onChange={(e) => handleManualSellingPriceChange(e.target.value)}
                    placeholder={
                      suggestedSellingPrice > 0
                        ? `Saran: ${suggestedSellingPrice}`
                        : 'Opsional (otomatis jika diaktifkan)'
                    }
                    className={`w-full px-3.5 py-2 text-sm font-mono font-semibold tabular-nums rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A] ${
                      autoCalculate
                        ? 'bg-[#F8DDE8]/30 border-[#ECA9C4] text-[#7A284A]'
                        : 'bg-white border-[#EFE1E7] text-[#352630]'
                    }`}
                  />
                </div>
              </div>

              {/* Quick % Markup Presets + Rounding */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {MARKUP_PERCENT_PRESETS.map((pct) => {
                    const isActive = Math.abs(parsedMarkupPercent - pct) < 0.01;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleApplyMarkupPreset(pct)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-[#7A284A] text-white border-[#7A284A]'
                            : 'bg-white text-[#755F6D] border-[#EFE1E7] hover:border-[#ECA9C4] hover:text-[#7A284A]'
                        }`}
                      >
                        +{pct}%
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1 text-[11px] text-[#755F6D]">
                  <span>Bulatkan:</span>
                  <select
                    aria-label="Pembulatan saran harga jual"
                    value={rounding}
                    onChange={(e) => setRounding(e.target.value as MarginConfig['rounding'])}
                    className="px-2 py-1 text-[11px] font-semibold bg-white border border-[#EFE1E7] rounded-lg text-[#352630] focus:outline-none cursor-pointer"
                  >
                    <option value="none">Tepat</option>
                    <option value="500">Rp 500</option>
                    <option value="1000">Rp 1.000</option>
                  </select>
                </div>
              </div>

              {/* Live Profit & Margin Summary */}
              {parsedCostPrice > 0 && (
                <div className="pt-2.5 border-t border-[#EFE1E7] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[#755F6D] tabular-nums">
                    Saran ({parsedMarkupPercent}%):{' '}
                    <span className="font-mono font-semibold text-[#352630]">
                      {formatRupiah(suggestedSellingPrice)}
                    </span>
                  </div>
                  {parsedSellingPrice > 0 ? (
                    <div
                      className={`font-mono font-semibold tabular-nums ${
                        liveProfit < 0 ? 'text-[#B91C1C]' : 'text-[#1C5480]'
                      }`}
                    >
                      Profit: {liveProfit >= 0 ? '+' : ''}
                      {formatRupiah(liveProfit)} ({liveMarginPct >= 0 ? '+' : ''}
                      {liveMarginPct}%)
                    </div>
                  ) : (
                    <div className="text-[#755F6D]">Harga jual belum diisi</div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="offer-device" className="block text-xs font-semibold text-[#352630]">
                  Device / Platform (Opsional)
                </label>
                <input
                  id="offer-device"
                  type="text"
                  value={devicePlatform}
                  onChange={(e) => setDevicePlatform(e.target.value)}
                  placeholder="Contoh: All Device, iOS/Android"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="offer-warranty" className="block text-xs font-semibold text-[#352630]">
                  Garansi (Opsional)
                </label>
                <input
                  id="offer-warranty"
                  type="text"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  placeholder="Contoh: Full Garansi, 25 Hari"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="offer-notes" className="block text-xs font-semibold text-[#352630]">
                Catatan Penawaran (Opsional)
              </label>
              <textarea
                id="offer-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Syarat akun, rules login, info stok, dll."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A] resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFE1E7]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#755F6D] hover:text-[#352630] hover:bg-[#F8DDE8]/50 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                {editingOffer ? 'Simpan Perubahan' : 'Simpan Penawaran'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
