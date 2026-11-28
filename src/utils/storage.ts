import { DatabaseState, FH, Offer, PriceHistoryEntry, TagDefinition } from '../types';

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const SUPPLIER_TAG_PRESETS = [
  'Trusted',
  'Fast Response',
  'Best Price',
  'Favorite',
  'Slow Response',
  'Needs Review',
] as const;

export const TAG_COLOR_PRESETS: { label: string; hex: string }[] = [
  { label: 'Soft Pink', hex: '#F8DDE8' },
  { label: 'Rose Pink', hex: '#ECA9C4' },
  { label: 'Baby Blue', hex: '#DCEEFF' },
  { label: 'Butter Yellow', hex: '#FFF1BD' },
  { label: 'Mint Sage', hex: '#DDF5E5' },
  { label: 'Lavender', hex: '#ECE4FF' },
  { label: 'Warm Peach', hex: '#FFE3D3' },
  { label: 'Cherry Maroon', hex: '#7A284A' },
];

export function normalizeHexColor(hex: string | undefined, fallback = '#F8DDE8'): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = normalizeHexColor(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  weightB: number
): [number, number, number] {
  const wA = 1 - weightB;
  return [
    Math.round(a[0] * wA + b[0] * weightB),
    Math.round(a[1] * wA + b[1] * weightB),
    Math.round(a[2] * wA + b[2] * weightB),
  ];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0'))
      .join('')
  );
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(lum1: number, lum2: number): number {
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function computeTagColors(hex: string): {
  backgroundColor: string;
  borderColor: string;
  color: string;
} {
  const rgb = parseHexRgb(hex);
  const lum = relativeLuminance(rgb);
  const white: [number, number, number] = [255, 255, 255];
  const darkInk: [number, number, number] = [53, 38, 48]; // #352630

  // If the user selected a light pastel swatch, use it directly as the pill wash;
  // if they selected a vibrant/dark color (e.g. #7A284A or #059669), soften into a pastel tint.
  const bgRgb = lum >= 0.45 ? rgb : mixRgb(rgb, white, 0.85);
  const borderRgb = lum >= 0.45 ? mixRgb(rgb, darkInk, 0.22) : mixRgb(rgb, white, 0.58);

  // Pick a deep, tinted ink color with guaranteed WCAG AA contrast (>= 4.8:1)
  let textRgb = lum >= 0.45 ? mixRgb(rgb, darkInk, 0.78) : mixRgb(rgb, darkInk, 0.25);
  const bgLum = relativeLuminance(bgRgb);
  if (contrastRatio(bgLum, relativeLuminance(textRgb)) < 4.8) {
    textRgb = darkInk;
  }

  return {
    backgroundColor: rgbToHex(bgRgb),
    borderColor: rgbToHex(borderRgb),
    color: rgbToHex(textRgb),
  };
}

export function getTagBadgeClass(tag: string): string {
  const t = tag.trim().toLowerCase();
  if (t.includes('trusted') || t.includes('favorite') || t.includes('favorit')) {
    return 'bg-[#F8DDE8] text-[#7A284A] border-[#ECA9C4]';
  }
  if (t.includes('fast')) {
    return 'bg-[#DCEEFF] text-[#1C5480] border-[#B6D9FA]';
  }
  if (t.includes('best') || t.includes('murah') || t.includes('price')) {
    return 'bg-[#FFF1BD] text-[#845900] border-[#F0D98B]';
  }
  if (t.includes('slow') || t.includes('review')) {
    return 'bg-[#FFF1BD]/80 text-[#7A284A] border-[#ECA9C4]';
  }
  return 'bg-[#FFFBF7] text-[#352630] border-[#EFE1E7]';
}

export function getTagBadgeProps(
  tag: string,
  tagDefinitions?: TagDefinition[]
): {
  className: string;
  style?: { backgroundColor: string; borderColor: string; color: string };
} {
  if (tagDefinitions && tagDefinitions.length > 0) {
    const match = tagDefinitions.find(
      (def) => def.name.trim().toLowerCase() === tag.trim().toLowerCase()
    );
    if (match) {
      return {
        className: '',
        style: computeTagColors(match.color),
      };
    }
  }
  return {
    className: getTagBadgeClass(tag),
  };
}

export function daysSinceUpdate(timestamp: number): number {
  const diff = Math.max(0, Date.now() - timestamp);
  return Math.floor(diff / 86400000);
}

export function isOfferNeedsReview(
  offer: { updatedAt: number },
  thresholdDays: number
): boolean {
  return Date.now() - offer.updatedAt > thresholdDays * 86400000;
}

export function formatDateShort(timestamp: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export async function compressQrisImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size < 350_000) {
          resolve(result);
          return;
        }
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function exportDatabaseToFile(state: DatabaseState): void {
  const payload = {
    app: "Nana's FH Database",
    version: 2,
    exportedAt: new Date().toISOString(),
    fhs: state.fhs,
    offers: state.offers,
    tagDefinitions: state.tagDefinitions || [],
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nana-fh-database-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const VALID_PLATFORMS = new Set([
  'Telegram',
  'WhatsApp',
  'X',
  'Instagram',
  'Discord',
  'Lainnya',
]);

export function parseBackupJson(rawText: string): DatabaseState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan format JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file JSON tidak dikenali.');
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.fhs) || !Array.isArray(record.offers)) {
    throw new Error('File JSON harus berisi daftar "fhs" dan "offers".');
  }

  const timestamp = Date.now();

  const fhs: FH[] = record.fhs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item): FH | null => {
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const adminName = typeof item.adminName === 'string' ? item.adminName.trim() : '';
      if (!name || !adminName) return null;

      const platform =
        typeof item.contactPlatform === 'string' && VALID_PLATFORMS.has(item.contactPlatform)
          ? (item.contactPlatform as FH['contactPlatform'])
          : 'Lainnya';

      const fh: FH = {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateId('fh'),
        name,
        adminName,
        adminUsername: typeof item.adminUsername === 'string' ? item.adminUsername : '',
        contactPlatform: platform,
        contactLink: typeof item.contactLink === 'string' ? item.contactLink : '',
        groupLink: typeof item.groupLink === 'string' ? item.groupLink : '',
        groupId: typeof item.groupId === 'string' ? item.groupId : '',
        qrisImage: typeof item.qrisImage === 'string' ? item.qrisImage : '',
        notes: typeof item.notes === 'string' ? item.notes : '',
        tags: Array.isArray(item.tags)
          ? item.tags
              .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
              .map((t) => t.trim())
          : [],
        status: item.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        isFavorite: Boolean(item.isFavorite),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : timestamp,
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : timestamp,
      };

      if (item.qrisData && typeof item.qrisData === 'object') {
        const qd = item.qrisData as Record<string, unknown>;
        if (typeof qd.rawPayload === 'string' && qd.rawPayload.trim()) {
          fh.qrisData = {
            rawPayload: qd.rawPayload,
            isValidQris: Boolean(qd.isValidQris),
            merchantName: typeof qd.merchantName === 'string' ? qd.merchantName : undefined,
            merchantCity: typeof qd.merchantCity === 'string' ? qd.merchantCity : undefined,
            nmid: typeof qd.nmid === 'string' ? qd.nmid : undefined,
            acquirer: typeof qd.acquirer === 'string' ? qd.acquirer : undefined,
            scannedAt: typeof qd.scannedAt === 'number' ? qd.scannedAt : timestamp,
          };
        }
      }

      return fh;
    })
    .filter((item): item is FH => item !== null);

  const validFhIds = new Set(fhs.map((f) => f.id));

  const offers: Offer[] = record.offers
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const appName = typeof item.appName === 'string' ? item.appName.trim() : '';
      const fhId = typeof item.fhId === 'string' ? item.fhId.trim() : '';
      const accountType = typeof item.accountType === 'string' ? item.accountType.trim() : '';
      const duration = typeof item.duration === 'string' ? item.duration.trim() : '';
      const costPrice = Number(item.costPrice);

      if (!appName || !fhId || !validFhIds.has(fhId) || !accountType || !duration || !Number.isFinite(costPrice) || costPrice < 0) {
        return null;
      }

      let parsedHistory: PriceHistoryEntry[] | undefined;
      if (Array.isArray(item.priceHistory)) {
        parsedHistory = item.priceHistory
          .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
          .map((h) => ({
            price: Math.round(Number(h.price)),
            changedAt: typeof h.changedAt === 'number' ? h.changedAt : timestamp,
          }))
          .filter((h) => Number.isFinite(h.price) && h.price >= 0)
          .slice(0, 10);
      }

      const offer: Offer = {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateId('off'),
        fhId,
        appName,
        accountType,
        duration,
        costPrice,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : timestamp,
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : timestamp,
      };
      if (typeof item.sellingPrice === 'number' && Number.isFinite(item.sellingPrice) && item.sellingPrice >= 0) {
        offer.sellingPrice = Math.round(item.sellingPrice);
      }
      if (typeof item.markupPercent === 'number' && Number.isFinite(item.markupPercent) && item.markupPercent >= 0) {
        offer.markupPercent = Math.round(item.markupPercent * 100) / 100;
      }
      if (item.autoCalculateSellingPrice) {
        offer.autoCalculateSellingPrice = true;
      }
      if (parsedHistory && parsedHistory.length > 0) {
        offer.priceHistory = parsedHistory;
      }
      if (typeof item.devicePlatform === 'string' && item.devicePlatform.trim()) {
        offer.devicePlatform = item.devicePlatform.trim();
      }
      if (typeof item.warranty === 'string' && item.warranty.trim()) {
        offer.warranty = item.warranty.trim();
      }
      if (typeof item.notes === 'string' && item.notes.trim()) {
        offer.notes = item.notes.trim();
      }
      return offer;
    })
    .filter((item): item is Offer => item !== null);

  let parsedTags: TagDefinition[] | undefined;
  if (Array.isArray(record.tagDefinitions)) {
    const seenNames = new Set<string>();
    parsedTags = [];
    for (const item of record.tagDefinitions) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 32) : '';
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      parsedTags.push({
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : generateId('tag'),
        name,
        color: normalizeHexColor(typeof obj.color === 'string' ? obj.color : undefined),
        createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : timestamp,
        updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : timestamp,
      });
    }
  }

  return { fhs, offers, tagDefinitions: parsedTags };
}

