// Runs after `next build`: adds a hash-based Content-Security-Policy meta tag to every HTML file
// in out/. Usage: part of `pnpm build`.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { buildPolicy, connectOrigins, inlineScripts, injectCsp, sha256 } from "./lib/csp";

const OUT = join(process.cwd(), "out");

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith(".html") ? [p] : [];
  });
}

const origins = connectOrigins(process.env);
const files = htmlFiles(OUT);
if (files.length === 0) throw new Error("no HTML in out/; run next build first");
for (const file of files) {
  const html = readFileSync(file, "utf8");
  const hashes = inlineScripts(html).map(sha256);
  writeFileSync(file, injectCsp(html, buildPolicy(hashes, origins)));
  console.log(`CSP ✓ ${relative(OUT, file)} (${hashes.length} inline scripts)`);
}
console.log(`connect-src: 'self' ${origins.join(" ")}`.trim());
