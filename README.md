# TradeKundli

Apne trades ki kundli dekho. A free, static web tool for Indian F&O traders. Upload your Zerodha
F&O tradebook CSV and see where your money leaks: revenge trades, bad hours, expiry-day OTM
buying, holding losers, overtrading and charges drag, each with a rupee impact.

Everything runs in the browser. Trade data never leaves the device (see `/privacy` and
`e2e/privacy.spec.ts`).

## Develop

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm test           # unit tests (Vitest)
pnpm lint
pnpm build          # static export to out/ + CSP meta tags
pnpm test:e2e       # builds with analytics ON into out-e2e/ and runs the Playwright privacy test
```

Other scripts: `pnpm screens` (report screenshots), `pnpm cards` (sample share cards),
`pnpm lighthouse` (writes docs/lighthouse.html), `pnpm demo-fixture`.

## Deploy (Cloudflare Pages)

The site is plain static files in `out/`. No Functions, no server.

**Dashboard (Git integration)**

1. Cloudflare dashboard → Workers & Pages → Create → Pages → connect this repo.
2. Build settings:
   - Framework preset: None
   - Build command: `pnpm build`
   - Build output directory: `out`
3. Environment variables (Production):
   - `NODE_VERSION` = `24` (also pinned in `.node-version`)
   - `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` = your site domain, only if you want analytics
   - `NEXT_PUBLIC_PLAUSIBLE_HOST` = only for self-hosted Plausible
   - `NEXT_PUBLIC_FEEDBACK_ENDPOINT` = Formspree form URL (`https://formspree.io/f/…`), only if
     you want the beta feedback and "send me updates" forms
4. Add your custom domain, then update `SITE_URL` in `src/lib/site.ts` (used for canonical
   URLs, Open Graph, sitemap and the share card) and redeploy.

**CLI (direct upload)**

```bash
pnpm build
npx wrangler pages deploy out --project-name tradekundli
```

`wrangler.toml` sets `pages_build_output_dir = "out"`. `public/_headers` adds security headers
(frame-ancestors, nosniff, referrer and permissions policy) and long caching for
`/_next/static/*`.

**Content-Security-Policy.** `pnpm build` runs `scripts/postbuild-csp.ts`, which hashes every
inline script and writes a `<meta http-equiv="Content-Security-Policy">` into each HTML file.
`connect-src` is `'self'` plus the Plausible host only when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is
set, and the Formspree origin when `NEXT_PUBLIC_FEEDBACK_ENDPOINT` is set. The env vars are read at build time, so change them and rebuild. Don't deploy
`out-e2e/`: that build has a test analytics domain.

**Before each release:** `pnpm lint && pnpm test && pnpm test:e2e && pnpm build`.
