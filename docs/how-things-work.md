# How things work

Plain explanations of how parts of the app work today, one section per topic. Each section names the commit it was checked against; when the code changes, update the section or mark it stale. Vocabulary follows `CONTEXT.md`.

## Data: what is stored where

_Checked against `main` at `221fe4c` (2026-11-16)._

Everything lives in **one Supabase project**: Postgres for data, Supabase Auth for sign-in, Supabase Storage for images. There is no other database, no Vercel Blob, no Redis and nothing kept in browser storage ([ADR 0002](./adr/0002-supabase-for-db-auth-storage.md)).

| | |
|---|---|
| Project | `fitting-room-db`, ref `pvnowyixkadykcixoxws`, free plan, Singapore |
| How it was made | Installed through the Vercel Marketplace on the Vercel project `ivan-kyu/fitting-room-app` |
| Keys | Vercel env and `.env.local` (`vercel env pull .env.local --yes`) |
| Schema | `supabase/migrations/`; types in `lib/database.types.ts` |

- **Local development uses the same project.** `.env.local` points at production data; there is no separate dev database.
- **Free projects pause** after a period of inactivity; a paused project breaks sign-in until it is resumed.
- **Supabase CLI:** link once per machine (`PLAN.md`, Supabase row). CLI v3 targets a local stack by default, so add `--remote` (or `--db-url "$POSTGRES_URL_NON_POOLING"`) to reach `fitting-room-db`.

### Tables (`public` schema)

