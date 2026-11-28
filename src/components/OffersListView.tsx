import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit2,
  FileSpreadsheet,
  Heart,
  Layers,
  PencilLine,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { FH, FHStatus, Offer, TagDefinition } from '../types';
import {
  buildDurationFilterOptions,
  calculateMarkupPercent,
  calculateSellingPrice,
  calculateSuggestedSellingPrice,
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

export interface QuickUpdateOfferPayload {
  costPrice: number;
  sellingPrice?: number | null;
  markupPercent?: number | null;
  autoCalculateSellingPrice?: boolean;
  notes?: string;
}

interface OffersListViewProps {
  offers: Offer[];
  fhs: FH[];
  tagDefinitions?: TagDefinition[];
  globalQuery?: string;
  reviewThresholdDays: number;
  onReviewThresholdChange: (days: number) => void;
  onSelectFH: (fhId: string) => void;
  onCompareApp: (appName: string) => void;
  onAddOffer: () => void;
  onOpenImportPricelist: () => void;
  onDuplicateOffer: (offer: Offer) => void;
  onEditOffer: (offer: Offer) => void;
  onQuickUpdateOffer: (offerId: string, updates: QuickUpdateOfferPayload) => void;
  onMarkReviewed: (offer: Offer) => void;
  onDeleteOffer: (offer: Offer) => void;
  onBulkReviewOffers: (
    offerIds: string[],
    status: 'reviewed' | 'needs_review'
  ) => Promise<boolean>;
  onBulkApplyMargin: (
    offerIds: string[],
    markupPercent: number,
    rounding: 'none' | '500' | '1000'
  ) => Promise<boolean>;
  onBulkDeleteOffers: (offerIds: string[]) => void;
}

type SortOrder = 'cheapest' | 'expensive' | 'supplier' | 'updated';

export const OffersListView: React.FC<OffersListViewProps> = ({
  offers,
  fhs,
  tagDefinitions = [],
  globalQuery = '',
  reviewThresholdDays,
  onReviewThresholdChange,
  onSelectFH,
  onCompareApp,
  onAddOffer,
  onOpenImportPricelist,
  onDuplicateOffer,
  onEditOffer,
  onQuickUpdateOffer,
  onMarkReviewed,
  onDeleteOffer,
  onBulkReviewOffers,
  onBulkApplyMargin,
  onBulkDeleteOffers,
}) => {
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('Semua');
  const [fhFilter, setFhFilter] = useState('Semua');
  const [accountTypeFilter, setAccountTypeFilter] = useState('Semua');
  const [durationFilter, setDurationFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | FHStatus>('Semua');
  const [tagFilter, setTagFilter] = useState('Semua');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('cheapest');
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [marginConfig, setMarginConfig] = useState<MarginConfig>({
    enabled: false,
    mode: 'percent',
    value: 25,
    rounding: '1000',
  });
  const [applyingMargin, setApplyingMargin] = useState(false);

  // Inline Quick Edit State
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftSellingPrice, setDraftSellingPrice] = useState('');
  const [draftMarkupPct, setDraftMarkupPct] = useState('25');
  const [draftAutoCalc, setDraftAutoCalc] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');
  const [focusTarget, setFocusTarget] = useState<'price' | 'selling' | 'notes'>('price');
  const [quickError, setQuickError] = useState('');

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const selectAllRef = useRef<HTMLInputElement | null>(null);
  const mobileSelectAllRef = useRef<HTMLInputElement | null>(null);
  const bulkMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const validIds = new Set(offers.map((o) => o.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [offers]);

  useEffect(() => {
    if (selectedIds.size === 0) {
      setBulkMenuOpen(false);
    }
  }, [selectedIds.size]);

  useEffect(() => {
    if (!bulkMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (bulkMenuRef.current && !bulkMenuRef.current.contains(e.target as Node)) {
        setBulkMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBulkMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [bulkMenuOpen]);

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
      setQuickError('Harga modal harus > 0');
      return;
    }
    const trimmedSell = draftSellingPrice.trim();
    const parsedSell = trimmedSell ? Number(trimmedSell.replace(/[^0-9]/g, '')) : null;
    if (trimmedSell && (!parsedSell || parsedSell <= 0)) {
      setQuickError('Harga jual harus > 0');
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

  const fhMap = useMemo(() => new Map(fhs.map((f) => [f.id, f])), [fhs]);

  const uniqueApps = useMemo(() => {
    const set = new Set<string>();
    offers.forEach((o) => set.add(o.appName));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [offers]);

  const uniqueAccountTypes = useMemo(() => {
    const set = new Set<string>();
    offers.forEach((o) => set.add(o.accountType));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [offers]);

  const durationOptions = useMemo(() => buildDurationFilterOptions(offers), [offers]);

  const uniqueTags = useMemo(() => {
    const set = new Set<string>();
    tagDefinitions.forEach((t) => set.add(t.name));
    fhs.forEach((f) => f.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [fhs, tagDefinitions]);

  const needsReviewTotal = useMemo(
    () => offers.filter((o) => isOfferNeedsReview(o, reviewThresholdDays)).length,
    [offers, reviewThresholdDays]
  );

  const maxCatalogPrice = useMemo(() => {
    const highest = offers.reduce((max, o) => Math.max(max, o.costPrice), 0);
    if (highest <= 0) return 50000;
    return Math.max(50000, Math.ceil(highest / 5000) * 5000);
  }, [offers]);

  const parsedMin = minPrice ? Number(minPrice.replace(/[^0-9]/g, '')) : 0;
  const parsedMax = maxPrice ? Number(maxPrice.replace(/[^0-9]/g, '')) : maxCatalogPrice;
  const sliderMin = Math.max(
    0,
    Math.min(maxCatalogPrice, Number.isFinite(parsedMin) ? parsedMin : 0)
  );
  const sliderMax = Math.max(
    sliderMin,
    Math.min(maxCatalogPrice, Number.isFinite(parsedMax) ? parsedMax : maxCatalogPrice)
  );
  const rangeLeftPct = (sliderMin / maxCatalogPrice) * 100;
  const rangeRightPct = 100 - (sliderMax / maxCatalogPrice) * 100;

  const handleSliderMinChange = (value: number) => {
    const clamped = Math.min(value, sliderMax);
    setMinPrice(clamped <= 0 ? '' : String(clamped));
  };

  const handleSliderMaxChange = (value: number) => {
    const clamped = Math.max(value, sliderMin);
    setMaxPrice(clamped >= maxCatalogPrice ? '' : String(clamped));
  };

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gq = globalQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice.replace(/[^0-9]/g, '')) : null;
    const maxP = maxPrice ? Number(maxPrice.replace(/[^0-9]/g, '')) : null;

    const matchesTerm = (offer: Offer, fh: FH | undefined, term: string) =>
      offer.appName.toLowerCase().includes(term) ||
      offer.accountType.toLowerCase().includes(term) ||
      offer.duration.toLowerCase().includes(term) ||
      (offer.notes && offer.notes.toLowerCase().includes(term)) ||
      Boolean(
        fh &&
          (fh.name.toLowerCase().includes(term) ||
            fh.adminName.toLowerCase().includes(term) ||
            fh.notes.toLowerCase().includes(term) ||
            fh.tags.some((t) => t.toLowerCase().includes(term)))
      );

    return offers
      .filter((offer) => {
        const fh = fhMap.get(offer.fhId);
        if (appFilter !== 'Semua' && offer.appName !== appFilter) return false;
        if (fhFilter !== 'Semua' && offer.fhId !== fhFilter) return false;
        if (accountTypeFilter !== 'Semua' && offer.accountType !== accountTypeFilter)
          return false;
        if (!matchesDurationFilter(offer.duration, durationFilter)) return false;
        if (statusFilter !== 'Semua' && fh?.status !== statusFilter) return false;
        if (tagFilter !== 'Semua' && (!fh || !fh.tags.includes(tagFilter))) return false;
        if (onlyFavorites && !fh?.isFavorite) return false;
        if (onlyNeedsReview && !isOfferNeedsReview(offer, reviewThresholdDays)) return false;
        if (minP !== null && Number.isFinite(minP) && offer.costPrice < minP) return false;
        if (maxP !== null && Number.isFinite(maxP) && offer.costPrice > maxP) return false;
        if (gq && !matchesTerm(offer, fh, gq)) return false;
        if (q && !matchesTerm(offer, fh, q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'cheapest') return a.costPrice - b.costPrice;
        if (sortOrder === 'expensive') return b.costPrice - a.costPrice;
        if (sortOrder === 'supplier') {
          const nameA = fhMap.get(a.fhId)?.name || '';
          const nameB = fhMap.get(b.fhId)?.name || '';
          return nameA.localeCompare(nameB);
        }
        return b.updatedAt - a.updatedAt;
      });
  }, [
    offers,
    fhMap,
    search,
    globalQuery,
    appFilter,
    fhFilter,
    accountTypeFilter,
    durationFilter,
    statusFilter,
    tagFilter,
    onlyFavorites,
    onlyNeedsReview,
    reviewThresholdDays,
    minPrice,
    maxPrice,
    sortOrder,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    globalQuery,
    appFilter,
    fhFilter,
    accountTypeFilter,
    durationFilter,
    statusFilter,
    tagFilter,
    onlyFavorites,
    onlyNeedsReview,
    minPrice,
    maxPrice,
    sortOrder,
    pageSize,
  ]);

  const lowestPriceByAppDuration = useMemo(() => {
    const map = new Map<string, { minPrice: number; count: number }>();
    for (const o of filteredOffers) {
      const durKey = normalizeDurationKey(o.duration).toLowerCase();
      const key = `${o.appName.trim().toLowerCase()}||${durKey}`;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, { minPrice: o.costPrice, count: 1 });
      } else {
        prev.minPrice = Math.min(prev.minPrice, o.costPrice);
        prev.count += 1;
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

  const resetFilters = () => {
    setSearch('');
    setAppFilter('Semua');
    setFhFilter('Semua');
    setAccountTypeFilter('Semua');
    setDurationFilter('Semua');
    setStatusFilter('Semua');
    setTagFilter('Semua');
    setOnlyFavorites(false);
    setOnlyNeedsReview(false);
    setMinPrice('');
    setMaxPrice('');
    setSortOrder('cheapest');
  };

  const hasActiveFilter =
    Boolean(search) ||
    appFilter !== 'Semua' ||
    fhFilter !== 'Semua' ||
    accountTypeFilter !== 'Semua' ||
    durationFilter !== 'Semua' ||
    statusFilter !== 'Semua' ||
    tagFilter !== 'Semua' ||
    onlyFavorites ||
    onlyNeedsReview ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  const allVisibleSelected =
    paginatedOffers.length > 0 && paginatedOffers.every((o) => selectedIds.has(o.id));
  const someVisibleSelected = paginatedOffers.some((o) => selectedIds.has(o.id));

  useEffect(() => {
    const isIndeterminate = someVisibleSelected && !allVisibleSelected;
    if (selectAllRef.current) selectAllRef.current.indeterminate = isIndeterminate;
    if (mobileSelectAllRef.current) mobileSelectAllRef.current.indeterminate = isIndeterminate;
  }, [someVisibleSelected, allVisibleSelected]);

  const toggleSelectOffer = (offerId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(offerId)) {
        next.delete(offerId);
      } else {
        next.add(offerId);
      }
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        paginatedOffers.forEach((o) => next.delete(o.id));
      } else {
        paginatedOffers.forEach((o) => next.add(o.id));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredOffers.map((o) => o.id)));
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
    exportOffersToCsv(buildExportRows(), 'penawaran-nana-fh');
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

  const clearSelection = () => {
    setSelectedIds(new Set());
    setBulkMenuOpen(false);
  };

  const handleBulkApplyMarginAction = async () => {
    if (applyingMargin || marginConfig.mode !== 'percent') return;
    const targetIds =
      selectedIds.size > 0
        ? Array.from(selectedIds)
        : filteredOffers.map((o) => o.id).slice(0, 1500);
    if (targetIds.length === 0) return;
    setApplyingMargin(true);
    try {
      await onBulkApplyMargin(targetIds, marginConfig.value, marginConfig.rounding);
    } finally {
      setApplyingMargin(false);
    }
  };

  const handleBulkReviewAction = async (status: 'reviewed' | 'needs_review') => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const ok = await onBulkReviewOffers(ids, status);
      if (ok) {
        clearSelection();
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDeleteAction = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkMenuOpen(false);
    onBulkDeleteOffers(ids);
  };

  return (
    <div className={`space-y-6 ${selectedIds.size > 0 ? 'pb-20' : ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight">
            Semua Penawaran
          </h1>
          <p className="text-sm text-[#755F6D] mt-0.5 tabular-nums">
            {filteredOffers.length} dari {offers.length} penawaran
            {durationFilter !== 'Semua'
              ? ` · Durasi: ${formatDurationOptionLabel(durationFilter)}`
              : ''}{' '}
            · Klik harga atau catatan untuk edit cepat
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenImportPricelist}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Import Pricelist
          </button>
          <button
            type="button"
            onClick={onAddOffer}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Offer
          </button>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-[#EFE1E7] space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aplikasi, supplier, admin, tag, atau catatan..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FFF1BD]/70 border border-[#F0D98B] rounded-xl text-[#845900] self-start lg:self-auto">
            <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
            <select
              aria-label="Urutkan penawaran"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="cheapest">Harga Termurah</option>
              <option value="expensive">Harga Termahal</option>
              <option value="supplier">Nama Supplier (A–Z)</option>
              <option value="updated">Terbaru Diperbarui</option>
            </select>
          </div>
        </div>

        {/* Multi-filter row */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter aplikasi"
            value={appFilter}
            onChange={(e) => setAppFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
          >
            <option value="Semua">Semua Aplikasi</option>
            {uniqueApps.map((app) => (
              <option key={app} value={app}>
                {app}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter supplier"
            value={fhFilter}
            onChange={(e) => setFhFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
          >
            <option value="Semua">Semua Supplier</option>
            {fhs.map((fh) => (
              <option key={fh.id} value={fh.id}>
                {fh.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter jenis akun"
            value={accountTypeFilter}
            onChange={(e) => setAccountTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
          >
            <option value="Semua">Semua Jenis Akun</option>
            {uniqueAccountTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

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
              aria-label="Filter durasi (Duration)"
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
            <span>Favorit</span>
          </button>
        </div>

        {/* Budget Price Range Slider + Direct Inputs */}
        <div className="p-3.5 rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#352630]">
                Rentang Harga Modal
              </span>
              <span className="text-xs font-mono font-semibold text-[#7A284A] tabular-nums">
                {formatRupiah(sliderMin)} –{' '}
                {maxPrice === '' && sliderMax >= maxCatalogPrice
                  ? `${formatRupiah(maxCatalogPrice)}+`
                  : formatRupiah(sliderMax)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Semua', max: '' },
                { label: '≤ 5rb', max: '5000' },
                { label: '≤ 10rb', max: '10000' },
                { label: '≤ 20rb', max: '20000' },
                { label: '≤ 50rb', max: '50000' },
              ].map((preset) => {
                const isActive =
                  minPrice === '' &&
                  ((preset.max === '' && maxPrice === '') || maxPrice === preset.max);
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(preset.max);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#7A284A] text-white border-[#7A284A]'
                        : 'bg-white text-[#755F6D] border-[#EFE1E7] hover:border-[#ECA9C4] hover:text-[#7A284A]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Dual-Handle Slider */}
            <div className="md:col-span-8 px-1 py-2">
              <div className="relative h-5 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-[#EFE1E7]" />
                <div
                  className="absolute h-1.5 rounded-full bg-[#7A284A]"
                  style={{
                    left: `${rangeLeftPct}%`,
                    right: `${rangeRightPct}%`,
                  }}
                />
                <input
                  type="range"
                  min={0}
                  max={maxCatalogPrice}
                  step={500}
                  value={sliderMin}
                  onChange={(e) => handleSliderMinChange(Number(e.target.value))}
                  aria-label="Slider harga modal minimum"
                  className={`dual-range-input absolute inset-x-0 w-full h-5 m-0 ${
                    sliderMin > maxCatalogPrice * 0.85 ? 'z-20' : 'z-10'
                  }`}
                />
                <input
                  type="range"
                  min={0}
                  max={maxCatalogPrice}
                  step={500}
                  value={sliderMax}
                  onChange={(e) => handleSliderMaxChange(Number(e.target.value))}
                  aria-label="Slider harga modal maksimum"
                  className="dual-range-input absolute inset-x-0 w-full h-5 m-0 z-10"
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-[#755F6D] tabular-nums mt-0.5">
                <span>Rp 0</span>
                <span>{formatRupiah(Math.round(maxCatalogPrice / 2))}</span>
                <span>{formatRupiah(maxCatalogPrice)}</span>
              </div>
            </div>

            {/* Numeric Inputs synced with slider */}
            <div className="md:col-span-4 flex items-center justify-end gap-1.5">
              <div className="flex-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-white border border-[#EFE1E7] rounded-xl focus-within:border-[#7A284A]">
                <span className="text-[#755F6D] font-medium">Rp</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min"
                  aria-label="Harga minimum"
                  className="w-full min-w-0 bg-transparent text-[#352630] font-mono tabular-nums focus:outline-none"
                />
              </div>
              <span className="text-[#B39CA9]">–</span>
              <div className="flex-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-white border border-[#EFE1E7] rounded-xl focus-within:border-[#7A284A]">
                <span className="text-[#755F6D] font-medium">Rp</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Maks"
                  aria-label="Harga maksimum"
                  className="w-full min-w-0 bg-transparent text-[#352630] font-mono tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Review Tracking & Reset Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFE1E7]">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOnlyNeedsReview((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                onlyNeedsReview
                  ? 'bg-[#FFF1BD] border-[#F0D98B] text-[#845900]'
                  : 'bg-[#FFFBF7] border-[#EFE1E7] text-[#755F6D] hover:text-[#352630]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Needs Review ({needsReviewTotal})
            </button>

            <div className="inline-flex items-center gap-1.5 text-xs text-[#755F6D]">
              <span>Batas periode review:</span>
              <select
                aria-label="Periode review harga"
                value={reviewThresholdDays}
                onChange={(e) => onReviewThresholdChange(Number(e.target.value))}
                className="px-2 py-1 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg text-[#352630] focus:outline-none cursor-pointer"
              >
                <option value={7}>7 hari</option>
                <option value={14}>14 hari</option>
                <option value={30}>30 hari</option>
                <option value={60}>60 hari</option>
              </select>
            </div>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#7A284A] hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          )}
        </div>
      </div>

      {/* Margin Simulator & Export Toolbar */}
      <MarginSimulatorBar
        marginConfig={marginConfig}
        onMarginConfigChange={setMarginConfig}
        totalExportCount={filteredOffers.length}
        onExportCsv={handleExportCsv}
        onCopyPricelist={handleCopyPricelist}
        onApplyMarginToOffers={handleBulkApplyMarginAction}
        applyButtonLabel={
          selectedIds.size > 0
            ? `Terapkan ke ${selectedIds.size} Terpilih`
            : `Terapkan ke ${Math.min(1500, filteredOffers.length)} Baris`
        }
        applyBusy={applyingMargin}
      />

      {/* Offers Table (Desktop) & Cards (Mobile) */}
      {filteredOffers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
          <p className="text-sm text-[#755F6D]">
            {offers.length === 0
              ? 'Belum ada penawaran yang disimpan.'
              : 'Tidak ada penawaran yang cocok dengan filter saat ini.'}
          </p>
          {offers.length === 0 ? (
            <button
              type="button"
              onClick={onAddOffer}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Penawaran Pertama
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
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FFFBF7] border-b border-[#EFE1E7] text-xs font-semibold text-[#755F6D]">
                  <th className="py-3.5 pl-4 pr-2 w-10">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Pilih semua penawaran yang tampil"
                      className="w-4 h-4 rounded border-[#ECA9C4] accent-[#7A284A] cursor-pointer align-middle"
                    />
                  </th>
                  <th className="py-3.5 px-4">Aplikasi</th>
                  <th className="py-3.5 px-4">Supplier (FH)</th>
                  <th className="py-3.5 px-4">Jenis &amp; Durasi</th>
                  <th className="py-3.5 px-4 text-right">Harga Modal</th>
                  <th className="py-3.5 px-4 text-right text-[#7A284A]">
                    {marginConfig.enabled ? 'Saran Harga Jual' : 'Harga Jual'}
                  </th>
                  <th className="py-3.5 px-4">Diperbarui</th>
                  <th className="py-3.5 px-4">Catatan</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1E7]">
                {paginatedOffers.map((offer) => {
                  const fh = fhMap.get(offer.fhId);
                  const isEditingRow = quickEditId === offer.id;
                  const isSelected = selectedIds.has(offer.id);
                  const needsReview = isOfferNeedsReview(offer, reviewThresholdDays);
                  const canonicalDur = normalizeDurationKey(offer.duration);
                  const minStats = lowestPriceByAppDuration.get(
                    `${offer.appName.trim().toLowerCase()}||${canonicalDur.toLowerCase()}`
                  );
                  const isLowestSameDuration = Boolean(
                    minStats && minStats.count >= 2 && offer.costPrice === minStats.minPrice
                  );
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
                        isEditingRow
                          ? 'bg-[#FFF1BD]/35'
                          : isSelected
                          ? 'bg-[#F8DDE8]/35 hover:bg-[#F8DDE8]/45'
                          : 'hover:bg-[#F8DDE8]/25'
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 w-10 align-middle">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOffer(offer.id)}
                          aria-label={`Pilih penawaran ${offer.appName}${
                            fh ? ` dari ${fh.name}` : ''
                          }`}
                          className="w-4 h-4 rounded border-[#ECA9C4] accent-[#7A284A] cursor-pointer align-middle"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => onCompareApp(offer.appName)}
                          className="text-[#7A284A] hover:underline cursor-pointer text-left"
                        >
                          {offer.appName}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        {fh ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onSelectFH(fh.id)}
                                className="font-medium text-[#352630] hover:text-[#7A284A] hover:underline cursor-pointer text-left"
                              >
                                {fh.name}
                              </button>
                              {fh.isFavorite && (
                                <Heart className="w-3 h-3 fill-[#ECA9C4] text-[#7A284A] shrink-0" />
                              )}
                            </div>
                            {fh.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {fh.tags.slice(0, 2).map((tag) => {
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
                        ) : (
                          <span className="text-[#755F6D]">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#352630]">
                        <div>{offer.accountType}</div>
                        <div className="text-xs text-[#755F6D]">
                          {offer.duration}
                          {offer.warranty ? ` · ${offer.warranty}` : ''}
                        </div>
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
                            <div className="inline-flex items-center gap-1">
                              <PriceTrendBadge offer={offer} />
                              {isLowestSameDuration && (
                                <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900] border border-[#F0D98B]">
                                  Terendah ({canonicalDur})
                                </span>
                              )}
                            </div>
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
                            className="w-full min-w-[150px] px-2.5 py-1.5 text-xs text-[#352630] bg-white border border-[#EFE1E7] focus:border-[#7A284A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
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
                              aria-label={`Hapus penawaran ${offer.appName}`}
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

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-[#EFE1E7] text-xs font-semibold text-[#352630] cursor-pointer">
              <span className="inline-flex items-center gap-2.5">
                <input
                  ref={mobileSelectAllRef}
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                  aria-label="Pilih semua penawaran di halaman ini"
                  className="w-4 h-4 rounded border-[#ECA9C4] accent-[#7A284A] cursor-pointer"
                />
                Pilih halaman ini ({paginatedOffers.length})
              </span>
              {selectedIds.size > 0 && (
                <span className="text-[#7A284A] tabular-nums">{selectedIds.size} dipilih</span>
              )}
            </label>

            {paginatedOffers.map((offer) => {
              const fh = fhMap.get(offer.fhId);
              const isEditingRow = quickEditId === offer.id;
              const isSelected = selectedIds.has(offer.id);
              const needsReview = isOfferNeedsReview(offer, reviewThresholdDays);
              const canonicalDur = normalizeDurationKey(offer.duration);
              const minStats = lowestPriceByAppDuration.get(
                `${offer.appName.trim().toLowerCase()}||${canonicalDur.toLowerCase()}`
              );
              const isLowestSameDuration = Boolean(
                minStats && minStats.count >= 2 && offer.costPrice === minStats.minPrice
              );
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
                <article
                  key={offer.id}
                  className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                    isEditingRow
                      ? 'bg-[#FFF1BD]/30 border-[#F0D98B]'
                      : isSelected
                      ? 'bg-[#F8DDE8]/20 border-[#7A284A]/45'
                      : 'bg-white border-[#EFE1E7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOffer(offer.id)}
                        aria-label={`Pilih penawaran ${offer.appName}${
                          fh ? ` dari ${fh.name}` : ''
                        }`}
                        className="mt-1 w-4 h-4 rounded border-[#ECA9C4] accent-[#7A284A] cursor-pointer shrink-0"
                      />
                      <div>
                        <button
                          type="button"
                          onClick={() => onCompareApp(offer.appName)}
                          className="font-display text-base font-bold text-[#7A284A] hover:underline text-left cursor-pointer"
                        >
                          {offer.appName}
                        </button>
                        <div className="text-xs text-[#755F6D] mt-0.5">
                          {offer.accountType} · {offer.duration}
                        </div>
                      </div>
                    </div>
                    {!isEditingRow && (
                      <div className="text-right shrink-0 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => startQuickEdit(offer, 'price')}
                          className="font-mono text-base font-bold text-[#352630] tabular-nums hover:text-[#7A284A] cursor-pointer"
                        >
                          {formatRupiah(offer.costPrice)}
                        </button>
                        <div className="flex items-center justify-end gap-1">
                          <PriceTrendBadge offer={offer} />
                          {isLowestSameDuration && (
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                              Terendah ({canonicalDur})
                            </span>
                          )}
                        </div>
                        {displayedSellPrice !== null ? (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(offer, 'selling')}
                            className="block ml-auto text-[11px] font-mono font-semibold text-[#7A284A] tabular-nums hover:underline cursor-pointer"
                          >
                            Jual: {formatRupiah(displayedSellPrice)} (+{displayedMarginPct}%,{' '}
                            {displayedProfit !== null && displayedProfit >= 0 ? '+' : ''}
                            {displayedProfit !== null ? formatRupiah(displayedProfit) : ''})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(offer, 'selling')}
                            className="block ml-auto text-[11px] text-[#B39CA9] hover:text-[#7A284A] italic cursor-pointer"
                          >
                            + Set Harga Jual
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditingRow ? (
                    <div className="pt-2.5 border-t border-[#EFE1E7] space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#755F6D]">
                            Harga Modal (Rp)
                          </label>
                          <input
                            type="number"
                            min={1}
                            step={500}
                            autoFocus={focusTarget === 'price'}
                            value={draftPrice}
                            onChange={(e) => handleDraftCostChange(e.target.value)}
                            onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                            className="w-full px-3 py-2 text-sm font-mono font-semibold bg-white border border-[#7A284A] rounded-xl focus:outline-none tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#7A284A]">
                            Harga Jual (Rp)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            autoFocus={focusTarget === 'selling'}
                            value={draftSellingPrice}
                            onChange={(e) => handleDraftSellingChange(e.target.value)}
                            onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                            placeholder="Opsional"
                            className="w-full px-3 py-2 text-sm font-mono font-semibold text-[#7A284A] bg-white border border-[#ECA9C4] rounded-xl focus:outline-none focus:border-[#7A284A] tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-1.5 text-[#352630] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draftAutoCalc}
                            onChange={handleToggleDraftAutoCalc}
                            className="w-3.5 h-3.5 accent-[#7A284A] cursor-pointer"
                          />
                          <span>Auto hitung dari modal</span>
                        </label>
                        <div className="inline-flex items-center gap-1 bg-white border border-[#EFE1E7] rounded-lg px-2 py-1">
                          <span className="text-[#755F6D]">Markup +</span>
                          <input
                            type="number"
                            min={0}
                            max={1000}
                            value={draftMarkupPct}
                            onChange={(e) => handleDraftMarkupChange(e.target.value)}
                            aria-label="Persentase markup mobile"
                            className="w-12 text-right font-mono font-semibold text-[#7A284A] tabular-nums focus:outline-none"
                          />
                          <span className="text-[#755F6D]">%</span>
                        </div>
                      </div>
                      {quickError && (
                        <span className="block text-[11px] text-[#7A284A] font-medium">
                          {quickError}
                        </span>
                      )}
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#755F6D]">
                          Catatan
                        </label>
                        <input
                          type="text"
                          autoFocus={focusTarget === 'notes'}
                          value={draftNotes}
                          onChange={(e) => setDraftNotes(e.target.value)}
                          onKeyDown={(e) => handleQuickKeyDown(e, offer.id)}
                          placeholder="Catatan kecil..."
                          className="w-full px-3 py-2 text-xs bg-white border border-[#EFE1E7] rounded-xl focus:outline-none focus:border-[#7A284A]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cancelQuickEdit}
                          className="px-3 py-1.5 text-xs font-medium text-[#755F6D] bg-white border border-[#EFE1E7] rounded-lg cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => saveQuickEdit(offer.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#7A284A] rounded-lg cursor-pointer"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="pt-2.5 border-t border-[#EFE1E7] text-xs text-[#755F6D] space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>Supplier:</span>
                          {fh ? (
                            <button
                              type="button"
                              onClick={() => onSelectFH(fh.id)}
                              className="font-semibold text-[#352630] hover:text-[#7A284A] hover:underline cursor-pointer inline-flex items-center gap-1"
                            >
                              {fh.name}
                              {fh.isFavorite && (
                                <Heart className="w-3 h-3 fill-[#ECA9C4] text-[#7A284A]" />
                              )}
                            </button>
                          ) : (
                            '-'
                          )}
                          <span>· Update {formatDateShort(offer.updatedAt)}</span>
                          {needsReview && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#FFF1BD] text-[#845900]">
                              Needs Review
                            </span>
                          )}
                        </div>
                        {offer.warranty && <div>Garansi: {offer.warranty}</div>}
                        {offer.notes && <div className="italic">{offer.notes}</div>}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {needsReview && (
                          <button
                            type="button"
                            onClick={() => onMarkReviewed(offer)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] rounded-lg cursor-pointer inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            Reviewed
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startQuickEdit(offer, 'price')}
                          className="px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8]/70 rounded-lg cursor-pointer"
                        >
                          Edit Cepat
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateOffer(offer)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF]/70 rounded-lg cursor-pointer inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Duplikat
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditOffer(offer)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOffer(offer)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] rounded-lg cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>

          {/* Pagination & Select-All Filtered Helper */}
          {filteredOffers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-[#EFE1E7] text-xs">
              <div className="flex flex-wrap items-center gap-2.5 text-[#755F6D]">
                <span>Tampilkan:</span>
                <select
                  aria-label="Jumlah penawaran per halaman"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-2.5 py-1 font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-lg text-[#352630] cursor-pointer"
                >
                  <option value={25}>25 / hal</option>
                  <option value={50}>50 / hal</option>
                  <option value={100}>100 / hal</option>
                  <option value={0}>Semua ({filteredOffers.length})</option>
                </select>
                <span className="tabular-nums">
                  ({paginatedOffers.length} dari {filteredOffers.length})
                </span>
                {allVisibleSelected &&
                  filteredOffers.length > paginatedOffers.length &&
                  selectedIds.size < filteredOffers.length && (
                    <button
                      type="button"
                      onClick={selectAllFiltered}
                      className="font-semibold text-[#7A284A] hover:underline cursor-pointer"
                    >
                      Pilih semua {filteredOffers.length} hasil filter
                    </button>
                  )}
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

      {/* Floating Bulk Action Bar & Menu */}
      {selectedIds.size > 0 && (
        <div
          ref={bulkMenuRef}
          role="region"
          aria-label="Bulk Action penawaran terpilih"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)]"
        >
          {bulkMenuOpen && (
            <div
              role="menu"
              aria-label="Menu Bulk Action"
              className="absolute bottom-full right-0 mb-2.5 w-64 p-1.5 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_14px_34px_-8px_rgba(53,38,48,0.22)] space-y-0.5"
            >
              <button
                type="button"
                role="menuitem"
                disabled={bulkBusy}
                onClick={() => void handleBulkReviewAction('reviewed')}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold text-[#1C5480] hover:bg-[#DCEEFF]/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-4 h-4 shrink-0" />
                <div>
                  <div>Tandai Reviewed</div>
                  <div className="text-[11px] font-normal text-[#755F6D]">
                    Perbarui tanggal review ke hari ini
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={bulkBusy}
                onClick={() => void handleBulkReviewAction('needs_review')}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold text-[#845900] hover:bg-[#FFF1BD]/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <Clock className="w-4 h-4 shrink-0" />
                <div>
                  <div>Tandai Needs Review</div>
                  <div className="text-[11px] font-normal text-[#755F6D]">
                    Tandai untuk dicek ulang harganya
                  </div>
                </div>
              </button>

              <div className="my-1 border-t border-[#EFE1E7]" />

              <button
                type="button"
                role="menuitem"
                disabled={bulkBusy}
                onClick={handleBulkDeleteAction}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold text-[#7A284A] hover:bg-[#F8DDE8]/80 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <div>
                  <div>Hapus Terpilih ({selectedIds.size})</div>
                  <div className="text-[11px] font-normal text-[#755F6D]">
                    Hapus permanen penawaran yang dicentang
                  </div>
                </div>
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#ECA9C4] shadow-[0_12px_32px_-8px_rgba(122,40,74,0.28)]">
            <div className="flex items-center gap-2 pl-1 pr-2 border-r border-[#EFE1E7] whitespace-nowrap">
              <span className="font-mono text-sm font-bold text-[#7A284A] tabular-nums">
                {selectedIds.size}
              </span>
              <span className="text-xs font-semibold text-[#352630]">dipilih</span>
            </div>

            <button
              type="button"
              disabled={bulkBusy}
              aria-haspopup="menu"
              aria-expanded={bulkMenuOpen}
              onClick={() => setBulkMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Bulk Action</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  bulkMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              disabled={bulkBusy}
              onClick={clearSelection}
              aria-label="Batalkan pilihan"
              title="Batalkan semua pilihan"
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#755F6D] hover:text-[#352630] hover:bg-[#F8DDE8]/50 rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Batal</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
