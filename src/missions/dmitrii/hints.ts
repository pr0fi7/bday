import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Two beginner-safe routes: over the col (A–B–D–F, shorter, but D sits above the 1600 m storm line) or the forest trail via the Alm (A–B–H–F, longer, stays low). Closed and T4 trails are out. The km are measured for you; leg time = km ÷ 3 × 60 + ascent ÷ 300 × 60, descents count 0 (heights are printed next to each point).",
  "Leg times: A–B 48 · B–D 30 · D–F 32 (→ 15:50) or B–H 20 · H–F 52 (→ 16:00). On the col route you must be off D by 15:30 (15:45 − 15 min buffer), so at most 10 min of breaks before D. After the radio at B, work backwards: off the col 15 min before the new storm time, minus the climb B→D.",
  "Turnaround = 15:30 − 15 − 30 = 14:45 (a few minutes earlier for extra margin is also accepted). You reach B at 14:48 — too late for the col. Enter 14:45, take the forest trail to Alm H (open), then on to F.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): 3–7 short imperative steps the player performs themselves. Filled by the mission owner. */
export const guide: string[] = [];
