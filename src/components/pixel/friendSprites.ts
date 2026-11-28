import type { FriendId } from "@/lib/game-engine/types";

/**
 * Pixel exhibits per friend. `emblem` is the portrait fallback (when no avatar photo exists);
 * `exhibits` are extra sprites for intro/reward scenes and decoration.
 */
export const FRIEND_SPRITES: Record<FriendId, { emblem: string; exhibits: string[]; quip: string }> = {
  olya: { emblem: "olya_chart", exhibits: ["olya_briefcase", "olya_pie"], quip: "Exhibit audited. Footnotes: read. All of them." },
  dmitrii: { emblem: "dmitrii_mountain", exhibits: ["dmitrii_marmot", "dmitrii_carabiner"], quip: "The marmot has been notified of your presence." },
  yaroslav_trader: { emblem: "yaroslav_trader_bitcoin", exhibits: ["yaroslav_trader_bull", "yaroslav_trader_candles"], quip: "Past performance is not indicative of future snacks." },
  borys: { emblem: "borys_judokas", exhibits: ["borys_robot", "borys_laptop"], quip: "Ippon. The exhibit has been thrown. Gently." },
  yaroslav_taiwan: { emblem: "yaroslav_taiwan_clapper", exhibits: ["yaroslav_taiwan_bubbletea", "yaroslav_taiwan_lantern", "yaroslav_taiwan_camera"], quip: "Take 47. The lantern insists on a close-up." },
  liya: { emblem: "liya_dog", exhibits: ["liya_owl", "liya_suitcase", "liya_postcard"], quip: "The dog approves of you. The owl is still deciding." },
  valeria: { emblem: "valeria_dragon", exhibits: ["valeria_pie", "valeria_racket", "valeria_sushi"], quip: "Do not poke the dragon. (You poked the dragon.)" },
  myroslav: { emblem: "myroslav_volleyball", exhibits: ["myroslav_spike", "myroslav_net"], quip: "Point! The crowd chants something in your general direction." },
  maxim: { emblem: "maxim_cinema", exhibits: ["maxim_townhall", "maxim_meeple", "maxim_pigeon", "maxim_reel"], quip: "The pigeon would like to remind you that it is running for office." },
};
