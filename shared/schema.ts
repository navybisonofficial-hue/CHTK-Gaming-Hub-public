import { z } from "zod";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const LiveStreamSchema = z.object({
  id: z.string(),
  title: z.string(),
  platform: z.enum(["twitch", "youtube", "kick"]),
  scheduledAt: z.string().optional(),
  status: z.enum(["live", "upcoming", "ended"]),
  thumbnailUrl: z.string(),
  streamUrl: z.string(),
  hostId: z.string(),
  hostName: z.string(),
  viewerCount: z.number().optional(),
});

export const CreatorSchema = z.object({
  id: z.string(),
  name: z.string(),
  handle: z.string(),
  bio: z.string(),
  avatarUrl: z.string(),
  categories: z.array(z.string()),
  isLive: z.boolean(),
  socialLinks: z.array(z.object({
    platform: z.string(),
    url: z.string(),
  })),
});

export const MerchProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  currency: z.string().default("USD"),
  imageUrl: z.string(),
  category: z.string(),
  inStock: z.boolean(),
  description: z.string(),
});

export const PodcastEpisodeSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  duration: z.number(),
  releaseDate: z.string(),
  audioUrl: z.string(),
  thumbnailUrl: z.string(),
  showNotes: z.string().optional(),
});

export const PartnerSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  logoUrl: z.string(),
  websiteUrl: z.string(),
  perk: z.string().optional(),
});

export const FamilyMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  avatarUrl: z.string(),
  parentIds: z.array(z.string()),
  bio: z.string(),
});

export const SocialLinkSchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.string(),
  type: z.enum(["discord", "twitter", "instagram", "youtube", "tiktok", "twitch"]),
  url: z.string(),
});

export type LiveStream = z.infer<typeof LiveStreamSchema>;
export type Creator = z.infer<typeof CreatorSchema>;
export type MerchProduct = z.infer<typeof MerchProductSchema>;
export type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;
export type Partner = z.infer<typeof PartnerSchema>;
export type FamilyMember = z.infer<typeof FamilyMemberSchema>;
export type SocialLink = z.infer<typeof SocialLinkSchema>;

export const clockUsers = pgTable(
  "clock_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role").notNull().default("staff"),
    passwordHash: text("password_hash").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("clock_users_username_idx").on(table.username)],
);

export const clockMasks = pgTable(
  "clock_masks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("clock_masks_label_idx").on(table.label)],
);

export const clockEntries = pgTable(
  "clock_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => clockUsers.id),
    maskId: uuid("mask_id").references(() => clockMasks.id, {
      onDelete: "set null",
    }),
    maskLabel: text("mask_label").notNull(),
    clockInAt: timestamp("clock_in_at", { withTimezone: true }).notNull().defaultNow(),
    clockOutAt: timestamp("clock_out_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("clock_entries_user_clock_in_idx").on(table.userId, table.clockInAt),
    uniqueIndex("clock_entries_one_open_per_user_idx")
      .on(table.userId)
      .where(sql`${table.clockOutAt} is null`),
  ],
);

export const clockEntryChanges = pgTable(
  "clock_entry_changes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => clockEntries.id, { onDelete: "cascade" }),
    adminId: uuid("admin_id").references(() => clockUsers.id, { onDelete: "set null" }),
    adminUsername: text("admin_username").notNull(),
    adminDisplayName: text("admin_display_name").notNull(),
    beforeValues: jsonb("before_values")
      .$type<{ clockInAt: string; clockOutAt: string | null; maskId: string | null; maskLabel: string }>()
      .notNull(),
    afterValues: jsonb("after_values")
      .$type<{ clockInAt: string; clockOutAt: string | null; maskId: string | null; maskLabel: string }>()
      .notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("clock_entry_changes_entry_changed_idx").on(table.entryId, table.changedAt)],
);

export const clockSessions = pgTable(
  "clock_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => clockUsers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("clock_sessions_user_id_idx").on(table.userId)],
);

export type ClockUser = typeof clockUsers.$inferSelect;
export type ClockMask = typeof clockMasks.$inferSelect;
export type ClockEntry = typeof clockEntries.$inferSelect;
export type ClockEntryChange = typeof clockEntryChanges.$inferSelect;
