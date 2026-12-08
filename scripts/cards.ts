// Sample share-card PNGs, made by clicking the real "Download" button in the built site.
// 2 fixtures x 2 sizes x amounts hidden/shown -> docs/cards/. Checks each PNG is exactly
// 1080x1350 or 1080x1920, and fails on console errors or requests leaving the local server.
// Usage: pnpm build && pnpm cards
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { serveDir } from "./lib/serve-out";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");
const CARDS = join(ROOT, "docs/cards");
const FIXTURES = ["demo_month.csv", "nifty_intraday_simple.csv"];
const SIZES = [
  { name: "portrait", label: "Post 4:5", width: 1080, height: 1350 },
  { name: "story", label: "Story 9:16", width: 1080, height: 1920 },
];

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  if (b.toString("ascii", 1, 4) !== "PNG") throw new Error(`${file} is not a PNG`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

async function main() {
  if (!existsSync(join(OUT, "index.html")))
    throw new Error("Run `pnpm build` first (out/ missing).");
  mkdirSync(CARDS, { recursive: true });
  const { url, close } = await serveDir(OUT);
  const browser = await chromium.launch();
  const problems: string[] = [];

  for (const fixture of FIXTURES) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      acceptDownloads: true,
    });
    page.on("console", (m) => m.type() === "error" && problems.push(`${fixture}: ${m.text()}`));
    page.on("pageerror", (e) => problems.push(`${fixture}: ${e.message}`));
    page.on("request", (r) => {
      const u = r.url();
      if (!u.startsWith(url) && !u.startsWith("blob:") && !u.startsWith("data:"))
        problems.push(`${fixture}: external request ${u}`);
    });

    await page.goto(url);
    await page.setInputFiles('input[type="file"]', join(ROOT, "fixtures/synthetic", fixture));
    const card = page.getByTestId("share-card");
    await card.waitFor({ timeout: 20_000 });
    const toggle = card.getByRole("switch");

    for (const hidden of [true, false]) {
      if ((await toggle.getAttribute("aria-checked")) !== String(hidden)) await toggle.click();
      for (const size of SIZES) {
        await card.getByRole("button", { name: size.label }).click();
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          card.getByRole("button", { name: "Download", exact: true }).click(),
        ]);
        const name = `${fixture.replace(".csv", "")}-${size.name}-${hidden ? "hidden" : "shown"}.png`;
        const file = join(CARDS, name);
        await download.saveAs(file);
        const got = pngSize(file);
        if (got.width !== size.width || got.height !== size.height)
          problems.push(
            `${name}: ${got.width}x${got.height}, expected ${size.width}x${size.height}`,
          );
        console.log(
          `✓ docs/cards/${name}  (${got.width}x${got.height}, suggested "${download.suggestedFilename()}")`,
        );
      }
    }
    await page.close();
  }

  await browser.close();
  close();
  if (problems.length) {
    console.error("\nProblems:\n" + problems.map((p) => ` - ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("\nAll PNGs have the exact size. No console errors, no external requests.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