const REVIEW_THRESHOLD_STORAGE_KEY = 'nana_fh_review_threshold_days';

export function getStoredReviewThresholdDays(fallback = 14): number {
  try {
    const raw = window.localStorage.getItem(REVIEW_THRESHOLD_STORAGE_KEY);
    if (!raw) return fallback;
    const num = Math.round(Number(raw));
    if (Number.isFinite(num) && num >= 1 && num <= 365) return num;
  } catch {
    // Ignore storage access errors
  }
  return fallback;
}

export function saveReviewThresholdDays(days: number): void {
  try {
    const clamped = Math.max(1, Math.min(365, Math.round(days)));
    window.localStorage.setItem(REVIEW_THRESHOLD_STORAGE_KEY, String(clamped));
  } catch {
    // Ignore storage access errors
  }
}

export function durationSortRank(duration: string): number {
  const lower = duration.trim().toLowerCase();
  if (!lower) return 999999;
  if (lower.includes('lifetime') || lower.includes('permanen') || lower.includes('selamanya')) {
    return 100000;
  }
  const numMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  const qty = numMatch ? Number(numMatch[1].replace(',', '.')) : 1;
  if (lower.includes('jam') || lower.includes('hour')) return qty / 24;
  if (lower.includes('hari') || lower.includes('day') || /\b\d+\s*(?:h|hr|d)\b/.test(lower)) {
    return qty;
  }
  if (lower.includes('minggu') || lower.includes('mgg') || lower.includes('week')) {
    return qty * 7;
  }
  if (lower.includes('bulan') || lower.includes('bln') || lower.includes('month') || /\b\d+\s*m\b/.test(lower)) {
    return qty * 30;
  }
  if (lower.includes('tahun') || lower.includes('thn') || lower.includes('year') || /\b\d+\s*y\b/.test(lower)) {
    return qty * 365;
  }
  return 50000;
}

