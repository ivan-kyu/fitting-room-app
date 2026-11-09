# the fitting room

Find your kind of store in Canggu, Pererenan and Seseh, and see yourself in its clothes. A non-commercial proof of concept for two owners and a few invited testers.

## Run it

1. Node 22 (`nvm use`), then `npm install`.
2. `vercel link` (project `ivan-kyu/changing-room-app`) and `vercel env pull .env.local --yes`.
3. `npm run dev` and open http://localhost:3000.

Sign-in is Google only and invite-only: add an email to the `invites` table first (see `CLAUDE.md`).

## Fill the racks

`npm run load:stores` discovers Stores through Google Places and loads each Catalog from the Store's website and Maps photos. It needs `GOOGLE_MAPS_API_KEY` (Places API (New) enabled) in `.env.local`.

## Read more

- `CONTEXT.md`: the words we use.
- `PRODUCT.md`, `docs/spec-v1.md`, `docs/design-brief.md`: what it is and how it behaves.
- `docs/adr/`: decisions that are hard to reverse.
- `CLAUDE.md`: architecture map and commands.
