import type { CardSize } from "./cardData";

/** "tradekundli-nov-dec-2025-story.png" */
export function cardFileName(period: string | null, size: CardSize): string {
  const slug = (period ?? "kundli")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `tradekundli-${slug}-${size}.png`;
}
