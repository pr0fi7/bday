import type { MissionValidator } from "@/lib/game-engine/types";
import { DEALS, GROUPS, outcome, sanitizeAgreement } from "./model";
import { revealPlausible, type Reveal } from "./dialogue";

export interface MaximEvidence {
  agreement: { policies: Record<string, string>; deals: string[] };
  /** the mid-game news card must have been acknowledged (post-news prices always apply) */
  newsAcknowledged: boolean;
  /** how each hidden need was uncovered (question text + method), one per group at most */
  reveals: Reveal[];
  /** optional one-liner said in the "defend your proposal" beat (flavour only) */
  defense?: string;
}

/**
 * Pure validator: recomputes cost, legality and every group's acceptance from the submitted agreement.
 * UI approval numbers are never part of the evidence. Every deal token used must have been
 * plausibly unlocked by a recorded question (keyword reveals are re-run deterministically).
 */
export const validate: MissionValidator = (raw) => {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "No proposal submitted." };
  const ev = raw as Partial<MaximEvidence>;
  const agreement = sanitizeAgreement(ev.agreement);
  if (!agreement) return { ok: false, reason: "The agreement document is malformed." };
  if (ev.newsAcknowledged !== true) return { ok: false, reason: "The council has not yet reacted to the breaking news." };
  if (!Array.isArray(ev.reveals)) return { ok: false, reason: "The negotiation record is missing." };

  const unlocked = new Set(ev.reveals.filter(revealPlausible).map((r) => r.group));
  for (const d of agreement.deals) {
    if (!unlocked.has(DEALS[d].owner))
      return { ok: false, reason: `Nobody ever offered "${DEALS[d].name}" — ${GROUPS[DEALS[d].owner].rep} looks baffled.` };
  }

  const o = outcome(agreement);
  if (!o.legal.valid) return { ok: false, reason: o.legal.problems[0] };
  if (o.accepting.length < 3) {
    const rejecting = (Object.keys(o.verdicts) as (keyof typeof o.verdicts)[])
      .filter((g) => !o.verdicts[g].accepts)
      .map((g) => GROUPS[g].short);
    return { ok: false, reason: `Motion fails: ${rejecting.join(", ")} vote against (${o.accepting.length}/4 groups; 3 needed).` };
  }
  return { ok: true };
};
