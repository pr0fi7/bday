import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Gold numbers on the pitch slide are marketing; the white RAW DATA cards are the truth. Tap a raw number and it jumps into the calculator — compare each slide claim with what the raw data really says.",
  "ARR = customers × price × 12. Runway = cash today ÷ monthly burn. One slide added a zero; another promises a runway the bank chart laughs at. Tap that slide claim, then tap the raw number (or your result) that proves it wrong → OBJECTION!",
  "Pawbnb: 240 × €25 × 12 = €72k, slide says €720k → object onto 240. ExcuseFlow: €70k ÷ €35k = 2 months, slide says 18 → object onto €70,000. RouteSage is honest (≈€290k is rounding): tap its 4 raw numbers, then invest €100k. Founders' floor is €900k pre — and €100k ÷ €1.0M post is exactly 10%.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "🐶 Pawbnb tab: tap the gold “€720K ARR 🚀”, then tap the white “240” → OBJECTION!",
  "🙇 ExcuseFlow tab: tap the gold “18 MONTHS RUNWAY*”, then tap the white “€70,000” (cash today) → OBJECTION!",
  "🚚 RouteSage tab: tap 150, €160/mo, €180,000 and €12,000/mo — each jumps into the calculator (both rows turn ✓).",
  "✍ Term sheet: tap RouteSage, press Cheque + until €100,000, press Pre-money − until €900,000 (pie shows 10.0%).",
  "Scribble a signature in the box, then press 🔨 STAMP & SEND TO THE IC.",
];
