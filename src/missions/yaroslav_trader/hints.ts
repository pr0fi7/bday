import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "These are REAL prices from spring 2025 and the tape plays live — ❚❚ pauses it, and you trade while paused. Win = equity ≥ $11,000 at any close. Watch the headlines: what actually happened to US stocks in early April 2025?",
  "The tape stops on 2 April: the 'Liberation Day' tariffs land AFTER the close, and orders fill at the NEXT open. A falling market pays the SELL / SHORT side. Leverage 2–3× gets you there fast; at 5× a 10% move against you liquidates the position.",
  "When the tape stops on 2025-04-02: tap AAPL → SELL / SHORT → Market → margin $4k → 2×, press Short. Do the same for TSLA. Press ▶ Resume through the crash headlines — the goal ($11,000) is hit at the 04-04 close (≈ $11,428). Then Submit track record.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "If the run is already over or you hold losing positions, press ↺ to start a fresh run.",
  "Press ▶ and let the tape play until it stops by itself on 2025-04-02 (“Liberation Day” tariffs, after the close).",
  "Tap AAPL in the watchlist, then SELL / SHORT, Market, $4k margin, 2× — press the big “Short AAPL” button.",
  "Tap TSLA and place the same order: SELL / SHORT, $4k, 2×.",
  "Press ▶ Resume after each headline until GOAL HIT appears (04-04 close).",
  "Press “Submit track record”.",
];
