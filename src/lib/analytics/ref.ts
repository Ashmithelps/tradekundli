// Acquisition channel from `?ref=` (e.g. ?ref=tg_group1, ?ref=reel_12). Kept for the browser tab's
// session (sessionStorage) and attached to analytics events, so we can see which channel works.
export const REF_STORAGE_KEY = "tk_ref";
export const NO_REF = "none";

/** Lowercase short code [a-z0-9_-], max 32 chars; anything else is ignored. */
export function sanitizeRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  return /^[a-z0-9_-]{1,32}$/.test(v) ? v : null;
}

/** The ref in a URL's query string, or null. */
export function refFromUrl(href: string): string | null {
  try {
    return sanitizeRef(new URL(href).searchParams.get("ref"));
  } catch {
    return null;
  }
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** A ref in the current URL wins and is saved; otherwise the saved one; otherwise "none". */
export function resolveRef(href: string, store: Store | null): string {
  const fromUrl = refFromUrl(href);
  try {
    if (fromUrl) {
      store?.setItem(REF_STORAGE_KEY, fromUrl);
      return fromUrl;
    }
    return sanitizeRef(store?.getItem(REF_STORAGE_KEY)) ?? NO_REF;
  } catch {
    return fromUrl ?? NO_REF; // storage blocked (private mode etc.)
  }
}
