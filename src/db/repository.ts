import { and, eq, inArray } from 'drizzle-orm';
import crypto from 'node:crypto';
import type {
  ContactPlatform,
  DatabaseState,
  FH,
  FHStatus,
  Offer,
  PriceHistoryEntry,
  QrisParsedInfo,
  TagDefinition,
} from '../types.ts';
import { db } from './index.ts';
import { fhs, offers, tagDefinitions, users } from './schema.ts';

const DEFAULT_TAG_DEFINITIONS: { name: string; color: string }[] = [
  { name: 'Trusted', color: '#F8DDE8' },
  { name: 'Fast Response', color: '#DCEEFF' },
  { name: 'Best Price', color: '#FFF1BD' },
  { name: 'Favorite', color: '#ECA9C4' },
  { name: 'Slow Response', color: '#FFE3D3' },
  { name: 'Needs Review', color: '#ECE4FF' },
];

function buildStarterData(uid: string): { starterFhs: FH[]; starterOffers: Offer[] } {
  const now = Date.now();
  const day = 86400000;
  const prefix = uid.slice(0, 8);

  const fh1 = `fh-${prefix}-1`;
  const fh2 = `fh-${prefix}-2`;
  const fh3 = `fh-${prefix}-3`;
  const fh4 = `fh-${prefix}-4`;

  const starterFhs: FH[] = [
    {
      id: fh1,
      name: 'Mochi Apps Store',
      adminName: 'Kak Rara',
      adminUsername: '@mochiapps_adm',
      contactPlatform: 'Telegram',
      contactLink: 'https://t.me/mochiapps_adm',
      groupLink: 'https://t.me/+MochiSupplierGroup',
      groupId: 'GRP-MCH-01',
      qrisImage: '',
      notes: 'Fast response jam 09.00–22.00 WIB. Garansi klaim gampang lewat chat admin.',
      tags: ['Trusted', 'Fast Response'],
      status: 'Aktif',
      isFavorite: true,
      createdAt: now - 10 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: fh2,
      name: 'Buttercup Digital',
      adminName: 'Mas Kevin',
      adminUsername: '@buttercup_fast',
      contactPlatform: 'WhatsApp',
      contactLink: 'https://wa.me/6281234567890',
      groupLink: 'https://chat.whatsapp.com/ButtercupFH',
      groupId: '62812-BCUP-09',
      qrisImage: '',
      notes: 'Stok Netflix & YouTube paling stabil. Wajib kirim bukti TF sebelum proses.',
      tags: ['Best Price', 'Trusted'],
      status: 'Aktif',
      isFavorite: true,
      createdAt: now - 7 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: fh3,
      name: 'Skyline Prem Hub',
      adminName: 'Ci Velly',
      adminUsername: '@velly_skyline',
      contactPlatform: 'X',
      contactLink: 'https://x.com/velly_skyline',
      groupLink: 'https://t.me/SkylineUpdates',
      groupId: '@SkylineUpdates',
      qrisImage: '',
      notes: 'Sering ada harga promo weekend untuk Canva & CapCut.',
      tags: ['Best Price'],
      status: 'Aktif',
      isFavorite: false,
      createdAt: now - 3 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: fh4,
      name: 'BerryCloud Supply',
      adminName: 'Nadia',
      adminUsername: '@berrycloud_id',
      contactPlatform: 'Telegram',
      contactLink: 'https://t.me/berrycloud_id',
      groupLink: '',
      groupId: 'BC-404',
      qrisImage: '',
      notes: 'Sedang libur restock sementara minggu ini.',
      tags: ['Slow Response', 'Needs Review'],
      status: 'Nonaktif',
      isFavorite: false,
      createdAt: now - 1 * day,
      updatedAt: now - 1 * day,
    },
  ];

  const starterOffers: Offer[] = [
    {
      id: `off-${prefix}-1`,
      fhId: fh1,
      appName: 'Netflix',
      accountType: 'Sharing 1P1U',
      duration: '1 Bulan',
      costPrice: 24000,
      devicePlatform: 'All Device',
      warranty: 'Full Garansi',
      notes: 'Anti hold, wajib patuhi rules profile.',
      createdAt: now - 24 * day,
      updatedAt: now - 22 * day,
    },
    {
      id: `off-${prefix}-2`,
      fhId: fh2,
      appName: 'Netflix',
      accountType: 'Sharing 1P1U',
      duration: '1 Bulan',
      costPrice: 22500,
      devicePlatform: 'Mobile & TV',
      warranty: 'Full Garansi',
      notes: 'Pin profile dikirim langsung.',
      createdAt: now - 6 * day,
      updatedAt: now - 6 * day,
    },
    {
      id: `off-${prefix}-3`,
      fhId: fh1,
      appName: 'Spotify',
      accountType: 'Famplan',
      duration: '1 Bulan',
      costPrice: 14000,
      devicePlatform: 'iOS / Android',
      warranty: 'Full Garansi',
      notes: 'Akun dari seller atau invite email.',
      createdAt: now - 5 * day,
      updatedAt: now - 5 * day,
    },
    {
      id: `off-${prefix}-4`,
      fhId: fh3,
      appName: 'Spotify',
      accountType: 'Indplan',
      duration: '1 Bulan',
      costPrice: 19000,
      devicePlatform: 'All Device',
      warranty: 'Garansi 25 Hari',
      notes: 'Bebas ganti akun tiap bulan.',
      createdAt: now - 3 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: `off-${prefix}-5`,
      fhId: fh2,
      appName: 'YouTube Premium',
      accountType: 'Famplan Invite',
      duration: '1 Bulan',
      costPrice: 7500,
      devicePlatform: 'All Device',
      warranty: 'Full Garansi',
      notes: 'Kirim email fresh untuk invite.',
      createdAt: now - 4 * day,
      updatedAt: now - 4 * day,
    },
    {
      id: `off-${prefix}-6`,
      fhId: fh3,
      appName: 'Canva Pro',
      accountType: 'Invite Team',
      duration: '1 Tahun',
      costPrice: 12000,
      devicePlatform: 'Web / App',
      warranty: 'Garansi 6 Bulan',
      notes: 'Bisa pakai email pribadi.',
      createdAt: now - 2 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: `off-${prefix}-7`,
      fhId: fh1,
      appName: 'Canva Pro',
      accountType: 'Head / Admin',
      duration: '1 Bulan',
      costPrice: 15000,
      devicePlatform: 'Web / App',
      warranty: 'Full Garansi',
      notes: 'Bisa invite hingga 50 member.',
      createdAt: now - 2 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: `off-${prefix}-8`,
      fhId: fh4,
      appName: 'CapCut Pro',
      accountType: 'Sharing',
      duration: '1 Bulan',
      costPrice: 16000,
      devicePlatform: 'iOS / Android',
      warranty: 'Garansi 20 Hari',
      notes: 'Login maksimal 1 device.',
      createdAt: now - 20 * day,
      updatedAt: now - 18 * day,
    },
  ];

  return { starterFhs, starterOffers };
}

