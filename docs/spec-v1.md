# the fitting room: v1 spec (PoC)

Decisions from the grilling session on 2026-11-09. Vocabulary lives in [`CONTEXT.md`](../CONTEXT.md); hard-to-reverse choices live in [`docs/adr/`](./adr/). Visual reference: [`reference/mobile-reference.jpeg`](./reference/mobile-reference.jpeg).

## Goal

A non-commercial proof of concept for two Admins and a few invited Users. Proves that seeing yourself in clothes from a nearby Store feels good enough to use. Licensing and Google terms are deliberately ignored for now ([ADR 0001](./adr/0001-poc-ignores-content-licensing.md)).

## Stores

- **Areas:** Canggu, Pererenan, Seseh (Bali). Each Area is a centre point plus radius.
- **Discovery:** Google Places API (New), run once by a load script. A place becomes a Store only if it is open for business, has a Website, and the Store check says it sells womenswear or unisex clothing.
- **A Store stays until Google drops it.** A Store is removed only when Google Places no longer has its place (`NOT_FOUND`) or marks it closed permanently, and never while it has Looks. A failing Website, a thin Catalog, a Store check that changes its mind, a temporary closure or dropping out of the search results never remove a Store.
- **Website rule:** own domain or shop platform (Shopify, Wix, Squarespace, WooCommerce...). Instagram, Facebook, WhatsApp and marketplace links do not count. A link-in-bio page (Linktree etc.) is followed once; if it leads to a real Website, that counts.
- **No rating or review filter.**
- **One physical shop is one Store.** Branches of the same label are separate Stores with separate Catalogs.
- **Row:** photo, name, Area pin, distance (when known), two Vibe Tags, heart. No button: tapping the row makes a Look, or shows her newest one from that Store (Figma review, 2026-11-13).
- **Row photo, first match wins:** the most representative Catalog entry (Outfit Shot of a person preferred), the Website's share image, a Google Maps photo.
- **Order:** Try-on Ready Stores first. Within each group: distance if the User allowed location, else Area (Canggu, Pererenan, Seseh) then name. Location is requested when the list first opens, never at launch.
- **Thin Catalogs:** Stores with fewer than 3 entries are listed muted, keep the heart, show "no try-on yet", and tapping them makes no Look.

## Catalog

- **Sources:** the Website first (Shopify `products.json`, WooCommerce Store API, otherwise a generic crawl), plus up to 10 Google Maps photos per Store.
- **Loaded once** per Store by script. A rerun skips Stores already loaded; `--refresh` reloads them. Capped at 60 entries, newest first.
- **Stable entries:** a refresh keeps every image it finds again (matched by its bytes) as the same entry, with the same id and tags, so Looks keep their Outfit entries. New images are added; entries no longer found are removed. A refresh that finds none of a Store's images again leaves the Store as it was.
- **A refresh never removes a Store;** it only changes its Catalog (see Stores).
- **Images are copied into our storage** at load time.
- **Catalog check (AI), per image:** keep or reject; Garment or Outfit Shot; Garment category (top, bottom, dress, one-piece, set, outerwear, swimwear); swimwear flag (also on Outfit Shots); dominant colours. Rejects menswear, kidswear, lingerie, bags, jewellery, hats, shoes, racks, storefronts, interiors, banners.
- **Store summary (AI):** writes the two Vibe Tags and picks the row photo. For muted Stores, Vibe Tags come from Website text.
- **Swimwear is conditional:** it stays only if the chosen Look model neither refuses it nor distorts bodies.

## Base Photo

- **Entry points:** the round Base Photo button in the header, or tapping a Store without a Base Photo. Browsing comes first; the photo is asked for on the first try.
- **Capture:** camera with a 5-second timer and body-outline guide, or choose from library.
- **Photo check (AI):**
  - Block: not exactly one person; head to feet not in frame; not standing and facing the camera.
  - Warn (User may keep it): arms or torso covered, poor light or blur, loose clothing.
  - Flag: appears under 18. Such a Base Photo never receives swimwear, Garment or Outfit Shot.
- **One Base Photo per User.** Replacing it does not change existing Looks. Users only replace it; Admins can also delete it (one tap) to test the photo-less flow.

## Looks

