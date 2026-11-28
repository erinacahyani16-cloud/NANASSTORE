import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Calculator } from 'lucide-react';
import { BulkCreateOfferPayload } from '../lib/api';
import { FH } from '../types';
import {
  calculateSuggestedSellingPrice,
  formatRupiah,
  generateId,
  MarginConfig,
  ParsedPricelistDraft,
  parsePricelistTextOrCsv,
} from '../utils/storage';

interface PricelistImportModalProps {
  isOpen: boolean;
  fhs: FH[];
  defaultFhId?: string;
  existingAppNames: string[];
  onClose: () => void;
  onConfirmImport: (fhId: string, items: BulkCreateOfferPayload[]) => Promise<boolean>;
}

const SAMPLE_PRICELIST = `NETFLIX
1p1u
1 bulan : 29k
2 bulan : 57k
1p2u
1 bulan : 17k

YOUTUBE PREMIUM
famplan
1 bulan : 5k
3 bulan : 15k

CANVA PRO
designer
1 bulan : 2rb
1 tahun : 8rb`;

export const PricelistImportModal: React.FC<PricelistImportModalProps> = ({
  isOpen,
  fhs,
  defaultFhId,
  existingAppNames,
  onClose,
  onConfirmImport,
}) => {
  const [targetFhId, setTargetFhId] = useState('');
  const [rawText, setRawText] = useState('');
  const [drafts, setDrafts] = useState<ParsedPricelistDraft[]>([]);
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [autoCalcSelling, setAutoCalcSelling] = useState(false);
  const [importMarkupPct, setImportMarkupPct] = useState('25');
  const [importRounding, setImportRounding] = useState<MarginConfig['rounding']>('1000');
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTargetFhId(defaultFhId || fhs[0]?.id || '');
    setRawText('');
    setDrafts([]);
    setStep('input');
    setError('');
    setSubmitting(false);
    setAutoCalcSelling(false);
    setImportMarkupPct('25');
    setImportRounding('1000');
  }, [isOpen, defaultFhId, fhs]);

  const parsedMarkupPct = useMemo(() => {
    const num = Number(importMarkupPct);
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.min(1000, Math.round(num * 10) / 10);
  }, [importMarkupPct]);

  const selectedCount = useMemo(
    () => drafts.filter((d) => d.selected && d.appName.trim() && d.costPrice > 0).length,
    [drafts]
  );

  if (!isOpen) return null;

  const handleParse = () => {
    setError('');
    const parsed = parsePricelistTextOrCsv(rawText, existingAppNames);
    if (parsed.length === 0) {
      setError(
        'Format pricelist belum terbaca. Pastikan tiap baris punya harga (contoh: "1 bulan : 17k" atau format CSV).'
      );
      return;
    }
    setDrafts(parsed);
    setStep('preview');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setRawText(text);
      const parsed = parsePricelistTextOrCsv(text, existingAppNames);
      if (parsed.length > 0) {
        setDrafts(parsed);
        setStep('preview');
        setError('');
      } else {
        setError('File berhasil dimuat, silakan rapikan teks lalu klik "Deteksi & Preview".');
      }
    } catch {
      setError('Gagal membaca file teks/CSV.');
    }
  };

  const updateDraft = (
    tempId: string,
    patch: Partial<ParsedPricelistDraft>
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
    );
  };

  const removeDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const addEmptyDraft = () => {
    setDrafts((prev) => [
      ...prev,
      {
        tempId: generateId('imp'),
        selected: true,
        appName: existingAppNames[0] || '',
        accountType: 'Sharing',
        duration: '1 Bulan',
        costPrice: 10000,
        devicePlatform: '',
        warranty: '',
        notes: '',
      },
    ]);
  };

  const handleSaveAll = async () => {
    if (!targetFhId) {
      setError('Pilih supplier (FH) tujuan terlebih dahulu.');
      return;
    }
    const validItems = drafts
      .filter(
        (d) =>
          d.selected &&
          d.appName.trim() &&
          d.accountType.trim() &&
          d.duration.trim() &&
          d.costPrice > 0
      )
      .map((d) => {
        const roundedCost = Math.round(d.costPrice);
        const suggestedSelling = autoCalcSelling
          ? calculateSuggestedSellingPrice(roundedCost, parsedMarkupPct, importRounding)
          : undefined;
        return {
          appName: d.appName.trim(),
          accountType: d.accountType.trim(),
          duration: d.duration.trim(),
          costPrice: roundedCost,
          sellingPrice: suggestedSelling,
          markupPercent: autoCalcSelling ? parsedMarkupPct : undefined,
          autoCalculateSellingPrice: autoCalcSelling,
          devicePlatform: d.devicePlatform.trim() || undefined,
          warranty: d.warranty.trim() || undefined,
          notes: d.notes.trim() || undefined,
        };
      });

    if (validItems.length === 0) {
      setError('Pilih minimal satu baris penawaran yang valid untuk disimpan.');
      return;
    }
    if (validItems.length > 500) {
      setError('Maksimal 500 penawaran per impor massal.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const ok = await onConfirmImport(targetFhId, validItems);
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pricelist-import-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-3xl border border-[#EFE1E7] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EFE1E7] flex items-center justify-between bg-[#FFFBF7]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7A284A]">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Impor Massal Pricelist</span>
            </div>
            <h2
              id="pricelist-import-title"
              className="font-display text-lg font-bold text-[#7A284A]"
            >
              Tempel Teks WA / Upload CSV Pricelist
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal impor"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-4 flex-1">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-xs sm:text-sm font-medium">
              {error}
            </div>
          )}

          {/* Target Supplier Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="import-target-fh"
                className="block text-xs font-semibold text-[#352630]"
              >
                Supplier (FH) Tujuan <span className="text-[#7A284A]">*</span>
              </label>
              <select
                id="import-target-fh"
                value={targetFhId}
                onChange={(e) => setTargetFhId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
              >
                {fhs.map((fh) => (
                  <option key={fh.id} value={fh.id}>
                    {fh.name} ({fh.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center sm:justify-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                className="hidden"
                onChange={handleFileUpload}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-xl cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload .CSV / .TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_PRICELIST);
                  setStep('input');
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8]/70 hover:bg-[#F8DDE8] rounded-xl cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Isi Contoh
              </button>
            </div>
          </div>

          {step === 'input' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] text-xs text-[#755F6D] space-y-1">
                <p className="font-semibold text-[#352630]">Format yang didukung:</p>
                <p>
                  • Teks WhatsApp / Padlet (contoh: judul <code className="text-[#7A284A]">NETFLIX</code>, sub-paket <code className="text-[#7A284A]">1p1u</code>, lalu <code className="text-[#7A284A]">1 bulan : 29k</code> atau <code className="text-[#7A284A]">7 hari = 7.000</code>)
                </p>
                <p>
                  • Tabel CSV / dipisah koma atau garis <code className="text-[#7A284A]">|</code>: <code className="text-[#7A284A]">Aplikasi, Jenis Akun, Durasi, Harga, Platform, Garansi, Catatan</code>
                </p>
              </div>

              <textarea
                rows={11}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Tempel daftar harga dari WhatsApp, Padlet, atau isi CSV di sini..."
                className="w-full p-4 text-xs sm:text-sm font-mono bg-[#FFFBF7] border border-[#EFE1E7] rounded-2xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#755F6D]">
                  Terdeteksi <strong className="text-[#352630]">{drafts.length}</strong> baris ·{' '}
                  <strong className="text-[#7A284A]">{selectedCount}</strong> siap disimpan (edit langsung jika perlu)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('input')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#755F6D] hover:text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl cursor-pointer"
                  >
                    Ubah Teks Asal
                  </button>
                  <button
                    type="button"
                    onClick={addEmptyDraft}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-xl cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Baris
                  </button>
                </div>
              </div>

              {/* Optional Auto-Calculate Harga Jual Bar */}
              <div className="p-3 rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoCalcSelling}
                    onClick={() => setAutoCalcSelling((prev) => !prev)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      autoCalcSelling ? 'bg-[#7A284A]' : 'bg-[#DCC7D2]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        autoCalcSelling ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#352630]">
                    <Calculator className="w-3.5 h-3.5 text-[#7A284A]" />
                    <span>Otomatis hitung Harga Jual (+%) saat impor</span>
                  </div>
                </div>

                {autoCalcSelling && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        step={1}
                        value={importMarkupPct}
                        onChange={(e) => setImportMarkupPct(e.target.value)}
                        aria-label="Persentase markup impor"
                        className="w-16 px-2 py-1 text-xs font-mono font-semibold tabular-nums bg-white border border-[#EFE1E7] rounded-lg text-[#352630] focus:outline-none focus:border-[#7A284A]"
                      />
                      <span className="text-xs font-semibold text-[#755F6D]">%</span>
                    </div>

                    <div className="inline-flex items-center gap-1">
                      {[15, 20, 25, 30, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setImportMarkupPct(String(pct))}
                          className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-lg cursor-pointer transition-colors ${
                            parsedMarkupPct === pct
                              ? 'bg-[#7A284A] text-white'
                              : 'bg-white border border-[#EFE1E7] text-[#755F6D] hover:text-[#7A284A]'
                          }`}
                        >
                          +{pct}%
                        </button>
                      ))}
                    </div>

                    <select
                      value={importRounding}
                      onChange={(e) =>
                        setImportRounding(e.target.value as MarginConfig['rounding'])
                      }
                      aria-label="Pembulatan harga jual impor"
                      className="px-2 py-1 text-xs font-semibold bg-white border border-[#EFE1E7] rounded-lg text-[#352630] focus:outline-none focus:border-[#7A284A]"
                    >
                      <option value="none">Tepat</option>
                      <option value="500">Bulatkan Rp 500</option>
                      <option value="1000">Bulatkan Rp 1.000</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#EFE1E7]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FFFBF7] border-b border-[#EFE1E7] font-semibold text-[#755F6D]">
                      <th className="py-2.5 px-3 w-8">
                        <input
                          type="checkbox"
                          checked={drafts.length > 0 && drafts.every((d) => d.selected)}
                          onChange={(e) =>
                            setDrafts((prev) =>
                              prev.map((d) => ({ ...d, selected: e.target.checked }))
                            )
                          }
                          aria-label="Pilih semua baris impor"
                          className="w-3.5 h-3.5 accent-[#7A284A] cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-2">Aplikasi</th>
                      <th className="py-2.5 px-2">Jenis Akun</th>
                      <th className="py-2.5 px-2">Durasi</th>
                      <th className="py-2.5 px-2">Harga Modal (Rp)</th>
                      {autoCalcSelling && (
                        <th className="py-2.5 px-2 text-[#7A284A]">Harga Jual (+{parsedMarkupPct}%)</th>
                      )}
                      <th className="py-2.5 px-2">Platform</th>
                      <th className="py-2.5 px-2">Garansi / Catatan</th>
                      <th className="py-2.5 px-2 w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE1E7]">
                    {drafts.map((row) => {
                      const previewSelling = autoCalcSelling
                        ? calculateSuggestedSellingPrice(
                            Math.round(row.costPrice),
                            parsedMarkupPct,
                            importRounding
                          )
                        : null;
                      return (
                      <tr key={row.tempId} className={row.selected ? 'bg-white' : 'bg-[#FFFBF7] opacity-55'}>
                        <td className="py-2 px-3">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              updateDraft(row.tempId, { selected: e.target.checked })
                            }
                            aria-label={`Pilih ${row.appName}`}
                            className="w-3.5 h-3.5 accent-[#7A284A] cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={row.appName}
                            onChange={(e) =>
                              updateDraft(row.tempId, { appName: e.target.value })
                            }
                            className="w-28 px-2 py-1 bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={row.accountType}
                            onChange={(e) =>
                              updateDraft(row.tempId, { accountType: e.target.value })
                            }
                            className="w-32 px-2 py-1 bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={row.duration}
                            onChange={(e) =>
                              updateDraft(row.tempId, { duration: e.target.value })
                            }
                            className="w-20 px-2 py-1 bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={1}
                            step={500}
                            value={row.costPrice}
                            onChange={(e) =>
                              updateDraft(row.tempId, {
                                costPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            title={formatRupiah(row.costPrice)}
                            className="w-24 px-2 py-1 font-mono tabular-nums bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        {autoCalcSelling && previewSelling !== null && (
                          <td className="py-2 px-2 font-mono font-semibold text-[#7A284A] tabular-nums whitespace-nowrap">
                            {formatRupiah(previewSelling)}
                          </td>
                        )}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={row.devicePlatform}
                            placeholder="All Device"
                            onChange={(e) =>
                              updateDraft(row.tempId, { devicePlatform: e.target.value })
                            }
                            className="w-24 px-2 py-1 bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={row.notes}
                            placeholder="Catatan / Garansi..."
                            onChange={(e) =>
                              updateDraft(row.tempId, { notes: e.target.value })
                            }
                            className="w-36 px-2 py-1 bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg focus:outline-none focus:border-[#7A284A]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <button
                            type="button"
                            onClick={() => removeDraft(row.tempId)}
                            aria-label="Hapus baris"
                            className="p-1 text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EFE1E7] bg-[#FFFBF7] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-[#755F6D] hover:text-[#352630] rounded-xl cursor-pointer"
          >
            Batal
          </button>

          {step === 'input' ? (
            <button
              type="button"
              onClick={handleParse}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              Deteksi &amp; Preview
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || selectedCount === 0}
              onClick={() => void handleSaveAll()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Simpan {selectedCount} Penawaran</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
