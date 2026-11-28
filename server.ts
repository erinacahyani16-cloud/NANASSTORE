import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bulkApplyOffersMargin,
  bulkCreateOffers,
  bulkDeleteOffers,
  bulkUpdateOffersReviewStatus,
  createFH,
  createOffer,
  createTagDefinition,
  deleteFH,
  deleteOffer,
  deleteTagDefinition,
  getUserDatabase,
  importUserDatabase,
  updateFH,
  updateOffer,
  updateTagDefinition,
} from './src/db/repository.ts';
import {
  claimAdminCredentials,
  getAuthConfigStatus,
  issueAdminToken,
  verifyAdminLogin,
} from './src/lib/admin-auth.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import type {
  ContactPlatform,
  DatabaseState,
  FH,
  FHStatus,
  Offer,
  PriceHistoryEntry,
  QrisParsedInfo,
  TagDefinition,
} from './src/types.ts';

const authAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearAuthRateLimit(ip: string): void {
  authAttempts.delete(ip);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_PLATFORMS = new Set<ContactPlatform>([
  'Telegram',
  'WhatsApp',
  'X',
  'Instagram',
  'Discord',
  'Lainnya',
]);

function sanitizeQrisData(raw: unknown): QrisParsedInfo | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.rawPayload !== 'string' || !obj.rawPayload.trim()) return undefined;
  return {
    rawPayload: obj.rawPayload,
    isValidQris: Boolean(obj.isValidQris),
    merchantName: typeof obj.merchantName === 'string' ? obj.merchantName : undefined,
    merchantCity: typeof obj.merchantCity === 'string' ? obj.merchantCity : undefined,
    nmid: typeof obj.nmid === 'string' ? obj.nmid : undefined,
    acquirer: typeof obj.acquirer === 'string' ? obj.acquirer : undefined,
    scannedAt: typeof obj.scannedAt === 'number' ? obj.scannedAt : Date.now(),
  };
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function sanitizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 32);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= 12) break;
  }
  return result;
}

