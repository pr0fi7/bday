/**
 * Pure IC rules: the 4-slot due-diligence calculator, objection judging and term-sheet maths.
 * Shared by the UI (instant reactions) and validate.ts (re-checks everything).
 */
import { COMPANY, MANDATE, TOKEN, TRUTH, type ClaimToken, type CompanyId, type RawKind } from "./data";

export const SLOTS: RawKind[] = ["customers", "price", "cash", "burn"];
export type Slots = Partial<Record<RawKind, string>>;
export type AllSlots = Partial<Record<CompanyId, Slots>>;

export interface Calc {
  arr: number | null;
  runway: number | null;
}

/** Can this token sit in this slot? Only a RAW number of the same company and the same kind. */
export function fitsSlot(company: CompanyId, kind: RawKind, tokenId: string | undefined): boolean {
  if (!tokenId) return false;
  const t = TOKEN[tokenId];
  return !!t && t.type === "raw" && t.company === company && t.kind === kind;
}

/** Value of a slot — only fitting RAW tokens count. */
export function slotValue(company: CompanyId, kind: RawKind, tokenId: string | undefined): number | null {
  return fitsSlot(company, kind, tokenId) ? (TOKEN[tokenId!] as { value: number }).value : null;
}

export function computeCalc(company: CompanyId, slots: Slots | undefined): Calc {
  const s = slots ?? {};
  const v = (k: RawKind) => slotValue(company, k, s[k]);
  const cu = v("customers");
  const pr = v("price");
  const ca = v("cash");
  const bu = v("burn");
  return {
    arr: cu != null && pr != null ? cu * pr * 12 : null,
    runway: ca != null && bu != null && bu !== 0 ? ca / bu : null,
  };
}

const near = (a: number | null, b: number, tol: number) => a != null && Math.abs(a - b) <= tol;

export function calcCorrect(company: CompanyId, slots: Slots | undefined) {
  const c = computeCalc(company, slots);
  return { arr: near(c.arr, TRUTH[company].arr, 0.5), runway: near(c.runway, TRUTH[company].runway, 0.01) };
}

export function passesMandate(c: Calc): { arr: boolean | null; runway: boolean | null; ok: boolean } {
  const arr = c.arr == null ? null : c.arr >= MANDATE.minArr;
  const runway = c.runway == null ? null : c.runway >= MANDATE.minRunway;
  return { arr, runway, ok: arr === true && runway === true };
}

export interface Objection {
  claim: string;
  target: string;
}

export type Verdict = { sustained: true; line: string } | { sustained: false; line: string };

const MISFIRE = [
  "That number has nothing to do with this claim. The founder looks relieved.",
  "Wrong exhibit, counsel. The founder starts a victory TikTok.",
  "The IC squints. Those two numbers aren't even talking about the same thing.",
];

/** Judge "claim vs target". targetId: a raw token id or a result id (res:<company>:<metric>). */
export function judgeObjection(claimId: string, targetId: string, slots: AllSlots): Verdict {
  const claim = TOKEN[claimId];
  if (!claim || claim.type !== "claim") return { sustained: false, line: "Object to a pitch-slide claim — that's where the lies live." };
  const targetCompany = targetId.startsWith("res:") ? (targetId.split(":")[1] as CompanyId) : TOKEN[targetId]?.company;
  if (!targetCompany || !COMPANY[targetCompany]) return { sustained: false, line: "Object with what, exactly?" };
  if (targetCompany !== claim.company) return { sustained: false, line: "That's another company's number. Cross-examining the wrong witness." };
  if (!claim.lie) return { sustained: false, line: claim.overruled };
  if (!claim.bustedBy.includes(targetId)) {
    return { sustained: false, line: MISFIRE[(claimId.length + targetId.length) % MISFIRE.length] };
  }
  if (targetId.startsWith("res:")) {
    const ok = calcCorrect(claim.company, slots[claim.company]);
    const metric = targetId.split(":")[2] as "arr" | "runway";
    if (!ok[metric]) return { sustained: false, line: "Your own calculation isn't from the right raw numbers yet. Fix the calculator first." };
  }
  return { sustained: true, line: (claim as ClaimToken).sustained ?? "" };
}

/**
 * What goes on the record for a sustained objection. A result chip is only a view of raw numbers, so the
 * objection is filed against the raw number behind it — clearing the calculator later can't void it.
 */
export function recordTarget(claimId: string, targetId: string): string {
  if (!targetId.startsWith("res:")) return targetId;
  const claim = TOKEN[claimId];
  const raw = claim?.type === "claim" ? claim.bustedBy.find((x) => !x.startsWith("res:")) : undefined;
  return raw ?? targetId;
}

export interface TermSheet {
  company: CompanyId | "";
  cheque: number;
  preMoney: number;
  /** drawn signature as an SVG path ("M x,y L x,y …"), 300×80 box */
  signature: string;
}