export const STANDARD_DURATION_OPTIONS = [
  { value: '1 Hari', label: '1 Hari (1 Day)' },
  { value: '7 Hari', label: '7 Hari (7 Days)' },
  { value: '1 Bulan', label: '1 Bulan (1 Month)' },
  { value: '1 Tahun', label: '1 Tahun (1 Year)' },
  { value: 'Lifetime', label: 'Lifetime' },
] as const;

export function normalizeDurationKey(duration: string): string {
  const trimmed = duration.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();

  if (/^(lifetime|permanen|selamanya)$/.test(lower)) {
    return 'Lifetime';
  }
  if (/^1\s*(hari|hr|h|day|days|d)$/.test(lower)) {
    return '1 Hari';
  }
  if (/^(7\s*(hari|hr|h|day|days|d)|1\s*(minggu|mgg|week|weeks|w))$/.test(lower)) {
    return '7 Hari';
  }
  if (/^(1\s*(bulan|bln|month|months|m)|30\s*(hari|hr|h|day|days|d))$/.test(lower)) {
    return '1 Bulan';
  }
  if (/^(1\s*(tahun|thn|year|years|y)|12\s*(bulan|bln|month|months|m))$/.test(lower)) {
    return '1 Tahun';
  }

  const unitMatch = lower.match(
    /^(\d+)\s*(hari|hr|h|day|days|d|minggu|mgg|week|weeks|bulan|bln|month|months|tahun|thn|year|years|jam|hour|hours)$/
  );
  if (unitMatch) {
    const qty = unitMatch[1];
    const rawUnit = unitMatch[2];
    if (/^(hari|hr|h|day|days|d)$/.test(rawUnit)) return `${qty} Hari`;
    if (/^(minggu|mgg|week|weeks)$/.test(rawUnit)) return `${qty} Minggu`;
    if (/^(bulan|bln|month|months)$/.test(rawUnit)) return `${qty} Bulan`;
    if (/^(tahun|thn|year|years)$/.test(rawUnit)) return `${qty} Tahun`;
    if (/^(jam|hour|hours)$/.test(rawUnit)) return `${qty} Jam`;
  }

  return trimmed;
}

