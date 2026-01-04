import { z } from "zod";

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
