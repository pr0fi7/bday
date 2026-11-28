import type { MissionValidator } from "@/lib/game-engine/types";
import { checkAll } from "./logic";
import { DICTS, problemText } from "./i18n";

/**
 * Evidence: { route, legs: [{km, minutes}], pauses: {B?: 10, …}, decision: { turnaround, next, pauses } }
 * Everything is recomputed from the map data, the Prüfungsformel and the storm rules.
 * Reasons are reported in German (official exam language).
 */
export const validate: MissionValidator = (evidence) => {
  const r = checkAll(evidence);
  return r.ok ? { ok: true } : { ok: false, reason: problemText(DICTS.de, r.problem) };
};
