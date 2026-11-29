import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Everything is in the 導演筆記: tap 拼音 for pinyin. On the map, the green arrow shows which way you face leaving each exit — 右轉/左轉 are relative to that. In the edit, preview each clip (tap it in the bin): the camera signs match the map, and the transition menu speaks Chinese too (淡入, 甩鏡, 直接切).",
  "MAP: exit 2, turn right (south), pass the 夜市, turn left at the temple corner, end at the 攝影棚 — never past the 珍珠奶茶 shop. EDIT: Exit 2 → Night market → Temple → Studio; the 1號出口 and bubble-tea clips are decoys.",
  "Trims: Exit 2 = 2.0s; Night market IN 3.0 → OUT 7.0 (4s); Temple = 2.5s; Studio = 3.0s. Transitions: into market 淡入 Cross Dissolve, into temple 甩鏡 Whip Pan, into studio 直接切 Cut. Then DELIVER → Export.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): 3–7 short imperative steps the player performs themselves. Filled by the mission owner. */
export const guide: string[] = [];
