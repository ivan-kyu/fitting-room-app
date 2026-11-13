# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) with TypeScript, Tailwind CSS v4 and Motion; Supabase for Postgres, Auth and Storage (chosen by the owners); Vercel AI Gateway with the AI SDK, plus an own try-on provider adapter; hosted on Vercel. Proposed during planning and accepted by the owners. Full rationale in `docs/spec-v1.md` and `docs/adr/`.

## Users

Women shopping for clothes in Canggu, Pererenan and Seseh (Bali), weighted equally between two people:

- **The regular:** a long-stay expat or nomad who keeps discovering local boutiques and comes back often. Favorites and the history of Looks matter to her.
- **The visitor:** in Bali for one to three weeks, wants to know which few stores are worth a scooter ride before a shopping afternoon. Speed to the first Look matters to her.

Both use it in two moments: planning at home or in a cafe, and again while out on the street or inside a store, one-handed and often in bright sun.

For v1 the only real users are the two owners (Admins) and a handful of invited beta testers.

## Product Purpose

Help efficient shoppers decide where to shop by seeing themselves wearing clothes from a specific nearby store before they go, or instead of queueing for the fitting room once there. Success for the proof of concept: the owners and testers keep tapping randomize because the Looks are believable, flattering in an honest way, and clearly from that store.

## Positioning

Not a store directory and not a generic AI outfit generator: every Look is built only from one real local Store's own Catalog, on the User's own unaltered body. The pairing of "which shop near me" with "what would I look like in their clothes" is the product.

## Operating Context

- One screen built around the Mirror: the User's full-height photo, replaced by each Look she tries. A bottom sheet switches between Stores, Favorites and Past Looks.
- Stores come only from three Areas and only if they have a real Website; Catalogs are loaded by an owner-run script.
- Looks take roughly 5 to 20 seconds to make and cost a few cents each; Users get 30 a day, Admins unlimited.
- Admins compare AI models by switching them in Model settings; every Look records which model made it.
- Vocabulary is fixed in `CONTEXT.md` (Store, Area, Catalog, Garment, Outfit Shot, Outfit, Look, Mirror, Base Photo, Favorites, Stylist, Try-on Ready, Vibe Tags, Admin, Invite List).

## Capabilities and Constraints

- Mobile-first; desktop at 1024px and wider shows the Mirror on the left and the lists as a right-hand panel. Tablets use the mobile layout.
- Google sign-in only, gated by the Invite List.
- Womenswear and unisex only. Swimwear stays only if the chosen Look model handles it; a Base Photo that appears under 18 never receives swimwear.
- Failed Looks recover quietly (retry, then a different Outfit, then a soft message) and do not count toward the daily limit.
- Non-commercial proof of concept; content licensing deliberately ignored for now (`docs/adr/0001`).
- Undecided: whether Admin model settings can also change the default for all Users.

## Brand Commitments

- Name: **the fitting room**, written lowercase.
- Binding visual reference chosen by the owners: `docs/reference/mobile-reference.jpeg`. Keep its layout (wordmark header, full-height figure as the Mirror, display headline, store rows in a bottom sheet), its colour palette, its iOS-style translucent bottom sheet with shadow, smooth spring animation with bounce, and the heart on each Store row.
- Voice: quiet editorial. Short, calm, a little poetic. Examples: "Try Bali stores on you." and "Click the store to try on." Plain beats clever when something goes wrong: "Failed, try again." (Figma review, 2026-11-13).
- No assets, design system or branding from the owners' employer.

## Evidence on Hand

- Visual reference: `docs/reference/mobile-reference.jpeg`. Its model figure and store portraits are reference material, not owned assets.
- No real Store data, Catalog images, Looks, testimonials, store partnerships or prices exist yet. Nothing of that kind may be invented as fact; demonstration content must be labelled as such until the Catalog loader runs.

## Product Principles

1. **It has to be you in the Mirror.** Face, body shape and skin stay exactly as photographed; a flattering lie is a failure.
2. **The Catalog is the product.** Fewer trustworthy entries beat many weak ones; a Store without a good Catalog is shown honestly as not ready.
3. **The Mirror never leaves.** Every other surface serves it and returns to it.
4. **Every tap gives something new.** No repeated Outfits, no raw errors, no dead ends.
5. **Works on the street as well as on the sofa.** One-handed reach, readable in bright sun, fast to the first Look.

## Accessibility & Inclusion

- Readable outdoors in bright sunlight: text and controls need strong contrast against the warm ground.
- Primary controls reachable one-handed at the bottom of a phone screen.
- The spring and bounce motion must respect reduced-motion settings.
- Body-positive by principle: no slimming, smoothing or reshaping in any Look or UI copy.