- **Stylist (AI)** picks the Outfit: one Outfit Shot; or one dress, one-piece, set or swimwear Garment; or a top plus a bottom; optionally plus outerwear. Never repeats an Outfit for that User and Store until all are used. Respects the under-18 swimwear rule and the selected Look model's capabilities (for example, Garments only when the model cannot use Outfit Shots).
- **Always built from the original Base Photo**, never from a previous Look.
- **In the Mirror:** the sheet springs down to peek, a shimmer runs over the Base Photo, the Look cross-fades in. Overlay: Store name, then four round buttons: delete (two taps: the first turns it ink and the note reads "tap to delete"; her next older Look then takes its place), share (opens the full-screen Look), refresh for another Look (it spins and is disabled while a Look is made), the heart. Tapping the left or right half of the photo steps to her older or newer Look across every Store (the caption follows the Store); no position indicator. While the next image loads (or a new Look is made) the current photo stays on screen, gently flashing under the shimmer, and is replaced only once the new image has loaded; the Looks either side are preloaded. Without a Base Photo (deleted) her past Looks still show in the Mirror; making a new one opens the Base Photo flow first.
- **Failure handling:** retry the same Outfit once, then the Stylist picks a different Outfit and tries once more, then "Failed, try again." with a Try again button and the Base Photo kept in place. Failed attempts do not count toward the daily limit but are logged with cost. A Catalog entry refused twice by a model is skipped for that model.
- **Kept automatically.** Each Look records its Store, Outfit entries, provider, model, duration and cost.
- **Generation finishes server-side** even if the User leaves; the Look then appears in Looks.
- **Looks list:** grid newest first; each tile shows only the Store name (no filter, no date). A Look finished in the background that she has not opened yet carries a red dot before its Store name, and the Past Looks tab carries one while any such Look exists; showing the Look in the Mirror clears them. A Look she watches arrive in the Mirror gets no dot and no toast. The dots last for the session only. Tapping a Look puts it in the Mirror. Full-screen view shows Store, Area, date and Outfit thumbnails (linking to product pages when from the Website); actions: Website, Navigate to store (the Store's Google Maps page, `stores.maps_url`, else its coordinates), delete, save or share.
- **Daily limit:** 30 Looks per User per day; Admins unlimited.

## Navigation and layout

- **One screen.** The Mirror never leaves.
- **Header:** "the fitting room" wordmark (lowercase, tight serif) · Area picker labelled with a pin, opening a paper card of four choices (All of Bali, Canggu, Pererenan, Seseh) · round Base Photo button. Tapping the wordmark returns to the start: all of Bali, Stores tab, empty Mirror, sheet at half. The button opens the account menu: Retake photo, Model settings (Admins only), Sign out.
- **Bottom sheet:** iOS style, translucent with shadow, spring with bounce. Snap points: peek, half (as in the reference), full. A segmented switch at the top: Stores · Favorites (n) · Looks (n). Tapping a tab while the sheet is at peek also raises it to half.
- **Desktop (1024px and up):** Mirror fixed on the left at full height; the sheet becomes a right-hand panel with the same switch and no drag. Tablets use the mobile layout.
- **Installable** as a home-screen web app.

## Accounts

- **Supabase Auth, Google sign-in only**, gated by the Invite List in the OAuth callback ([ADR 0002](./adr/0002-supabase-for-db-auth-storage.md)). Email magic link is the planned upgrade if the project goes public.
- **Admin:** the two owners. Model settings, unlimited Looks.
- **Every User can** delete any Look, replace their Base Photo, and delete all their data.

## AI

Each job's model is configuration with a code default in `lib/ai/models.ts` (overridable by a `MODEL_<JOB>` environment variable). Defaults: Look maker `google/gemini-nano-banana-2.1`; every other job `anthropic/claude-haiku-5.5`. Admins change it in Model settings, effective immediately for their own account; other Users get the configured defaults. ([ADR 0003](./adr/0003-try-on-provider-adapter.md))

| Job | Input | Output | Goes through |
|---|---|---|---|
| Store check | Website text and photos | Womenswear or unisex, yes or no | AI Gateway |
| Catalog check | One candidate image | Keep or reject plus tags | AI Gateway |
| Store summary | Catalog | Vibe Tags, row photo | AI Gateway |
| Photo check | Base Photo | Block, warn, under-18 flag | AI Gateway |
| Stylist | Tagged Catalog, past Outfits | Next Outfit | AI Gateway |
| Look maker | Base Photo, Outfit images | Look image | Try-on provider adapter |

**Look maker providers:** Vercel AI Gateway first; fal.ai, Google Cloud and Genlook behind the same adapter, which normalises inputs, results, errors and cost per call, and chains calls for providers that take one garment at a time.

**Shortlist to try first** (owner research, see [`reference/model-shortlist-pricing.png`](./reference/model-shortlist-pricing.png)):

| Model | Direct API | fal.ai |
|---|---|---|
| Genlook | $0.04 PAYG | not listed |
| Google Vertex Virtual Try-On | $0.060 | $0.075 |
| Gemini 3.1 Flash Image (1K) | ~$0.067 | ~$0.080 |
| Nano Banana 2.1 (1K) | ~$0.034 | ~$0.044 (two-reference editing) |

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Motion for springs and the sheet.
- Supabase (Postgres, Auth, Storage) installed through the Vercel Marketplace.
- AI SDK with Vercel AI Gateway; own try-on provider adapter for Look making.
- Hosted on Vercel.
- Store and Catalog loading as scripts run by an Admin, not a scheduled job.

## Architecture principles (owner directive: simple, DRY, lean)

- **One Next.js app.** No monorepo, no separate backend service, no microservices.
- **No extra infrastructure.** No queues, workflow engines, Redis or cron. A Look is made inside one server request and saved before it returns; `after()` lets it finish if the User leaves. The daily limit is a count of today's Looks in Postgres.
- **No ORM.** supabase-js with generated types; row-level security does the authorisation.
- **No client state library.** Server components and server actions; local React state only where interaction needs it.
- **One AI module.** A single map of job to model id (code defaults, then the Admin's saved choice). The try-on adapter is one small interface; v1 ships only the AI Gateway implementation, and each further provider (fal.ai, Google Cloud, Genlook) is one file added when the owners actually want to test it.
- **One loader script** for Stores and Catalogs, run by hand.
- **One source of truth per concept.** Shared types and constants (categories, Areas, limits) live in one place and are imported, never redeclared.
- **Add a layer only when a second real use needs it.**

## To confirm while building

- Model IDs confirmed on the gateway: `google/gemini-nano-banana-2.1` and `google/gemini-3.1-flash-image` are separate models.
- Genlook and Vertex Virtual Try-On input limits: garments per call, whether Outfit Shots work, swimwear behaviour.
- Supabase free projects pause when idle; decide whether to upgrade before beta Users join.
- Which tool does the generic Website crawl.
- Whether Model settings should also offer "make this the default for all Users" so changing beta Users' models never needs a deploy.
