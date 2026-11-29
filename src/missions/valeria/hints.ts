import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Tennis: tap while the needle is GREEN. The tail shows where the dragon will LEAP — all the way to that side — so hit the lane farthest from where it LANDS, not where it stands. Kitchen: one ingredient per riddle, I at the bottom, V on top. Letter: re-read the warm card — how you feel, why, what you'd like, no blame.",
  "Tennis: a 👻 ghost now marks where the dragon will land — hit the lane farthest from the ghost (ghost in the centre → hit a side; it lobs back, then finish on the other side). Kitchen: the foundation is Butter pastry, the crown is the Pastry lattice, 'white sand never from the sea' is Sugar (not salt). Oven: a half-turn of a dial = 180°, three quarters of an hour = 45 min.",
  "Pie: Butter pastry → Apples → Cinnamon → Sugar → Pastry lattice, oven 180 °C and 45 min, BAKE. Letter, for example: \"I feel sad because the buffet vanished before our party. Could you bring it back and join us?\" — your own words are fine as long as they have the same four parts.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "Tennis: wait for the needle to be in the green, then tap the lane FARTHEST from where the dragon will land (tail ⬅ = it lands left, ➡ = right, calm = it stays).",
  "If it lands in the centre: hit a side lane, then hit the opposite side on the next shot. Lost the game? Tap Rematch.",
  "Kitchen: tap Butter pastry, Apples, Cinnamon, Sugar, Pastry lattice (in that order).",
  "Set the oven to 180 °C (+2 taps) and 45 min (+3 taps), then tap BAKE.",
  "Read the card and tap “Write to the dragon”.",
  "Write: how you feel + why + what you'd like, no blame — e.g. “I feel sad because the buffet vanished before our party. Could you bring it back and join us?” Then send the raven.",
  "Tap “Claim the dessert buffet”.",
];
