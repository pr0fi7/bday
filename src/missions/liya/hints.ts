import type { Hints } from "@/lib/game-engine/types";
import { MEMORIES, DOG_NAME } from "./content";
import { correctOrder } from "./timeline";

const order = correctOrder(MEMORIES)
  .map((id) => MEMORIES.find((m) => m.id === id)!.mapLabel)
  .join(" → ");

export const hints: Hints = [
  `The bar at the top always says the next step. Tap ${DOG_NAME} 🐕 and tap the glowing spot he sniffs at (two finds: an envelope and a postcard). Then spin the top: three sectors — the envelope question, the Чёрный ящик and the Блиц. Answers are one or two English words; a wrong answer only costs a point.`,
  `The 🦉 nudge now shows under the envelope question. Чёрный ящик: things that come in pairs and go on feet — look in the hallway (or tap ${DOG_NAME}). Блиц: puns, anagrams, one word each. Map: each postcard names its place — tap that country. Timeline: read the ticket under each photo.`,
  `The envelope question now shows the answer's first letters. Black box = the sock in the 👟 shoe cabinet → “Put it in the box”. Map: Kurakhove = eastern Ukraine, Paris = northern France, Ardennes = southern Belgium, Santiago = north-west Spain. Timeline, oldest first: ${order}. Then open the old suitcase.`,
];

/** Guided Finish: short steps the player performs themselves. */
export const guide: string[] = [
  `Tap ${DOG_NAME}, then tap the glowing 📚 bookshelf (envelope) and the 🐶 dog bed (postcard).`,
  "Tap “Spin the top” and play each sector it picks; type your answer and tap Answer (the 💡 hints show the answer's first letters).",
  "Чёрный ящик: tap “Search the flat”, tap the 👟 shoe cabinet, then “Put it in the box”.",
  "Блиц: three one-word answers, 20 s each — if it is lost, the postcard is still released.",
  "Atlas: pick each postcard and tap its country — Kurakhove (east Ukraine), Paris (France), Ardennes (Belgium), Santiago (NW Spain).",
  `Timeline: tap the photos oldest → newest (${order}), then “Pin the timeline”.`,
  "Tap “Open the old suitcase”, read the letter, then “Seal the memory archive”.",
];