| Table | Holds | Written by | A signed-in User can |
|---|---|---|---|
| `invites` | The Invite List: email and role (`admin` or `user`) | An owner, by hand in SQL | nothing |
| `profiles` | One row per User: role, `base_photo_path`, `base_photo_minor`, `model_settings` (an Admin's model choices) | Sign-in callback, `/api/base-photo`, `app/actions.ts` (secret key) | read their own |
| `stores` | Stores from Google Places: `place_id` (unique), name, Area, location, Website, Maps link, thumbnail, Vibe Tags | `scripts/load-stores.ts` | read all |
| `catalog_entries` | Each Store's Catalog: Garment or Outfit Shot, category, swimwear flag, colours, description, `image_url`, `image_hash`, `product_url`, position | `scripts/load-stores.ts` | read all |
| `favorites` | Which Stores each User hearted | `app/actions.ts`, acting as the User | read, add and remove their own |
| `looks` | Every Look attempt (`ok`, `refused` or `failed`) with Store, Outfit entry ids, provider, model, duration and cost. Only `ok` rows are Looks the User sees and counts toward the daily limit | `/api/looks` (secret key) | read and delete their own |

Every table has row level security; signed-out visitors get no access at all. Deleting an auth user cascades to their profile, Favorites and Looks. Deleting a Store cascades to its Catalog entries and Favorites, but **a Store that has Looks cannot be deleted** (`looks.store_id` is `on delete restrict`).

### Storage buckets

| Bucket | Path | Holds | Access |
|---|---|---|---|
| `catalog` (public) | `{storeId}/{entryId}.{ext}` | Catalog images and Store thumbnails | Uploaded by the loader; served by public URL |
| `private` | `{userId}/base-{timestamp}.jpg` | Base Photo | The browser uploads it into the User's own folder; `/api/base-photo` checks it, then keeps or deletes it |
| `private` | `{userId}/looks/{lookId}.png` | Look images | Saved by `/api/looks`; shown through signed URLs that expire after an hour |

Storage policies limit each User to their own `{userId}/` folder. Both buckets accept JPEG, PNG or WebP up to 10 MB.

### How the code reaches it (`lib/supabase/`)

- `server.ts` `createClient`: acts as the signed-in User (cookies plus publishable key), so row level security applies. Page reads in `app/page.tsx`, Favorites, deleting a Look.
- `admin.ts` `createAdminClient`: secret key, bypasses row level security. Sign-in callback, `/api/looks`, `/api/base-photo`, Admin model settings, the loader. Server code and scripts only.
- `browser.ts`: only the Base Photo upload and the Catalog lookup in the Look viewer.

### Sign-in

Google only, through Supabase Auth (`auth.users`). `app/auth/callback/route.ts` checks the email against `invites`: an email not on the list is signed out and its auth user deleted; an invited one gets a `profiles` row with the invited role. `proxy.ts` refreshes the session cookie and sends signed-out visitors to `/sign-in`.

## Store import

_Checked against `main` at `221fe4c` (2026-11-16); Store removal (step 2) updated 2026-11-16._

Stores and their Catalogs come from one script, `scripts/load-stores.ts`, which an Admin runs by hand:

```sh
npm run load:stores -- [--area canggu] [--place <placeId>] [--refresh] [--dry-run]
```

There is no schedule and no import screen in the app. The script reads `GOOGLE_MAPS_API_KEY`, the Supabase secret key and AI Gateway credentials from `.env.local`. It writes straight to `fitting-room-db`, so a run from a laptop changes production. AI jobs use the `MODEL_<JOB>` env variable, else the default in `lib/ai/models.ts` (an Admin's saved choice does not apply to the loader).

### 1. Find places (`discover`)

- Google Places (New) Text Search for every Area (Canggu, Pererenan, Seseh) and each of four queries: "women's clothing boutique", "fashion boutique", "swimwear shop", "clothing store".
- Up to 3 pages of 20 results per search, deduped by place id.
- `--place <placeId>` skips the search and loads that one place (nothing, if Google no longer knows the id).

### 2. Check loaded Stores on Google (`goneFromGoogle`)

Every run, before loading anything, each Store already in `stores` (within `--area` or `--place`, when given) is checked on Google. **This is the only way a Store leaves the app.**

- Its status comes from the search results; a Store the search did not return gets a Place Details call for `id,businessStatus` only.
- **Removed** with its Catalog entries, files and Favorites when Google answers `404 NOT_FOUND` for its place id (Google's answer for a place it no longer has) or reports it `CLOSED_PERMANENTLY`.
- **Kept and logged** when it has Looks, even then: `looks.store_id` is `on delete restrict`.
- **Nothing changes** for anything else: another error (bad key, quota, network), `CLOSED_TEMPORARILY`, a place missing from today's search. A failed Website, a thin Catalog or the Store check never remove a Store either.
- A Store removed or kept here is not loaded again in the same run.

Known gap: Google sometimes gives a place a new id (after a move or a Maps data update). The old id then answers `NOT_FOUND`, so the Store is removed, and the search finds the shop again as a new place: a new Store with a fresh Catalog, without the old Favorites.

### 3. Filter each place (`loadPlace`)

Three places run at a time. A place is skipped when:

- it is **already loaded** (its `place_id` is in `stores`) and `--refresh` is not given;
- it is not `OPERATIONAL`;
- it is outside every Area's radius (otherwise it belongs to the nearest Area that contains it);
- it has no website;
- its website is a social network or marketplace (Instagram, Facebook, Tokopedia, Shopee and so on). A link-in-bio page (linktr.ee and similar) is followed once to find a real Website.

### 4. Collect candidate images

- From the Website, the first source that returns products wins:
  1. Shopify `/products.json`, newest first;
  2. WooCommerce Store API;
  3. the sitemap: up to 40 product pages, each read for its JSON-LD Product image or `og:image`.
- Plus up to 10 Google Maps photos of the place.
- Candidates are deduped by URL.

### 5. Check each image (`keep`)

- Four at a time. Download (JPEG, PNG or WebP only, at most 10 MB) and take a SHA-256 of the bytes.
- The same bytes seen earlier in this run (one image at two URLs) are skipped.
- **On a refresh, an image the Store already has** (same hash) keeps its entry: same id, same AI tags, same stored file, and no new AI call.
- **A new image** goes to the `catalogCheck` job. Rejected: menswear, kidswear, lingerie, accessories, and garments with no category.
- Stops once 60 images are kept (`CATALOG_CAP`).

### 6. Decide the Store

- **Refresh guard:** if the Store already had images and the refresh found none of them again, the Store is left exactly as it was. That almost always means the Website failed this time (seen with Shopify answering 429), not that the whole Catalog changed.
- **A new place with no image kept** goes to the `storeCheck` job, which reads the home page text and answers "sells womenswear?". If the answer is no, the place is dropped: nothing is saved. A place with kept images is never asked, and **a loaded Store is never asked or dropped**: only Google removes a Store (step 2).
- Otherwise the `storeSummary` job writes the two Vibe Tags and picks a representative Catalog entry.

### 7. Save (`save`, skipped with `--dry-run`)

1. Upsert the `stores` row by `place_id` (the Store keeps its id).
2. Upload only the new images; upsert every kept entry by id with its position and `image_hash`.
3. Set the thumbnail: the representative entry's image; with no entries, the home page `og:image`, else the first Maps photo.
4. Only then delete the entries and files this run no longer found. A run that crashes before this step leaves the old Catalog in place.

`--dry-run` writes nothing, but it still reads the database and still makes every AI call, so it costs about the same as a real run.

### 8. Outcome

- `ready`: three or more entries (`TRY_ON_READY_MIN`), so the Store is Try-on Ready.
- `muted`: saved with fewer than three entries; listed, but offers no try-on.
- `dropped`: a new place that is not a Store; nothing saved.
- `removed`: a loaded Store Google reports gone or closed permanently (step 2).
- One log line per place, then a tally: ready, muted, dropped, removed, skipped, failed. A refresh adds "(N unchanged)" to the kept count.

### Running it again

| | Plain rerun | `--refresh` |
|---|---|---|
| Stores already loaded | Skipped: no Website reads, no AI calls | Reloaded |
| Places never saved (dropped, failed, new) | Processed again from scratch | Processed again from scratch |
| Store row | Untouched | Updated in place; id kept, so Favorites and Looks stay attached |
| Catalog entries found again | Untouched | Same id, tags and file; no AI call |
| New images | n/a | AI-checked and added |
| Entries no longer found | Untouched | Deleted, last |
| Store gone from Google or closed permanently | Removed, unless it has Looks | Removed, unless it has Looks |
| Anything else (Website fails, no images kept, Store check) | Store stays | Store stays |

What is still fragile:

- **Looks can lose pieces.** A Look stores the ids of its Catalog entries. When a refresh deletes an entry (the product left the Website), Looks made with it no longer show that piece in the Look viewer.
- **A partial Website failure still shrinks a Catalog.** The guard only catches the case where nothing is found again. If the Website fails but some Maps photos still match, the Website's entries are removed.
- **A run cancelled mid-save** can leave the Store it was saving half done; a plain rerun then skips it as loaded. Fix it with `--refresh --place <placeId>`. Such a Store usually has no thumbnail yet.
- **Places that are never saved cost AI calls on every run**, because nothing remembers that they were dropped.
- **The Catalog check sometimes errors** ("response did not match schema"); those images are lost for this run and checked again on the next refresh.

## Making a Look

_Checked against `main` at `221fe4c` (2026-11-16)._

One request makes one Look: `POST /api/looks` with a Store id (`app/api/looks/route.ts`), sent when the User asks for a Look from a Try-on Ready Store. While it runs, the Mirror says "choosing something for you…"; several Stores can be making Looks at once.

### Where the style comes from

The app never writes a style brief and never invents clothes. Every Look shows real Catalog images from that one Store.

| Source | What it adds |
|---|---|
| Catalog images | The clothes themselves. The Look maker copies them from the photo: colour, fabric, pattern, length and fit. They come from the Store's Website and Google Maps photos ([Store import](#store-import)). |
| Catalog check tags | Set once at import: Garment or Outfit Shot, category, up to three colours and a description under 12 words (e.g. "cream linen wrap dress, midi length"). They decide which Outfits are valid, they are all the Stylist sees, and they label each image in the Look prompt. |
| Stylist | Only chooses which Outfit to try from the ones the Catalog allows. It adds nothing of its own. |
| Look prompt | Fixed rules, the same for every Look: keep her as she is, plain backdrop, faithful garments. |

Not used: Vibe Tags (shown on the Store row only), Favorites, the Store's Website text, and the User's past Looks (only to avoid repeats). Nothing about the User's taste reaches the Stylist.

### 1. Checks

- No Base Photo: answers `no_photo`, and the screen opens the photo flow, then tries again.
- Daily limit: a User (not an Admin) who already has 30 `ok` Looks since midnight Bali time gets `limit` ("That’s thirty for today.").
- The Look maker, Look check and Stylist models are resolved once for the request ([Which model runs](#which-model-runs)).

### 2. Load

In parallel: the Store, its Catalog entries, every Look attempt ever made at that Store (by any User), and the Base Photo from the `private` bucket. Every attempt starts from the current Base Photo, never from an earlier Look.

### 3. Filter the Catalog

An entry is left out when:

- the current Look maker model refused it twice (`refused` attempts at this Store, by any User);
- it is swimwear and the Base Photo was flagged as under 18;
- it is an Outfit Shot and the provider only takes single Garments (the gateway provider takes both, so today this never applies).

### 4. Build the Outfits

`allOutfits` (`lib/domain.ts`) lists every valid Outfit from the entries left:

- one Outfit Shot; or
- one dress, one-piece, set or swimwear Garment; or
- a top plus a bottom;
- and each of those Garment Outfits again with each outerwear piece.

With no valid Outfit the request answers `not_ready`. Outfits the User already got from this Store (her `ok` Looks, matched by their entry ids in any order) are set aside; once she has had them all, every Outfit is back in play. The rest are shuffled and the first 30 kept.

### 5. The Stylist picks one

`pickOutfit` (`lib/ai/jobs.ts`) gets JSON text only, never the images: the Store name, every remaining Catalog entry (kind, category, colours, description) and the candidate Outfits as lists of entry ids. Its instruction: a calm, tasteful stylist picks the most coherent and wearable Outfit (colours that go together, no clashing patterns, a believable whole look) and answers with its index.

- With one candidate, it is not called.
- If it errors or answers an index that does not exist, a random candidate is used.

### 6. Make, check, retry

Up to three attempts: the chosen Outfit, the same Outfit again, then the Stylist picks a different one (the first is excluded unless it was the only one). Each attempt:

1. **Fetches the Outfit's Catalog images**, once per request; a retry reuses them.
2. **Look maker** (`lib/ai/try-on.ts`, through the provider from `providerFor`, today always the AI Gateway): one `generateText` call, at most 2 minutes, with labels placed right before each image:
   - `PERSON PHOTO`: the Base Photo, the photo to edit;
   - `CLOTHES n`: each Catalog image, with its category (or "a complete outfit") and description, and a warning that any person or mannequin in it is someone else;
   - then the task: dress her in those clothes in place of her own; keep her hair, skin, body shape, proportions, pose and framing; copy her face unchanged, as if pasted in, naming every part (expression, eyes, gaze, brows, nose, mouth, lips, teeth, jaw and so on); never add, remove or soften a smile, open or close her mouth, or show or hide her teeth; never beautify her face; replace the background with a flat, very light warm off-white studio backdrop (`#F7EDE4`, `LOOK_BACKDROP`) with only a soft shadow at her feet; her old clothes must not appear anywhere; never slim, smooth or retouch her; reproduce every garment's colour, fabric, pattern, length, fit and details; return one photorealistic full-length photo with the Base Photo's aspect ratio; before answering, compare her face with the Base Photo and put the original back if anything differs.

   The labels exist because Catalog photos often show another woman in a similar studio shot: with numbered images only, the model sometimes put her clothes on the catalog model. A reply without an image is a refusal.
3. **Look check** (`checkLook` in `lib/ai/jobs.ts`) sees the Base Photo, the clothes and the result. It passes only if the result is the same woman (face, hair, skin tone, build), her face is unchanged (same expression and features: a new smile, an opened mouth or beautified features fail) and she wears the new clothes. A failing check fails the attempt; a check that errors lets the Look through.
4. **Saves** the image to `private/{userId}/looks/{lookId}` and an `ok` row in `looks`, and stops.

Every failed attempt is saved too, as `refused` (no image) or `failed` (an error or a failed Look check, with the Look maker's cost). Failed attempts do not count toward the daily limit, but they are paid for.

### 7. Answer

- **A Look:** returned with a signed URL that lasts an hour. The Mirror shows it if the User is still on that Store, and a toast says it is ready.
- **All three attempts failed** (or `not_ready`): the request answers `fogged`; the Mirror shows "Failed, try again." and a toast says the Look failed.
- The work runs inside `after()` (up to 300 s, `maxDuration`), so a Look still finishes and is saved if she leaves; it then appears in Past Looks.

What each step costs: [AI calls and what they cost](#ai-calls-and-what-they-cost).

### Where to change it

| To change | Edit |
|---|---|
| What makes a valid Outfit | `allOutfits` in `lib/domain.ts` |
| How the Stylist chooses, or giving it the User's taste (e.g. her Favorites) | `pickOutfit` in `lib/ai/jobs.ts` and its call in `app/api/looks/route.ts` |
| The Look prompt and backdrop | `lookContent` in `lib/ai/try-on.ts`; `LOOK_BACKDROP` in `lib/domain.ts` |
| What counts as a good Look | `checkLook` in `lib/ai/jobs.ts` |
| The retry plan | `plan` in `app/api/looks/route.ts` |
| Which model does each job | Model settings (Admins), `MODEL_<JOB>` env or the defaults in `lib/ai/models.ts` |

## AI calls and what they cost

_Checked against `main` at `221fe4c` (2026-11-16). Spend: Vercel AI Gateway billing for this project, 30 days to 2026-11-16._

Every AI call goes through the Vercel AI Gateway by model id. Text and vision jobs are in `lib/ai/jobs.ts`, the Look maker in `lib/ai/try-on.ts`.

### When each job runs

| When | Job | Default model | Why | Cost per call |
|---|---|---|---|---|
| A User uploads a Base Photo | Photo check | `anthropic/claude-haiku-5.5` | Blocks photos that are not one full-body, front-facing person; warns about light, cover or loose clothes; flags anyone who looks under 18 (no swimwear for them) | ~$0.0005 |
| A Look starts | Stylist | `anthropic/claude-haiku-5.5` | Picks the most coherent Outfit from up to 30, preferring ones she has not had from that Store. Skipped when there is only one option; asked again only for the third attempt | ~$0.0005 |
| Each Look attempt | Look maker | `google/gemini-nano-banana-2.1` | Paints her, from her Base Photo, wearing the Outfit | ~$0.042 |
| Each Look attempt, after the image | Look check | `google/gemini-3.5-flash-lite` | Confirms the result is her (not the catalog model) in the new clothes; a failing check counts as a failed attempt. If the check itself errors, the Look goes through | ~$0.0012 |
| Loader, each new candidate image | Catalog check | `anthropic/claude-haiku-5.5` | Keep or reject; Garment or Outfit Shot, category, swimwear, colours, short description | ~$0.0005 |
| Loader, each new place with no image kept | Store check | `anthropic/claude-haiku-5.5` | Does it sell women's or unisex clothing? | ~$0.0005 |
| Loader, each Store it saves | Store summary | `anthropic/claude-haiku-5.5` | Two Vibe Tags and the representative entry for the row photo | ~$0.0005 |

The Haiku figure is an average over all Haiku jobs (billing groups by model, not by job): about 3,200 input tokens per call, because most calls carry an image.

### Per action

- **One Look:** about $0.044 when the first attempt passes (Stylist, Look maker, Look check). A Look can take up to three attempts (same Outfit twice, then a new one), so the worst case is about $0.13. Failed attempts do not count toward the daily limit, but they are paid for.
- **Loading a new Store:** about $0.03 to $0.05, almost all of it Catalog checks until 60 images are kept.
- **A plain rerun:** no AI cost for Stores already loaded (only the Google check of step 2); places never saved are checked again.
- **A `--refresh` of a Store:** only its new images, plus one Store summary (about $0.0005 when nothing changed).
- **A Base Photo:** about $0.0005.

### Spend so far (30 days to 2026-11-16)

| Model | Used for | Calls | Spend | Per call |
|---|---|---|---|---|
| `google/gemini-nano-banana-2.1` | Look maker (default) | 69 | $2.90 | $0.042 |
| `anthropic/claude-haiku-5.5` | Loader checks, Stylist, Photo check | 4,182 | $1.87 | $0.00045 |
| `google/gemini-3.1-flash-image` | Look maker, Admin tests | 22 | $1.08 | $0.049 |
| `google/gemini-3.5-flash-lite` | Look check | 60 | $0.07 | $0.0012 |
| **Total** | | | **$5.93** | |

List prices on the Gateway (per million tokens, input / output): Claude Haiku 5.5 $0.10 / $0.50; Gemini Nano Banana 2.1 $1.50 / $7.50; Gemini 3.5 Flash Lite $0.30 / $2.50. Check them again with the Vercel MCP `get_ai_gateway_model` or the Gateway's model list; refresh the spend table with `vercel metrics vercel.ai_gateway.request.cost --project fitting-room-app --group-by aiModel --since 30d`.

### Which model runs

An Admin's saved choice in Model settings (it applies only to that Admin's own Looks and Photo checks), else the `MODEL_<JOB>` environment variable, else the default in `lib/ai/models.ts`. The loader has no signed-in Admin, so it uses the env variable or the default.

### What gets recorded

`looks.cost_usd` holds the Look maker's cost for each attempt, as reported by the Gateway, including attempts the Look check rejected. The Stylist and Look check costs are not recorded per Look, and loader calls are not recorded in the database at all; the Gateway's billing has them.
