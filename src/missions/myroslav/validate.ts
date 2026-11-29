import type { MissionValidator } from "@/lib/game-engine/types";
import { checkFormation, weakestSpot, type Pt, type Role } from "./court";
import { replay, type Decision } from "./rally";

export interface Evidence {
  /** serve-receive formation (feet positions) at 14:14 */
  formation: Partial<Record<Role, Pt>>;
  /** seed of the match attempt (AI digs, aces, free balls, block layouts) */
  seed: number;
  /** every decision of the match, in order */
  decisions: Decision[];
}

/** Pure: re-checks the formation (overlap, reception, setter) and replays the whole tiebreak from the decision log (with that formation's pass window). */
export const validate: MissionValidator = (evidence) => {
  const ev = evidence as Evidence;
  if (!ev || typeof ev !== "object") return { ok: false, reason: "No evidence submitted" };
  const f = checkFormation(ev.formation ?? {});
  if (!f.ok) {
    const why = f.faults[0]?.message ?? f.goals.find((g) => !g.ok)?.label ?? "invalid";
    return { ok: false, reason: `Serve-receive formation rejected — ${why}` };
  }
  // the formation sets the pass window: the AI serves at its weakest reception square
  const s = replay(ev.seed, ev.decisions, weakestSpot(ev.formation).q);
  if (s.error) return { ok: false, reason: s.error };
  if (s.phase.kind !== "over") return { ok: false, reason: `The set is not finished yet (${s.us}:${s.them})` };
  if (s.phase.winner !== "us") return { ok: false, reason: `The AI won the set ${s.them}:${s.us}` };
  return { ok: true };
};
