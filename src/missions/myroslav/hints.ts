import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Read the player cards: one passer is a fridge, and the setter must not pass but must be near ◎. Overlap only compares neighbours (4-5, 3-6, 2-1 front/back; 4-3-2 and 5-6-1 left/right), only for the receiving team, by the feet, at the serve contact. Your reception also matters later: the AI serves at your weakest square.",
  "Board: keep OH1 at the net (he attacks, he doesn't pass) and let L + OH2 split the back court in two. The setter (zone 1) must stay behind OH1 and right of L — tuck him right behind OH1 near the net. Rally: the ✋ line under each hitter is the block he will face — open net: hit; single: hit away from his side; double: TOOL; tip only if nobody is UP for tips. Serve where the map is red; block calls follow the scouting card.",
  "Board: OPP (1.5,1.2) · MB1 (4.5,1.2) · OH1 (7.5,1) · S (8.3,1.8) · OH2 (2.3,6.2) · L (6.4,6.2). Pass in the green. Never tool with no block or vs a single blocker taking cross; never spike into a double; quick only if their middle didn't jump. Serve Short right (37%, AI-7). Block calls: AI-4 → Close cross, AI-7 → Close line, AI-9 → Stay home for the tip.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "Whiteboard — tap a player, then tap the spot: OH1 to the net on the right (x 7.5, y 1), S just behind him (x 8.3, y 1.8).",
  "Move L to the right-centre of the back court (x 6.4, y 6.2) and OH2 to the left-centre (x 2.3, y 6.2). OPP and MB1 stay at the net. Tap Lock.",
  "Pass: tap PASS! when the needle is in the green.",
  "Attack: pick a hitter whose ✋ line says “open net” and hit LINE or CROSS; “double” → TOOL; “1 blocker · takes LINE” → CROSS, “takes CROSS” → LINE.",
  "Our serve: tap Short right (37%). Then block call: AI-4 → Close cross, AI-7 → Close line, AI-9 → Stay home for the tip.",
  "At FULL TIME tap Submit match report.",
];
