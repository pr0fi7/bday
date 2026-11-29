/**
 * FROZEN CONTRACT: every mission lives in src/missions/<id>/ and exports
 *  - index.tsx   default export React component (client), uses useMission()
 *  - validate.ts export const validate: MissionValidator
 *  - hints.ts    export const hints: Hints; export const guide: string[] (Guided Finish steps)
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

import { hints as hOlya, guide as gOlya } from "./olya/hints";
import { hints as hDmitrii, guide as gDmitrii } from "./dmitrii/hints";
import { hints as hTrader, guide as gTrader } from "./yaroslav_trader/hints";
import { hints as hBorys, guide as gBorys } from "./borys/hints";
import { hints as hTaiwan, guide as gTaiwan } from "./yaroslav_taiwan/hints";
import { hints as hLiya, guide as gLiya } from "./liya/hints";
import { hints as hValeria, guide as gValeria } from "./valeria/hints";
import { hints as hMyroslav, guide as gMyroslav } from "./myroslav/hints";
import { hints as hMaxim, guide as gMaxim } from "./maxim/hints";

type Loader = () => Promise<{ default: ComponentType }>;

export const missionRegistry: Record<FriendId, { load: Loader; validate: MissionValidator; hints: Hints; guide: string[] }> = {
  olya: { load: () => import("./olya"), validate: vOlya, hints: hOlya, guide: gOlya },
  dmitrii: { load: () => import("./dmitrii"), validate: vDmitrii, hints: hDmitrii, guide: gDmitrii },
  yaroslav_trader: { load: () => import("./yaroslav_trader"), validate: vTrader, hints: hTrader, guide: gTrader },
  borys: { load: () => import("./borys"), validate: vBorys, hints: hBorys, guide: gBorys },
  yaroslav_taiwan: { load: () => import("./yaroslav_taiwan"), validate: vTaiwan, hints: hTaiwan, guide: gTaiwan },
  liya: { load: () => import("./liya"), validate: vLiya, hints: hLiya, guide: gLiya },
  valeria: { load: () => import("./valeria"), validate: vValeria, hints: hValeria, guide: gValeria },
  myroslav: { load: () => import("./myroslav"), validate: vMyroslav, hints: hMyroslav, guide: gMyroslav },
  maxim: { load: () => import("./maxim"), validate: vMaxim, hints: hMaxim, guide: gMaxim },
};
