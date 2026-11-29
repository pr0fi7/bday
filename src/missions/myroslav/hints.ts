import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Read the player cards: one of your passers is a fridge, and the setter has to be near ◎ when the ball is passed. Overlap only compares neighbours (4-5, 3-6, 2-1 front/back; 4-3-2 and 5-6-1 left/right), only for the receiving team, by the feet, at the serve contact.",
  "Board: keep OH1 at the net (he attacks, he doesn't pass) and let L + OH2 split the court in two. The setter (zone 1) must stay behind OH1 and right of L — so tuck him right behind OH1 near the net. Rally: the ✋ line under each hitter is the block he will face after the slides — fast sets beat a slow middle; a high ball gives their middle time to form a double — then tool off the outside hand or tip if nobody stands up behind the block. Serve where the scouting map is red.",
  "Board: OPP (1.5,1.2) · MB1 (4.5,1.2) · OH1 (7.5,1) · S (8.3,1.8) · OH2 (2.3,6.2) · L (6.4,6.2). Rally: pass when the needle is in the green. Never tool with no block or vs a single blocker shading cross; never hit into a double; quick only if their middle didn't commit; pipe kills when their middle jumped. Serve short-right at AI-7 (37%). Block calls: AI-4 → close cross, AI-7 → close line, AI-9 → stay home for the tip.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): 3–7 short imperative steps the player performs themselves. Filled by the mission owner. */
export const guide: string[] = [];
