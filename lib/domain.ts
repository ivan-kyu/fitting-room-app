// Single source of truth for domain constants and shapes. Vocabulary: CONTEXT.md.
import type { Database } from "./database.types";

type Tables = Database["public"]["Tables"];
export type StoreRow = Tables["stores"]["Row"];
export type CatalogEntryRow = Tables["catalog_entries"]["Row"];
export type LookRow = Tables["looks"]["Row"];
export type ProfileRow = Tables["profiles"]["Row"];

export const AREAS = [
  { id: "canggu", name: "Canggu", lat: -8.653, lng: 115.137, radiusM: 2500 },
  { id: "pererenan", name: "Pererenan", lat: -8.644, lng: 115.123, radiusM: 1300 },
  { id: "seseh", name: "Seseh", lat: -8.64, lng: 115.106, radiusM: 1300 },
] as const;
export type AreaId = (typeof AREAS)[number]["id"];
export const areaName = (id: string) => AREAS.find((a) => a.id === id)?.name ?? id;

export const GARMENT_CATEGORIES = ["top", "bottom", "dress", "one-piece", "set", "outerwear", "swimwear"] as const;
export type GarmentCategory = (typeof GARMENT_CATEGORIES)[number];
/** Categories that make a whole Outfit on their own. */
export const SOLO_CATEGORIES: readonly GarmentCategory[] = ["dress", "one-piece", "set", "swimwear"];

export const TRY_ON_READY_MIN = 3;
/** Every Look is painted on this plain backdrop, the same blush as the Mirror's ground. */
export const LOOK_BACKDROP = "#F7EDE4";
export const DAILY_LOOK_LIMIT = 30;
export const CATALOG_CAP = 60;
/** Bali time, used for the daily Look limit. */
export const BALI_UTC_OFFSET_H = 8;

export type Role = "admin" | "user";
export type CatalogEntry = Pick<
  CatalogEntryRow,
  "id" | "kind" | "category" | "swimwear" | "colors" | "description" | "image_url" | "product_url"
>;

/** A Store as the client sees it. */
export type StoreView = Pick<StoreRow, "id" | "name" | "area" | "lat" | "lng" | "website" | "maps_url" | "thumbnail_url" | "vibe_tags"> & {
  entryCount: number;
};

/** A Look as the client sees it. */
export type LookView = {
  id: string;
  storeId: string;
  imageUrl: string;
  createdAt: string;
  entryIds: string[];
  model: string;
};

export const isTryOnReady = (s: { entryCount: number }) => s.entryCount >= TRY_ON_READY_MIN;

export function startOfBaliDay(now = new Date()): Date {
  const shifted = new Date(now.getTime() + BALI_UTC_OFFSET_H * 3600_000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - BALI_UTC_OFFSET_H * 3600_000);
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/**
 * Every valid Outfit (as lists of entry ids) for a Catalog:
 * one Outfit Shot; or one solo Garment; or a top plus a bottom; each optionally with one outerwear.
 */
export function allOutfits(entries: Pick<CatalogEntry, "id" | "kind" | "category">[]): string[][] {
  const by = (c: GarmentCategory) => entries.filter((e) => e.kind === "garment" && e.category === c);
  const shots = entries.filter((e) => e.kind === "outfit_shot").map((e) => [e.id]);
  const solos = entries
    .filter((e) => e.kind === "garment" && SOLO_CATEGORIES.includes(e.category as GarmentCategory))
    .map((e) => [e.id]);
  const pairs = by("top").flatMap((t) => by("bottom").map((b) => [t.id, b.id]));
  const garmentOutfits = [...solos, ...pairs];
  const layered = by("outerwear").flatMap((o) => garmentOutfits.map((g) => [...g, o.id]));
  return [...shots, ...garmentOutfits, ...layered];
}

export const outfitKey = (ids: string[]) => [...ids].sort().join("+");