/** Ink length of a drawn signature path. */
export function signedLen(d: unknown): number {
  if (typeof d !== "string") return 0;
  let len = 0;
  let last: [number, number] | null = null;
  for (const m of d.slice(0, 20_000).matchAll(/([ML])\s*(-?[\d.]+),(-?[\d.]+)/g)) {
    const p: [number, number] = [Number(m[2]), Number(m[3])];
    if (m[1] === "L" && last) len += Math.hypot(p[0] - last[0], p[1] - last[1]);
    last = p;
  }
  return len;
}

export const SIGNATURE_MIN = 80;

/** Founder's live answer to the pre-money on the slider (after the partner's 11-minute stare). */
export function founderReply(company: CompanyId | "", pre: number): { who: string; text: string; signs: boolean } {
  const c = company ? COMPANY[company] : null;
  const who = c ? `${c.emoji} ${c.name}` : "All founders";
  const k = fmt(pre);
  if (pre < MANDATE.agreedPreMoney)
    return { who, text: `${k}?! We walk. 🚪 ${fmt(MANDATE.agreedPreMoney)} is our absolute floor — the stare has limits.`, signs: false };
  if (pre === MANDATE.agreedPreMoney) return { who, text: `…FINE. ${k}. You win. 😩 Please stop staring.`, signs: true };
  if (c && pre >= c.ask) return { who, text: `${k}? Deal! Where do I sign?! 🍾`, signs: true };
  return { who, text: `${k}? Sure, we'd sign that today. 😊`, signs: true };
}

export function termMath(cheque: number, preMoney: number) {
  if (!(cheque > 0) || !(preMoney > 0)) return null;
  const post = cheque + preMoney;
  return { post, ownership: cheque / post };
}

export type Check = { ok: true } | { ok: false; reason: string };

export function checkTermSheet(term: TermSheet, objections: Objection[], slots: AllSlots): Check {
  if (!term || !term.company || !COMPANY[term.company]) {
    return { ok: false, reason: "No company on the term sheet. The fund cannot invest in 'general optimism'." };
  }
  const name = COMPANY[term.company].name;
  if (objections.some((o) => TOKEN[o.claim]?.company === term.company)) {
    return { ok: false, reason: `You yelled OBJECTION at ${name} and then tried to wire them money. The IC is confused and slightly impressed.` };
  }
  const ok = calcCorrect(term.company, slots[term.company]);
  if (!ok.arr || !ok.runway) {
    return { ok: false, reason: `You never verified ${name}'s numbers. Fill both rows of its calculator before wiring a cent.` };
  }
  const mine = passesMandate(computeCalc(term.company, slots[term.company]));
  if (!mine.ok) {
    const t = TRUTH[term.company];
    const why = t.arr < MANDATE.minArr ? `verified ARR is only ${fmt(t.arr)}` : `runway is ${t.runway} months — the money runs out before the champagne arrives`;
    return { ok: false, reason: `${name} fails the mandate: ${why}. Term sheet shredded. Confetti made from it.` };
  }
  const cheque = Number(term.cheque);
  const pre = Number(term.preMoney);
  if (!Number.isFinite(cheque) || cheque <= 0) return { ok: false, reason: "The cheque is blank." };
  if (cheque > MANDATE.fund) {
    return { ok: false, reason: `The fund only has €100,000. You tried to wire ${fmt(cheque)}. The hamster NFT was blocked for less.` };
  }
  if (cheque !== MANDATE.fund) return { ok: false, reason: "Mandate: one ticket only — the full €100,000. Grandma didn't lend us money to be timid." };
  if (!Number.isFinite(pre) || pre <= 0) return { ok: false, reason: "No valuation on the term sheet." };
  if (pre < MANDATE.agreedPreMoney) {
    return { ok: false, reason: `At ${fmt(pre)} pre-money the founders walked out. Nice ownership, zero company. Find the lowest number they still sign.` };
  }
  if (pre === 1_200_000 && term.company === "routesage") {
    return { ok: false, reason: "€1.2M is just RouteSage's opening ask — that's 7.7%. The partner stared for 11 minutes; don't waste the stare." };
  }
  const m = termMath(cheque, pre)!;
  if (m.ownership + 1e-9 < MANDATE.minOwnership) {
    return { ok: false, reason: `Ownership ${(m.ownership * 100).toFixed(1)}% — mandate says ≥ 10%. Push the valuation down until the pie hits the line (the founders have a floor).` };
  }
  if (signedLen(term.signature) < SIGNATURE_MIN) return { ok: false, reason: "Unsigned term sheet. Scribble your signature — with conviction." };
  return { ok: true };
}

function fmt(n: number) {
  return "€" + Math.round(n).toLocaleString("en-US");
}

