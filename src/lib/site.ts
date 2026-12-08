// Public site address, shown on the share card and copied by "Copy link"; also used for
// canonical URLs, Open Graph and the sitemap. Set NEXT_PUBLIC_SITE_URL at build time
// (e.g. https://tradekundli.in); it is inlined into the static export.
const FALLBACK_SITE_URL = "http://localhost:3000";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || FALLBACK_SITE_URL).replace(
  /\/+$/,
  "",
);
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");
