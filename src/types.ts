export type ContactPlatform =
  | 'Telegram'
  | 'WhatsApp'
  | 'X'
  | 'Instagram'
  | 'Discord'
  | 'Lainnya';

export type FHStatus = 'Aktif' | 'Nonaktif';

export interface QrisParsedInfo {
  rawPayload: string;
  isValidQris: boolean;
  merchantName?: string;
  merchantCity?: string;
  nmid?: string;
  acquirer?: string;
  scannedAt: number;
}

export interface FH {
  id: string;
  name: string;
  adminName: string;
  adminUsername: string;
  contactPlatform: ContactPlatform;
  contactLink: string;
  groupLink: string;
  groupId: string;
  qrisImage: string;
  qrisData?: QrisParsedInfo;
  notes: string;
  tags: string[];
  status: FHStatus;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PriceHistoryEntry {
  price: number;
  changedAt: number;
}

export interface Offer {
  id: string;
  fhId: string;
  appName: string;
  accountType: string;
  duration: string;
  costPrice: number;
  sellingPrice?: number;
  markupPercent?: number;
  autoCalculateSellingPrice?: boolean;
  priceHistory?: PriceHistoryEntry[];
  devicePlatform?: string;
  warranty?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface TagDefinition {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export type NavSection =
  | 'dashboard'
  | 'fh-list'
  | 'fh-detail'
  | 'compare'
  | 'offers'
  | 'apps'
  | 'tag-manager';

export type AppCategory =
  | 'Streaming App'
  | 'Music App'
  | 'Editing App'
  | 'Edu App'
  | 'Ceki & Lain-lain';

export interface AppPlanItem {
  duration: string;
  priceLabel: string;
}

export interface AppPlanGroup {
  planName: string;
  items: AppPlanItem[];
}

export interface AppCatalogItem {
  name: string;
  category: AppCategory;
  plans: AppPlanGroup[];
  notes?: string;
}

export interface DatabaseState {
  fhs: FH[];
  offers: Offer[];
  tagDefinitions?: TagDefinition[];
}
