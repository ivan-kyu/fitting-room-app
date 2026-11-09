// Store and Catalog loader, run by hand by an Admin: `npm run load:stores -- --help`.
// Finds Stores in the Areas with Google Places (New), builds each Catalog from its Website and Google Maps photos,
// has AI check every image, and writes Stores, Catalog entries and their images to Supabase.
// Vocabulary: CONTEXT.md. Rules: docs/spec-v1.md, sections "Stores" and "Catalog".
import { parseArgs } from "node:util";
import { checkCatalogImage, checkStore, summarizeStore, type CatalogCheck } from "../lib/ai/jobs";
import { modelFor } from "../lib/ai/models";
import { AREAS, CATALOG_CAP, distanceKm, isTryOnReady, type StoreRow } from "../lib/domain";
import { createAdminClient } from "../lib/supabase/admin";

const HELP = `Usage: npm run load:stores -- [--area <id>] [--place <placeId>] [--dry-run]

Finds clothing Stores in the Areas with Google Places, builds each Catalog from the Store's
Website and Google Maps photos, checks every image with AI and writes everything to Supabase.
Rerunning replaces each processed Store's Catalog.

  --area <id>        only this Area: ${AREAS.map((a) => a.id).join(", ")}
  --place <placeId>  only this Google place
  --dry-run          do everything except writing to Supabase
  --help             show this help

Reads GOOGLE_MAPS_API_KEY, the Supabase secret key and AI Gateway credentials from .env.local.`;