function sanitizeHexColor(raw: unknown, fallback = '#F8DDE8'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

function sanitizeOptionalPrice(raw: unknown): number | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  const parsed = Math.round(Number(raw));
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

function sanitizeOptionalMarkupPercent(raw: unknown): number | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000) return undefined;
  return Math.round(parsed * 100) / 100;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/status', async (_req, res) => {
    try {
      const status = await getAuthConfigStatus();
      res.json({ configured: status.configured });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memeriksa status login.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/setup', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan. Silakan tunggu beberapa menit.',
      });
    }

    try {
      const body = req.body as Record<string, unknown>;
      const email = asString(body.email).trim().toLowerCase();
      const password = asString(body.password);

      if (!email || !email.includes('@') || email.length > 160) {
        return res.status(400).json({ error: 'Format email tidak valid.' });
      }
      if (!password || password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Password harus 6–128 karakter.' });
      }

      const claimed = await claimAdminCredentials(email, password);
      clearAuthRateLimit(clientIp);
      const token = issueAdminToken(claimed.email);
      res.status(201).json({ token, email: claimed.email });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal mengatur akun admin.';
      const statusCode = message.includes('terkunci') ? 403 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan login gagal. Coba lagi nanti.',
      });
    }

    try {
      const body = req.body as Record<string, unknown>;
      const email = asString(body.email).trim().toLowerCase();
      const password = asString(body.password);

      if (!email || !password) {
        return res.status(400).json({ error: 'Email dan password wajib diisi.' });
      }

      const result = await verifyAdminLogin(email, password);
      if (!result.valid || !result.email) {
        return res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      }

      clearAuthRateLimit(clientIp);
      const token = issueAdminToken(result.email);
      res.json({ token, email: result.email });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memverifikasi login.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/database', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getUserDatabase(req.user!.uid);
      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat database.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/fhs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = asString(body.name).trim();
      const adminName = asString(body.adminName).trim();
      if (!name || !adminName) {
        return res.status(400).json({ error: 'Nama FH dan nama admin wajib diisi.' });
      }

      const rawPlatform = asString(body.contactPlatform, 'Telegram') as ContactPlatform;
      const contactPlatform: ContactPlatform = VALID_PLATFORMS.has(rawPlatform)
        ? rawPlatform
        : 'Lainnya';
      const status: FHStatus = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

      const created = await createFH(req.user!.uid, {
        name,
        adminName,
        adminUsername: asString(body.adminUsername).trim(),
        contactPlatform,
        contactLink: asString(body.contactLink).trim(),
        groupLink: asString(body.groupLink).trim(),
        groupId: asString(body.groupId).trim(),
        qrisImage: asString(body.qrisImage),
        qrisData: sanitizeQrisData(body.qrisData),
        notes: asString(body.notes).trim(),
        tags: sanitizeTags(body.tags),
        status,
        isFavorite: Boolean(body.isFavorite),
      });

      res.status(201).json(created);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan FH.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/fhs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const fhId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const patch: Record<string, unknown> = {};

      if ('name' in body) {
        const name = asString(body.name).trim();
        if (!name) return res.status(400).json({ error: 'Nama FH tidak boleh kosong.' });
        patch.name = name;
      }
      if ('adminName' in body) {
        const adminName = asString(body.adminName).trim();
        if (!adminName) return res.status(400).json({ error: 'Nama admin tidak boleh kosong.' });
        patch.adminName = adminName;
      }
      if ('adminUsername' in body) patch.adminUsername = asString(body.adminUsername).trim();
      if ('contactPlatform' in body) {
        const rawPlatform = asString(body.contactPlatform, 'Lainnya') as ContactPlatform;
        patch.contactPlatform = VALID_PLATFORMS.has(rawPlatform) ? rawPlatform : 'Lainnya';
      }
      if ('contactLink' in body) patch.contactLink = asString(body.contactLink).trim();
      if ('groupLink' in body) patch.groupLink = asString(body.groupLink).trim();
      if ('groupId' in body) patch.groupId = asString(body.groupId).trim();
      if ('qrisImage' in body) patch.qrisImage = asString(body.qrisImage);
      if ('qrisData' in body) {
        if (body.qrisData === null) {
          patch.clearQrisData = true;
        } else {
          patch.qrisData = sanitizeQrisData(body.qrisData);
          if (!patch.qrisData) patch.clearQrisData = true;
        }
      }
      if ('notes' in body) patch.notes = asString(body.notes).trim();
      if ('tags' in body) patch.tags = sanitizeTags(body.tags);
      if ('status' in body) patch.status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
      if ('isFavorite' in body) patch.isFavorite = Boolean(body.isFavorite);

      const updated = await updateFH(req.user!.uid, fhId, patch);
      if (!updated) {
        return res.status(404).json({ error: 'FH tidak ditemukan.' });
      }
      res.json(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui FH.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/fhs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const removed = await deleteFH(req.user!.uid, req.params.id);
      if (!removed) {
        return res.status(404).json({ error: 'FH tidak ditemukan.' });
      }
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus FH.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/offers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const fhId = asString(body.fhId).trim();
      const appName = asString(body.appName).trim();
      const accountType = asString(body.accountType).trim();
      const duration = asString(body.duration).trim();
      const costPrice = Math.round(Number(body.costPrice));

      if (
        !fhId ||
        !appName ||
        !accountType ||
        !duration ||
        !Number.isFinite(costPrice) ||
        costPrice < 0
      ) {
        return res.status(400).json({ error: 'Data penawaran tidak lengkap atau tidak valid.' });
      }

      const sellingPrice = sanitizeOptionalPrice(body.sellingPrice);
      if ('sellingPrice' in body && body.sellingPrice !== null && body.sellingPrice !== '' && sellingPrice === undefined) {
        return res.status(400).json({ error: 'Harga jual tidak valid.' });
      }
      const markupPercent = sanitizeOptionalMarkupPercent(body.markupPercent);
      if ('markupPercent' in body && body.markupPercent !== null && body.markupPercent !== '' && markupPercent === undefined) {
        return res.status(400).json({ error: 'Persentase markup harus antara 0% - 1000%.' });
      }

      const created = await createOffer(req.user!.uid, {
        fhId,
        appName,
        accountType,
        duration,
        costPrice,
        sellingPrice,
        markupPercent,
        autoCalculateSellingPrice: Boolean(body.autoCalculateSellingPrice),
        devicePlatform: asString(body.devicePlatform).trim() || undefined,
        warranty: asString(body.warranty).trim() || undefined,
        notes: asString(body.notes).trim() || undefined,
      });

      if (!created) {
        return res.status(404).json({ error: 'FH tujuan tidak ditemukan.' });
      }
      res.status(201).json(created);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan penawaran.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/offers/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const offerId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const patch: Record<string, unknown> = {};

      if ('fhId' in body) {
        const fhId = asString(body.fhId).trim();
        if (!fhId) return res.status(400).json({ error: 'FH tidak valid.' });
        patch.fhId = fhId;
      }
      if ('appName' in body) {
        const appName = asString(body.appName).trim();
        if (!appName) return res.status(400).json({ error: 'Nama aplikasi wajib diisi.' });
        patch.appName = appName;
      }
      if ('accountType' in body) {
        const accountType = asString(body.accountType).trim();
        if (!accountType) return res.status(400).json({ error: 'Jenis akun wajib diisi.' });
        patch.accountType = accountType;
      }
      if ('duration' in body) {
        const duration = asString(body.duration).trim();
        if (!duration) return res.status(400).json({ error: 'Durasi wajib diisi.' });
        patch.duration = duration;
      }
      if ('costPrice' in body) {
        const costPrice = Math.round(Number(body.costPrice));
        if (!Number.isFinite(costPrice) || costPrice < 0) {
          return res.status(400).json({ error: 'Harga modal tidak valid.' });
        }
        patch.costPrice = costPrice;
      }
      if ('sellingPrice' in body) {
        const sellingPrice = sanitizeOptionalPrice(body.sellingPrice);
        if (sellingPrice === undefined) {
          return res.status(400).json({ error: 'Harga jual tidak valid.' });
        }
        patch.sellingPrice = sellingPrice;
      }
      if ('markupPercent' in body) {
        const markupPercent = sanitizeOptionalMarkupPercent(body.markupPercent);
        if (markupPercent === undefined) {
          return res.status(400).json({ error: 'Persentase markup tidak valid.' });
        }
        patch.markupPercent = markupPercent;
      }
      if ('autoCalculateSellingPrice' in body) {
        patch.autoCalculateSellingPrice = Boolean(body.autoCalculateSellingPrice);
      }
      if ('devicePlatform' in body) {
        patch.devicePlatform = asString(body.devicePlatform).trim() || undefined;
      }
      if ('warranty' in body) {
        patch.warranty = asString(body.warranty).trim() || undefined;
      }
      if ('notes' in body) {
        patch.notes = asString(body.notes).trim() || undefined;
      }

      const updated = await updateOffer(req.user!.uid, offerId, patch);
      if (!updated) {
        return res.status(404).json({ error: 'Penawaran tidak ditemukan.' });
      }
      res.json(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui penawaran.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/offers/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const removed = await deleteOffer(req.user!.uid, req.params.id);
      if (!removed) {
        return res.status(404).json({ error: 'Penawaran tidak ditemukan.' });
      }
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus penawaran.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/offers/bulk-review', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawIds = Array.isArray(body.offerIds) ? body.offerIds : [];
      const offerIds = Array.from(
        new Set(
          rawIds
            .filter((item): item is string => typeof item === 'string')
            .map((id) => id.trim())
            .filter(Boolean)
        )
      ).slice(0, 1000);

      if (offerIds.length === 0) {
        return res.status(400).json({ error: 'Pilih minimal satu penawaran.' });
      }

      const status = body.status === 'needs_review' ? 'needs_review' : 'reviewed';
      const rawThreshold = Number(body.thresholdDays);
      const thresholdDays =
        Number.isFinite(rawThreshold) && rawThreshold >= 1 && rawThreshold <= 365
          ? Math.round(rawThreshold)
          : 14;

      const targetUpdatedAt =
        status === 'needs_review'
          ? Date.now() - (thresholdDays + 1) * 86400000
          : Date.now();

      const updated = await bulkUpdateOffersReviewStatus(
        req.user!.uid,
        offerIds,
        targetUpdatedAt
      );
      res.json({ offers: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memperbarui status review massal.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/offers/bulk-create', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const fhId = asString(body.fhId).trim();
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (!fhId) {
        return res.status(400).json({ error: 'Supplier (FH) tujuan wajib dipilih.' });
      }
      if (rawItems.length === 0) {
        return res.status(400).json({ error: 'Daftar penawaran tidak boleh kosong.' });
      }
      if (rawItems.length > 500) {
        return res.status(400).json({ error: 'Maksimal 500 penawaran per impor massal.' });
      }

      const sanitizedItems: {
        appName: string;
        accountType: string;
        duration: string;
        costPrice: number;
        sellingPrice?: number | null;
        markupPercent?: number | null;
        autoCalculateSellingPrice?: boolean;
        devicePlatform?: string;
        warranty?: string;
        notes?: string;
      }[] = [];

      for (const raw of rawItems) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as Record<string, unknown>;
        const appName = asString(item.appName).trim().slice(0, 120);
        const accountType = asString(item.accountType).trim().slice(0, 120);
        const duration = asString(item.duration).trim().slice(0, 64);
        const costPrice = Math.round(Number(item.costPrice));

        if (
          !appName ||
          !accountType ||
          !duration ||
          !Number.isFinite(costPrice) ||
          costPrice <= 0
        ) {
          continue;
        }

        const sellingPrice = sanitizeOptionalPrice(item.sellingPrice);
        const markupPercent = sanitizeOptionalMarkupPercent(item.markupPercent);

        sanitizedItems.push({
          appName,
          accountType,
          duration,
          costPrice,
          sellingPrice,
          markupPercent,
          autoCalculateSellingPrice: Boolean(item.autoCalculateSellingPrice),
          devicePlatform: asString(item.devicePlatform).trim().slice(0, 120) || undefined,
          warranty: asString(item.warranty).trim().slice(0, 120) || undefined,
          notes: asString(item.notes).trim().slice(0, 400) || undefined,
        });
      }

      if (sanitizedItems.length === 0) {
        return res.status(400).json({
          error: 'Tidak ada baris penawaran yang valid untuk disimpan.',
        });
      }

      const created = await bulkCreateOffers(req.user!.uid, fhId, sanitizedItems);
      if (!created) {
        return res.status(404).json({ error: 'FH tujuan tidak ditemukan.' });
      }
      res.status(201).json({ offers: created });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menyimpan daftar penawaran massal.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/offers/bulk-delete', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawIds = Array.isArray(body.offerIds) ? body.offerIds : [];
      const offerIds = Array.from(
        new Set(
          rawIds
            .filter((item): item is string => typeof item === 'string')
            .map((id) => id.trim())
            .filter(Boolean)
        )
      ).slice(0, 1000);

      if (offerIds.length === 0) {
        return res.status(400).json({ error: 'Pilih minimal satu penawaran untuk dihapus.' });
      }

      const deletedIds = await bulkDeleteOffers(req.user!.uid, offerIds);
      res.json({ ok: true, deletedIds });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menghapus penawaran terpilih.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/offers/bulk-margin', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawIds = Array.isArray(body.offerIds) ? body.offerIds : [];
      const offerIds = Array.from(
        new Set(
          rawIds
            .filter((item): item is string => typeof item === 'string')
            .map((id) => id.trim())
            .filter(Boolean)
        )
      ).slice(0, 1500);

      if (offerIds.length === 0) {
        return res.status(400).json({ error: 'Pilih minimal satu penawaran.' });
      }

      const markupPercent = sanitizeOptionalMarkupPercent(body.markupPercent);
      if (markupPercent === undefined || markupPercent === null) {
        return res.status(400).json({ error: 'Persentase markup harus antara 0% - 1000%.' });
      }

      const rounding =
        body.rounding === '500' || body.rounding === '1000' ? body.rounding : 'none';
      const autoCalculateSellingPrice =
        'autoCalculateSellingPrice' in body ? Boolean(body.autoCalculateSellingPrice) : true;

      const updated = await bulkApplyOffersMargin(
        req.user!.uid,
        offerIds,
        markupPercent,
        rounding,
        autoCalculateSellingPrice
      );
      res.json({ offers: updated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menerapkan kalkulator margin massal.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tags', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = asString(body.name).trim().slice(0, 32);
      if (!name) {
        return res.status(400).json({ error: 'Nama tag wajib diisi.' });
      }
      const color = sanitizeHexColor(body.color);
      const created = await createTagDefinition(req.user!.uid, { name, color });
      res.status(201).json(created);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat tag.';
      const statusCode = message.includes('sudah ada') ? 409 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.put('/api/tags/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const tagId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const patch: { name?: string; color?: string } = {};

      if ('name' in body) {
        const name = asString(body.name).trim().slice(0, 32);
        if (!name) {
          return res.status(400).json({ error: 'Nama tag tidak boleh kosong.' });
        }
        patch.name = name;
      }
      if ('color' in body) {
        patch.color = sanitizeHexColor(body.color);
      }

      const updated = await updateTagDefinition(req.user!.uid, tagId, patch);
      if (!updated) {
        return res.status(404).json({ error: 'Tag tidak ditemukan.' });
      }
      res.json(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui tag.';
      const statusCode = message.includes('sudah digunakan') ? 409 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.delete('/api/tags/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const result = await deleteTagDefinition(req.user!.uid, req.params.id);
      if (!result) {
        return res.status(404).json({ error: 'Tag tidak ditemukan.' });
      }
      res.json({ ok: true, ...result });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus tag.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/database/import', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const mode = body.mode === 'replace' ? 'replace' : 'merge';
      const incoming = body.data as Record<string, unknown> | undefined;

      if (!incoming || !Array.isArray(incoming.fhs) || !Array.isArray(incoming.offers)) {
        return res.status(400).json({ error: 'Format data impor tidak valid.' });
      }

      const now = Date.now();
      const sanitizedFhs: FH[] = [];
      const validIds = new Set<string>();

      for (const raw of incoming.fhs) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as Record<string, unknown>;
        const name = asString(item.name).trim();
        const adminName = asString(item.adminName).trim();
        const id = asString(item.id).trim();
        if (!id || !name || !adminName) continue;

        const rawPlatform = asString(item.contactPlatform, 'Lainnya') as ContactPlatform;
        const contactPlatform: ContactPlatform = VALID_PLATFORMS.has(rawPlatform)
          ? rawPlatform
          : 'Lainnya';

        const fh: FH = {
          id,
          name,
          adminName,
          adminUsername: asString(item.adminUsername),
          contactPlatform,
          contactLink: asString(item.contactLink),
          groupLink: asString(item.groupLink),
          groupId: asString(item.groupId),
          qrisImage: asString(item.qrisImage),
          qrisData: sanitizeQrisData(item.qrisData),
          notes: asString(item.notes),
          tags: sanitizeTags(item.tags),
          status: item.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
          isFavorite: Boolean(item.isFavorite),
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
        };
        sanitizedFhs.push(fh);
        validIds.add(id);
      }

      const sanitizedOffers: Offer[] = [];
      for (const raw of incoming.offers) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as Record<string, unknown>;
        const id = asString(item.id).trim();
        const fhId = asString(item.fhId).trim();
        const appName = asString(item.appName).trim();
        const accountType = asString(item.accountType).trim();
        const duration = asString(item.duration).trim();
        const costPrice = Math.round(Number(item.costPrice));

        if (
          !id ||
          !fhId ||
          !validIds.has(fhId) ||
          !appName ||
          !accountType ||
          !duration ||
          !Number.isFinite(costPrice) ||
          costPrice < 0
        ) {
          continue;
        }

        let sanitizedHistory: PriceHistoryEntry[] | undefined;
        if (Array.isArray(item.priceHistory)) {
          sanitizedHistory = item.priceHistory
            .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
            .map((h) => ({
              price: Math.round(Number(h.price)),
              changedAt: typeof h.changedAt === 'number' ? h.changedAt : now,
            }))
            .filter((h) => Number.isFinite(h.price) && h.price >= 0)
            .slice(0, 10);
        }

        const sellingPrice = sanitizeOptionalPrice(item.sellingPrice);
        const markupPercent = sanitizeOptionalMarkupPercent(item.markupPercent);

        sanitizedOffers.push({
          id,
          fhId,
          appName,
          accountType,
          duration,
          costPrice,
          sellingPrice: typeof sellingPrice === 'number' ? sellingPrice : undefined,
          markupPercent: typeof markupPercent === 'number' ? markupPercent : undefined,
          autoCalculateSellingPrice: Boolean(item.autoCalculateSellingPrice),
          priceHistory: sanitizedHistory && sanitizedHistory.length > 0 ? sanitizedHistory : undefined,
          devicePlatform: asString(item.devicePlatform).trim() || undefined,
          warranty: asString(item.warranty).trim() || undefined,
          notes: asString(item.notes).trim() || undefined,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
        });
      }

      let sanitizedTagDefs: TagDefinition[] | undefined;
      if (Array.isArray(incoming.tagDefinitions)) {
        const seenNames = new Set<string>();
        sanitizedTagDefs = [];
        for (const raw of incoming.tagDefinitions) {
          if (!raw || typeof raw !== 'object') continue;
          const item = raw as Record<string, unknown>;
          const name = asString(item.name).trim().slice(0, 32);
          if (!name) continue;
          const key = name.toLowerCase();
          if (seenNames.has(key)) continue;
          seenNames.add(key);
          sanitizedTagDefs.push({
            id: asString(item.id).trim() || `tag-${now}`,
            name,
            color: sanitizeHexColor(item.color),
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
            updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
          });
        }
      }

      const payload: DatabaseState = {
        fhs: sanitizedFhs,
        offers: sanitizedOffers,
        tagDefinitions: sanitizedTagDefs,
      };
      const result = await importUserDatabase(req.user!.uid, payload, mode);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal mengimpor database.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
