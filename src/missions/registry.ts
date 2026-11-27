/**
 * FROZEN CONTRACT: every mission lives in src/missions/<id>/ and exports
 *  - index.tsx   default export React component (client), uses useMission()
 *  - validate.ts export const validate: MissionValidator
 *  - hints.ts    export const hints: Hints
 */
import type { ComponentType } from "react";
import type { FriendId, Hints, MissionValidator } from "@/lib/game-engine/types";

import { validate as vOlya } from "./olya/validate";
import { validate as vDmitrii } from "./dmitrii/validate";
import { validate as vTrader } from "./yaroslav_trader/validate";
import { validate as vBorys } from "./borys/validate";
import { validate as vTaiwan } from "./yaroslav_taiwan/validate";
import { validate as vLiya } from "./liya/validate";
import { validate as vValeria } from "./valeria/validate";
import { validate as vMyroslav } from "./myroslav/validate";
import { validate as vMaxim } from "./maxim/validate";

import { hints as hOlya } from "./olya/hints";
import { hints as hDmitrii } from "./dmitrii/hints";
import { hints as hTrader } from "./yaroslav_trader/hints";
import { hints as hBorys } from "./borys/hints";
import { hints as hTaiwan } from "./yaroslav_taiwan/hints";
import { hints as hLiya } from "./liya/hints";
import { hints as hValeria } from "./valeria/hints";
import { hints as hMyroslav } from "./myroslav/hints";
import { hints as hMaxim } from "./maxim/hints";

type Loader = () => Promise<{ default: ComponentType }>;

export const missionRegistry: Record<FriendId, { load: Loader; validate: MissionValidator; hints: Hints }> = {
  olya: { load: () => import("./olya"), validate: vOlya, hints: hOlya },
  dmitrii: { load: () => import("./dmitrii"), validate: vDmitrii, hints: hDmitrii },
  yaroslav_trader: { load: () => import("./yaroslav_trader"), validate: vTrader, hints: hTrader },
  borys: { load: () => import("./borys"), validate: vBorys, hints: hBorys },
  yaroslav_taiwan: { load: () => import("./yaroslav_taiwan"), validate: vTaiwan, hints: hTaiwan },
  liya: { load: () => import("./liya"), validate: vLiya, hints: hLiya },
  valeria: { load: () => import("./valeria"), validate: vValeria, hints: hValeria },
  myroslav: { load: () => import("./myroslav"), validate: vMyroslav, hints: hMyroslav },
  maxim: { load: () => import("./maxim"), validate: vMaxim, hints: hMaxim },
};
