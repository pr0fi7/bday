import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Prefer English? Tap “EN ⇄” at the top of the notebook. Two beginner-safe routes lead from A to F: over the col D (shorter, but D sits above the 1600 m storm line) or the forest trail via Alm H (longer, stays low). B–C is closed, A–G–F is T4 — not with beginners. Leg time = km ÷ 3 × 60 + ascent ÷ 300 × 60; descent legs are filled in for you.",
  "Times to type: A→B 1.2 km +120 m = 48 min; on the col route also B→D 0.9 km +60 m = 30 min. Col route: at most 10 min of breaks before you leave D (off by 15:30). After the radio at B work backwards from the NEW storm time: minus the 15-min buffer, minus the 30-min climb B→D.",
  "Turnaround = 15:30 − 15 − 30 = 14:45 (type 14:45 or press −5 nine times from 15:30). You cannot leave B before 14:48, so the col is out: tap ↘ Alm H (open hut, forest), press “Make the call”, then sign the record.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "Optional: tap “EN ⇄” at the top of the notebook for English. Press “Understood — open the map”.",
  "Under “Next point” tap A, B, H, F (the forest trail via the Alm).",
  "Type 48 in the A→B time field (the descent legs fill themselves), then press “Submit plan to the board”.",
  "Press “Let's go!”. When the radio message appears, press “Copy — assess the situation”.",
  "Set the turnaround to 14:45 (type it, or −5 nine times from 15:30).",
  "Tap “↘ Alm H” on the signpost, press “Make the call”, then “Sign the exam record”.",
];
