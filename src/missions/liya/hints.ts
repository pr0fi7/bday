import type { Hints } from "@/lib/game-engine/types";
import { MEMORIES, DOG_NAME } from "./content";
import { correctOrder } from "./timeline";

const order = correctOrder(MEMORIES)
  .map((id) => MEMORIES.find((m) => m.id === id)!.city)
  .join(" → ");

export const hints: Hints = [
  `Follow the bar at the top: it always says the next step. Tap ${DOG_NAME} and follow the paw prints to the envelopes; spin the top for questions. ЧГК questions are solved by logic — every word in the text matters. A wrong answer only costs a point, never the game.`,
  "Nº1: French «jour» hides in two words · Nº2: Latin «canis» named some islands · Nº3: what do sailors call left and right? take the first letters · Nº4: a ship's «log» went on the web, then the space moved. Black box: pairs, puppets, laundry — look near the shoes. Postcards: read the postmark against the map grid. Photos: each ticket stub restores its smudged date.",
  `Answers: JOURNEY + JOURNAL · CANARY Islands · POSH (Port Out, Starboard Home) · (we) BLOG · black box = the sock in the shoe cabinet · Блиц: LISTEN, ROAM, HAVE. Timeline, oldest first: ${order}. Then open the old suitcase in the bedroom.`,
];
