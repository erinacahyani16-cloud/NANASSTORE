import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { PriceHistoryEntry, QrisParsedInfo } from '../types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  hasSeeded: boolean('has_seeded').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const adminCredentials = pgTable('admin_credentials', {
  id: integer('id').primaryKey().default(1),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const fhs = pgTable('fhs', {
  id: text('id').primaryKey(),
  userUid: text('user_uid')
    .notNull()
    .references(() => users.uid, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  adminName: text('admin_name').notNull(),
  adminUsername: text('admin_username').notNull().default(''),
  contactPlatform: text('contact_platform').notNull().default('Telegram'),
  contactLink: text('contact_link').notNull().default(''),
  groupLink: text('group_link').notNull().default(''),
  groupId: text('group_id').notNull().default(''),
  qrisImage: text('qris_image').notNull().default(''),
  qrisData: jsonb('qris_data').$type<QrisParsedInfo | null>(),
  notes: text('notes').notNull().default(''),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Aktif'),
  isFavorite: boolean('is_favorite').notNull().default(false),
  createdAt: bigint('created_at', { mode: 'number' }).notNull(),
  updatedAt: bigint('updated_at', { mode: 'number' }).notNull(),
});

export const offers = pgTable('offers', {
  id: text('id').primaryKey(),
  userUid: text('user_uid')
    .notNull()
    .references(() => users.uid, { onDelete: 'cascade' }),
  fhId: text('fh_id')
    .notNull()
    .references(() => fhs.id, { onDelete: 'cascade' }),
  appName: text('app_name').notNull(),
  accountType: text('account_type').notNull(),
  duration: text('duration').notNull(),
  costPrice: integer('cost_price').notNull(),
  sellingPrice: integer('selling_price'),
  markupPercent: doublePrecision('markup_percent'),
  autoCalculateSellingPrice: boolean('auto_calculate_selling_price').notNull().default(false),
  priceHistory: jsonb('price_history').$type<PriceHistoryEntry[]>().notNull().default([]),
  devicePlatform: text('device_platform'),
  warranty: text('warranty'),
  notes: text('notes'),
  createdAt: bigint('created_at', { mode: 'number' }).notNull(),
  updatedAt: bigint('updated_at', { mode: 'number' }).notNull(),
});

export const tagDefinitions = pgTable('tag_definitions', {
  id: text('id').primaryKey(),
  userUid: text('user_uid')
    .notNull()
    .references(() => users.uid, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  color: text('color').notNull().default('#F8DDE8'),
  createdAt: bigint('created_at', { mode: 'number' }).notNull(),
  updatedAt: bigint('updated_at', { mode: 'number' }).notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  fhs: many(fhs),
  offers: many(offers),
  tagDefinitions: many(tagDefinitions),
}));

export const fhsRelations = relations(fhs, ({ one, many }) => ({
  owner: one(users, {
    fields: [fhs.userUid],
    references: [users.uid],
  }),
  offers: many(offers),
}));

export const offersRelations = relations(offers, ({ one }) => ({
  owner: one(users, {
    fields: [offers.userUid],
    references: [users.uid],
  }),
  fh: one(fhs, {
    fields: [offers.fhId],
    references: [fhs.id],
  }),
}));

export const tagDefinitionsRelations = relations(tagDefinitions, ({ one }) => ({
  owner: one(users, {
    fields: [tagDefinitions.userUid],
    references: [users.uid],
  }),
}));
