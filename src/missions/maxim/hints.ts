import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Public demands are positions, not interests. Don't ask WHAT they want — ask WHY (\"Why no late screenings?\", \"Would one cheap night be enough?\"). One good why-question per group unlocks a free deal token.",
  "Only Ramp + lift is legal (the balcony is upstairs). The first time you table the motion a storm pushes the roof to €40k, and the cinema vetoes a patch. Buying every loud demand blows the budget — use the free deal tokens instead.",
  "Ask each of the 4 groups \"Why?\". Then fund: Ramp + lift, Full repair, Late Fri & Sat, Student nights 1/week, Market Monthly, and drop all 4 deal tokens into the agreement (4/4 YES, €84k after the storm). Put it to the vote twice (the storm comes first).",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "In 🗣 Talk, tap each group (Residents, Students, Shops, Cinema), type \"Why?\" and tap Ask — each reveals a deal token.",
  "Open 🎲 Deal. Tap: Ramp + lift, Full repair, Fri & Sat, 1 / week, Monthly.",
  "Tap each deal token, then tap the 📜 Draft Agreement (do this for all 4).",
  "Tap 🔨 Put it to the vote, read the storm news, tap \"Noted. Back to the table.\"",
  "Check the top bar says 4/4 YES and €84k, tap 🔨 Put it to the vote again.",
  "Type any one-liner for the heckler and tap 🗳 Answer & call the vote.",
];
