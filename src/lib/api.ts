import type { DatabaseState, FH, Offer, QrisParsedInfo, TagDefinition } from '../types';

export interface AuthSession {
  token: string;
  email: string;
}

export async function fetchAuthStatus(): Promise<{ configured: boolean }> {
  const res = await fetch('/api/auth/status');
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Gagal memeriksa status login.'
    );
  }
  return { configured: Boolean(payload?.configured) };
}

export async function setupAdminAccount(
  email: string,
  password: string
): Promise<AuthSession> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Gagal menyimpan akun admin.'
    );
  }
  return payload as AuthSession;
}

export async function loginAdminAccount(
  email: string,
  password: string
): Promise<AuthSession> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Email atau password salah.'
    );
  }
  return payload as AuthSession;
}

async function apiFetch<T>(
  token: string,
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Terjadi kesalahan saat menghubungi server.'
    );
  }
  return payload as T;
}

export function fetchDatabase(token: string): Promise<DatabaseState> {
  return apiFetch<DatabaseState>(token, '/api/database');
}

export function apiCreateFH(
  token: string,
  data: Omit<FH, 'id' | 'createdAt' | 'updatedAt'>
): Promise<FH> {
  return apiFetch<FH>(token, '/api/fhs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function apiUpdateFH(
  token: string,
  fhId: string,
  data:
    | Partial<Omit<FH, 'id' | 'createdAt' | 'updatedAt'>>
    | { qrisImage: string; qrisData: QrisParsedInfo | null }
): Promise<FH> {
  return apiFetch<FH>(token, `/api/fhs/${encodeURIComponent(fhId)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function apiDeleteFH(token: string, fhId: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(token, `/api/fhs/${encodeURIComponent(fhId)}`, {
    method: 'DELETE',
  });
}

export function apiCreateOffer(
  token: string,
  data: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Offer> {
  return apiFetch<Offer>(token, '/api/offers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export type OfferUpdatePayload = Partial<
  Omit<Offer, 'id' | 'createdAt' | 'updatedAt' | 'sellingPrice' | 'markupPercent'>
> & {
  sellingPrice?: number | null;
  markupPercent?: number | null;
};

export function apiUpdateOffer(
  token: string,
  offerId: string,
  data: OfferUpdatePayload
): Promise<Offer> {
  return apiFetch<Offer>(token, `/api/offers/${encodeURIComponent(offerId)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function apiDeleteOffer(token: string, offerId: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(token, `/api/offers/${encodeURIComponent(offerId)}`, {
    method: 'DELETE',
  });
}

export function apiBulkUpdateOffersReview(
  token: string,
  offerIds: string[],
  status: 'reviewed' | 'needs_review',
  thresholdDays = 14
): Promise<{ offers: Offer[] }> {
  return apiFetch<{ offers: Offer[] }>(token, '/api/offers/bulk-review', {
    method: 'POST',
    body: JSON.stringify({ offerIds, status, thresholdDays }),
  });
}

export function apiBulkDeleteOffers(
  token: string,
  offerIds: string[]
): Promise<{ ok: boolean; deletedIds: string[] }> {
  return apiFetch<{ ok: boolean; deletedIds: string[] }>(token, '/api/offers/bulk-delete', {
    method: 'POST',
    body: JSON.stringify({ offerIds }),
  });
}

export function apiBulkApplyMargin(
  token: string,
  offerIds: string[],
  markupPercent: number,
  rounding: 'none' | '500' | '1000',
  autoCalculateSellingPrice = true
): Promise<{ offers: Offer[] }> {
  return apiFetch<{ offers: Offer[] }>(token, '/api/offers/bulk-margin', {
    method: 'POST',
    body: JSON.stringify({
      offerIds,
      markupPercent,
      rounding,
      autoCalculateSellingPrice,
    }),
  });
}

export interface BulkCreateOfferPayload {
  appName: string;
  accountType: string;
  duration: string;
  costPrice: number;
  sellingPrice?: number;
  markupPercent?: number;
  autoCalculateSellingPrice?: boolean;
  devicePlatform?: string;
  warranty?: string;
  notes?: string;
}

export function apiBulkCreateOffers(
  token: string,
  fhId: string,
  items: BulkCreateOfferPayload[]
): Promise<{ offers: Offer[] }> {
  return apiFetch<{ offers: Offer[] }>(token, '/api/offers/bulk-create', {
    method: 'POST',
    body: JSON.stringify({ fhId, items }),
  });
}

export function apiCreateTag(
  token: string,
  data: { name: string; color: string }
): Promise<TagDefinition> {
  return apiFetch<TagDefinition>(token, '/api/tags', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function apiUpdateTag(
  token: string,
  tagId: string,
  data: { name?: string; color?: string }
): Promise<{ tag: TagDefinition; fhs: FH[] }> {
  return apiFetch<{ tag: TagDefinition; fhs: FH[] }>(
    token,
    `/api/tags/${encodeURIComponent(tagId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    }
  );
}

export function apiDeleteTag(
  token: string,
  tagId: string
): Promise<{ ok: boolean; deletedId: string; fhs: FH[] }> {
  return apiFetch<{ ok: boolean; deletedId: string; fhs: FH[] }>(
    token,
    `/api/tags/${encodeURIComponent(tagId)}`,
    {
      method: 'DELETE',
    }
  );
}

export function apiImportDatabase(
  token: string,
  data: DatabaseState,
  mode: 'replace' | 'merge'
): Promise<DatabaseState> {
  return apiFetch<DatabaseState>(token, '/api/database/import', {
    method: 'POST',
    body: JSON.stringify({ data, mode }),
  });
}
