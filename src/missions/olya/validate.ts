import type { MissionValidator } from "@/lib/game-engine/types";
import { COMPANIES, REQUIRED_OBJECTIONS, TOKEN } from "./data";
import { SLOTS, checkTermSheet, fitsSlot, judgeObjection, type AllSlots, type Objection, type TermSheet } from "./rules";

export interface OlyaEvidence {
  /** per company: slot -> token id that was dropped there */
  slots: AllSlots;
  /** objections the player filed (claim token vs busting token / result) */
  objections: Objection[];
  term: TermSheet;
}

const SLOT_NAME = { customers: "customers", price: "price", cash: "cash", burn: "burn" } as const;

/**
 * Re-checks everything from raw inputs: recomputes each calculator from the tokens,
 * re-judges every objection, recomputes the term sheet.
 */
export const validate: MissionValidator = (evidence) => {
  if (!evidence || typeof evidence !== "object") return { ok: false, reason: "Empty IC pack." };
  const ev = evidence as Partial<OlyaEvidence>;
  const slots: AllSlots = ev.slots && typeof ev.slots === "object" ? ev.slots : {};
  const objections: Objection[] = Array.isArray(ev.objections) ? ev.objections.filter((o) => o && typeof o === "object") : [];
  const term = (ev.term ?? { company: "", cheque: 0, preMoney: 0, signature: "" }) as TermSheet;

  // 1. Calculators are tools: whatever is in them must be a RAW number of that company in the right slot.
  //    (Only the company you invest in must be fully verified — checkTermSheet re-computes it.)
  for (const c of COMPANIES) {
    const s = slots[c.id] ?? {};
    for (const k of SLOTS) {
      const id = s[k];
      if (!id) continue;
      const t = TOKEN[id];
      if (!t) return { ok: false, reason: `${c.name}: unknown number in the calculator.` };
      if (t.type === "claim") return { ok: false, reason: `${c.name}: a pitch-deck number is in the calculator. Decks are marketing, not verification.` };
      if (t.company !== c.id) return { ok: false, reason: `${c.name}: that calculator uses another company's numbers.` };
      if (!fitsSlot(c.id, k, id)) return { ok: false, reason: `${c.name}: the ${SLOT_NAME[k]} slot holds the wrong kind of number.` };
    }
  }

  // 2. Objections — re-judge every one; the two lies must be caught.
  const seen = new Set<string>();
  for (const o of objections) {
    if (typeof o.claim !== "string" || typeof o.target !== "string") return { ok: false, reason: "A malformed objection was filed." };
    const v = judgeObjection(o.claim, o.target, slots);
    if (!v.sustained) return { ok: false, reason: `Unsupported objection on the record: ${v.line}` };
    seen.add(o.claim);
  }
  for (const req of REQUIRED_OBJECTIONS) {
    if (!seen.has(req)) {
      const c = TOKEN[req].company;
      return {
        ok: false,
        reason: `One pitch slide is still lying and nobody objected. Look hard at ${COMPANIES.find((x) => x.id === c)!.name}'s slide versus its raw data.`,
      };
    }
  }

  // 3. Term sheet.
  const t = checkTermSheet(term, objections, slots);
  if (!t.ok) return t;
  return { ok: true };
};
