# Brand deal tools: what fits the fitting room

Brief, 2026-11-10. Sponsored UGC offers from Hostinger, PokeeClaw (Pokee AI) and Pazi. The question: what can we actually use in this project, so the content shows real work rather than a staged demo.

## Verdict

| Tool | Fit | Use it for | Skip |
|---|---|---|---|
| **Hostinger** | Strong, narrow | Custom domain; business email whose SMTP powers magic-link sign-in | Moving production off Vercel |
| **PokeeClaw** | Medium | Store research for the first Catalog load; social posts | Running the loader or holding our keys |
| **Pazi** | Weak to medium | Launch roadmap; boutique and tester outreach | Anything in the codebase |

## Hostinger

**What it is:** hosting company. Node.js web app hosting that lists Next.js and deploys from GitHub (from $2.79/mo on a 48-month promo, renews at $16.99/mo). AI Builder (formerly Horizons) generates React, Vite and Node apps with a one-click Supabase hookup but cannot import an existing repo. Also domains, business email, VPS with one-click n8n and OpenClaw templates, Reach email marketing, and a Hostinger Connector for Claude Code.

**Use:**
1. **Domain.** Register a short name (availability not checked) and point its DNS at Vercel. Keep `fittingroom-app.vercel.app` as the fallback. Add the new URL to the Supabase Site URL, the redirect URLs and the Google OAuth client.
2. **Business email and SMTP.** A `hello@` mailbox for Stores and testers. The same mailbox becomes Supabase's custom SMTP, which unblocks **D1, email magic link** in `PLAN.md`. Supabase's built-in mailer is rate limited and meant for testing.
3. **Optional demo:** a one-off deploy of a branch through the Connector, or a "for boutiques" page built in AI Builder. Label it as a demo and throw it away afterwards. One app stays the rule.

**Skip moving production.** PR previews come from Vercel. The AI Gateway signs in with Vercel OIDC (elsewhere we would need `AI_GATEWAY_API_KEY`). `app/api/looks/route.ts` sets `maxDuration = 300` and uses `after()`. Supabase keys sync through the Vercel Marketplace. Hostinger does not publish its request timeouts or Node versions.

## PokeeClaw (Pokee AI)

**What it is:** an AI agent with its own private cloud machine. The vendor says 1 CPU, 4 GB RAM, persistent storage, a coding environment and memory. It offers one-click links to 90+ apps, including Google Sheets, Drive, Gmail, GitHub, Slack, Instagram and Notion. Free gives 500 credits a month. Lite is $19.99 (2,000 credits), Pro $49.99 (6,000) and Ultra $199.99 (40,000). The vendor's explainer post returned 404 on 2026-11-10, and the homepage now leads with enterprise agents, so the specs above are marketing claims.

**Use:**
1. **Store research during B1.** Have it list womenswear boutiques in Canggu, Pererenan and Seseh in a Google Sheet with name, Website, Instagram, Area and a rough vibe. Compare that list with `npm run load:stores -- --dry-run` to find boutiques our Places queries miss, then tune `scripts/load-stores.ts`. It finds candidates. Our loader still decides (Website rule, Catalog checks).
2. **Social posts.** Draft and schedule Instagram posts that use the owners' own real Looks. Ask the Store before posting its clothes.

**Skip:** giving it the Supabase secret key, `GOOGLE_MAPS_API_KEY` or write access to the repo. The loader stays on a laptop (A4).

## Pazi

**What it is:** "AI agents that build and run your business." You describe an idea. It suggests roadmap steps (Opportunities), turns the ones you pick into tasks, and agents carry them out. It covers social posts, a content calendar, ads, website building and hosting, and up to 50 business emails a month. Pricing is one plan where you pick a monthly budget from $25 to $500, with $50 recommended and unused money carried over. A July 2026 review lists different tiers ($0, $20, $50, $200). Pazi launched in July 2026, names no integration except Slack, and has no per-task spend limit yet.

**Use:**
1. **Launch roadmap.** Feed it the positioning in `PRODUCT.md` and get a plan for recruiting beta testers and starting the first boutique conversations. It works well on camera: from idea to roadmap in minutes.
2. **Boutique outreach.** 50 emails a month covers the Stores in all three Areas. Ask each one for permission to use its Catalog photos, which moves **D2** (ADR 0001) forward. The owners read every email before it goes out, because Pazi documents no approval step.

**Skip:** its website builder and hosting (we have the app), ads (non-commercial PoC), and anything that touches code.

## Ground rules for the content

- Disclose the sponsorship (#ad or paid partnership) on every post.
- Show the real app at the production URL and the owners' own Looks only. Never invent Stores, partnerships or testimonials (`PRODUCT.md`, Evidence on Hand).
- Keep secrets off screen: `.env.local` and the Vercel, Supabase and Google Cloud dashboards.

## Suggested order

1. Hostinger domain and email: a short job that unblocks D1 and gives outreach an address.
2. PokeeClaw research alongside B1 (first real Store load).
3. Pazi roadmap and outreach once real Catalogs are in the app.

## Sources

- Hostinger: [web app hosting](https://www.hostinger.com/web-apps-hosting), [Next.js hosting](https://www.hostinger.com/web-apps-hosting/nextjs-hosting), [Horizons overview](https://www.hostinger.com/support/hostinger-horizons-product-overview/), [AI Builder technical specs](https://www.hostinger.com/support/hostinger-ai-builder-agentic-mode-technical-specifications/), [2026 updates](https://www.hostinger.com/blog/?p=8599)
- PokeeClaw: [pokee.ai](https://pokee.ai), [pricing](https://pokee.ai/pricing)
- Pazi: [pazi.ai](https://pazi.ai), [pricing](https://pazi.ai/pricing), [MakerStack review (sponsor-funded site)](https://makerstack.co/reviews/pazi-review/)