const KEY = process.env.GOOGLE_MAPS_API_KEY ?? "";
const QUERIES = ["women's clothing boutique", "fashion boutique", "swimwear shop", "clothing store"];
const PLACE_FIELDS = ["id", "displayName", "location", "websiteUri", "businessStatus", "photos", "googleMapsUri"];
const MAX_BYTES = 10 * 1024 * 1024; // the catalog bucket's file size limit
const PRODUCT_PATH = /\/(product[\w-]*|shop)\/[^/?#]+/i;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

// Hosts that are never a Website, and link-in-bio pages that are followed once to find one.
const NOT_WEBSITES = [
  "instagram.com", "facebook.com", "fb.com", "fb.me", "m.me", "tiktok.com", "whatsapp.com", "wa.me", "wa.link", "t.me", "line.me",
  "youtube.com", "x.com", "twitter.com", "threads.net", "pinterest.com", "tokopedia.com", "tokopedia.link", "shopee.co.id",
  "shopee.com", "shp.ee", "lazada.co.id", "lazada.com", "blibli.com", "bukalapak.com", "zalora.co.id", "etsy.com", "google.com",
  "goo.gl", "g.page", "business.site",
];
const LINK_IN_BIO = [
  "linktr.ee", "beacons.ai", "lnk.bio", "bio.link", "taplink.cc", "taplink.at", "campsite.bio", "linkin.bio", "later.com",
  "msha.ke", "bio.site", "solo.to", "hoo.be", "allmylinks.com", "lynk.id", "s.id", "heylink.me",
];

type Place = {
  id: string;
  displayName?: { text: string };
  location?: { latitude: number; longitude: number };
  websiteUri?: string;
  businessStatus?: string;
  photos?: { name: string }[];
  googleMapsUri?: string;
};
type Candidate = { url: string; title?: string; productUrl: string | null; source: "website" | "maps" };
type Img = { bytes: Uint8Array; mime: string; ext: string };
type Kept = Candidate & Img & CatalogCheck;
type Outcome = "ready" | "muted" | "dropped" | "skipped" | "failed";
type Result = [Outcome, string];
type Db = ReturnType<typeof createAdminClient>;

const MARK: Record<Outcome, string> = { ready: "✓", muted: "✓", dropped: "✗", skipped: "–", failed: "!" };

async function main() {
  const { values: args } = parseArgs({
    options: { area: { type: "string" }, place: { type: "string" }, "dry-run": { type: "boolean" }, help: { type: "boolean" } },
  });
  if (args.help) return console.log(HELP);
  if (!KEY) throw new Error("GOOGLE_MAPS_API_KEY is missing: add a key with Places API (New) enabled to .env.local.");
  if (args.area && !AREAS.some((a) => a.id === args.area)) throw new Error(`Unknown area "${args.area}". Run with --help.`);
  const db = args["dry-run"] ? null : createAdminClient();

  const places = args.place ? [await placeDetails(args.place)] : await discover(args.area);
  console.log(`${places.length} places to check${db ? "" : " (dry run: nothing is written)"}\n`);
  const tally: Record<Outcome, number> = { ready: 0, muted: 0, dropped: 0, skipped: 0, failed: 0 };
  await mapPool(places, 3, async (place) => {
    const [outcome, detail] = await loadPlace(place, db, args.area).catch((e): Result => ["failed", `failed: ${message(e)}`]);
    tally[outcome]++;
    console.log(`${MARK[outcome]} ${place.displayName?.text ?? place.id} · ${detail}`);
  });
  console.log(`\nDone: ${Object.entries(tally).map(([outcome, n]) => `${n} ${outcome}`).join(" · ")}${db ? "" : " (dry run)"}`);
}

/** One place, start to finish. Returns the outcome and the rest of its log line. */
async function loadPlace(place: Place, db: Db | null, only?: string): Promise<Result> {
  const name = place.displayName?.text ?? place.id;
  const at = place.location;
  const area = at && areaOf(at);
  if (place.businessStatus !== "OPERATIONAL") return skip(place.businessStatus?.toLowerCase().replace("_", " ") ?? "no business status");
  if (!at || !area) return skip("outside the Areas");
  if (only && area.id !== only) return skip(`in ${area.id}`);
  if (!place.websiteUri) return skip("no website");
  const website = await resolveWebsite(place.websiteUri);
  if (!website) return skip(`not a website: ${place.websiteUri}`);

  const home = await quietly(fetchPage(website));
  const websiteText = pageText(home?.html ?? "");
  const site = await websiteCatalog(new URL(home?.url ?? website).origin);
  const maps = mapsPhotos(place);
  const seen = new Set<string>();
  const candidates = [...site.items, ...maps].filter((c) => !seen.has(c.url) && !!seen.add(c.url));

  const errors: string[] = [];
  let keptCount = 0;
  const checked = await mapPool(
    candidates,
    4,
    async (candidate) => {
      try {
        const kept = await keep(candidate, name);
        if (kept) keptCount++;
        return kept;
      } catch (e) {
        errors.push(message(e));
        return null;
      }
    },
    () => keptCount >= CATALOG_CAP,
  );
  const kept = checked.filter((k) => k != null).slice(0, CATALOG_CAP);
  const errorNote = errors.length ? ` (${errors.length} check errors, first: ${errors[0]})` : "";
  const counts = `${area.id} · ${site.via} · ${candidates.length} candidates → ${kept.length} kept${errorNote}`;

  const { sellsWomenswear } = await checkStore(modelFor("storeCheck"), { name, websiteText });
  if (!sellsWomenswear && !kept.length) {
    if (db) ok(await db.from("stores").delete().eq("place_id", place.id)); // forget it if an earlier run kept it
    return ["dropped", `${counts} · dropped (not womenswear)`];
  }
  const summary = await summarizeStore(
    modelFor("storeSummary"),
    kept.length ? { name, entries: kept.map((k) => k.description) } : { name, entries: [], websiteText },
  );
  if (db) {
    const store = { place_id: place.id, name, area: area.id, lat: at.latitude, lng: at.longitude, website, maps_url: place.googleMapsUri ?? null, vibe_tags: summary.vibeTags };
    const thumbnails = [absolute(meta(home?.html ?? "", "og:image"), home?.url ?? website), maps[0]?.url].filter((u) => u !== undefined);
    await save(db, store, kept, summary.representativeIndex, thumbnails);
  }
  const outcome = isTryOnReady({ entryCount: kept.length }) ? "ready" : "muted";
  return [outcome, `${counts} · ${outcome}`];
}

const skip = (why: string): Result => ["skipped", `skipped (${why})`];

/** Downloads and AI-checks one candidate; returns it as a Catalog entry, or null when it does not belong in the Catalog. */
async function keep(candidate: Candidate, store: string): Promise<Kept | null> {
  const img = await quietly(download(candidate.url));
  if (!img) return null;
  const check = await checkCatalogImage(modelFor("catalogCheck"), img.bytes, { store, title: candidate.title });
  if (!check.keep || check.menswear || (check.kind === "garment" && !check.category)) return null;
  return { ...candidate, ...img, ...check, category: check.kind === "garment" ? check.category : null };
}

/** Replaces the Store's row, Catalog entries and images. Thumbnail: representative entry, else the first fallback image that downloads. */
async function save(db: Db, store: Omit<StoreRow, "id" | "created_at" | "thumbnail_url">, kept: Kept[], representative: number | null, fallbacks: string[]) {
  const { data, error } = await db.from("stores").upsert(store, { onConflict: "place_id" }).select("id").single();
  if (error) throw error;
  const storeId = data.id;
  const bucket = db.storage.from("catalog");
  const old = ok(await bucket.list(storeId, { limit: 1000 })).data ?? [];
  if (old.length) ok(await bucket.remove(old.map((file) => `${storeId}/${file.name}`)));
  ok(await db.from("catalog_entries").delete().eq("store_id", storeId));

  const put = async (id: string, img: Img) => {
    const path = `${storeId}/${id}.${img.ext}`;
    ok(await bucket.upload(path, img.bytes, { contentType: img.mime, upsert: true }));
    return bucket.getPublicUrl(path).data.publicUrl;
  };
  const rows = await mapPool(kept, 4, async (k, position) => {
    const id = crypto.randomUUID();
    const image_url = await put(id, k);
    return { id, store_id: storeId, kind: k.kind, category: k.category, swimwear: k.swimwear, colors: k.colors, description: k.description, image_url, source: k.source, product_url: k.productUrl, position };
  });
  if (rows.length) ok(await db.from("catalog_entries").insert(rows));

  let thumbnail = (rows[representative ?? 0] ?? rows[0])?.image_url ?? null;
  for (const url of thumbnail ? [] : fallbacks) {
    const img = await quietly(download(url));
    if (img) {
      thumbnail = await put(crypto.randomUUID(), img);
      break;
    }
  }
  ok(await db.from("stores").update({ thumbnail_url: thumbnail }).eq("id", storeId));
}

// Google Places (New) ----------------------------------------------------------

async function googlePlaces<T>(path: string, fieldMask: string, body?: object): Promise<T> {
  const res = await fetch(`https://places.googleapis.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": fieldMask },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Places API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

const placeDetails = (id: string) => googlePlaces<Place>(`places/${id}`, PLACE_FIELDS.join(","));

/** Text Search per Area and query, up to 3 pages each, deduped by place id. */
async function discover(only?: string): Promise<Place[]> {
  const found = new Map<string, Place>();
  const fieldMask = [...PLACE_FIELDS.map((f) => `places.${f}`), "nextPageToken"].join(",");
  for (const area of AREAS.filter((a) => !only || a.id === only)) {
    console.log(`Searching ${area.name}…`);
    for (const query of QUERIES) {
      let pageToken: string | undefined;
      for (let page = 0; page < 3; page++) {
        const res = await googlePlaces<{ places?: Place[]; nextPageToken?: string }>("places:searchText", fieldMask, {
          textQuery: `${query} in ${area.name}, Bali`,
          locationBias: { circle: { center: { latitude: area.lat, longitude: area.lng }, radius: area.radiusM } },
          pageSize: 20,
          pageToken,
        });
        for (const place of res.places ?? []) found.set(place.id, place);
        pageToken = res.nextPageToken;
        if (!pageToken) break;
      }
    }
  }
  return [...found.values()];
}

/** The nearest Area whose radius contains the point, if any. */
function areaOf({ latitude: lat, longitude: lng }: { latitude: number; longitude: number }) {
  return AREAS.map((area) => ({ area, m: distanceKm(area, { lat, lng }) * 1000 }))
    .filter((x) => x.m <= x.area.radiusM)
    .sort((x, y) => x.m - y.m)[0]?.area;
}

const mapsPhotos = (place: Place) =>
  (place.photos ?? []).slice(0, 10).map((photo) => ({
    url: `https://places.googleapis.com/v1/${photo.name}/media?maxHeightPx=1600&key=${KEY}`,
    productUrl: null,
    source: "maps" as const,
  }));

