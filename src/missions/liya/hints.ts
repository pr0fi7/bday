import type { Hints } from "@/lib/game-engine/types";
import { MEMORIES, DOG_NAME } from "./content";
import { correctOrder } from "./timeline";

const order = correctOrder(MEMORIES)
  .map((id) => MEMORIES.find((m) => m.id === id)!.city)
  .join(" → ");

export const hints: Hints = [
  `Follow the bar at the top: it always says the next step. Tap ${DOG_NAME} and follow the paw prints to the envelopes; spin the top for questions. ЧГК questions are solved by logic — every word in the text matters, and the answer is usually one English word. A wrong answer only costs a point, never the game.`,
  "From now on the 🦉 nudge is shown under every envelope question (it names the key word to transform). Black box: pairs, puppets, laundry — look near the shoes. Блиц: one-word answers, think puns and anagrams. Postcards: read the postmark against the map grid. Photos: each ticket stub restores its smudged date.",
  `Each envelope question now also shows the answer's first letters (J______ = journey…). Black box = the sock in the shoe cabinet. Timeline, oldest first: ${order}. Then open the old suitcase in the bedroom.`,
];

/** Guided Finish (shown by the shell after ~4 min or on request): 3–7 short imperative steps the player performs themselves. Filled by the mission owner. */
export const guide: string[] = [];
