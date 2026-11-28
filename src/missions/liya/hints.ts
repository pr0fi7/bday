import type { Hints } from "@/lib/game-engine/types";
import { MEMORIES, DOG_NAME } from "./content";
import { correctOrder } from "./timeline";

const order = correctOrder(MEMORIES)
  .map((id) => MEMORIES.find((m) => m.id === id)!.city)
  .join(" → ");

export const hints: Hints = [
  `Follow ${DOG_NAME}'s paw prints to the envelopes — each one lands on the round table. Spin the top, and argue! ЧГК questions are solved by logic: every clue in the text matters. The gong only costs a point, never the game.`,
  "Envelopes: French «jour» hides in two words · Latin «canis» named some islands · where is the sun when you sail east? · a ship's «log» went online. Black box: pairs, puppets, laundry — look near the shoes. Postcards: read the postmark against the map grid. Photos: each ticket stub restores its smudged timestamp.",
  `Answers: JOURNEY + JOURNAL · CANARY Islands · the shady side, away from the SUN · BLOG · black box = the sock from the shoe cabinet · Блиц: LISTEN, ROAM, HAVE. Timeline, oldest first: ${order}. Then open the old suitcase in the bedroom.`,
];