// Website ------------------------------------------------------------------------

function siteKind(url: string): "site" | "bio" | "other" {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return "other";
  }
  const on = (list: string[]) => list.some((domain) => host === domain || host.endsWith(`.${domain}`));
  return !/^https?:/i.test(url) || on(NOT_WEBSITES) ? "other" : on(LINK_IN_BIO) ? "bio" : "site";
}

/** The Website itself, or the first real Website linked from a link-in-bio page, or null. */
async function resolveWebsite(url: string): Promise<string | null> {
  const kind = siteKind(url);
  if (kind !== "bio") return kind === "site" ? url : null;
  const html = (await quietly(fetchPage(url)))?.html ?? "";
  const links = [...html.matchAll(/<a\b[^>]*?\shref=(["'])(https?:\/\/.+?)\1/gi)].map((m) => decode(m[2]));
  return links.find((link) => siteKind(link) === "site") ?? null;
}

/** The first Website source that yields products, newest first. */
async function websiteCatalog(origin: string) {
  for (const [via, load] of [["shopify", shopify], ["woocommerce", woocommerce], ["sitemap", crawl]] as const) {
    const items = await load(origin).catch(() => []);
    if (items.length) return { via, items };
  }
  return { via: "maps only", items: [] };
}

const fromWebsite = (url: string, title: string | undefined, productUrl: string): Candidate => ({ url, title, productUrl, source: "website" });

async function shopify(origin: string) {
  type Product = { title: string; handle: string; created_at: string; images: { src: string }[] };
  const { products } = await getJson<{ products: Product[] }>(`${origin}/products.json?limit=250`);
  return products
    .filter((p) => p.images[0])
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((p) => {
      const image = new URL(p.images[0].src, origin);
      image.searchParams.set("width", "1200");
      return fromWebsite(image.href, p.title, `${origin}/products/${p.handle}`);
    });
}

async function woocommerce(origin: string) {
  type Product = { name: string; permalink: string; images: { src: string }[] };
  const products = await getJson<Product[]>(`${origin}/wp-json/wc/store/v1/products?per_page=100`);
  return products.filter((p) => p.images[0]).map((p) => fromWebsite(p.images[0].src, decode(p.name), p.permalink));
}

/** Generic Website: product pages from the sitemap, each read for its JSON-LD Product image or og:image. */
async function crawl(origin: string) {
  const pages = (await sitemapProducts(`${origin}/sitemap.xml`)).slice(0, 40);
  const found = await mapPool(pages, 4, (url) => quietly(productPage(url)));
  return found.filter((c) => c != null);
}

async function sitemapProducts(url: string, depth = 0): Promise<string[]> {
  const xml = await getText(url);
  const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map((m) => decode(m[1]));
  if (!/<sitemapindex/i.test(xml)) return locs.filter((loc) => PRODUCT_PATH.test(loc));
  if (depth >= 2) return [];
  const productSitemaps = locs.filter((loc) => /product/i.test(loc));
  const found: string[] = [];
  for (const loc of (productSitemaps.length ? productSitemaps : locs).slice(0, 5)) {
    if (found.length >= 40) break;
    found.push(...((await quietly(sitemapProducts(loc, depth + 1))) ?? []));
  }
  return found;
}

async function productPage(url: string): Promise<Candidate | null> {
  const html = await getText(url);
  const product = jsonLdProduct(html);
  const image = absolute(firstImage(product?.image) ?? meta(html, "og:image"), url);
  return image ? fromWebsite(image, typeof product?.name === "string" ? product.name : meta(html, "og:title"), url) : null;
}

function jsonLdProduct(html: string) {
  for (const [, json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const product = findProduct(JSON.parse(json));
      if (product) return product;
    } catch {
      // not valid JSON: try the next block
    }
  }
}

function findProduct(node: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(node)) return node.map(findProduct).find(Boolean);
  if (!node || typeof node !== "object") return;
  const o = node as Record<string, unknown>;
  return [o["@type"]].flat().some((t) => t === "Product" || t === "ProductGroup") ? o : findProduct(o["@graph"]);
}

const firstImage = (image: unknown): string | undefined =>
  typeof image === "string" ? image : Array.isArray(image) ? firstImage(image[0]) : (image as { url?: string } | null)?.url;

/** Title, meta description and the start of the visible text: what the Store check and summary read. */
function pageText(html: string) {
  const clean = (s = "") => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const body = html.replace(/<(head|script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ");
  return [clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]), meta(html, "description"), clean(body).slice(0, 2000)]
    .filter(Boolean)
    .join("\n");
}

function meta(html: string, key: string) {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i"))?.[0];
  const content = tag?.match(/content=(["'])(.*?)\1/i)?.[2];
  return content ? decode(content) : undefined;
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
function decode(s: string) {
  return s.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (match, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? match;
    const code = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

// Fetch and images -----------------------------------------------------------------

async function get(url: string, accept = "*/*") {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`); // host only: Maps photo URLs carry the key
  return res;
}
const getText = async (url: string) => (await get(url)).text();
const getJson = async <T>(url: string) => (await get(url, "application/json")).json() as Promise<T>;
const fetchPage = async (url: string) => {
  const res = await get(url, "text/html");
  return { url: res.url || url, html: await res.text() };
};

async function download(url: string): Promise<Img | null> {
  const res = await get(url, "image/webp,image/jpeg,image/png;q=0.9,*/*;q=0.1");
  if (Number(res.headers.get("content-length")) > MAX_BYTES) {
    await res.body?.cancel();
    return null;
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  const type = imageType(bytes);
  return type && bytes.length <= MAX_BYTES ? { bytes, ...type } : null;
}

/** JPEG, PNG or WebP by magic bytes: the only types the catalog bucket accepts. */
function imageType(b: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (ascii(1, 4) === "PNG") return { mime: "image/png", ext: "png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

const absolute = (url: string | undefined, base: string) => {
  try {
    return url ? new URL(url, base).href : undefined;
  } catch {
    return undefined;
  }
};

// Small helpers ---------------------------------------------------------------------

/**
 * Maps items in order with at most `size` calls in flight. Once `until()` is true no new calls start;
 * their slots stay empty, so callers filter.
 */
async function mapPool<T, R>(items: T[], size: number, fn: (item: T, index: number) => Promise<R>, until = () => false) {
  const out: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length && !until()) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: size }, worker));
  return out;
}

const quietly = <T>(promise: Promise<T>) => promise.catch(() => null);

/** Throws a Supabase result's error. */
function ok<T extends { error: unknown }>(result: T) {
  if (result.error) throw result.error;
  return result;
}

const message = (e: unknown) => (e instanceof Error ? e.message : JSON.stringify(e));

main().catch((e) => {
  console.error(message(e));
  process.exit(1);
});