function mapFhRow(row: typeof fhs.$inferSelect): FH {
  const fh: FH = {
    id: row.id,
    name: row.name,
    adminName: row.adminName,
    adminUsername: row.adminUsername,
    contactPlatform: row.contactPlatform as ContactPlatform,
    contactLink: row.contactLink,
    groupLink: row.groupLink,
    groupId: row.groupId,
    qrisImage: row.qrisImage,
    notes: row.notes,
    tags: Array.isArray(row.tags) ? row.tags : [],
    status: row.status as FHStatus,
    isFavorite: row.isFavorite,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.qrisData) {
    fh.qrisData = row.qrisData;
  }
  return fh;
}

function mapOfferRow(row: typeof offers.$inferSelect): Offer {
  const offer: Offer = {
    id: row.id,
    fhId: row.fhId,
    appName: row.appName,
    accountType: row.accountType,
    duration: row.duration,
    costPrice: row.costPrice,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (typeof row.sellingPrice === 'number') {
    offer.sellingPrice = row.sellingPrice;
  }
  if (typeof row.markupPercent === 'number') {
    offer.markupPercent = row.markupPercent;
  }
  if (row.autoCalculateSellingPrice) {
    offer.autoCalculateSellingPrice = true;
  }
  if (Array.isArray(row.priceHistory) && row.priceHistory.length > 0) {
    offer.priceHistory = row.priceHistory;
  }
  if (row.devicePlatform) offer.devicePlatform = row.devicePlatform;
  if (row.warranty) offer.warranty = row.warranty;
  if (row.notes) offer.notes = row.notes;
  return offer;
}

function mapTagRow(row: typeof tagDefinitions.$inferSelect): TagDefinition {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function ensureMissingTagsRegistered(
  uid: string,
  tags: string[],
  timestamp: number
): Promise<void> {
  if (!tags || tags.length === 0) return;
  const existingRows = await db
    .select({ name: tagDefinitions.name })
    .from(tagDefinitions)
    .where(eq(tagDefinitions.userUid, uid));
  const existingSet = new Set(existingRows.map((r) => r.name.trim().toLowerCase()));

  const toInsert: (typeof tagDefinitions.$inferInsert)[] = [];
  for (const tag of tags) {
    const cleaned = tag.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (existingSet.has(key)) continue;
    existingSet.add(key);
    const defaultMatch = DEFAULT_TAG_DEFINITIONS.find(
      (d) => d.name.toLowerCase() === key
    );
    toInsert.push({
      id: `tag-${crypto.randomUUID()}`,
      userUid: uid,
      name: cleaned,
      color: defaultMatch ? defaultMatch.color : '#F8DDE8',
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  if (toInsert.length > 0) {
    await db.insert(tagDefinitions).values(toInsert);
  }
}

async function ensureDefaultTagDefinitions(
  uid: string,
  fhRows: (typeof fhs.$inferSelect)[]
): Promise<TagDefinition[]> {
  const existingRows = await db
    .select()
    .from(tagDefinitions)
    .where(eq(tagDefinitions.userUid, uid));

  if (existingRows.length > 0) {
    return existingRows.map(mapTagRow).sort((a, b) => a.createdAt - b.createdAt);
  }

  const now = Date.now();
  const seen = new Set<string>();
  const rowsToInsert: (typeof tagDefinitions.$inferInsert)[] = [];

  DEFAULT_TAG_DEFINITIONS.forEach((def, idx) => {
    seen.add(def.name.toLowerCase());
    rowsToInsert.push({
      id: `tag-${crypto.randomUUID()}`,
      userUid: uid,
      name: def.name,
      color: def.color,
      createdAt: now + idx,
      updatedAt: now + idx,
    });
  });

  // Also include any custom tags already stored on existing suppliers
  let offset = DEFAULT_TAG_DEFINITIONS.length;
  for (const fhRow of fhRows) {
    const fhTags = Array.isArray(fhRow.tags) ? fhRow.tags : [];
    for (const rawTag of fhTags) {
      const cleaned = rawTag.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      rowsToInsert.push({
        id: `tag-${crypto.randomUUID()}`,
        userUid: uid,
        name: cleaned,
        color: '#F8DDE8',
        createdAt: now + offset,
        updatedAt: now + offset,
      });
      offset += 1;
    }
  }

  if (rowsToInsert.length > 0) {
    await db.insert(tagDefinitions).values(rowsToInsert);
  }

  const inserted = await db
    .select()
    .from(tagDefinitions)
    .where(eq(tagDefinitions.userUid, uid));
  return inserted.map(mapTagRow).sort((a, b) => a.createdAt - b.createdAt);
}

export async function getUserDatabase(uid: string): Promise<DatabaseState> {
  try {
    const [userRow] = await db.select().from(users).where(eq(users.uid, uid));
    const existingFhs = await db.select().from(fhs).where(eq(fhs.userUid, uid));

    if (userRow && !userRow.hasSeeded && existingFhs.length === 0) {
      const { starterFhs, starterOffers } = buildStarterData(uid);
      const now = Date.now();
      const starterTags = DEFAULT_TAG_DEFINITIONS.map((def, idx) => ({
        id: `tag-${crypto.randomUUID()}`,
        userUid: uid,
        name: def.name,
        color: def.color,
        createdAt: now + idx,
        updatedAt: now + idx,
      }));

      await db.transaction(async (tx) => {
        await tx.insert(fhs).values(
          starterFhs.map((fh) => ({
            ...fh,
            userUid: uid,
            qrisData: fh.qrisData ?? null,
          }))
        );
        await tx.insert(offers).values(
          starterOffers.map((o) => ({
            ...o,
            userUid: uid,
            devicePlatform: o.devicePlatform ?? null,
            warranty: o.warranty ?? null,
            notes: o.notes ?? null,
          }))
        );
        await tx.insert(tagDefinitions).values(starterTags);
        await tx.update(users).set({ hasSeeded: true }).where(eq(users.uid, uid));
      });
      return {
        fhs: starterFhs,
        offers: starterOffers,
        tagDefinitions: starterTags.map(mapTagRow),
      };
    }

    if (userRow && !userRow.hasSeeded) {
      await db.update(users).set({ hasSeeded: true }).where(eq(users.uid, uid));
    }

    const [offerRows, defs] = await Promise.all([
      db.select().from(offers).where(eq(offers.userUid, uid)),
      ensureDefaultTagDefinitions(uid, existingFhs),
    ]);

    return {
      fhs: existingFhs.map(mapFhRow).sort((a, b) => b.createdAt - a.createdAt),
      offers: offerRows.map(mapOfferRow).sort((a, b) => b.createdAt - a.createdAt),
      tagDefinitions: defs,
    };
  } catch (error) {
    console.error('Database fetch failed:', error);
    throw new Error('Gagal memuat data dari database.', { cause: error });
  }
}

export interface FHInput {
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
}

export async function createFH(uid: string, input: FHInput): Promise<FH> {
  try {
    const timestamp = Date.now();
    const id = `fh-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(fhs)
      .values({
        id,
        userUid: uid,
        name: input.name,
        adminName: input.adminName,
        adminUsername: input.adminUsername,
        contactPlatform: input.contactPlatform,
        contactLink: input.contactLink,
        groupLink: input.groupLink,
        groupId: input.groupId,
        qrisImage: input.qrisImage,
        qrisData: input.qrisData ?? null,
        notes: input.notes,
        tags: input.tags ?? [],
        status: input.status,
        isFavorite: input.isFavorite,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning();

    await ensureMissingTagsRegistered(uid, input.tags ?? [], timestamp);

    return mapFhRow(inserted);
  } catch (error) {
    console.error('Create FH failed:', error);
    throw new Error('Gagal menyimpan data FH.', { cause: error });
  }
}

export async function updateFH(
  uid: string,
  fhId: string,
  input: Partial<FHInput> & { clearQrisData?: boolean }
): Promise<FH | null> {
  try {
    const timestamp = Date.now();
    const updateValues: Partial<typeof fhs.$inferInsert> = {
      updatedAt: timestamp,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.adminName !== undefined) updateValues.adminName = input.adminName;
    if (input.adminUsername !== undefined) updateValues.adminUsername = input.adminUsername;
    if (input.contactPlatform !== undefined) updateValues.contactPlatform = input.contactPlatform;
    if (input.contactLink !== undefined) updateValues.contactLink = input.contactLink;
    if (input.groupLink !== undefined) updateValues.groupLink = input.groupLink;
    if (input.groupId !== undefined) updateValues.groupId = input.groupId;
    if (input.qrisImage !== undefined) updateValues.qrisImage = input.qrisImage;
    if (input.clearQrisData) {
      updateValues.qrisData = null;
    } else if (input.qrisData !== undefined) {
      updateValues.qrisData = input.qrisData ?? null;
    }
    if (input.notes !== undefined) updateValues.notes = input.notes;
    if (input.tags !== undefined) updateValues.tags = input.tags;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.isFavorite !== undefined) updateValues.isFavorite = input.isFavorite;

    const [updated] = await db
      .update(fhs)
      .set(updateValues)
      .where(and(eq(fhs.id, fhId), eq(fhs.userUid, uid)))
      .returning();

    if (updated && input.tags) {
      await ensureMissingTagsRegistered(uid, input.tags, timestamp);
    }

    return updated ? mapFhRow(updated) : null;
  } catch (error) {
    console.error('Update FH failed:', error);
    throw new Error('Gagal memperbarui data FH.', { cause: error });
  }
}

export async function deleteFH(uid: string, fhId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(fhs)
      .where(and(eq(fhs.id, fhId), eq(fhs.userUid, uid)))
      .returning({ id: fhs.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete FH failed:', error);
    throw new Error('Gagal menghapus data FH.', { cause: error });
  }
}

export interface OfferInput {
  fhId: string;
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
}

export async function createOffer(uid: string, input: OfferInput): Promise<Offer | null> {
  try {
    const [ownerFh] = await db
      .select({ id: fhs.id })
      .from(fhs)
      .where(and(eq(fhs.id, input.fhId), eq(fhs.userUid, uid)));

    if (!ownerFh) return null;

    const timestamp = Date.now();
    const id = `off-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(offers)
      .values({
        id,
        userUid: uid,
        fhId: input.fhId,
        appName: input.appName,
        accountType: input.accountType,
        duration: input.duration,
        costPrice: input.costPrice,
        sellingPrice:
          typeof input.sellingPrice === 'number' ? input.sellingPrice : null,
        markupPercent:
          typeof input.markupPercent === 'number' ? input.markupPercent : null,
        autoCalculateSellingPrice: Boolean(input.autoCalculateSellingPrice),
        devicePlatform: input.devicePlatform || null,
        warranty: input.warranty || null,
        notes: input.notes || null,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning();

    return mapOfferRow(inserted);
  } catch (error) {
    console.error('Create offer failed:', error);
    throw new Error('Gagal menyimpan penawaran.', { cause: error });
  }
}

export async function bulkCreateOffers(
  uid: string,
  fhId: string,
  items: Omit<OfferInput, 'fhId'>[]
): Promise<Offer[] | null> {
  if (items.length === 0) return [];
  try {
    const [ownerFh] = await db
      .select({ id: fhs.id })
      .from(fhs)
      .where(and(eq(fhs.id, fhId), eq(fhs.userUid, uid)));

    if (!ownerFh) return null;

    const baseTimestamp = Date.now();
    const values = items.map((item, idx) => ({
      id: `off-${crypto.randomUUID()}`,
      userUid: uid,
      fhId,
      appName: item.appName,
      accountType: item.accountType,
      duration: item.duration,
      costPrice: item.costPrice,
      sellingPrice: typeof item.sellingPrice === 'number' ? item.sellingPrice : null,
      markupPercent: typeof item.markupPercent === 'number' ? item.markupPercent : null,
      autoCalculateSellingPrice: Boolean(item.autoCalculateSellingPrice),
      priceHistory: [] as PriceHistoryEntry[],
      devicePlatform: item.devicePlatform || null,
      warranty: item.warranty || null,
      notes: item.notes || null,
      createdAt: baseTimestamp + idx,
      updatedAt: baseTimestamp + idx,
    }));

    const inserted = await db.transaction(async (tx) => {
      return tx.insert(offers).values(values).returning();
    });

    return inserted.map(mapOfferRow);
  } catch (error) {
    console.error('Bulk create offers failed:', error);
    throw new Error('Gagal menyimpan daftar penawaran massal.', { cause: error });
  }
}

export async function updateOffer(
  uid: string,
  offerId: string,
  input: Partial<OfferInput>
): Promise<Offer | null> {
  try {
    const [existing] = await db
      .select()
      .from(offers)
      .where(and(eq(offers.id, offerId), eq(offers.userUid, uid)));

    if (!existing) return null;

    if (input.fhId && input.fhId !== existing.fhId) {
      const [ownerFh] = await db
        .select({ id: fhs.id })
        .from(fhs)
        .where(and(eq(fhs.id, input.fhId), eq(fhs.userUid, uid)));
      if (!ownerFh) return null;
    }

    const timestamp = Date.now();
    const updateValues: Partial<typeof offers.$inferInsert> = {
      updatedAt: timestamp,
    };

    if (input.fhId !== undefined) updateValues.fhId = input.fhId;
    if (input.appName !== undefined) updateValues.appName = input.appName;
    if (input.accountType !== undefined) updateValues.accountType = input.accountType;
    if (input.duration !== undefined) updateValues.duration = input.duration;
    if (input.costPrice !== undefined) {
      updateValues.costPrice = input.costPrice;
      if (input.costPrice !== existing.costPrice) {
        const currentHistory = Array.isArray(existing.priceHistory)
          ? existing.priceHistory
          : [];
        updateValues.priceHistory = [
          { price: existing.costPrice, changedAt: existing.updatedAt || timestamp },
          ...currentHistory,
        ].slice(0, 10);
      }
    }
    if ('sellingPrice' in input) {
      updateValues.sellingPrice =
        typeof input.sellingPrice === 'number' ? input.sellingPrice : null;
    } else if (
      input.costPrice !== undefined &&
      existing.autoCalculateSellingPrice &&
      typeof existing.markupPercent === 'number'
    ) {
      updateValues.sellingPrice = Math.round(
        input.costPrice * (1 + existing.markupPercent / 100)
      );
    }
    if ('markupPercent' in input) {
      updateValues.markupPercent =
        typeof input.markupPercent === 'number' ? input.markupPercent : null;
    }
    if ('autoCalculateSellingPrice' in input) {
      updateValues.autoCalculateSellingPrice = Boolean(input.autoCalculateSellingPrice);
    }
    if ('devicePlatform' in input) updateValues.devicePlatform = input.devicePlatform || null;
    if ('warranty' in input) updateValues.warranty = input.warranty || null;
    if ('notes' in input) updateValues.notes = input.notes || null;

    const [updated] = await db
      .update(offers)
      .set(updateValues)
      .where(and(eq(offers.id, offerId), eq(offers.userUid, uid)))
      .returning();

    return updated ? mapOfferRow(updated) : null;
  } catch (error) {
    console.error('Update offer failed:', error);
    throw new Error('Gagal memperbarui penawaran.', { cause: error });
  }
}

export async function deleteOffer(uid: string, offerId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(offers)
      .where(and(eq(offers.id, offerId), eq(offers.userUid, uid)))
      .returning({ id: offers.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete offer failed:', error);
    throw new Error('Gagal menghapus penawaran.', { cause: error });
  }
}

export async function bulkDeleteOffers(uid: string, offerIds: string[]): Promise<string[]> {
  if (offerIds.length === 0) return [];
  try {
    const deleted = await db
      .delete(offers)
      .where(and(eq(offers.userUid, uid), inArray(offers.id, offerIds)))
      .returning({ id: offers.id });
    return deleted.map((row) => row.id);
  } catch (error) {
    console.error('Bulk delete offers failed:', error);
    throw new Error('Gagal menghapus beberapa penawaran.', { cause: error });
  }
}

export async function bulkUpdateOffersReviewStatus(
  uid: string,
  offerIds: string[],
  updatedAt: number
): Promise<Offer[]> {
  if (offerIds.length === 0) return [];
  try {
    const updated = await db
      .update(offers)
      .set({ updatedAt })
      .where(and(eq(offers.userUid, uid), inArray(offers.id, offerIds)))
      .returning();
    return updated.map(mapOfferRow);
  } catch (error) {
    console.error('Bulk update offer review status failed:', error);
    throw new Error('Gagal memperbarui status review penawaran.', { cause: error });
  }
}

export async function bulkApplyOffersMargin(
  uid: string,
  offerIds: string[],
  markupPercent: number,
  rounding: 'none' | '500' | '1000',
  autoCalculateSellingPrice = true
): Promise<Offer[]> {
  if (offerIds.length === 0) return [];
  try {
    const targetRows = await db
      .select()
      .from(offers)
      .where(and(eq(offers.userUid, uid), inArray(offers.id, offerIds)));

    if (targetRows.length === 0) return [];

    const updatedRows = await db.transaction(async (tx) => {
      const results: (typeof offers.$inferSelect)[] = [];
      for (const row of targetRows) {
        const raw = row.costPrice * (1 + Math.max(0, markupPercent) / 100);
        const computed =
          rounding === '500'
            ? Math.ceil(raw / 500) * 500
            : rounding === '1000'
            ? Math.ceil(raw / 1000) * 1000
            : Math.round(raw);
        const [updated] = await tx
          .update(offers)
          .set({
            sellingPrice: computed,
            markupPercent,
            autoCalculateSellingPrice,
          })
          .where(and(eq(offers.id, row.id), eq(offers.userUid, uid)))
          .returning();
        if (updated) results.push(updated);
      }
      return results;
    });

    return updatedRows.map(mapOfferRow);
  } catch (error) {
    console.error('Bulk apply offers margin failed:', error);
    throw new Error('Gagal menerapkan markup harga jual.', { cause: error });
  }
}

export async function createTagDefinition(
  uid: string,
  input: { name: string; color: string }
): Promise<TagDefinition> {
  const cleanedName = input.name.trim().slice(0, 32);
  const existing = await db
    .select()
    .from(tagDefinitions)
    .where(eq(tagDefinitions.userUid, uid));

  const duplicate = existing.find(
    (t) => t.name.trim().toLowerCase() === cleanedName.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`Tag "${cleanedName}" sudah ada.`);
  }

  const now = Date.now();
  const [inserted] = await db
    .insert(tagDefinitions)
    .values({
      id: `tag-${crypto.randomUUID()}`,
      userUid: uid,
      name: cleanedName,
      color: input.color,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return mapTagRow(inserted);
}

export async function updateTagDefinition(
  uid: string,
  tagId: string,
  input: { name?: string; color?: string }
): Promise<{ tag: TagDefinition; fhs: FH[] } | null> {
  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(tagDefinitions)
      .where(eq(tagDefinitions.userUid, uid));

    const target = existingRows.find((t) => t.id === tagId);
    if (!target) return null;

    const nextName = input.name !== undefined ? input.name.trim().slice(0, 32) : target.name;
    const nextColor = input.color !== undefined ? input.color : target.color;

    const conflict = existingRows.find(
      (t) => t.id !== tagId && t.name.trim().toLowerCase() === nextName.toLowerCase()
    );
    if (conflict) {
      throw new Error(`Nama tag "${nextName}" sudah digunakan.`);
    }

    const now = Date.now();
    const [updated] = await tx
      .update(tagDefinitions)
      .set({
        name: nextName,
        color: nextColor,
        updatedAt: now,
      })
      .where(and(eq(tagDefinitions.id, tagId), eq(tagDefinitions.userUid, uid)))
      .returning();

    const userFhs = await tx.select().from(fhs).where(eq(fhs.userUid, uid));
    const oldLower = target.name.trim().toLowerCase();

    if (nextName !== target.name) {
      for (const fhRow of userFhs) {
        const fhTags = Array.isArray(fhRow.tags) ? fhRow.tags : [];
        if (!fhTags.some((t) => t.trim().toLowerCase() === oldLower)) continue;

        const seen = new Set<string>();
        const renamedTags: string[] = [];
        for (const t of fhTags) {
          const val = t.trim().toLowerCase() === oldLower ? nextName : t;
          const key = val.trim().toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            renamedTags.push(val);
          }
        }
        await tx
          .update(fhs)
          .set({ tags: renamedTags, updatedAt: now })
          .where(and(eq(fhs.id, fhRow.id), eq(fhs.userUid, uid)));
      }
    }

    const freshFhs = await tx.select().from(fhs).where(eq(fhs.userUid, uid));
    return {
      tag: mapTagRow(updated),
      fhs: freshFhs.map(mapFhRow).sort((a, b) => b.createdAt - a.createdAt),
    };
  });
}

export async function deleteTagDefinition(
  uid: string,
  tagId: string
): Promise<{ deletedId: string; fhs: FH[] } | null> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(tagDefinitions)
      .where(and(eq(tagDefinitions.id, tagId), eq(tagDefinitions.userUid, uid)));

    if (!target) return null;

    await tx
      .delete(tagDefinitions)
      .where(and(eq(tagDefinitions.id, tagId), eq(tagDefinitions.userUid, uid)));

    const now = Date.now();
    const targetLower = target.name.trim().toLowerCase();
    const userFhs = await tx.select().from(fhs).where(eq(fhs.userUid, uid));

    for (const fhRow of userFhs) {
      const fhTags = Array.isArray(fhRow.tags) ? fhRow.tags : [];
      if (!fhTags.some((t) => t.trim().toLowerCase() === targetLower)) continue;
      const filtered = fhTags.filter((t) => t.trim().toLowerCase() !== targetLower);
      await tx
        .update(fhs)
        .set({ tags: filtered, updatedAt: now })
        .where(and(eq(fhs.id, fhRow.id), eq(fhs.userUid, uid)));
    }

    const freshFhs = await tx.select().from(fhs).where(eq(fhs.userUid, uid));
    return {
      deletedId: tagId,
      fhs: freshFhs.map(mapFhRow).sort((a, b) => b.createdAt - a.createdAt),
    };
  });
}

export async function importUserDatabase(
  uid: string,
  incoming: DatabaseState,
  mode: 'replace' | 'merge'
): Promise<DatabaseState> {
  try {
    await db.transaction(async (tx) => {
      if (mode === 'replace') {
        await tx.delete(offers).where(eq(offers.userUid, uid));
        await tx.delete(fhs).where(eq(fhs.userUid, uid));
        if (Array.isArray(incoming.tagDefinitions)) {
          await tx.delete(tagDefinitions).where(eq(tagDefinitions.userUid, uid));
        }
      }

      if (Array.isArray(incoming.tagDefinitions)) {
        const existingTags = await tx
          .select()
          .from(tagDefinitions)
          .where(eq(tagDefinitions.userUid, uid));
        const byLower = new Map(
          existingTags.map((t) => [t.name.trim().toLowerCase(), t])
        );
        for (const def of incoming.tagDefinitions) {
          const key = def.name.trim().toLowerCase();
          if (!key) continue;
          const existing = byLower.get(key);
          if (existing) {
            await tx
              .update(tagDefinitions)
              .set({
                name: def.name,
                color: def.color,
                updatedAt: def.updatedAt,
              })
              .where(
                and(eq(tagDefinitions.id, existing.id), eq(tagDefinitions.userUid, uid))
              );
          } else {
            await tx.insert(tagDefinitions).values({
              id: `tag-${crypto.randomUUID()}`,
              userUid: uid,
              name: def.name,
              color: def.color,
              createdAt: def.createdAt,
              updatedAt: def.updatedAt,
            });
          }
        }
      }

      const existingUserFhs =
        mode === 'merge'
          ? await tx.select({ id: fhs.id }).from(fhs).where(eq(fhs.userUid, uid))
          : [];
      const ownedFhIds = new Set(existingUserFhs.map((f) => f.id));

      const fhIdMap = new Map<string, string>();
      for (const fh of incoming.fhs) {
        const targetId =
          mode === 'merge' && ownedFhIds.has(fh.id)
            ? fh.id
            : `fh-${crypto.randomUUID()}`;
        fhIdMap.set(fh.id, targetId);

        await tx
          .insert(fhs)
          .values({
            id: targetId,
            userUid: uid,
            name: fh.name,
            adminName: fh.adminName,
            adminUsername: fh.adminUsername,
            contactPlatform: fh.contactPlatform,
            contactLink: fh.contactLink,
            groupLink: fh.groupLink,
            groupId: fh.groupId,
            qrisImage: fh.qrisImage,
            qrisData: fh.qrisData ?? null,
            notes: fh.notes,
            tags: fh.tags ?? [],
            status: fh.status,
            isFavorite: fh.isFavorite,
            createdAt: fh.createdAt,
            updatedAt: fh.updatedAt,
          })
          .onConflictDoUpdate({
            target: fhs.id,
            set: {
              name: fh.name,
              adminName: fh.adminName,
              adminUsername: fh.adminUsername,
              contactPlatform: fh.contactPlatform,
              contactLink: fh.contactLink,
              groupLink: fh.groupLink,
              groupId: fh.groupId,
              qrisImage: fh.qrisImage,
              qrisData: fh.qrisData ?? null,
              notes: fh.notes,
              tags: fh.tags ?? [],
              status: fh.status,
              isFavorite: fh.isFavorite,
              updatedAt: fh.updatedAt,
            },
          });
      }

      const existingUserOffers =
        mode === 'merge'
          ? await tx.select({ id: offers.id }).from(offers).where(eq(offers.userUid, uid))
          : [];
      const ownedOfferIds = new Set(existingUserOffers.map((o) => o.id));

      for (const offer of incoming.offers) {
        const mappedFhId = fhIdMap.get(offer.fhId);
        if (!mappedFhId) continue;

        const targetOfferId =
          mode === 'merge' && ownedOfferIds.has(offer.id)
            ? offer.id
            : `off-${crypto.randomUUID()}`;

        await tx
          .insert(offers)
          .values({
            id: targetOfferId,
            userUid: uid,
            fhId: mappedFhId,
            appName: offer.appName,
            accountType: offer.accountType,
            duration: offer.duration,
            costPrice: offer.costPrice,
            sellingPrice:
              typeof offer.sellingPrice === 'number' ? offer.sellingPrice : null,
            markupPercent:
              typeof offer.markupPercent === 'number' ? offer.markupPercent : null,
            autoCalculateSellingPrice: Boolean(offer.autoCalculateSellingPrice),
            priceHistory: Array.isArray(offer.priceHistory) ? offer.priceHistory : [],
            devicePlatform: offer.devicePlatform ?? null,
            warranty: offer.warranty ?? null,
            notes: offer.notes ?? null,
            createdAt: offer.createdAt,
            updatedAt: offer.updatedAt,
          })
          .onConflictDoUpdate({
            target: offers.id,
            set: {
              fhId: mappedFhId,
              appName: offer.appName,
              accountType: offer.accountType,
              duration: offer.duration,
              costPrice: offer.costPrice,
              sellingPrice:
                typeof offer.sellingPrice === 'number' ? offer.sellingPrice : null,
              markupPercent:
                typeof offer.markupPercent === 'number' ? offer.markupPercent : null,
              autoCalculateSellingPrice: Boolean(offer.autoCalculateSellingPrice),
              priceHistory: Array.isArray(offer.priceHistory) ? offer.priceHistory : [],
              devicePlatform: offer.devicePlatform ?? null,
              warranty: offer.warranty ?? null,
              notes: offer.notes ?? null,
              updatedAt: offer.updatedAt,
            },
          });
      }

      await tx.update(users).set({ hasSeeded: true }).where(eq(users.uid, uid));
    });

    return getUserDatabase(uid);
  } catch (error) {
    console.error('Import database failed:', error);
    throw new Error('Gagal mengimpor data ke database.', { cause: error });
  }
}
