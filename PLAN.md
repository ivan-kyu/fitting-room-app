# the fitting room: plan and status

Living tracker for the PoC. **Fresh sessions start here**, after `CLAUDE.md`.

- Pick an item from **Outstanding**, do it, tick it here, and append one line to `PROJECT_MEMORY.md`.
- Keep the vocabulary from `CONTEXT.md` (Store, Catalog, Garment, Outfit Shot, Outfit, Look, Mirror, Base Photo, Stylist, Try-on Ready, Vibe Tags, Admin, Invite List).
- Owner rules: simple, DRY, lean; nothing from Auditdata; commit on a branch, never straight to `main`.

Last updated: 2026-11-18.

---

## 1. Where things live

| What | Where |
|---|---|
| Git | GitHub `ivan-kyu/fitting-room-app`. `main` holds v1 (PR #1 merged). Work on a short branch from `main`, one PR per change. |
| Vercel | Team "Ivan's Space" (`ivan-kyu`, hobby). Project `fitting-room-app` (`prj_uC3FAvtAYJb9Nnq50zu9m0kt9WTz`), GitHub connected. Production: https://fittingroom-app.vercel.app. Previews: `https://*-ivan-kyu.vercel.app`. |
| Supabase | Resource `fitting-room-db`, free plan, region Singapore (`sin1`), project ref `pvnowyixkadykcixoxws`. Installed through the Vercel Marketplace; keys live in Vercel env and `.env.local`. Link the CLI once per machine: `SUPABASE_DB_PASSWORD=<POSTGRES_PASSWORD from .env.local> npx supabase link --project-ref pvnowyixkadykcixoxws` (the link lives in the git-ignored `supabase/.temp/`; Ivan's machine is linked since 2026-11-16). CLI v3 targets a local stack by default: add `--remote` to reach the linked project (e.g. `npx supabase migration list --remote`), or pass `--db-url "$POSTGRES_URL_NON_POOLING"` as the commands in `CLAUDE.md` do. |
| Google Cloud | Project `the-fitting-room-514208` on the owner's personal Google account (`ivan.kyuchuko@gmail.com`), billed to "My Billing Account 1". Places API (New) key `fitting-room store loader`, restricted to that one API, lives only in `.env.local` as `GOOGLE_MAPS_API_KEY`. The Google OAuth client for A1 belongs here too. |
| AI | Vercel AI Gateway, authenticated by `VERCEL_OIDC_TOKEN` (local token expires after about 12 h: `vercel env pull .env.local --yes`). Billed to the Vercel team's gateway balance. |
| Product docs | `CONTEXT.md` (glossary), `PRODUCT.md`, `docs/spec-v1.md`, `docs/design-brief.md`, `docs/adr/0001..0003`, `docs/reference/` (owner's reference image and model research), `docs/brand-deal-tools.md` (sponsored tools: what fits), `docs/how-things-work.md` (how the app works today: data, Store import, making a Look, AI cost). |
| Design system | `DESIGN.md` + `.impeccable/design.json` (written by the Impeccable documenter), direction contract in `.impeccable/surfaces/app-page-tsx.md`. |
| Architecture map and commands | `CLAUDE.md`. |

---

## 2. Done

### 2.1 Product decisions (grilling session, 2026-11-09)

All decisions are recorded in `docs/spec-v1.md`; terms in `CONTEXT.md`.

- [x] v1 is a **PoC**: automatic Store discovery, real AI try-ons, basic accounts for the two owners and a few beta testers. Legal and terms of service ignored for now (ADR 0001). No money.
- [x] Catalog entries come in two kinds: **Garment** (one item, one category) and **Outfit Shot** (a whole look worn by a person or mannequin).
- [x] Stores with fewer than 3 entries show **muted** ("no try-on yet", heart only). Three entries make a Store **Try-on Ready**.
- [x] **Womenswear and unisex only.** Menswear-only and kidswear-only shops are not Stores.
- [x] Garment categories: top, bottom, dress, one-piece, set, outerwear, swimwear. Swimwear stays only if the chosen Look model handles it. Bags, jewellery, hats, shoes, lingerie and kidswear are excluded.
- [x] **One physical shop = one Store.** Branches of the same label are separate Stores.
- [x] **Look** = an AI image of the User in one **Outfit** from one Store. The **Stylist** (AI) picks a coherent Outfit and never repeats one until all are used.
- [x] The hero image is the **Mirror**: placeholder model, then the Base Photo, then the current Look.
- [x] **Base Photo** check: blocks fatal problems, warns on the rest. A photo that appears under 18 is not blocked, but never receives swimwear.
- [x] Every Look is **kept automatically**; Looks history shows the Store used.
- [x] **One screen.** The sheet switches Stores · Favorites · Looks. Desktop at 1024px and up has the Mirror on the left and a panel on the right.
- [x] **Google sign-in plus Invite List**, with email magic link later. Supabase for the database, auth and storage (ADR 0002).
- [x] A Store must have a real **Website**. No rating or review filter. Link-in-bio pages are followed once.
- [x] Catalogs **load once** via script; a rerun skips loaded Stores unless `--refresh`, which keeps unchanged entries' ids. Cap of 60 entries.
- [x] Row content: photo, name, Area, distance, two **Vibe Tags**, heart, randomize.
- [x] Order: Try-on Ready Stores first, then distance (if location is allowed), else Area and name.
- [x] Each AI job's model is configurable. Look making goes through a **try-on provider adapter**, the gateway first (ADR 0003). Roles are **Admin** and User; Admins get Model settings.
- [x] Failure handling: retry the same Outfit, then a new one, then "Failed, try again." Failures don't count toward the daily limit (30 Looks a day for Users, no limit for Admins).
- [x] Name **"the fitting room"**, lowercase. Voice: quiet editorial.
- [x] Owner research shortlist for the Look maker: Genlook, Google Vertex Virtual Try-On, Gemini 3.1 Flash Image, Nano Banana 2.1 (`docs/reference/model-shortlist-pricing.png`).

### 2.2 Infrastructure

- [x] Next.js 16.4 (App Router, Turbopack), React 19.3, TypeScript, Tailwind v4, Motion 14, AI SDK 7, Zod 4, supabase-js 2 + @supabase/ssr. Node 22 (`.nvmrc`). `cacheComponents` is off because every page is per-User.
- [x] Vercel project created and linked; GitHub repo connected.
- [x] Supabase provisioned through the Marketplace (free plan, Singapore); env vars pulled.
- [x] Migration `supabase/migrations/20261109074141_init.sql`:
  - tables `invites`, `profiles`, `stores`, `catalog_entries`, `favorites`, `looks` (every attempt is a row; `status` is ok, refused or failed)
  - RLS on every table
  - explicit grants; anon gets nothing
  - storage buckets `catalog` (public) and `private` (per-User folder policies)
- [x] Supabase advisors: no issues. Types generated in `lib/database.types.ts`.
- [x] Database is empty and clean after testing: 0 stores, entries, Looks, profiles, favorites and invites; empty buckets.

### 2.3 Code (see the map in `CLAUDE.md`)

- [x] `lib/domain.ts`: Areas, categories, limits, view types, `allOutfits` and `outfitKey` (Outfit rules), `startOfBaliDay`, `distanceKm`.
- [x] `lib/ai/models.ts`: model per job. An Admin's saved choice beats the `MODEL_<JOB>` env var, which beats the default. Defaults: Look maker `google/gemini-nano-banana-2.1`; Stylist, Photo check, Catalog check, Store check and Store summary `anthropic/claude-haiku-5.5`.
- [x] `lib/ai/jobs.ts`: `checkBasePhoto`, `pickOutfit` (Stylist), `checkCatalogImage`, `checkStore`, `summarizeStore`, all structured output through the gateway.
- [x] `lib/ai/try-on.ts`: `TryOnProvider` interface plus the gateway provider (Gemini image models through `generateText` files). The Look prompt labels each image right before it (PERSON PHOTO, then CLOTHES n, each saying any person in it is someone else), keeps face, body and pose with no slimming, and paints a plain `#F7EDE4` backdrop (`LOOK_BACKDROP`). `RefusedError`. Cost comes from `providerMetadata.gateway.cost`.
- [x] `app/api/looks/route.ts`:
  - daily limit (Bali day) and swimwear filter for under-18 photos
  - skips entries a model refused twice; skips Outfit Shots for providers that can't use them
  - Stylist pick, then retries (same Outfit, then a new one)
  - logs every attempt; `after()` lets the Look finish if the User leaves
- [x] `app/api/base-photo/route.ts`: strict path check (`<uid>/base-<digits>.jpg`), photo check, then block (and delete) or save, with the under-18 flag.
- [x] `app/auth/callback/route.ts`: Google OAuth callback. Enforces the Invite List (otherwise signs out and deletes the auth user), then upserts the profile with its role.
- [x] `app/actions.ts`: sign in and out, toggle Favorite, delete a Look (with its file), save model setting (Admins only).
- [x] `proxy.ts`: Supabase session refresh, and redirects signed-out visitors to `/sign-in`.
- [x] UI:
  - `app/sign-in/page.tsx`
  - `components/fitting-room.tsx` (shell, header, Area picker, Tabs, empty states, try-on flow)
  - `mirror.tsx` (Mirror plus caption states: idle, making, look, fogged, limit)
  - `sheet.tsx` (spring sheet with peek, half and full; desktop panel)
  - `store-list.tsx` (rows, heart pop, busy hanger)
  - `looks-grid.tsx` (tiles with Store, date, loading sweep and failed fallback; Store filter chips)
  - `photo-frame.tsx` (`PhotoFrame`, `Sweep`)
  - `base-photo-flow.tsx` (choose, camera with 5 s timer and croquis guide, library, check results)
  - `account-menu.tsx` (Retake photo, Model settings, Sign out)
  - `look-viewer.tsx` (full screen, pieces with product links, save or share, two-tap delete)
  - `icons.tsx`
- [x] Assets: `public/mirror-placeholder.webp`, a generated placeholder model with its provenance in `.webp.json`; `public/icon.svg`; `app/manifest.ts`.
- [x] `scripts/load-stores.ts` (`npm run load:stores`):
  - Places Text Search per Area; Website rule with link-in-bio resolution
  - Catalog from Shopify `products.json`, the WooCommerce Store API, or sitemap plus JSON-LD; up to 10 Maps photos
  - AI Catalog check per image, Store check, Store summary
  - uploads to `catalog`
  - a Store stays until Google drops it (2026-11-16): every run checks the loaded Stores in scope on Google first and removes one (with its files) only when its place id answers `404 NOT_FOUND` or it is `CLOSED_PERMANENTLY`, never when it has Looks. The Store check only decides whether a new place becomes a Store; a failed Website or a refresh never removes one. Outcome `removed` in the tally.
  - stable Catalogs (2026-11-16): a rerun skips Stores already loaded unless `--refresh`. A refresh matches images by SHA-256 (`catalog_entries.image_hash`): an image found again keeps its entry id, tags and file with no new AI check; new images are added; entries no longer found are removed last. A refresh that finds none of a Store's images again leaves the Store as it was. `looks.store_id` is `on delete restrict`, so a Store with Looks is never deleted.
  - flags `--area`, `--place`, `--refresh`, `--dry-run`, `--help`
  - **never run against Google** (no key yet)
- [x] `CLAUDE.md`, `README.md`, `PRODUCT.md`, design brief, spec, ADRs.
- [x] `CLAUDE.md` holds the project instructions (`AGENTS.md` is a symlink to it): start from the latest `main`, never commit to `main`, pull requests only, and only Ivan merges (after a production notice and explicit approval).

### 2.4 Verified

- [x] Look viewer Store links (2026-11-18). The Store title opens its Website in the full-screen Look viewer. Location replaces the separate Website action on the same vertically centered row and opens the existing Maps destination. Checked at 390x844 and 1440x900, including a long Store name and the missing-Store fallback. TypeScript and ESLint pass; the local production build is blocked by the environment denying Turbopack's temporary worker port.

- [x] `tsc`, `eslint` and `next build` all pass; the Impeccable detector finds nothing.
- [x] End-to-end on the dev server with a temporary test account (since deleted): photo upload, photo check, Stylist, Nano Banana 2.1 Look (about 21 s and $0.034 to $0.042 each), saved Look, history, viewer.
- [x] Impeccable finish review: verdict **ship** after two fix rounds. One fix (Looks drawn frameless on the paper) was later **reverted on purpose**: a white linen shirt test showed blending turns white garments paper-coloured and tints skin. Looks now show true to colour in the photo card.
- [x] Look check (2026-11-10): `checkLook` in `lib/ai/jobs.ts` (job `lookCheck`, default `google/gemini-3.5-flash-lite`) compares each fresh Look with the Base Photo and the clothes; a failing Look is saved as a `failed` attempt (`look check: ...`, with its cost) and retried. On 19 labelled Looks (5 known swaps, 14 good) Gemini Flash Lite scored 19/19, Claude Haiku 18/19 (one good Look rejected). Adds about 6 to 9 s per Look. A check that errors lets the Look through.
- [x] Favorites fixed (2026-11-10): `toggleFavorite` used a plain upsert (`ON CONFLICT DO UPDATE`), which needs an UPDATE grant `favorites` does not have, so every add failed with "permission denied for table favorites" and the heart reverted. Now insert-or-nothing (`ignoreDuplicates`); checked as the owner's account through the Data API.
- [x] Screen changes (2026-11-10): "Past Looks" tab; "Try Style" pill on rows and "Try More Styles" plus heart under the Mirror; whole row opens the newest Look or makes the first one; Looks run in the background (several at once) with a row spinner, a Ready Blue dot and a toast; Base Photo dialog shows the current photo with "Delete this photo" (`deleteBasePhoto`). `tsc`, `eslint` and `next build` pass. **Not yet seen in a browser**: creating a temporary test account was blocked, so check on the dev server signed in as an owner.
- [x] Look identity swap fixed (2026-11-10): with numbered images only, 4 of 7 Outfit Shot Looks put the User's clothes on the catalog model. With labelled images, all 8 reruns of those 4 Outfit Shots kept her face, hair, bracelet and background (Nano Banana 2.1, $0.34 total).
- [x] Face kept unchanged (2026-11-16): the Look maker sometimes redrew her face, mostly adding a smile. The Look prompt now says her face is not part of the edit (copied as if pasted in), names every face part, forbids changing her expression (no added or removed smile, mouth stays open or closed, teeth as they were) or beautifying her face, and ends with a self-check against the Base Photo. `checkLook` gained `sameFace` (expression and features), so a changed face fails the attempt and retries. Not yet measured on real Looks.
- [x] Security review findings: Base Photo path traversal fixed. The daily-limit race (TOCTOU) is acknowledged; see Outstanding.
- [x] Figma review changes (2026-11-13, owners' call on Sabrina's annotated Figma file "The Fitting List, Bali"; not committed yet):
  - sign-in: "Try Bali stores on you." over a 2 s cross-fade loop (`components/try-on-loop.tsx`): one woman (the placeholder model) in three styles taken from the owners' mood photos: milky cream tube top, neck scarf and pencil skirt; olive ribbed one-piece with a fringed silk scarf at the hips; ivory polka-dot slip dress with lace trim (`public/try-on-loop/`, generated with `google/gemini-3.1-flash-image` from the placeholder, outfits described in words only, then scaled so head and soles sit exactly where the placeholder's do; $0.81 in all across rounds, provenance in each `.json`)
  - Mirror before a Base Photo: "Click the store to try on." (the add-photo link is gone; browsing comes first, the photo is asked for on the first try)
  - Store rows: no Try Style button; tapping the row makes or shows the Look; spinner and ready dot sit under the heart
  - under a Look: round refresh button plus round heart instead of the "Try More Styles" pill
  - failed Look: "Failed, try again." with a Try again pill, no heart; toast "Your <Store> look failed. Try again."
  - ready dot: blue `#0a7aff` to warm red `#e04d4f` (`--color-ready`)
  - Base Photo: "Replace photo" when one exists; delete is Admin-only and one tap
  - Past Looks: no Store filter chips, no date on tiles
  - header Area label never wraps ("Seseh")
  - second pass (same day, Ivan's review on the dev server):
    - row heart's outline starts level with the top of the store photo
    - Mirror: share button left of refresh and heart (opens the full-screen Look); the photo no longer opens it; tapping its left or right half steps through all her Looks across Stores (no indicator); tapping a tab on a collapsed sheet raises it to half
    - trash button left of share under a Look: two taps (ink when armed, note "tap to delete"), then her next older Look shows; the Look viewer's delete does the same
    - smooth Look changes: the current photo stays up, flashing (new `animate-breathe`) under the Sweep, until the next image has loaded, then cross-fades; neighbours preloaded; the Base Photo never shows in between
    - loaders: a making row gets a tint, the Sweep, a 28px spinner and "Trying it on you…"; the Mirror's refresh button spins and is disabled
    - without a Base Photo her past Looks still show in the Mirror; a new Look (or a Store with none) opens the Base Photo flow
    - Look viewer: "Navigate to store" link under "Website" (Google Maps page, coordinates as fallback)
    - Area picker: custom paper card instead of the native select; account menu restyled to the Figma card; wordmark returns to the start (all of Bali, Stores tab, empty Mirror)
    - checked on a temporary mock page in a headless browser (deleted afterwards); not yet seen signed in with real data
  - `tsc` and `eslint` pass.
- [x] Favorites newest saved first (2026-11-16, owner feedback): the Favorites tab lists her Favorites by when she saved them, newest on top (loaded by `favorites.created_at desc`; a heart tapped now goes to the top, un-heart and heart again moves it up). The Area filter still applies; distance sort and the Try-on Ready grouping do not. The Stores tab is unchanged. `tsc`, `eslint` and `next build` pass; not yet seen signed in.
- [x] Past Looks active ring (2026-11-16, owner feedback from a phone): the active tile's ring had no top edge on the first row. The sheet's scroll box (`overflow-y-auto`, no top padding) clipped the ring's 4px (2px ring plus 2px offset). `pt-1` on the Looks grid; Stores and Favorites unchanged. Checked in a headless browser on a throwaway copy of the grid markup.
- [x] Ready dots for Looks made in the background (2026-11-16, owner request): when several Looks finish together only the last toast shows, so a Ready Red dot now also sits before "Past Looks" on the tab and before the Store name on each unopened Look tile (plus the Store row dot as before); showing a Look in the Mirror clears its dots. Unopened is tracked per Look, for this session only. Bug fixed: a Look she watches arrive in the Mirror no longer gets a dot and a toast (it still does if the full sheet covers the Mirror on a phone). Tabs share the width equally but one that needs more room widens (dot plus "Past Looks 32" on a 360px phone). Checked on a throwaway mock page in a headless browser with a stubbed `/api/looks` (390px, 360px, 1280px). `tsc`, `eslint` and `next build` pass.
- [x] Sheet follows the finger from the list (2026-11-16, owner request): on a phone, a swipe up on any of the three lists while the sheet is at peek or half raises the sheet under the finger, then scrolls the list once the sheet is full, in one gesture; a swipe down scrolls the list back to the top, then lowers the sheet. A fling carries into the snap spring, and the list coasts after a fling with iOS deceleration (0.998 per ms). Browsers lock a touch to one scroller, so this hand-off needs the list's touch scrolling done by hand on phones (`touch-none`, scrollTop set from pointer moves); desktop and the 1024px layout keep native scrolling. A drag never presses the row under it, and a tap that stops a coasting list only stops it. Snap points are memoized, so a re-render (a Look finishing) no longer restarts the sheet's spring mid-drag. Also fixed: Store names in the display serif had the bottoms of g and y cut off by `truncate` (overflow hidden on a 1.02 line box); a `truncate-display` utility gives the glyphs room (padding with matching negative margin) on Store rows, Look tiles, the Mirror title and the Look viewer. Checked with real touch events (CDP) on a throwaway mock page in a headless browser at 390px: 1:1 tracking, both hand-offs, flings, glide stop, taps, top-bar drag, 1280px wheel scroll. Not yet felt on a real iPhone. `tsc`, `eslint` and `next build` pass.

---

## 3. Outstanding

Ordered roughly by what unblocks real use. Each item names its files and how to know it's done.

### A. Owner setup (needs the owners; blocks real use)

- [x] **A1. Google sign-in for Supabase** (2026-11-09).
  - Google Auth Platform in project `the-fitting-room-514208`: app "the fitting room", External, **Testing** (not published; only test users can sign in). Test users: `ivan.kyuchuko@gmail.com`, `sabryxie@gmail.com`.
  - Web OAuth client "Supabase auth", redirect URI `https://pvnowyixkadykcixoxws.supabase.co/auth/v1/callback`.
  - Supabase Google provider enabled with that client ID and secret. Google shows a secret only once; if it is lost, add a new secret on the client and paste it into Supabase.
  - Checked: `/auth/v1/settings` reports Google on; `/auth/v1/authorize?provider=google` hands Google our client ID and callback with scopes `email profile`, and Google opens its sign-in page (no client or redirect error).

- [x] **A2. Supabase auth URLs** (2026-11-09, moved to the new domain 2026-11-10). Hosted `fitting-room-db` now has:
  - Site URL: `https://fittingroom-app.vercel.app`
  - Redirect URLs: `http://localhost:3000/**`, `https://*-ivan-kyu.vercel.app/**`, `https://fittingroom-app.vercel.app/**`, `https://changing-room-app.vercel.app/**` (old domain, still served by Vercel; kept so old links sign in)

  Applied with `supabase config push --project-ref pvnowyixkadykcixoxws` from a scratch copy of `config.toml` whose other values were first matched to the hosted ones, so the diff was only these two fields. **Never push the repo's `supabase/config.toml` as is**: it holds local-stack defaults and would reset these URLs and change hosted MFA, email confirmation, OTP and storage settings. Preview any push first; it prints a per-section diff before asking.
- [x] **A3. Invite the owners** (2026-11-09). `ivan.kyuchuko@gmail.com` and `sabryxie@gmail.com` are on the Invite List as `admin`. (`vaka.stz@gmail.com` was dropped: Google refuses it as a test user, so it can't sign in while the app is in Testing.)
  - Every new person must be added in two places: the Invite List and Google Auth Platform, then Audience, then Test users (project `the-fitting-room-514208`).
  - Testers later: `insert into invites (email, role) values ('<tester>@gmail.com','user');`
  - Use the email of the Google account they sign in with.
- [x] **A4. Google Maps key** (2026-11-09). Places API (New) enabled in Google Cloud project `the-fitting-room-514208` (EEA Terms of Service accepted, billing linked). Key `fitting-room store loader` is restricted to Places API (New), with no application restriction because the loader runs from a laptop. It is in `.env.local` only. Checked with a free IDs-only Text Search (200). Add it to Vercel env only if the loader ever runs there.
- [ ] **A5. Supabase plan.** The free plan pauses after about a week idle, which breaks sign-in until someone resumes it. Decide whether to upgrade before beta testers join.
- [ ] **A6. AI Gateway budget.** Set a spend limit or alert in the Vercel dashboard (AI Gateway). Each Look costs about $0.03 to $0.05; a loader run makes one AI check per candidate image.

### B. First real run

- [ ] **B1. Load real Stores.**
  1. `npm run load:stores -- --area seseh --dry-run`: check the log lines and kept counts. A dry run still makes AI calls.
  2. Without `--dry-run` for Seseh, then Pererenan, then Canggu.
  3. Review in the app: Vibe Tags, thumbnails, muted versus ready Stores.
  4. Tune `checkCatalogImage` instructions in `lib/ai/jobs.ts` if bad images get through. Tune the queries in `scripts/load-stores.ts` if boutiques are missing.
- [x] **B2. Push and deploy** (2026-11-09). Pushed, merged as PR #1, production live at https://fittingroom-app.vercel.app.
  1. Push `build/v1`.
  2. Check the Vercel preview: the build passes, Supabase env is set for Preview, and the AI Gateway works through OIDC on Vercel.
  3. Open a PR to `main`, merge, and confirm the production deploy.
  4. Set the production domain (A2, done).
- [ ] **B3. Real-device QA:**
  - iOS Safari and Android Chrome: sheet drag and snap, backdrop blur performance (use a solid sheet as fallback if Android stutters), camera capture with the 5 s timer, front and back camera, safe areas, the installed home-screen app
  - desktop at 1280 to 1600 wide
- [ ] **B4. Model bake-off.**
  1. Admins switch the Look maker in Model settings: `google/gemini-nano-banana-2.1`, `google/gemini-3.1-flash-image`, `google/gemini-3-pro-image`.
  2. Score Looks on: same person, same body, true to the garment, realistic, swimwear.
  3. The `looks` table records model, duration and cost per Look:
     `select model, count(*), avg(duration_ms), avg(cost_usd) from looks where status='ok' group by model;`
  4. Pick the default in `lib/ai/models.ts`.
- [ ] **B5. Swimwear decision.** If the chosen model refuses or distorts swimwear, drop it:
  - remove `swimwear` from `GARMENT_CATEGORIES` and `SOLO_CATEGORIES`
  - have `checkCatalogImage` reject it
  - record the decision in `docs/spec-v1.md`

  Refusal counts per model: `select model, status, count(*) from looks group by 1,2;`

### C. Gaps against the spec (build next)

- [ ] **C1. "Delete all my data"** (spec: Accounts; currently missing).
  - Account menu item with a two-tap confirm.
  - A server action that deletes the User's `private/<uid>/` files, Looks, favorites and profile, then the auth user (admin client), then signs out.
- [x] **C2. Old Base Photos pile up.** Done 2026-11-10: `/api/base-photo` deletes the previous file after a successful replace.
- [ ] **C3. More try-on providers** (ADR 0003), one file each, only when the owners want to test one:
  - Genlook API
  - Google Vertex Virtual Try-On
  - fal.ai (e.g. FASHN, Kling Kolors)

  Each needs an API key in env, a branch in `providerFor` (model id prefix such as `genlook/...`), and chaining for engines that take one garment per call: apply the top, then the bottom, adding up `costUsd`. Set `supportsOutfitShots: false` where needed.
- [ ] **C4. "Make this the default for all Users"** in Model settings (open decision in the spec). Today an Admin's choice applies to their own account only; Users get the defaults in code or env.
- [ ] **C5. Daily limit race.** Concurrent requests can pass the count check together. The UI already blocks double taps. If it matters, reserve a slot atomically: a `pending` row plus a count check in one SQL function.
- [ ] **C6. Signed URLs expire after 1 h.** Long sessions show the failed-tile fallback. Re-sign on error (a small server action), or extend the TTL.
- [ ] **C7. PWA polish.** The iOS home-screen icon needs a 180x180 PNG (`apple-icon.png`); SVG is ignored. Add maskable PNG icons to `app/manifest.ts`.
- [ ] **C8. Accessibility hardening:**
  - focus trap and return focus for `BasePhotoFlow`, `LookViewer` and `AccountMenu`
  - Escape to close in the photo flow and the account menu
  - check contrast of small mono text against WCAG AA in sunlight
- [ ] **C9. Loader housekeeping:**
  - [x] a dropped Store's files stay in the `catalog` bucket (fixed 2026-11-16: removed with the Store)
  - Maps photo candidates carry the API key in their URL (never stored, but keep it out of logs)
  - [x] consider `--refresh <placeId>` (done 2026-11-16: `--refresh --place <id>`)
  - Catalog check sometimes fails with "No object generated: response did not match schema" (2 of 10 candidates on Cute Mistake, 2026-11-16); those images are lost and re-checked on every refresh
  - Shopify answered `products.json` with 429 for Cove (2026-11-16), so the loader fell back to the sitemap and kept nothing; a refresh now leaves such a Store as it was, but a retry or backoff on 429 would help
- [ ] **C10. Tests.** None automated yet. Lean start:
  - unit tests for `allOutfits` / `outfitKey` / `startOfBaliDay` (`lib/domain.ts`)
  - one Playwright smoke test for sign-in redirect, the empty state, and opening the photo flow

- [ ] **C11. Design token tidy-up** (flagged by the Impeccable documenter):
  - shadow colours are copied inline in components (e.g. `shadow-[0_1px_3px_rgb(51_25_15/0.14)]`); move them into `@theme` shadow tokens in `app/globals.css`
  - hairline alpha drifts (header `ink/70`, header divider `ink/60`, rows `--color-rule` 16%); settle on one or two named values

  Done when `DESIGN.md` names every shadow and hairline the components use.

### D. Later, or only if this goes public

- [ ] **D1.** Email magic link sign-in (ADR 0002).
- [ ] **D2.** Licensing, store permissions and Google Maps terms (ADR 0001). Store partnerships would solve both the Catalog and the legal side.
- [ ] **D3.** Product analytics and error monitoring (none today).
- [ ] **D4.** Figure-on-paper for Looks (the reference's look) would need real person segmentation (a background-removal model) to keep white garments intact. Revisit only with a segmentation model.
- [ ] **D5.** Local-only warning: Next.js picks up a stray `~/package-lock.json`. Remove that file, or set `turbopack.root`.


### E. Figma review follow-ups (2026-11-13)

- [x] **E1. Google Maps link.** "Navigate to store" under "Website" in the Look viewer (2026-11-13).
- [x] **E2. Share affordance.** Round share button left of refresh and heart under a Look (2026-11-13).
- [ ] **E3. Confirm browse-first.** The app already lets Users browse before adding a Base Photo; get the owners' final yes.
- [ ] **E4. Open Figma notes for Sabrina:** "Browse stores" title over the tabs, the "?" on Stores without a Catalog, the "menu change" note on the Admin menu, the display font exploration (10 candidates on the Stores page).
- [ ] **E5. Loop frames from real Stores.** Replace `public/try-on-loop/` with real Looks once Stores are loaded (B1).
- [x] **E6. Faces in Store photos.** Store and Favorites row photos crop near the top (`object-position: 50% 10%`, a small top offset: pure top wastes headroom on full-length shots, 15 to 20% cuts heads on tight ones) so portrait shots keep the model's face in the 3:2 frame (2026-11-16). Face-aware focal points (vision job in the loader plus a column) skipped as not worth a migration for the PoC; revisit only if top crops still miss faces on real devices.
---

## 4. How to run a fresh session

1. Read `CLAUDE.md`, then this file, then the last 20 lines of `PROJECT_MEMORY.md`.
2. `nvm use` (Node 22), `npm install`, `vercel env pull .env.local --yes` (refreshes the OIDC token).
3. Pull the latest `main` and work on a new branch from it (see Git and pull requests in `CLAUDE.md`).
4. Verify with `npx tsc --noEmit && npx eslint . && npm run build`. For UI work, use the `impeccable` skill and look at the rendered page at 390x844 and 1440x900.
5. Tick the item here and append one line per change to `PROJECT_MEMORY.md`.