export function matchesDurationFilter(offerDuration: string, filterValue: string): boolean {
  if (!filterValue || filterValue === 'Semua') return true;
  return (
    normalizeDurationKey(offerDuration).toLowerCase() ===
    normalizeDurationKey(filterValue).toLowerCase()
  );
}

export function formatDurationOptionLabel(durationKey: string): string {
  const standard = STANDARD_DURATION_OPTIONS.find(
    (opt) => opt.value.toLowerCase() === durationKey.toLowerCase()
  );
  return standard ? standard.label : durationKey;
}

export interface DurationFilterOptionGroup {
  standard: { value: string; label: string; count: number }[];
  other: { value: string; label: string; count: number }[];
}

export function buildDurationFilterOptions(offers: Offer[]): DurationFilterOptionGroup {
  const counts = new Map<string, { label: string; count: number }>();
  for (const offer of offers) {
    const canonical = normalizeDurationKey(offer.duration);
    if (!canonical) continue;
    const key = canonical.toLowerCase();
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { label: canonical, count: 1 });
    }
  }

  const standardKeys = new Set(
    STANDARD_DURATION_OPTIONS.map((opt) => opt.value.toLowerCase())
  );

  const standard = STANDARD_DURATION_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    count: counts.get(opt.value.toLowerCase())?.count ?? 0,
  }));

  const other = Array.from(counts.entries())
    .filter(([key]) => !standardKeys.has(key))
    .map(([, item]) => ({
      value: item.label,
      label: item.label,
      count: item.count,
    }))
    .sort((a, b) => durationSortRank(a.value) - durationSortRank(b.value) || a.value.localeCompare(b.value));

  return { standard, other };
}

export interface MarginConfig {
  enabled: boolean;
  mode: 'nominal' | 'percent';
  value: number;
  rounding: 'none' | '500' | '1000';
}

export function calculateSellingPrice(costPrice: number, config: MarginConfig): number {
  const base = Math.max(0, costPrice);
  const raw =
    config.mode === 'percent'
      ? base * (1 + Math.max(0, config.value) / 100)
      : base + Math.max(0, config.value);

  if (config.rounding === '500') {
    return Math.ceil(raw / 500) * 500;
  }
  if (config.rounding === '1000') {
    return Math.ceil(raw / 1000) * 1000;
  }
  return Math.round(raw);
}

export function calculateSuggestedSellingPrice(
  costPrice: number,
  markupPercent: number,
  rounding: MarginConfig['rounding'] = 'none'
): number {
  return calculateSellingPrice(costPrice, {
    enabled: true,
    mode: 'percent',
    value: Math.max(0, markupPercent),
    rounding,
  });
}

export function calculateMarkupPercent(costPrice: number, sellingPrice: number): number {
  if (!Number.isFinite(costPrice) || costPrice <= 0 || !Number.isFinite(sellingPrice)) {
    return 0;
  }
  return Math.round(((sellingPrice - costPrice) / costPrice) * 1000) / 10;
}

