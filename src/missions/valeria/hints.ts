import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Tennis: tap a lane while the needle is GREEN. After the warm-up, the dragon's tail shows where it will LEAP — all the way to that side. Kitchen: the five riddles are five layers, bottom to top. Raven: re-read the warm card — a short honest letter.",
  "Tennis: work out where it LANDS, then hit the lane farthest from there. Tail ➡ from the left lane? It lands right — so hit LEFT, where it stands now. Calm tail in the centre? Hit a side (lob), then finish on the other side. Pie: pastry → apples, cinnamon, sugar (not salt!) → lattice; 'a half-turn' = 180°.",
  "Tennis: a ghost now marks where the dragon will land — hit the far lane. Pie: Butter pastry, Apples, Cinnamon, Sugar, Pastry lattice · 180 °C · 45 min. Raven: e.g. \"I feel sad because the buffet vanished before our party. Could you bring it back and join us?\"",
];

/** Guided Finish (shown by the shell after ~4 min or on request): 3–7 short imperative steps the player performs themselves. Filled by the mission owner. */
export const guide: string[] = [];
