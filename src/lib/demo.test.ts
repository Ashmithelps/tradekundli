import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_CSV_PATH } from "./demo";

describe("demo tradebook", () => {
  it("public copy is identical to the synthetic fixture (run: cp fixtures/synthetic/demo_month.csv public/demo/)", () => {
    const pub = readFileSync(join(process.cwd(), "public", DEMO_CSV_PATH), "utf8");
    const fixture = readFileSync(join(process.cwd(), "fixtures/synthetic/demo_month.csv"), "utf8");
    expect(pub).toBe(fixture);
  });
});
