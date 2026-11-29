import type { Hints } from "@/lib/game-engine/types";

export const hints: Hints = [
  "Tap any word in the 導演筆記 for pinyin; red-dotted words can be translated with ☕ (every hint refills the jar). MAP: the green arrow shows which way you face leaving each exit — 右轉/左轉 are relative to it. EDIT: tap a clip in the Media Bin to preview it — the signs inside the footage (2號出口, 夜市, 星光廟, 攝影棚) tell you which clip is which.",
  "MAP: exit 2 → turn right (south) → 夜市 → temple corner 星光廟 → turn left (east) → 攝影棚; never past 珍珠奶茶. EDIT order: Exit 2 → Night market → Temple → Studio (1號出口 and bubble tea are decoys). Lengths: 兩秒 = 2 s, 四秒 = 4 s, 兩秒半 = 2.5 s, 三秒 = 3 s.",
  "Select each shot and type LENGTH 2 / 4 / 2.5 / 3. Night market: IN = 3.0 (從第三秒開始 = start 3 s into the source clip, after the thumb). Tap the ● between shots: 1→2 淡入 Cross Dissolve, 2→3 甩鏡 Whip Pan, 3→4 直接切 Cut. Then 🚀 Deliver → EXPORT → SUBMIT TO FESTIVAL.",
];

/** Guided Finish (shown by the shell after ~4 min or on request): short imperative steps the player performs themselves. */
export const guide: string[] = [
  "Scout map: tap exit 2, the corner directly below it, 夜市, the 星光廟 corner, the corner to its right, then 攝影棚.",
  "Open ✂ Edit. Tap ＋ on the clips whose signs read 2號出口, 夜市, 星光廟, 攝影棚 — in that order.",
  "Tap each shot on the timeline and type its LENGTH in the Inspector: 2, 4, 2.5, 3.",
  "Select the night-market shot (shot 2) and type IN = 3.",
  "Tap ● between shots 1–2 → 淡入 Cross Dissolve; between 2–3 → 甩鏡 Whip Pan; leave 3–4 on 直接切 Cut.",
  "Open 🚀 Deliver, press EXPORT FILM, then SUBMIT TO FESTIVAL.",
];