function escapeCsvCell(value: string | number | undefined): string {
  let str = value === undefined || value === null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface ExportOfferRow {
  offer: Offer;
  fhName: string;
  estimatedSellingPrice?: number;
}

export function exportOffersToCsv(
  rows: ExportOfferRow[],
  filenamePrefix = 'pricelist-nana-fh'
): void {
  const includeSelling = rows.some(
    (r) => typeof r.estimatedSellingPrice === 'number' || typeof r.offer.sellingPrice === 'number'
  );
  const headers = [
    'Aplikasi',
    'Supplier (FH)',
    'Jenis Akun',
    'Durasi',
    'Harga Modal (Rp)',
    ...(includeSelling ? ['Harga Jual (Rp)', 'Estimasi Profit (Rp)', 'Margin (%)'] : []),
    'Platform',
    'Garansi',
    'Catatan',
    'Terakhir Diperbarui',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    const { offer, fhName, estimatedSellingPrice } = row;
    const cells: (string | number | undefined)[] = [
      offer.appName,
      fhName,
      offer.accountType,
      offer.duration,
      offer.costPrice,
    ];
    if (includeSelling) {
      const sell =
        typeof estimatedSellingPrice === 'number'
          ? estimatedSellingPrice
          : typeof offer.sellingPrice === 'number'
          ? offer.sellingPrice
          : offer.costPrice;
      const pct = calculateMarkupPercent(offer.costPrice, sell);
      cells.push(sell, sell - offer.costPrice, `${pct}%`);
    }
    cells.push(
      offer.devicePlatform || '',
      offer.warranty || '',
      offer.notes || '',
      formatDateShort(offer.updatedAt)
    );
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${dateStr}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatOffersAsPricelistText(rows: ExportOfferRow[]): string {
  const grouped = new Map<string, ExportOfferRow[]>();
  for (const row of rows) {
    const key = row.offer.appName.trim();
    const list = grouped.get(key) || [];
    list.push(row);
    grouped.set(key, list);
  }

  const sections: string[] = [];
  for (const [appName, appRows] of grouped.entries()) {
    const lines = [`*${appName.toUpperCase()}*`];
    for (const { offer, fhName, estimatedSellingPrice } of appRows) {
      const priceToShow =
        typeof estimatedSellingPrice === 'number'
          ? estimatedSellingPrice
          : typeof offer.sellingPrice === 'number'
          ? offer.sellingPrice
          : offer.costPrice;
      const priceStr = formatRupiah(priceToShow);
      const extraParts: string[] = [];
      if (offer.warranty) extraParts.push(offer.warranty);
      if (fhName) extraParts.push(fhName);
      const extra = extraParts.length > 0 ? ` (${extraParts.join(' · ')})` : '';
      lines.push(`• ${offer.accountType} · ${offer.duration} : ${priceStr}${extra}`);
    }
    sections.push(lines.join('\n'));
  }

  return sections.join('\n\n');
}

export interface ParsedPricelistDraft {
  tempId: string;
  selected: boolean;
  appName: string;
  accountType: string;
  duration: string;
  costPrice: number;
  devicePlatform: string;
  warranty: string;
  notes: string;
}

function parseIndonesianPriceToken(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/^rp\.?\s*/i, '');
  const kMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*(k|rb|ribu)\b/);
  if (kMatch) {
    const num = Number(kMatch[1].replace(',', '.'));
    if (Number.isFinite(num) && num > 0) return Math.round(num * 1000);
  }
  const jtMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*(jt|juta)\b/);
  if (jtMatch) {
    const num = Number(jtMatch[1].replace(',', '.'));
    if (Number.isFinite(num) && num > 0) return Math.round(num * 1000000);
  }
  const digits = cleaned.replace(/[.\s]/g, '').replace(/,00$/, '');
  if (/^\d+$/.test(digits)) {
    const num = Number(digits);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return null;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeTextLine(raw: string): string {
  return raw
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/^[\s•\-*📌⛔️🎀🌸🧺୨୧⊱⊰~—–]+/, '')
    .replace(/[୨୧⊱⊰*~]+$/g, '')
    .trim();
}

export function parsePricelistTextOrCsv(
  rawText: string,
  knownAppNames: string[] = []
): ParsedPricelistDraft[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // 1. Detect structured CSV / TSV / Pipe table
  const firstLine = lines[0];
  const looksDelimited =
    (firstLine.includes('|') || firstLine.includes('\t') || firstLine.split(',').length >= 4) &&
    lines.length >= 1;

  if (looksDelimited) {
    const delimiter = firstLine.includes('|')
      ? '|'
      : firstLine.includes('\t')
      ? '\t'
      : ',';
    const drafts: ParsedPricelistDraft[] = [];

    lines.forEach((line, idx) => {
      const cols = splitCsvLine(line, delimiter);
      if (cols.length < 4) return;
      const headerTest = cols[0].toLowerCase();
      if (
        idx === 0 &&
        (headerTest.includes('aplikasi') || headerTest === 'app' || headerTest === 'appname')
      ) {
        return;
      }
      const price = parseIndonesianPriceToken(cols[3] || '');
      if (!cols[0] || !cols[1] || !cols[2] || !price) return;
      drafts.push({
        tempId: generateId('imp'),
        selected: true,
        appName: cols[0],
        accountType: cols[1],
        duration: cols[2],
        costPrice: price,
        devicePlatform: cols[4] || '',
        warranty: cols[5] || '',
        notes: cols[6] || '',
      });
    });

    if (drafts.length > 0) return drafts;
  }

  // 2. Smart WhatsApp / Padlet Pricelist Text Parser
  const drafts: ParsedPricelistDraft[] = [];
  let currentApp = '';
  let currentType = 'Sharing';
  const sortedKnownApps = [...knownAppNames].sort((a, b) => b.length - a.length);

  for (const rawLine of lines) {
    const clean = normalizeTextLine(rawLine);
    if (!clean) continue;

    // Check if line has a price separator (: or =)
    const priceMatch = clean.match(
      /^(.+?)\s*[:=]\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?\s*(?:k|rb|ribu|jt|juta)|[\d.]+)\b(.*)$/i
    );

    if (priceMatch) {
      const leftPart = normalizeTextLine(priceMatch[1]);
      const price = parseIndonesianPriceToken(priceMatch[2]);
      const trailingNotes = priceMatch[3].replace(/^[\s·\-()]+/, '').trim();

      if (price && price > 0) {
        // Extract duration from leftPart if present
        const durMatch = leftPart.match(
          /(\d+\s*(?:hari|hr|h|minggu|mgg|bulan|bln|tahun|thn|day|days|month|months|year|years)|lifetime|permanen)/i
        );
        let duration = durMatch ? durMatch[1].trim() : '1 Bulan';
        let remainder = durMatch
          ? leftPart.replace(durMatch[0], ' ').replace(/\s+/g, ' ').trim()
          : leftPart;

        // Normalize common Indonesian duration abbreviations
        duration = duration
          .replace(/\bbln\b/i, 'Bulan')
          .replace(/\bthn\b/i, 'Tahun')
          .replace(/\bmgg\b/i, 'Minggu')
          .replace(/\bhr\b/i, 'Hari')
          .replace(/^(\d+)\s*([a-z]+)/i, (_, n, u) => `${n} ${u[0].toUpperCase()}${u.slice(1).toLowerCase()}`);

        let rowApp = currentApp;
        let rowType = currentType;

        if (remainder) {
          const matchedApp = sortedKnownApps.find((k) =>
            remainder.toLowerCase().startsWith(k.toLowerCase())
          );
          if (matchedApp) {
            rowApp = matchedApp;
            const afterApp = remainder.slice(matchedApp.length).trim();
            if (afterApp) rowType = afterApp;
          } else if (!rowApp) {
            rowApp = remainder;
          } else {
            rowType = remainder;
          }
        }

        if (rowApp) {
          drafts.push({
            tempId: generateId('imp'),
            selected: true,
            appName: rowApp,
            accountType: rowType || 'Standard',
            duration,
            costPrice: price,
            devicePlatform: '',
            warranty: '',
            notes: trailingNotes,
          });
        }
        continue;
      }
    }

    // No price on this line: detect App Header or Sub-type Header
    const lower = clean.toLowerCase();
    if (
      lower.startsWith('order =') ||
      lower.startsWith('no refund') ||
      lower.startsWith('akun ') ||
      lower.startsWith('full garansi') ||
      lower.startsWith('support ')
    ) {
      continue;
    }

    const matchedKnownApp = sortedKnownApps.find(
      (k) => lower === k.toLowerCase() || lower.startsWith(k.toLowerCase() + ' ')
    );

    const isUpperHeader =
      clean === clean.toUpperCase() && /[A-Z]{3,}/.test(clean) && clean.length <= 40;

    if (matchedKnownApp) {
      currentApp = matchedKnownApp;
      const extra = clean.slice(matchedKnownApp.length).trim();
      currentType = extra || 'Sharing';
    } else if (isUpperHeader && !/^(NOGAR|FULLGAR|SNK|PAYMENT|STREAMING|EDITING|MUSIC|EDU)/i.test(clean)) {
      currentApp = clean
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
      currentType = 'Sharing';
    } else if (clean.length <= 45) {
      currentType = clean;
    }
  }

  return drafts;
}


