// Screenshots of the built "Ledger" report (out/) at 375px and 1440px, using Playwright.
// The demo file is saved to docs/screens/ledger/ (full page, plus the "What if" section with the
// suggested rules on); the small fixture is only checked.
// Fails if the page logs any console error, overflows horizontally or requests another host.
// Usage: pnpm build && pnpm screens
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { serveDir } from "./lib/serve-out";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");
const SHOTS = join(ROOT, "docs/screens/ledger");
const PRO_SHOTS = join(ROOT, "docs/screens/pro");
/** fixture, what to save: "all" = full page + section shots, "page" = full page only, "none" = check only */
const FIXTURES: [string, "all" | "page" | "none"][] = [
  ["demo_month.csv", "all"],
  ["03_disciplined_trader.csv", "page"], // a profitable file: green hero, profit sentence
  ["nifty_intraday_simple.csv", "none"],
];
const WIDTHS = [
  { name: "375", width: 375, height: 812 },
  { name: "1440", width: 1440, height: 900 },
];
async function main() {
  if (!existsSync(join(OUT, "index.html")))
    throw new Error("Run `pnpm build` first (out/ missing).");
  mkdirSync(SHOTS, { recursive: true });
  const { url, close } = await serveDir(OUT);
  const browser = await chromium.launch();
  const problems: string[] = [];
  const external: string[] = [];

  for (const [fixture, save] of FIXTURES) {
    for (const vp of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on(
        "console",
        (m) => m.type() === "error" && problems.push(`${fixture}@${vp.name}: ${m.text()}`),
      );
      page.on("pageerror", (e) => problems.push(`${fixture}@${vp.name}: ${e.message}`));
      page.on(
        "request",
        (r) =>
          !r.url().startsWith(url) &&
          !r.url().startsWith("blob:") &&
          !r.url().startsWith("data:") &&
          external.push(r.url()),
      );

      await page.goto(url);
      await page.setInputFiles('input[type="file"]', join(ROOT, "fixtures/synthetic", fixture));
      await page.getByTestId("report").waitFor({ timeout: 20_000 });
      // Open the first leak's evidence list, if any, so the expander is visible in the shot.
      const expander = page.getByRole("button", { name: /Dekho kaunse \d+ trades/ }).first();
      if (await expander.count()) await expander.click();
      await page.waitForTimeout(400);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      if (overflow > 0)
        problems.push(`${fixture}@${vp.name}: horizontal overflow of ${overflow}px`);

      if (save !== "none") {
        const shot = join(SHOTS, `${fixture.replace(".csv", "")}-${vp.name}.png`);
        await page.screenshot({ path: shot, fullPage: true });
        console.log(`✓ ${shot.replace(ROOT + "/", "")}`);
      }
      if (save === "all") {
        const meter = join(SHOTS, `breakeven-${vp.name}.png`);
        await page.locator("section#breakeven").screenshot({ path: meter });
        console.log(`✓ ${meter.replace(ROOT + "/", "")}`);

        const tiltShot = join(SHOTS, `tilt-${vp.name}.png`);
        const tiltSection = page.locator("section#tilt");
        await tiltSection.getByRole("button", { name: "Examples dekho" }).click();
        await tiltSection.screenshot({ path: tiltShot });
        console.log(`✓ ${tiltShot.replace(ROOT + "/", "")}`);

        mkdirSync(PRO_SHOTS, { recursive: true });
        const proShot = join(PRO_SHOTS, `pro-${vp.name}.png`);
        await page.locator("section#pro").screenshot({ path: proShot });
        console.log(`✓ ${proShot.replace(ROOT + "/", "")}`);

        const whatIf = page.locator("section#whatif");
        await whatIf.getByRole("button", { name: "Suggested rules lagao" }).click();
        await page.waitForTimeout(600); // replay + lazy chart
        const section = join(SHOTS, `whatif-suggested-${vp.name}.png`);
        await whatIf.screenshot({ path: section });
        console.log(`✓ ${section.replace(ROOT + "/", "")}`);
      } else console.log(`✓ ${fixture}@${vp.name} checked`);
      await page.close();
    }
  }

  await browser.close();
  close();
  if (external.length) problems.push(`external requests: ${[...new Set(external)].join(", ")}`);
  if (problems.length) {
    console.error("\nProblems:\n" + problems.map((p) => ` - ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("\nNo console errors, no horizontal overflow, no external requests.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
