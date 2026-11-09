# the fitting room: design brief (v1)

Shape output, 2026-11-09. Product truth: [`PRODUCT.md`](../PRODUCT.md). Behaviour: [`spec-v1.md`](./spec-v1.md). Words: [`CONTEXT.md`](../CONTEXT.md). Visual authority: [`reference/mobile-reference.jpeg`](./reference/mobile-reference.jpeg), pinned by the owners, so no concept roll.

## 1. Job and audience

- **Who:** the regular (long-stay, returns often) and the visitor (short stay, wants the few stores worth a ride), equally.
- **When:** planning on the sofa or in a cafe, and again on the street or in a store, one-handed, in bright sun.
- **Mode:** Operate. A working app screen first; the reference's world supplies type, palette, density and one signature move, never the navigation or the controls.

## 2. Outcome and proof

- **Primary action:** tap randomize on a Try-on Ready Store, see yourself in a Look from that Store in the Mirror, tap again.
- **Success:** a new User reaches her first Look in three steps after sign-in (photo, pick Store, randomize) and keeps tapping.
- **Product truth to show, not claim:** every Look names its Store and lists the Outfit pieces it came from; the body in the Mirror is hers, unaltered.

## 3. Selected direction

- **World (from the reference, kept at full strength):** blush-paper ground with a faint grain, deep espresso ink, a condensed high-contrast serif for the wordmark, the headline and Store names, and a typewriter-style mono for everything factual (Area, distance, Vibe Tags, counts, dates). Hairline rules between rows. Light theme only: the scene is daylight and sun.
- **Signature move: the Mirror.** The full-height figure is the app. Before a Base Photo it holds the placeholder model and "Find your kind of store."; then the User's own photo; on randomize the sheet springs down to a peek with a soft bounce, a slow light-sweep crosses her photo while the Look is made, and the Look resolves in place (cross-fade from her photo, never a spinner on a blank box).
- **Second move: the sheet.** iOS-style translucent sheet with a real shadow and spring snapping (peek, half, full), carrying the Stores · Favorites · Looks switch. The heart pops with a small spring.
- **Calibration note:** warm ground, serif display and small mono labels is a familiar cluster. It is pinned here, so it ships at full commitment: the reference's exact blush warmth (not generic cream), real paper grain, the reference's tight display spacing, and precise detail.

## 4. Scope and boundaries

**In scope (production-ready, mobile and desktop):**

1. Sign-in and the invite-only refusal.
2. Mirror home: header, Mirror, sheet with Stores, Favorites and Looks.
3. Store row in all its states.
4. Mirror states while making and showing a Look.
5. Base Photo flow: entry, capture with timer and body guide, library pick, check results.
6. Look full-screen view.
7. Account menu and Admin Model settings.

**Must stay:** the reference layout (wordmark header with hairline, full-height figure, display headline, rows with photo, name, pin plus Area, two mono tags, heart), the palette, the translucent sheet, the spring with bounce.

**Anti-goals:**
- No e-commerce product grid as the home.
- No bottom tab bar.
- No dark theme in v1.
- No gradients or glass beyond the sheet itself.
- No stock fashion photos posing as real Stores.
- No slimming or retouching language anywhere.

## 5. States and ranges

- **Stores:** about 10 to 60 in total, 0 to about 30 per Area. Names 4 to 30 characters. Vibe Tags are two tags of one to three words each.
- **Store row:**
  - Try-on Ready (heart and randomize) versus muted ("no try-on yet", heart only).
  - Favorited.
  - Distance known or unknown.
  - Thumbnail loading.
- **Mirror:**
  - Placeholder (no Base Photo).
  - Base Photo.
  - Making a Look, 5 to 20 seconds or more, with Store name and one quiet line.
  - Look shown.
  - Soft failure ("The mirror fogged up. Try again?").
  - Daily limit reached.
- **Lists:**
  - Favorites: empty, or 1 to 30.
  - Looks: empty, or 1 to hundreds, with Store filter chips.
  - An Area with no Stores.
- **Base Photo:**
  - Camera permission denied.
  - Uploading and checking.
  - Blocked, with the specific fix.
  - Warned, with a keep-anyway option.
  - Accepted.
- **Access and permissions:**
  - Not on the Invite List.
  - Location prompt (asked when the list first opens).
  - Swimwear hidden for a Base Photo that appears under 18 (silent; no UI).

## 6. Interaction and layout

- **Mobile header:**
  - Wordmark "the fitting room".
  - Pin plus Area picker (All Bali, Canggu, Pererenan, Seseh).
  - Round Base Photo button (camera glyph until a photo exists); it opens the account menu.
- **Mirror:** fills the space above the sheet. In the Look state it carries:
  - Store name (serif) and Area (mono), bottom-left.
  - Randomize again, as the primary control, bottom-right, within thumb reach above the sheet peek.
  - Tapping the figure opens full screen.
- **Store row:** photo · name · pin and Area, plus distance · Vibe Tags. Heart and randomize sit in a right-hand column, each with a 44pt target. Tapping randomize with no Base Photo opens the Base Photo flow first, then returns and makes the Look.
- **Looks grid:** tall thumbnails. Tapping one puts it in the Mirror and lowers the sheet.
- **Desktop (1024px and up):** Mirror fixed on the left at full height. The sheet becomes a right-hand panel with the same switch and no drag. Tablets use the mobile layout.
- **Motion:**
  - Springs with gentle overshoot on sheet snaps, the heart and switch changes.
  - The Mirror reveal is a slow cross-fade.
  - Reduced motion means fades only, no bounce, no light-sweep.

## 7. Constraints and open decisions

- **Build path:** code-led. No image-generation tool is available in this environment, so no comps.
- **Faces:** the final display serif and mono are chosen at build time by matching the reference. The serif should be condensed and high-contrast; the mono typewriter-like with slab details. No hosted font stylesheets: font files are self-hosted.
- **Assets to produce:**
  - The placeholder model figure: neutral bodysuit, front-facing, on the paper ground.
  - Demo Store thumbnails and Looks, labelled as demo until the Catalog loader runs.
- **Open:**
  - What the headline says once a Base Photo exists (hide it, or switch to the current Store's name).
  - The randomize glyph (proposed: two curved arrows around a small hanger, drawn to match the heart's line weight).
  - Sheet translucency cost on low-end Android: fall back to a solid tinted sheet when blur is too expensive.
- **Accessibility:**
  - Contrast of small mono text checked for sunlight (target WCAG AA at the smallest size, AAA for Store names).
  - All controls reachable and labelled.
  - The sheet operable without dragging (switch buttons and a handle that responds to taps).
