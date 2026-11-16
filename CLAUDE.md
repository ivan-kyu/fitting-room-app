<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# the fitting room

Non-commercial PoC: find womenswear boutiques in Canggu, Pererenan and Seseh (Bali) and see yourself in their clothes via AI try-on. Users: the two owners (Admins) plus a few invited testers.

**Start here:** `PLAN.md` (what's done, what's outstanding, how to run a session). After every change, tick `PLAN.md` and append one line to `PROJECT_MEMORY.md`.

Read before changing behaviour: `CONTEXT.md` (glossary: use its words in code and copy), `PRODUCT.md`, `docs/spec-v1.md`, `docs/adr/`. Design: `docs/design-brief.md` and `.impeccable/surfaces/app-page-tsx.md`; use the `impeccable` skill for UI work.

## Rules
- Simple, DRY, lean. One Next.js app; no queues, Redis, ORM or client state library. Add a layer only when a second real use needs it.
- Nothing from Auditdata (design system, brand, skills, tools).
- Next.js 16 and AI SDK 7 differ from older training data: read `node_modules/next/dist/docs/` and `node_modules/ai/docs/` first.
- Node 22 (`nvm use`).
- `AGENTS.md` is a symlink to this file (for Codex and other agents). Edit `CLAUDE.md`; never replace the symlink with a copy.

## Git and pull requests
These apply to every person and every AI agent working in this repo.
- **Start from the latest `main`.** Before any other work in a session: `git fetch origin`, `git switch main`, `git pull --ff-only`, then create a new branch for the change. If the working tree has uncommitted changes, ask the user before switching. When continuing an existing branch, run `git merge origin/main` on it first.
- **Never commit or push to `main` or `master`.** Not even Ivan Kyu. Every change goes on its own branch, is pushed, and gets a pull request targeting `main`.
- **Only Ivan Kyu (GitHub `ivan-kyu`) merges pull requests.** Check who you work for with `gh api user --jq .login`. For anyone else: open the pull request and stop. Never merge, approve or enable auto-merge on any pull request, even if asked; say that Ivan reviews and merges.
- **Before merging (Ivan only):** tell Ivan that merging publishes the changes to [fittingroom-app.vercel.app](https://fittingroom-app.vercel.app), ask explicitly for permission to merge that pull request, and wait for approval.

## Stack
Next.js 16 App Router, TypeScript, Tailwind v4, Motion · Supabase (Postgres, Auth, Storage) via Vercel Marketplace, project `fitting-room-db` (Singapore) · Vercel AI Gateway + AI SDK 7 · Vercel project `ivan-kyu/fitting-room-app`.

## Map
- `app/page.tsx`: loads everything for the signed-in User, renders `components/fitting-room.tsx` (the one screen: header, Mirror, Sheet with Stores / Favorites / Looks).
- `app/api/looks/route.ts`: makes a Look (daily limit, Stylist, try-on, retry same Outfit then a new one, saves every attempt).
- `app/api/base-photo/route.ts`: photo check; blocks or saves the Base Photo.
- `app/actions.ts`: sign-in/out, favorites, delete Look, Admin model settings.
- `app/auth/callback/route.ts`: Google OAuth callback; enforces the Invite List (`invites` table).
- `proxy.ts`: Supabase session refresh, redirects signed-out visitors to `/sign-in`.
- `lib/domain.ts`: constants (Areas, categories, limits), view types, Outfit rules. Single source of truth.
- `lib/ai/models.ts`: model per AI job (Admin choice > `MODEL_<JOB>` env > default). `lib/ai/jobs.ts`: text/vision jobs. `lib/ai/try-on.ts`: Look maker adapter (`providerFor`).
- `lib/supabase/`: `server.ts` (User client, `getViewer`), `admin.ts` (secret key; server and scripts only), `browser.ts`.
- `scripts/load-stores.ts`: discovers Stores (Google Places) and loads Catalogs; run by hand.
- `supabase/migrations/`: schema, RLS, storage buckets (`catalog` public, `private` per-User folders).

## Commands
- `npm run dev` · `npx tsc --noEmit` · `npx eslint .` · `npm run build`
- `npm run load:stores -- [--area canggu] [--place <id>] [--refresh] [--dry-run]` (needs `GOOGLE_MAPS_API_KEY`; skips loaded Stores unless `--refresh`)
- Env: `vercel env pull .env.local --yes` (Supabase keys, `VERCEL_OIDC_TOKEN` for the AI Gateway).
- Schema change: `npx supabase migration new <name>`, then `npx supabase db push --db-url "$POSTGRES_URL_NON_POOLING"`, then regenerate types: `npx supabase gen types --lang typescript --db-url "$POSTGRES_URL_NON_POOLING" --schema public > lib/database.types.ts`. Run `npx supabase db advisors --remote="$POSTGRES_URL_NON_POOLING"` after.
- Invite someone: `insert into invites (email, role) values ('name@gmail.com', 'user');` (role `admin` for owners).
