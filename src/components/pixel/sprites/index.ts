import type { Sprite } from "../types";
import { PROPS } from "./props";
import { FRIENDS_A } from "./friends-a";
import { FRIENDS_B } from "./friends-b";

/** Every sprite by name. Names are prefixed by friend id (e.g. "valeria_dragon") or are archive props. */
export const SPRITES: Record<string, Sprite> = { ...PROPS, ...FRIENDS_A, ...FRIENDS_B };
