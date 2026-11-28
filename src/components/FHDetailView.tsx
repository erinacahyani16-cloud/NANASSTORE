import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  ImagePlus,
  PencilLine,
  Plus,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { FH, Offer, QrisParsedInfo, TagDefinition } from '../types';
import { decodeQrFromImageDataUrl } from '../utils/qrisParser';
import {
  calculateMarkupPercent,
  calculateSellingPrice,
  calculateSuggestedSellingPrice,
  compressQrisImage,
  exportOffersToCsv,
  formatDateShort,
  formatOffersAsPricelistText,
  formatRupiah,
  getTagBadgeProps,
  isOfferNeedsReview,
  MarginConfig,
} from '../utils/storage';
import { MarginSimulatorBar } from './MarginSimulatorBar';
import { type QuickUpdateOfferPayload } from './OffersListView';
import { PriceTrendBadge } from './PriceTrendBadge';
import { QrisScannerModal } from './QrisScannerModal';

interface FHDetailViewProps {
  fh: FH;
  offers: Offer[];
  tagDefinitions?: TagDefinition[];
  globalQuery?: string;
  reviewThresholdDays: number;
  onBack: () => void;
  onEditFH: (fh: FH) => void;
  onDeleteFH: (fh: FH) => void;
  onToggleFavorite: (fhId: string) => void;
  onUpdateQris: (fhId: string, qrisDataUrl: string, qrisData?: QrisParsedInfo) => void;
  onAddOfferForFH: (fhId: string) => void;
  onOpenImportPricelistForFH: (fhId: string) => void;
  onDuplicateOffer: (offer: Offer) => void;
  onEditOffer: (offer: Offer) => void;
  onQuickUpdateOffer: (offerId: string, updates: QuickUpdateOfferPayload) => void;
  onBulkApplyMargin: (
    offerIds: string[],
    markupPercent: number,
    rounding: 'none' | '500' | '1000'
  ) => Promise<boolean>;
  onMarkReviewed: (offer: Offer) => void;
  onDeleteOffer: (offer: Offer) => void;
  onCompareApp: (appName: string) => void;
}

