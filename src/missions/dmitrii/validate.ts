import type { MissionValidator } from "@/lib/game-engine/types";
import { checkAll, type Problem } from "./logic";
import { DICTS, problemText, type Lang } from "./i18n";

/**
 * Evidence: { route, legs: [{km, minutes}], pauses: {B?: 10, …}, decision: { turnaround, next, pauses } }
 * Everything is recomputed from the map data, the Prüfungsformel and the storm rules.
 */

/** Pure: the stable problem code (null = valid). The UI renders it in the current language. */
export function problemOf(evidence: unknown): Problem | null {
  const r = checkAll(evidence);
  return r.ok ? null : r.problem;
}

/** Pure: the rejection reason in a given language (null = valid). */
export function explain(evidence: unknown, lang: Lang = "de"): string | null {
  const p = problemOf(evidence);
  return p ? problemText(DICTS[lang], p) : null;
}

/** Shell-visible reason defaults to German (official exam language). */
export const validate: MissionValidator = (evidence) => {
  const reason = explain(evidence, "de");
  return reason === null ? { ok: true } : { ok: false, reason };
};
