// Lighthouse (mobile, default throttling) on the built home page. Writes docs/lighthouse.html and
// fails if performance is below 90. Usage: pnpm build && pnpm lighthouse
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";
import { serveDir } from "./lib/serve-out";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");
const MIN_PERFORMANCE = 0.9;

async function main() {
  if (!existsSync(join(OUT, "index.html")))
    throw new Error("Run `pnpm build` first (out/ missing).");
  const { url, close } = await serveDir(OUT);
  // Fresh temporary profile; never the user's own Chrome profile.
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-first-run"] });
  try {
    const result = await lighthouse(url, {
      port: chrome.port,
      output: "html",
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    });
    if (!result) throw new Error("Lighthouse returned no result");
    mkdirSync(join(ROOT, "docs"), { recursive: true });
    const html = Array.isArray(result.report) ? result.report[0]! : result.report;
    writeFileSync(join(ROOT, "docs/lighthouse.html"), html);

    const c = result.lhr.categories;
    for (const [k, v] of Object.entries(c))
      console.log(`${k.padEnd(16)} ${Math.round((v.score ?? 0) * 100)}`);
    const a = result.lhr.audits;
    for (const id of [
      "first-contentful-paint",
      "largest-contentful-paint",
      "total-blocking-time",
      "cumulative-layout-shift",
      "speed-index",
    ])
      console.log(`  ${id.padEnd(26)} ${a[id]?.displayValue ?? "-"}`);
    console.log("\n✓ docs/lighthouse.html");
    if ((c.performance?.score ?? 0) < MIN_PERFORMANCE) {
      console.error(`Performance below ${MIN_PERFORMANCE * 100}`);
      process.exitCode = 1;
    }
  } finally {
    chrome.kill();
    close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