export const FHDetailView: React.FC<FHDetailViewProps> = ({
  fh,
  offers,
  tagDefinitions = [],
  globalQuery = '',
  reviewThresholdDays,
  onBack,
  onEditFH,
  onDeleteFH,
  onToggleFavorite,
  onUpdateQris,
  onAddOfferForFH,
  onOpenImportPricelistForFH,
  onDuplicateOffer,
  onEditOffer,
  onQuickUpdateOffer,
  onBulkApplyMargin,
  onMarkReviewed,
  onDeleteOffer,
  onCompareApp,
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [zoomQris, setZoomQris] = useState(false);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrisSavedNotice, setQrisSavedNotice] = useState<string | null>(null);
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftSellingPrice, setDraftSellingPrice] = useState('');
  const [draftMarkupPct, setDraftMarkupPct] = useState('25');
  const [draftAutoCalc, setDraftAutoCalc] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');
  const [focusTarget, setFocusTarget] = useState<'price' | 'selling' | 'notes'>('price');
  const [quickError, setQuickError] = useState('');
  const [marginConfig, setMarginConfig] = useState<MarginConfig>({
    enabled: false,
    mode: 'percent',
    value: 25,
    rounding: '1000',
  });
  const [applyingMargin, setApplyingMargin] = useState(false);

  const startQuickEdit = (
    offer: Offer,
    target: 'price' | 'selling' | 'notes' = 'price'
  ) => {
    setQuickEditId(offer.id);
    setDraftPrice(String(offer.costPrice));
    const activeMarkup =
      typeof offer.markupPercent === 'number'
        ? offer.markupPercent
        : typeof offer.sellingPrice === 'number' && offer.costPrice > 0
        ? calculateMarkupPercent(offer.costPrice, offer.sellingPrice)
        : marginConfig.mode === 'percent'
        ? marginConfig.value
        : 25;
    const shouldAuto =
      target === 'selling' && !offer.sellingPrice && marginConfig.enabled
        ? true
        : Boolean(offer.autoCalculateSellingPrice);
    setDraftMarkupPct(String(activeMarkup));
    setDraftAutoCalc(shouldAuto);
    if (typeof offer.sellingPrice === 'number') {
      setDraftSellingPrice(String(offer.sellingPrice));
    } else if (shouldAuto) {
      setDraftSellingPrice(
        String(
          calculateSuggestedSellingPrice(
            offer.costPrice,
            activeMarkup,
            marginConfig.rounding
          )
        )
      );
    } else {
      setDraftSellingPrice('');
    }
    setDraftNotes(offer.notes || '');
    setFocusTarget(target);
    setQuickError('');
  };

  const cancelQuickEdit = () => {
    setQuickEditId(null);
    setQuickError('');
  };

  const handleDraftCostChange = (val: string) => {
    setDraftPrice(val);
    setQuickError('');
    if (draftAutoCalc) {
      const parsedCost = Number(val.replace(/[^0-9]/g, ''));
      const pct = Math.max(0, Number(draftMarkupPct) || 0);
      if (parsedCost > 0) {
        setDraftSellingPrice(
          String(calculateSuggestedSellingPrice(parsedCost, pct, marginConfig.rounding))
        );
      }
    }
  };

  const handleDraftMarkupChange = (val: string) => {
    setDraftMarkupPct(val);
    const parsedCost = Number(draftPrice.replace(/[^0-9]/g, ''));
    const pct = Math.max(0, Number(val) || 0);
    if (parsedCost > 0) {
      setDraftSellingPrice(
        String(calculateSuggestedSellingPrice(parsedCost, pct, marginConfig.rounding))
      );
    }
  };

  const handleDraftSellingChange = (val: string) => {
    setDraftSellingPrice(val);
    if (draftAutoCalc) setDraftAutoCalc(false);
    const parsedCost = Number(draftPrice.replace(/[^0-9]/g, ''));
    const parsedSell = Number(val.replace(/[^0-9]/g, ''));
    if (parsedCost > 0 && parsedSell > 0) {
      setDraftMarkupPct(String(calculateMarkupPercent(parsedCost, parsedSell)));
    }
  };

  const handleToggleDraftAutoCalc = () => {
    setDraftAutoCalc((prev) => {
      const next = !prev;
      if (next) {
        const parsedCost = Number(draftPrice.replace(/[^0-9]/g, ''));
        const pct = Math.max(0, Number(draftMarkupPct) || 0);
        if (parsedCost > 0) {
          setDraftSellingPrice(
            String(calculateSuggestedSellingPrice(parsedCost, pct, marginConfig.rounding))
          );
        }
      }
      return next;
    });
  };

  const saveQuickEdit = (offerId: string) => {
    const parsedPrice = Number(draftPrice.replace(/[^0-9]/g, ''));
    if (!parsedPrice || parsedPrice <= 0) {
      setQuickError('Harga > 0');
      return;
    }
    const trimmedSell = draftSellingPrice.trim();
    const parsedSell = trimmedSell ? Number(trimmedSell.replace(/[^0-9]/g, '')) : null;
    if (trimmedSell && (!parsedSell || parsedSell <= 0)) {
      setQuickError('Harga jual > 0');
      return;
    }
    const pct =
      parsedSell && parsedSell > 0
        ? draftAutoCalc
          ? Math.max(0, Number(draftMarkupPct) || 0)
          : calculateMarkupPercent(parsedPrice, parsedSell)
        : draftAutoCalc
        ? Math.max(0, Number(draftMarkupPct) || 0)
        : null;

    onQuickUpdateOffer(offerId, {
      costPrice: parsedPrice,
      sellingPrice: parsedSell,
      markupPercent: pct,
      autoCalculateSellingPrice: draftAutoCalc,
      notes: draftNotes.trim() || undefined,
    });
    setQuickEditId(null);
    setQuickError('');
  };

  const handleQuickKeyDown = (e: React.KeyboardEvent, offerId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveQuickEdit(offerId);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelQuickEdit();
    }
  };

  const gq = globalQuery.trim().toLowerCase();
  const baseSortedOffers = [...offers].sort((a, b) => a.costPrice - b.costPrice);
  const matchingOffers = gq
    ? baseSortedOffers.filter(
        (o) =>
          o.appName.toLowerCase().includes(gq) ||
          o.accountType.toLowerCase().includes(gq) ||
          o.duration.toLowerCase().includes(gq) ||
          (o.devicePlatform && o.devicePlatform.toLowerCase().includes(gq)) ||
          (o.warranty && o.warranty.toLowerCase().includes(gq)) ||
          (o.notes && o.notes.toLowerCase().includes(gq))
      )
    : baseSortedOffers;
  const fhMatchesQuery =
    Boolean(gq) &&
    (fh.name.toLowerCase().includes(gq) ||
      fh.adminName.toLowerCase().includes(gq) ||
      fh.notes.toLowerCase().includes(gq) ||
      fh.tags.some((t) => t.toLowerCase().includes(gq)));
  const sortedOffers =
    gq && matchingOffers.length === 0 && fhMatchesQuery ? baseSortedOffers : matchingOffers;

  const handleCopy = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  const handleDirectQrisUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      setUploadingQris(true);
      const compressed = await compressQrisImage(file);
      const parsed = await decodeQrFromImageDataUrl(compressed);
      onUpdateQris(fh.id, compressed, parsed || undefined);
      setQrisSavedNotice(
        parsed
          ? `QRIS berhasil diparsing (${parsed.merchantName || 'Data QR tersimpan'}).`
          : 'Gambar QRIS berhasil disimpan.'
      );
      setTimeout(() => setQrisSavedNotice(null), 3500);
    } finally {
      setUploadingQris(false);
      e.target.value = '';
    }
  };

  const handleCameraScanSuccess = (result: {
    qrisImage: string;
    qrisData: QrisParsedInfo;
  }) => {
    onUpdateQris(fh.id, result.qrisImage, result.qrisData);
    setScannerOpen(false);
    setQrisSavedNotice(
      result.qrisData.merchantName
        ? `QRIS ${result.qrisData.merchantName} berhasil dipindai dan disimpan.`
        : 'QRIS berhasil dipindai dari kamera dan disimpan.'
    );
    setTimeout(() => setQrisSavedNotice(null), 4000);
  };

  const ensureSafeHref = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `https://${url}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#755F6D] hover:text-[#352630] hover:bg-white rounded-xl border border-transparent hover:border-[#EFE1E7] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Supplier
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(fh.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              fh.isFavorite
                ? 'bg-[#F8DDE8] border-[#ECA9C4] text-[#7A284A]'
                : 'bg-white border-[#EFE1E7] text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                fh.isFavorite ? 'fill-[#ECA9C4] text-[#7A284A]' : ''
              }`}
            />
            {fh.isFavorite ? 'Favorit' : 'Tandai Favorit'}
          </button>
          <button
            type="button"
            onClick={() => onEditFH(fh)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#352630] bg-white border border-[#EFE1E7] hover:border-[#7A284A] hover:text-[#7A284A] rounded-xl transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Supplier
          </button>
          <button
            type="button"
            onClick={() => onDeleteFH(fh)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/70 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </button>
        </div>
      </div>

      {/* Main FH Profile + QRIS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Profile Card */}
        <section className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-[#EFE1E7]">
            <div className="space-y-2">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight">
                  {fh.name}
                </h1>
                <p className="text-sm text-[#755F6D] mt-1">
                  Admin <span className="font-semibold text-[#352630]">{fh.adminName}</span>
                  {fh.adminUsername ? ` · ${fh.adminUsername}` : ''}
                  {` · ${fh.contactPlatform}`}
                </p>
              </div>
              {fh.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {fh.tags.map((tag) => {
                    const badge = getTagBadgeProps(tag, tagDefinitions);
                    return (
                      <span
                        key={tag}
                        style={badge.style}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${badge.className}`}
                      >
                        {tag}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl ${
                fh.status === 'Aktif'
                  ? 'bg-[#DCEEFF] text-[#1C5480]'
                  : 'bg-[#F8DDE8] text-[#7A284A]'
              }`}
            >
              Status: {fh.status}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-[#755F6D]">Nama Admin</dt>
              <dd className="mt-1 font-medium text-[#352630]">{fh.adminName}</dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#755F6D]">Username Admin</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="font-mono text-[#352630]">
                  {fh.adminUsername || '-'}
                </span>
                {fh.adminUsername && (
                  <button
                    type="button"
                    onClick={() => handleCopy('username', fh.adminUsername)}
                    aria-label="Salin username admin"
                    className="p-1 text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
                  >
                    {copiedField === 'username' ? (
                      <Check className="w-3.5 h-3.5 text-[#1C5480]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#755F6D]">Platform &amp; Link Kontak</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <span className="font-medium text-[#352630]">{fh.contactPlatform}</span>
                {fh.contactLink && (
                  <>
                    <a
                      href={ensureSafeHref(fh.contactLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A284A] hover:underline"
                    >
                      Buka Kontak
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('contactLink', fh.contactLink)}
                      aria-label="Salin link kontak"
                      className="p-1 text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
                    >
                      {copiedField === 'contactLink' ? (
                        <Check className="w-3.5 h-3.5 text-[#1C5480]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#755F6D]">Nomor / ID Grup</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="font-mono text-[#352630]">{fh.groupId || '-'}</span>
                {fh.groupId && (
                  <button
                    type="button"
                    onClick={() => handleCopy('groupId', fh.groupId)}
                    aria-label="Salin ID grup"
                    className="p-1 text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
                  >
                    {copiedField === 'groupId' ? (
                      <Check className="w-3.5 h-3.5 text-[#1C5480]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-[#755F6D]">Link Grup FH</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                {fh.groupLink ? (
                  <>
                    <a
                      href={ensureSafeHref(fh.groupLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-[#7A284A] hover:underline break-all inline-flex items-center gap-1.5"
                    >
                      {fh.groupLink}
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('groupLink', fh.groupLink)}
                      aria-label="Salin link grup"
                      className="p-1 text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
                    >
                      {copiedField === 'groupLink' ? (
                        <Check className="w-3.5 h-3.5 text-[#1C5480]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </>
                ) : (
                  <span className="text-[#755F6D]">-</span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-2 pt-3 border-t border-[#EFE1E7]">
              <dt className="text-xs font-semibold text-[#755F6D]">Catatan Pribadi Supplier</dt>
              <dd className="mt-1.5 text-sm text-[#352630] leading-relaxed whitespace-pre-line bg-[#FFFBF7] p-3.5 rounded-xl border border-[#EFE1E7]">
                {fh.notes || 'Tidak ada catatan tambahan.'}
              </dd>
            </div>
          </dl>
        </section>

        {/* QRIS Card */}
        <section className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#352630] flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#7A284A]" />
              QRIS Pembayaran
            </h2>
            {(fh.qrisImage || fh.qrisData) && (
              <button
                type="button"
                onClick={() => onUpdateQris(fh.id, '', undefined)}
                className="text-xs text-[#755F6D] hover:text-[#7A284A] cursor-pointer"
              >
                Hapus
              </button>
            )}
          </div>

          {qrisSavedNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#DCEEFF] text-[#1C5480] text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{qrisSavedNotice}</span>
            </div>
          )}

          {fh.qrisImage ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setZoomQris(true)}
                className="w-full bg-[#FFFBF7] rounded-2xl border border-[#EFE1E7] p-3 flex items-center justify-center hover:border-[#ECA9C4] transition-colors cursor-pointer"
              >
                <img
                  src={fh.qrisImage}
                  alt={`QRIS ${fh.name}`}
                  className="max-h-60 w-auto object-contain rounded-xl"
                />
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setZoomQris(true)}
                  className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
                >
                  Perbesar QRIS
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setScannerOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Scan Ulang
                  </button>
                  <label className="text-xs font-semibold text-[#755F6D] hover:text-[#352630] cursor-pointer">
                    {uploadingQris ? 'Mengunggah...' : 'Ganti File'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDirectQrisUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Scan QRIS via Kamera
              </button>

              <label className="flex flex-col items-center justify-center gap-1.5 py-7 px-4 rounded-2xl border border-dashed border-[#DFC7D2] bg-[#FFFBF7] hover:bg-[#F8DDE8]/35 transition-colors cursor-pointer text-center">
                <ImagePlus className="w-6 h-6 text-[#7A284A]" />
                <span className="text-xs sm:text-sm font-medium text-[#352630]">
                  {uploadingQris ? 'Memproses & memindai QRIS...' : 'Atau Unggah Gambar QRIS'}
                </span>
                <span className="text-xs text-[#755F6D]">
                  Kode QRIS otomatis terbaca &amp; tersimpan
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleDirectQrisUpload}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {/* Parsed QRIS Info */}
          {fh.qrisData && (
            <div className="pt-3 border-t border-[#EFE1E7] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#352630]">Data QRIS Terbaca</span>
                <span
                  className={`font-semibold ${
                    fh.qrisData.isValidQris ? 'text-[#1C5480]' : 'text-[#845900]'
                  }`}
                >
                  {fh.qrisData.isValidQris ? 'QRIS Valid' : 'Kode QR'}
                </span>
              </div>

              <dl className="space-y-1.5 text-[#755F6D]">
                {fh.qrisData.merchantName && (
                  <div className="flex justify-between gap-2">
                    <dt>Merchant</dt>
                    <dd className="font-semibold text-[#352630] text-right">
                      {fh.qrisData.merchantName}
                    </dd>
                  </div>
                )}
                {fh.qrisData.merchantCity && (
                  <div className="flex justify-between gap-2">
                    <dt>Kota</dt>
                    <dd className="text-[#352630] text-right">{fh.qrisData.merchantCity}</dd>
                  </div>
                )}
                {fh.qrisData.acquirer && (
                  <div className="flex justify-between gap-2">
                    <dt>Penyedia</dt>
                    <dd className="text-[#352630] text-right">{fh.qrisData.acquirer}</dd>
                  </div>
                )}
                {fh.qrisData.nmid && (
                  <div className="flex justify-between gap-2">
                    <dt>NMID</dt>
                    <dd className="font-mono text-[#352630] text-right tabular-nums">
                      {fh.qrisData.nmid}
                    </dd>
                  </div>
                )}
              </dl>

              <button
                type="button"
                onClick={() => handleCopy('qrisPayload', fh.qrisData!.rawPayload)}
                className="w-full mt-1 py-1.5 px-3 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#7A284A] text-[#352630] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedField === 'qrisPayload' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1C5480]" />
                    Payload QRIS Disalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#755F6D]" />
                    Salin String QRIS
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Offers Sold by This FH */}
      <section className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.06)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#7A284A]">
              Daftar Aplikasi yang Dijual
            </h2>
            <p className="text-xs text-[#755F6D] mt-0.5 tabular-nums">
              {sortedOffers.length} penawaran dari {fh.name} · Klik harga atau catatan untuk edit cepat
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sortedOffers.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportOffersToCsv(
                    sortedOffers.map((offer) => ({ offer, fhName: fh.name })),
                    `pricelist-${fh.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-xl transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenImportPricelistForFH(fh.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Import Pricelist
            </button>
            <button
              type="button"
              onClick={() => onAddOfferForFH(fh.id)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Offer untuk FH Ini
            </button>
          </div>
        </div>

        {sortedOffers.length > 0 && (
          <MarginSimulatorBar
            marginConfig={marginConfig}
            onMarginConfigChange={setMarginConfig}
            totalExportCount={sortedOffers.length}
            onExportCsv={() =>
              exportOffersToCsv(
                sortedOffers.map((offer) => ({
                  offer,
                  fhName: fh.name,
                  estimatedSellingPrice: marginConfig.enabled
                    ? calculateSellingPrice(offer.costPrice, marginConfig)
                    : undefined,
                })),
                `pricelist-${fh.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
              )
            }
            onCopyPricelist={async () => {
              const text = formatOffersAsPricelistText(
                sortedOffers.slice(0, 150).map((offer) => ({
                  offer,
                  fhName: fh.name,
                  estimatedSellingPrice: marginConfig.enabled
                    ? calculateSellingPrice(offer.costPrice, marginConfig)
                    : undefined,
                }))
              );
              try {
                await navigator.clipboard.writeText(text);
                return true;
              } catch {
                return false;
              }
            }}
            onApplyMarginToOffers={async () => {
              if (applyingMargin || marginConfig.mode !== 'percent' || sortedOffers.length === 0)
                return;
              setApplyingMargin(true);
              try {
                await onBulkApplyMargin(
                  sortedOffers.map((o) => o.id),
                  marginConfig.value,
                  marginConfig.rounding
                );
              } finally {
                setApplyingMargin(false);
              }
            }}
            applyButtonLabel={`Terapkan ke ${sortedOffers.length} Penawaran`}
            applyBusy={applyingMargin}
          />
        )}

        {sortedOffers.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#755F6D] border-t border-[#EFE1E7]">
            Belum ada daftar aplikasi untuk supplier ini. Klik &ldquo;Add Offer untuk FH Ini&rdquo; untuk menambahkan.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#EFE1E7] rounded-2xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FFFBF7] border-b border-[#EFE1E7] text-xs font-semibold text-[#755F6D]">
                  <th className="py-3 px-4">Aplikasi</th>
                  <th className="py-3 px-4">Jenis Akun</th>
                  <th className="py-3 px-4">Durasi</th>
                  <th className="py-3 px-4">Garansi</th>
                  <th className="py-3 px-4">Catatan</th>
                  <th className="py-3 px-4">Diperbarui</th>
                  <th className="py-3 px-4 text-right">Harga Modal</th>
                  <th className="py-3 px-4 text-right text-[#7A284A]">
                    {marginConfig.enabled ? 'Saran Harga Jual' : 'Harga Jual'}
                  </th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1E7]">
                {sortedOffers.map((offer) => {
                  const isEditingRow = quickEditId === offer.id;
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
                        isEditingRow ? 'bg-[#FFF1BD]/35' : 'hover:bg-[#F8DDE8]/25'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => onCompareApp(offer.appName)}
                          className="text-[#7A284A] hover:underline cursor-pointer text-left"
                        >
                          {offer.appName}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-[#352630]">{offer.accountType}</td>
                      <td className="py-3.5 px-4 text-[#755F6D] whitespace-nowrap">
                        {offer.duration}
                      </td>
                      <td className="py-3.5 px-4 text-[#755F6D]">{offer.warranty || '-'}</td>
                      <td className="py-2.5 px-4 text-xs text-[#755F6D] max-w-[200px]">
                        {isEditingRow ? (
                          <input
                            type="text"
                            autoFocus={focusTarget === 'notes'}
                            value={draftNotes}
                            onChange={(e) => setDraftNotes(e.target.value)}
                            onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                            placeholder="Catatan kecil..."
                            aria-label="Edit cepat catatan"
                            className="w-full min-w-[140px] px-2.5 py-1.5 text-xs text-[#352630] bg-white border border-[#EFE1E7] focus:border-[#7A284A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(offer, 'notes')}
                            title="Klik untuk edit cepat catatan"
                            className="text-left w-full px-2 py-1 -mx-2 rounded-lg hover:bg-[#F8DDE8] hover:text-[#352630] transition-colors cursor-pointer"
                          >
                            {offer.notes || (
                              <span className="text-[#B39CA9] italic">+ catatan</span>
                            )}
                          </button>
                        )}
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
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditingRow ? (
                          <div className="inline-flex flex-col items-end gap-1">
                            <input
                              type="number"
                              min={1}
                              step={500}
                              autoFocus={focusTarget === 'price'}
                              value={draftPrice}
                              onChange={(e) => handleDraftCostChange(e.target.value)}
                              onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                              aria-label="Edit cepat harga modal"
                              className="w-28 px-2.5 py-1.5 text-right text-sm font-mono font-semibold text-[#352630] bg-white border border-[#7A284A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 tabular-nums"
                            />
                            {quickError && (
                              <span className="text-[11px] text-[#7A284A] font-medium">
                                {quickError}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-end gap-0.5">
                            <button
                              type="button"
                              onClick={() => startQuickEdit(offer, 'price')}
                              title="Klik untuk edit cepat harga modal"
                              className="font-mono font-semibold text-[#352630] tabular-nums px-2 py-1 -mx-2 rounded-lg hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
                            >
                              {formatRupiah(offer.costPrice)}
                            </button>
                            <PriceTrendBadge offer={offer} />
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditingRow ? (
                          <div className="inline-flex flex-col items-end gap-1">
                            <input
                              type="number"
                              min={0}
                              step={500}
                              autoFocus={focusTarget === 'selling'}
                              value={draftSellingPrice}
                              onChange={(e) => handleDraftSellingChange(e.target.value)}
                              onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                              placeholder="Harga jual"
                              aria-label="Edit cepat harga jual"
                              className="w-28 px-2.5 py-1.5 text-right text-sm font-mono font-semibold text-[#7A284A] bg-white border border-[#ECA9C4] focus:border-[#7A284A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 tabular-nums"
                            />
                            <div className="inline-flex items-center gap-1.5 text-[10px]">
                              <label className="inline-flex items-center gap-1 text-[#755F6D] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={draftAutoCalc}
                                  onChange={handleToggleDraftAutoCalc}
                                  className="w-3 h-3 accent-[#7A284A] cursor-pointer"
                                />
                                <span>Auto</span>
                              </label>
                              <div className="inline-flex items-center bg-white border border-[#EFE1E7] rounded px-1">
                                <span className="text-[#755F6D]">+</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={1000}
                                  value={draftMarkupPct}
                                  onChange={(e) => handleDraftMarkupChange(e.target.value)}
                                  aria-label="Persentase markup cepat"
                                  className="w-9 text-right font-mono font-semibold text-[#7A284A] tabular-nums focus:outline-none"
                                />
                                <span className="text-[#755F6D]">%</span>
                              </div>
                            </div>
                          </div>
                        ) : displayedSellPrice !== null ? (
                          <div className="inline-flex flex-col items-end gap-0.5">
                            <button
                              type="button"
                              onClick={() => startQuickEdit(offer, 'selling')}
                              title="Klik untuk edit cepat harga jual"
                              className="font-mono font-bold text-[#7A284A] tabular-nums px-2 py-0.5 -mx-2 rounded-lg hover:bg-[#F8DDE8] transition-colors cursor-pointer"
                            >
                              {formatRupiah(displayedSellPrice)}
                            </button>
                            <div className="text-[10px] font-medium text-[#1C5480] tabular-nums">
                              {displayedProfit !== null && displayedProfit >= 0 ? '+' : ''}
                              {displayedProfit !== null ? formatRupiah(displayedProfit) : ''} (
                              {displayedMarginPct}%)
                            </div>
                            {marginConfig.enabled && typeof offer.sellingPrice === 'number' && (
                              <div className="text-[10px] text-[#755F6D] tabular-nums">
                                Tersimpan: {formatRupiah(offer.sellingPrice)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(offer, 'selling')}
                            className="text-xs text-[#B39CA9] hover:text-[#7A284A] italic px-2 py-1 -mx-2 rounded-lg hover:bg-[#F8DDE8]/60 transition-colors cursor-pointer"
                          >
                            + harga jual
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isEditingRow ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveQuickEdit(offer.id)}
                              aria-label="Simpan edit cepat"
                              title="Simpan (Enter)"
                              className="p-1.5 text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-lg cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelQuickEdit}
                              aria-label="Batal edit cepat"
                              title="Batal (Esc)"
                              className="p-1.5 text-[#755F6D] bg-white border border-[#EFE1E7] hover:text-[#352630] rounded-lg cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {needsReview && (
                              <button
                                type="button"
                                onClick={() => onMarkReviewed(offer)}
                                aria-label={`Tandai reviewed ${offer.appName}`}
                                title="Tandai sudah direview hari ini"
                                className="px-2 py-1 text-[11px] font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 rounded-lg cursor-pointer inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                Reviewed
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startQuickEdit(offer, 'price')}
                              aria-label={`Edit cepat ${offer.appName}`}
                              title="Edit Cepat Harga / Catatan"
                              className="p-1.5 text-[#7A284A] hover:bg-[#F8DDE8] rounded-lg cursor-pointer"
                            >
                              <PencilLine className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateOffer(offer)}
                              aria-label={`Duplikat ${offer.appName}`}
                              title="Duplikat Penawaran"
                              className="p-1.5 text-[#1C5480] hover:bg-[#DCEEFF] rounded-lg cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditOffer(offer)}
                              aria-label={`Edit lengkap ${offer.appName}`}
                              title="Edit Lengkap"
                              className="p-1.5 text-[#755F6D] hover:text-[#352630] hover:bg-[#FFFBF7] rounded-lg cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOffer(offer)}
                              aria-label={`Hapus ${offer.appName}`}
                              title="Hapus"
                              className="p-1.5 text-[#755F6D] hover:text-[#7A284A] hover:bg-[#F8DDE8] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* QRIS Zoom Lightbox */}
      {zoomQris && fh.qrisImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomQris(false)}
        >
          <div
            className="relative max-w-md w-full bg-white rounded-3xl p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-[#352630]">
                QRIS {fh.name}
              </span>
              <button
                type="button"
                onClick={() => setZoomQris(false)}
                aria-label="Tutup preview QRIS"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={fh.qrisImage}
              alt={`QRIS ${fh.name}`}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7] p-2"
            />
          </div>
        </div>
      )}

      <QrisScannerModal
        isOpen={scannerOpen}
        fhName={fh.name}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={handleCameraScanSuccess}
      />
    </div>
  );
};
