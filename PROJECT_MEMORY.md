# Project memory

Append-only log: one line per change, newest at the bottom. Format: `YYYY-MM-DD · area · what changed (commit)`.

- 2026-11-09 · planning · Grilling session: PoC scope, glossary in CONTEXT.md, spec in docs/spec-v1.md, ADR 0001 (ignore licensing for the PoC).
- 2026-11-09 · decision · Supabase for database, auth and storage (ADR 0002); Look maker behind a try-on provider adapter, other AI jobs through the AI Gateway (ADR 0003).
- 2026-11-09 · design · PRODUCT.md and docs/design-brief.md; owner-pinned reference world; direction contract in .impeccable/surfaces/app-page-tsx.md.
- 2026-11-09 · infra · Next.js 16 app scaffolded on Node 22; Vercel project ivan-kyu/fitting-room-app linked; Supabase fitting-room-db (free, Singapore) provisioned via Marketplace.
- 2026-11-09 · db · Initial migration: invites, profiles, stores, catalog_entries, favorites, looks with RLS; buckets catalog (public) and private (per-User). Advisors clean.
- 2026-11-09 · app · One-screen UI (Mirror, spring sheet, Stores/Favorites/Looks), Base Photo flow, Look viewer, Admin Model settings, sign-in with Invite List (ec144f8).
- 2026-11-09 · ai · Per-job model config; defaults Nano Banana 2.1 for Looks, Claude Haiku 5.5 for checks and Stylist (ec144f8).
- 2026-11-09 · loader · scripts/load-stores.ts for Google Places discovery and Catalog loading; README (9458acc).
- 2026-11-09 · fix · PhotoFrame fits frames to the image; Base Photo path check hardened; Look cost read from gateway metadata (8dfeee5).
- 2026-11-09 · review · Impeccable finish review: Looks tiles show Store and date with loading and failed states; Model settings chevron; seed recorded (f7f2e01, ec8fcaf).
- 2026-11-09 · revert · Looks back in the true-colour photo card; frameless-on-paper tinted skin and white garments; lib/image.ts removed (9ccd4ca).
- 2026-11-09 · cleanup · Demo stores, test account, its files and invite deleted; database empty.
- 2026-11-09 · design · DESIGN.md and .impeccable/design.json recorded from the shipped build (True Colour Rule for Looks).
- 2026-11-09 · docs · PLAN.md (done and outstanding) and this log added; CLAUDE.md points to both.
- 2026-11-09 · docs · PLAN.md gains C11 (move inline shadows into tokens, settle hairline alphas) from the documenter's notes.
- 2026-11-09 · setup · B2 done (PR #1 merged, production at fittingroom-app.vercel.app); A2 Supabase Site URL and redirect URLs set; A3 both owners invited as admin; A4 Places API (New) key in Google Cloud project the-fitting-room-514208, restricted, in .env.local only.
- 2026-11-09 · setup · A1 Google sign-in: OAuth consent (External, Testing) and Web client in the-fitting-room-514208, Supabase Google provider on; owners are ivan.kyuchuko@gmail.com and sabryxie@gmail.com (vaka.stz@gmail.com refused by Google as a test user, removed).
- 2026-11-10 · fix · Look identity swap: Outfit Shots made the model dress the catalog model in the User's clothes (4 of 7). lib/ai/try-on.ts now sends a role label before each image (PERSON PHOTO / CLOTHES n); 8 of 8 reruns correct.
- 2026-11-10 · fix · Look check (Gemini Flash Lite, 19/19 on labelled Looks) retries any Look that is not her in the new clothes; Look backdrop #F7EDE4; Favorites failed on upsert (no UPDATE grant), now insert-or-nothing; old Base Photo deleted on replace (C2).
- 2026-11-10 · ui · Past Looks tab; Try Style / Try More Styles pills; row tap opens newest Look or makes the first; background Looks with spinner, blue dot (owner-approved hue) and toast; Base Photo dialog shows the photo and can delete it. Browser check still pending (test account creation was blocked).
- 2026-11-10 · docs · Copied project instructions into AGENTS.md and added a PR-only workflow with explicit approval before merging to production.
- 2026-11-10 · infra · Renamed changing-room-app to fitting-room-app (GitHub repo, Vercel project, docs, supabase/config.toml project_id); production is fittingroom-app.vercel.app. Supabase Site URL moved there and added to redirect URLs (old domain kept in the list). Vercel Git link followed the repo rename on its own.
- 2026-11-10 · docs · CLAUDE.md is the one instructions file; AGENTS.md is a symlink to it (next dev writes its block through the symlink).
- 2026-11-10 · docs · Git rules in CLAUDE.md: every session starts from the latest main, nobody commits to main, everyone opens PRs, only Ivan (ivan-kyu) merges.
- 2026-11-10 · docs · Brand deal brief (docs/brand-deal-tools.md): Hostinger for domain and SMTP (not hosting), PokeeClaw for Store research and social posts, Pazi for launch roadmap and boutique outreach.
- 2026-11-13 · ui · Figma review with Sabrina: sign-in try-on loop and "Try Bali stores on you.", Mirror "Click the store to try on.", no Try Style button, round refresh + heart under a Look, "Failed, try again.", ready dot warm red #e04d4f, Base Photo replace-only (Admins may delete), no Looks filter or tile dates.
- 2026-11-13 · ui · Sign-in loop: dropped the plain placeholder frame; three sexier Bali frames (silk halter, swimsuit and sarong, ochre linen co-ord), each scaled to the placeholder's head-to-sole box. Gemini content-filters bikini and crochet bralette prompts; white outfits vanish on the paper under multiply.
- 2026-11-13 · ui · Second pass: loop shows three women (white brunette, Black, Indonesian), share button + story-style tap stepping in the Mirror, row and Mirror loaders, Looks visible without a Base Photo, Navigate to store link, custom Area menu, restyled account menu, wordmark resets. Two popovers in one AnimatePresence need keys or the closed one's invisible overlay stays and blocks taps.
- 2026-11-13 · ui · Mirror left/right taps step through all Looks across Stores, no story bars; tapping a tab on the peeked sheet raises it to half.
- 2026-11-13 · ui · Mirror Look changes: keep the current Look flashing (animate-breathe + Sweep) until the next image decodes, then cross-fade over it (old one kept underneath); preload neighbours. Fixes the Base Photo flashing through between Looks.
- 2026-11-13 · ui · Mirror trash button left of share: two-tap delete (armed 4 s, ink fill, "tap to delete"); after deleting, the next older Look takes the Mirror (shared forgetLook with the Look viewer).
- 2026-11-13 · ui · Sign-in loop back to one woman in three styles from the owners' mood photos (milky co-ord, olive knit one-piece with fringed scarf, polka-dot slip dress); outfits described in words, the Instagram screenshots were not sent to the model. Gemini blocked the sheer cut-out sarong set.
- 2026-11-16 · ui · Favorites tab lists Favorites newest saved first (server orders by `created_at desc`; `toggled` puts an added id first, so a fresh heart goes to the top); Area filter still applies, distance sort does not; Stores tab unchanged.
- 2026-11-16 · ui · Past Looks active tile ring had no top edge on the first row: the sheet's scroll box clipped the ring (2px plus 2px offset). pt-1 on the Looks grid fixes it.
- 2026-11-16 · ui · Store and Favorites row photos crop near the top (object-position 50% 10%) so portrait shots keep the face in the 3:2 frame; face-aware focal points skipped (needs a column, a vision job and a loader rerun).
- 2026-11-16 · infra · Supabase CLI relinked on Ivan's machine from `changing-room-app` (`nfpfuhqsbrkjyjdlkuin`) to `fitting-room-db` (`pvnowyixkadykcixoxws`); remote migration history matches local. CLI v3 needs `--remote` (or `--db-url`) to reach the linked project, else it targets a local stack.
