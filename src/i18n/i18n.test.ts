import { describe, expect, it } from "vitest";
import { en } from "./en";
import { hi } from "./hi";

/** Recursively list "a.b.c" key paths. */
function keys(o: object, prefix = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("i18n", () => {
  it("en has exactly the same keys as hi", () => {
    expect(keys(en).sort()).toEqual(keys(hi).sort());
  });

  it("Hinglish has no Devanagari", () => {
    const strings = JSON.stringify(hi, (_, v) => (typeof v === "function" ? v("₹1", 2, 3) : v));
    expect(/[ऀ-ॿ]/.test(strings)).toBe(false);
  });

  it("keeps the exact Hinglish lines from the product spec", () => {
    expect(hi.upload.privacy).toBe("Aapke trades aapke phone/laptop se bahar nahi jaate.");
    expect(hi.loading).toBe("Kundli ban rahi hai...");
    expect(hi.card.hideAmounts).toBe("₹ amounts chhupao");
    expect(hi.card.cta).toBe("Apni kundli free mein dekho");
    expect(hi.card.badges.clean.revenge).toBe("Disciplined");
    expect(hi.problems.pnl_report).toBe(
      "Ye P&L report lag raha hai. Console → Reports → Tradebook se F&O CSV download karke upload karo.",
    );
    expect(hi.trueCost.exercisedStt).toBe("Exercised options ka extra STT shamil nahi hai.");
    expect(hi.notes.chargesApprox).toBe("Purane trades ke charges approx hain");
    expect(hi.notes.heldToExpiry).toBe(
      "Expiry tak hold kiya — agar ITM tha toh actual P&L aur charges alag honge (exercise STT + brokerage).",
    );
    expect(hi.footer.disclaimer).toBe("Not investment advice. Sirf aapke past trades ka analysis.");
    expect(hi.footer.reset).toBe("Naya file upload karo");
    expect(hi.leaks.lowConfidence).toBe("Thoda aur data chahiye");
    expect(hi.leaks.showTrades).toBe("Dekho kaunse trades");
  });

  it("fills numbers into sentences", () => {
    expect(hi.hero.leakLine("₹1,23,221.80", 5)).toBe("₹1,23,221.80 sirf 5 aadaton se gaya.");
    expect(hi.trueCost.line("₹207.11", "₹1,335.86", false)).toBe(
      "Aapne ₹207.11 charges diye aur ₹1,335.86 gawaya.",
    );
    expect(en.trueCost.line("₹50.00", "₹1,234.56", true)).toBe(
      "You paid ₹50.00 in charges and made ₹1,234.56.",
    );
  });
});
