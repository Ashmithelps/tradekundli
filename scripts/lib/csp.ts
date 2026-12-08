// Content-Security-Policy for the static export. Next's inline bootstrap scripts can't carry a
// nonce in a static site, so after `next build` we hash every inline script in each HTML file
// and add a <meta http-equiv="Content-Security-Policy"> tag listing exactly those hashes.
import { createHash } from "node:crypto";

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;

/** Contents of every inline <script> (no src attribute), in document order. */
export function inlineScripts(html: string): string[] {
  return [...html.matchAll(INLINE_SCRIPT)].map((m) => m[1] ?? "");
}

export function sha256(source: string): string {
  return `'sha256-${createHash("sha256").update(source, "utf8").digest("base64")}'`;
}

/** Origin of the analytics host, or null when analytics is off (no domain configured). */
export function analyticsOrigin(env: Record<string, string | undefined>): string | null {
  if (!env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim()) return null;
  return new URL(env.NEXT_PUBLIC_PLAUSIBLE_HOST?.trim() || "https://plausible.io").origin;
}

/** Origin of the feedback form backend, or null when feedback is off. */
export function feedbackOrigin(env: Record<string, string | undefined>): string | null {
  const url = env.NEXT_PUBLIC_FEEDBACK_ENDPOINT?.trim();
  if (!url || !url.startsWith("https://")) return null;
  return new URL(url).origin;
}

/** Every host the page may send requests to, besides itself. */
export function connectOrigins(env: Record<string, string | undefined>): string[] {
  return [analyticsOrigin(env), feedbackOrigin(env)].filter((o): o is string => o !== null);
}

export function buildPolicy(scriptHashes: string[], origins: readonly string[]): string {
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", ...new Set(scriptHashes)]],
    // React style={{...}} attributes and Recharts need inline styles.
    ["style-src", ["'self'", "'unsafe-inline'"]],
    // html-to-image draws the card via data: SVG; downloads use blob: URLs.
    ["img-src", ["'self'", "data:", "blob:"]],
    ["font-src", ["'self'", "data:"]],
    // The ONLY places the page may send requests: this site, analytics and the feedback form.
    ["connect-src", ["'self'", ...new Set(origins)]],
    // Papa Parse runs its worker from a blob: URL.
    ["worker-src", ["'self'", "blob:"]],
    ["manifest-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'none'"]],
  ];
  return directives.map(([k, v]) => `${k} ${v.join(" ")}`).join("; ");
}

/** Insert the CSP meta tag before any script: right after the charset meta, else after <head>. */
export function injectCsp(html: string, policy: string): string {
  if (html.includes('http-equiv="Content-Security-Policy"'))
    throw new Error("CSP meta already present");
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`;
  const charset = /<meta charSet="utf-8"\/>/i.exec(html);
  if (charset) {
    const at = charset.index + charset[0].length;
    return html.slice(0, at) + tag + html.slice(at);
  }
  const head = /<head[^>]*>/i.exec(html);
  if (!head) throw new Error("no <head> in HTML");
  const at = head.index + head[0].length;
  return html.slice(0, at) + tag + html.slice(at);
}
