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

## Deploy (Vercel)

The site is a static export (`output: "export"` in `next.config.ts`): plain files in `out/`, no
serverless functions, no server.

**Dashboard (Git integration)**

1. Vercel dashboard → Add New → Project → import this repo.
2. Build settings (Vercel detects Next.js and pnpm from `pnpm-lock.yaml`):
   - Framework preset: Next.js
   - Build command: `pnpm build` (runs `next build` and then the CSP post-build step)
   - Output directory: leave the default; with `output: "export"` Vercel serves `out/`
   - Node.js version: 24.x (Project Settings → Build and Deployment; also pinned in `.node-version`)
3. Environment variables (Production, and Preview if you want them there too). They are read at
   build time and baked into the static files, so redeploy after changing them:
   - `NEXT_PUBLIC_SITE_URL` = the public address, e.g. `https://tradekundli.in` (used for
     canonical URLs, Open Graph, sitemap, robots.txt and the share card). Without it the build
     falls back to `http://localhost:3000`, so always set it for production.
   - `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` = your site domain, only if you want analytics
   - `NEXT_PUBLIC_PLAUSIBLE_HOST` = only for self-hosted Plausible
   - `NEXT_PUBLIC_FEEDBACK_ENDPOINT` = Formspree form URL (`https://formspree.io/f/…`), only if
     you want the beta feedback and "send me updates" forms
4. Add your custom domain under Project → Settings → Domains, set `NEXT_PUBLIC_SITE_URL` to it
   and redeploy.

**CLI**

```bash
npx vercel          # preview deployment
npx vercel --prod   # production
```

**Headers.** `vercel.json` adds the security headers to every path (`/(.*)`):
`Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`. A second rule gives
`/_next/static/*` (content-hashed files) a one-year immutable `Cache-Control`; HTML is not cached
that way.

**Content-Security-Policy.** `pnpm build` runs `scripts/postbuild-csp.ts`, which hashes every
inline script and writes a `<meta http-equiv="Content-Security-Policy">` into each HTML file.
`connect-src` is `'self'` plus the Plausible host only when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is
set, and the Formspree origin when `NEXT_PUBLIC_FEEDBACK_ENDPOINT` is set. The env vars are read
at build time, so change them and redeploy. The header CSP in `vercel.json` only adds
`frame-ancestors` (which a meta tag can't set); browsers enforce both. Don't deploy
`out-e2e/`: that build has a test analytics domain.

**Before each release:** `pnpm lint && pnpm test && pnpm test:e2e && pnpm build`.
