/**
 * THE COUNCIL OF NINE — pure negotiation model (design pass 2: "snappy board game").
 * No React, no DOM. Used by the UI (live approval meters) AND by validate.ts (re-computation).
 *
 * 5 policy cards × 2 options, 4 hidden-need deal tokens, one news event, one vote.
 * No group is "right": a winning agreement is any legal, in-budget package that ≥ 3 of 4 groups accept.
 */

export type GroupId = "residents" | "students" | "business" | "cinema";
export const GROUP_IDS: readonly GroupId[] = ["residents", "students", "business", "cinema"];

export type PolicyId = "access" | "roof" | "late" | "students" | "market";
export const POLICY_IDS: readonly PolicyId[] = ["access", "roof", "late", "students", "market"];

export type DealId = "quiet" | "curators" | "vouchers" | "pitch";
export const DEAL_IDS: readonly DealId[] = ["quiet", "curators", "vouchers", "pitch"];

export interface PolicyOption {
  key: string;
  label: string;
  icon: string;
  /** cost in €k BEFORE the news event */
  cost: number;
  /** cost in €k AFTER the news event (defaults to cost) */
  costAfterNews?: number;
}

export interface Policy {
  id: PolicyId;
  name: string;
  icon: string;
  blurb: string;
  options: [PolicyOption, PolicyOption];
}

export const POLICIES: Record<PolicyId, Policy> = {
  access: {
    id: "access",
    name: "Step-free access",
    icon: "♿",
    blurb: "Law §7: every public floor. The balcony is upstairs.",
    options: [
      { key: "ramp", label: "Ramp only", icon: "📐", cost: 8 },
      { key: "lift", label: "Ramp + lift", icon: "🛗", cost: 25 },
    ],
  },
  roof: {
    id: "roof",
    name: "Roof",
    icon: "🏚️",
    blurb: "Leaks onto row F, a.k.a. the splash zone.",
    options: [
      { key: "patch", label: "Patch it", icon: "🩹", cost: 15, costAfterNews: 22 },
      { key: "full", label: "Full repair", icon: "🏗️", cost: 30, costAfterNews: 40 },
    ],
  },
  late: {
    id: "late",
    name: "Late screenings",
    icon: "🌙",
    blurb: "Films until 01:00.",
    options: [
      { key: "weekends", label: "Fri & Sat", icon: "🎉", cost: 5 },
      { key: "nightly", label: "Every night", icon: "🦉", cost: 12 },
    ],
  },
  students: {
    id: "students",
    name: "Student nights",
    icon: "🎟️",
    blurb: "€4 tickets. Popcorn never included.",
    options: [
      { key: "one", label: "1 / week", icon: "1️⃣", cost: 6 },
      { key: "three", label: "3 / week", icon: "3️⃣", cost: 15 },
    ],
  },
  market: {
    id: "market",
    name: "Square market",
    icon: "🥐",
    blurb: "Stalls before the show.",
    options: [
      { key: "monthly", label: "Monthly", icon: "🗓️", cost: 8 },
      { key: "weekly", label: "Weekly", icon: "📅", cost: 18 },
    ],
  },
};

export interface Deal {
  id: DealId;
  owner: GroupId;
  name: string;
  icon: string;
  text: string;
  /** policy that must be funded for this deal to make sense */
  requires?: PolicyId;
  /** policy option this deal contradicts */
  conflicts?: { policy: PolicyId; option: string };
}

export const DEALS: Record<DealId, Deal> = {
  quiet: {
    id: "quiet",
    owner: "residents",
    name: "Quiet weeknights",
    icon: "🤫",
    text: "Sun–Thu the doors close at 23:00.",
    conflicts: { policy: "late", option: "nightly" },
  },
  curators: {
    id: "curators",
    owner: "students",
    name: "Students pick the late show",
    icon: "🎬",
    text: "Students programme the late screening.",
    requires: "late",
  },
  vouchers: {
    id: "vouchers",
    owner: "business",
    name: "Ticket-stub vouchers",
    icon: "🎫",
    text: "Ticket stub = 10% off in the shops that night.",
  },
  pitch: {
    id: "pitch",
    owner: "cinema",
    name: "Stall pitch fees",
    icon: "💶",
    text: "Market stalls pay a small fee to the cinema.",
    requires: "market",
  },
};

export const DEAL_OF: Record<GroupId, DealId> = { residents: "quiet", students: "curators", business: "vouchers", cinema: "pitch" };

export interface Group {
  id: GroupId;
  short: string;
  icon: string;
  color: string;
  rep: string;
  repTitle: string;
  publicDemand: string;
  hiddenNeed: string;
  base: number;
  /** points per policy option ("policyId.optionKey") */
  weights: Record<string, number>;
  /** points per active deal */
  dealWeights: Partial<Record<DealId, number>>;
}

export const THRESHOLD = 70;
export const BUDGET = 100;

export const GROUPS: Record<GroupId, Group> = {
  residents: {
    id: "residents",
    short: "Residents",
    icon: "🏘️",
    color: "#4f8a5b",
    rep: "Pani Halyna",
    repTitle: "Wrote a 47-page complaint. In Comic Sans.",
    publicDemand: "NO late screenings. Ever.",
    hiddenNeed: "Weekends are fine — it's the weeknights. They work at 7.",
    base: 40,
    weights: { "access.lift": 15, "late.weekends": -10, "late.nightly": -35, "market.weekly": -15, "students.three": -10 },
    dealWeights: { quiet: 25 },
  },
  students: {
    id: "students",
    short: "Students",
    icon: "🎓",
    color: "#3b6ea5",
    rep: "Taras",
    repTitle: "Student union. Read Bourdieu twice.",
    publicDemand: "3 cheap nights a week + films till 01:00.",
    hiddenNeed: "They want a voice more than a discount: let them pick the films.",
    base: 15,
    weights: { "students.one": 15, "students.three": 35, "late.weekends": 15, "late.nightly": 25, "access.lift": 5 },
    dealWeights: { curators: 25, quiet: -5 },
  },
  business: {
    id: "business",
    short: "Shops",
    icon: "🥐",
    color: "#c9822a",
    rep: "Dirk the baker",
    repTitle: "Chamber of commerce. Smells of croissant.",
    publicDemand: "A market EVERY week.",
    hiddenNeed: "A weekly market costs them too. They just want film-goers in the shops.",
    base: 20,
    weights: { "market.monthly": 20, "market.weekly": 40, "late.weekends": 10, "late.nightly": 15 },
    dealWeights: { vouchers: 25, pitch: -5 },
  },
  cinema: {
    id: "cinema",
    short: "Cinema",
    icon: "🎞️",
    color: "#a8323a",
    rep: "Madame Olena",
    repTitle: "Projectionist since 1979.",
    publicDemand: "Full roof repair. Non-negotiable.",
    hiddenNeed: "Beyond the roof, they need a steady monthly income to survive winter.",
    base: 20,
    weights: { "roof.patch": 10, "roof.full": 35, "late.weekends": 5, "late.nightly": 10, "students.one": 5, "students.three": 5 },
    dealWeights: { pitch: 25 },
  },
};

export interface Agreement {
  policies: Partial<Record<PolicyId, string>>;
  deals: DealId[];
}

export const EMPTY_AGREEMENT: Agreement = { policies: {}, deals: [] };

export function optionOf(policy: PolicyId, key: string | undefined): PolicyOption | undefined {
  if (!key) return undefined;
  return POLICIES[policy].options.find((o) => o.key === key);
}

export function policyCost(policy: PolicyId, key: string, afterNews: boolean): number {
  const o = optionOf(policy, key);
  if (!o) return 0;
  return afterNews ? (o.costAfterNews ?? o.cost) : o.cost;
}

export function totalCost(a: Agreement, afterNews: boolean): number {
  let sum = 0;
  for (const p of POLICY_IDS) {
    const k = a.policies[p];
    if (k) sum += policyCost(p, k, afterNews);
  }
  return sum;
}

/** Is a deal active (its requirement funded and not contradicted)? */
export function dealStatus(a: Agreement, d: DealId): "ok" | "missing" | "conflict" {
  const deal = DEALS[d];
  if (deal.requires && !a.policies[deal.requires]) return "missing";
  if (deal.conflicts && a.policies[deal.conflicts.policy] === deal.conflicts.option) return "conflict";
  return "ok";
}

export interface BreakdownLine {
  label: string;
  delta: number;
}

export interface GroupVerdict {
  group: GroupId;
  score: number;
  accepts: boolean;
  veto: string | null;
  breakdown: BreakdownLine[];
}

export function vetoFor(g: GroupId, a: Agreement): string | null {
  if (g === "residents" && a.policies.late === "nightly") return "Morricone under my window on a Tuesday? VETO.";
  if (g === "cinema" && a.policies.roof !== "full") return "Full roof or I chain myself to the projector.";
  if (g === "students" && !a.policies.students) return "No student nights? We'll watch films on a phone.";
  return null;
}

export function evaluateGroup(g: GroupId, a: Agreement): GroupVerdict {
  const group = GROUPS[g];
  const breakdown: BreakdownLine[] = [];
  let score = group.base;
  for (const p of POLICY_IDS) {
    const k = a.policies[p];
    if (!k) continue;
    const w = group.weights[`${p}.${k}`];
    if (w) {
      score += w;
      breakdown.push({ label: `${POLICIES[p].icon} ${optionOf(p, k)?.label}`, delta: w });
    }
  }
  for (const d of a.deals) {
    if (dealStatus(a, d) !== "ok") continue;
    const w = group.dealWeights[d];
    if (w) {
      score += w;
      breakdown.push({ label: `${DEALS[d].icon} ${DEALS[d].name}`, delta: w });
    }
  }
  score = Math.max(0, Math.min(100, score));
  const veto = vetoFor(g, a);
  return { group: g, score, veto, accepts: !veto && score >= THRESHOLD, breakdown };
}

export function evaluateAll(a: Agreement): Record<GroupId, GroupVerdict> {
  return Object.fromEntries(GROUP_IDS.map((g) => [g, evaluateGroup(g, a)])) as Record<GroupId, GroupVerdict>;
}

export interface LegalCheck {
  valid: boolean;
  problems: string[];
  cost: number;
  budget: number;
  accessOk: boolean;
}

/** Legal & budget validity, always with post-news prices (the news fires before any vote). */
export function legalCheck(a: Agreement, afterNews = true): LegalCheck {
  const problems: string[] = [];
  const cost = totalCost(a, afterNews);
  const accessOk = a.policies.access === "lift";
  if (!accessOk)
    problems.push(
      a.policies.access === "ramp"
        ? "VOID under §7: a ramp doesn't reach the balcony. Accessibility means every floor (ramp + lift)."
        : "VOID under §7: no public renovation without step-free access (ramp + lift).",
    );
  if (cost > BUDGET) problems.push(`OVER BUDGET: €${cost}k proposed, €${BUDGET}k available.`);
  for (const d of a.deals) {
    const s = dealStatus(a, d);
    if (s === "missing") problems.push(`Deal "${DEALS[d].name}" needs ${POLICIES[DEALS[d].requires!].name} in the agreement.`);
    if (s === "conflict") problems.push(`Deal "${DEALS[d].name}" contradicts another clause.`);
  }
  return { valid: problems.length === 0, problems, cost, budget: BUDGET, accessOk };
}

export interface Outcome {
  legal: LegalCheck;
  verdicts: Record<GroupId, GroupVerdict>;
  accepting: GroupId[];
  passes: boolean;
}

export function outcome(a: Agreement): Outcome {
  const legal = legalCheck(a, true);
  const verdicts = evaluateAll(a);
  const accepting = GROUP_IDS.filter((g) => verdicts[g].accepts);
  return { legal, verdicts, accepting, passes: legal.valid && accepting.length >= 3 };
}

/** Council of Nine: 2 councillors per group + the chair (Maksym, the player). */
export function councilVotes(a: Agreement): { seat: string; group: GroupId | "chair"; yes: boolean }[] {
  const v = evaluateAll(a);
  const seats: { seat: string; group: GroupId | "chair"; yes: boolean }[] = [];
  for (const g of GROUP_IDS) {
    seats.push({ seat: `${GROUPS[g].short} I`, group: g, yes: v[g].accepts });
    seats.push({ seat: `${GROUPS[g].short} II`, group: g, yes: v[g].accepts });
  }
  seats.push({ seat: "Chair", group: "chair", yes: true });
  return seats;
}

export function mood(score: number, accepts: boolean): string {
  if (accepts) return score >= 85 ? "😍" : "😊";
  if (score >= 55) return "🤨";
  if (score >= 35) return "😒";
  return "😡";
}

/** Sanitiser for untrusted input (validate + UI rehydration). */
export function sanitizeAgreement(raw: unknown): Agreement | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { policies?: unknown; deals?: unknown };
  if (!r.policies || typeof r.policies !== "object" || !Array.isArray(r.deals)) return null;
  const policies: Partial<Record<PolicyId, string>> = {};
  for (const [k, v] of Object.entries(r.policies as Record<string, unknown>)) {
    if (!(POLICY_IDS as readonly string[]).includes(k)) return null;
    if (typeof v !== "string" || !optionOf(k as PolicyId, v)) return null;
    policies[k as PolicyId] = v;
  }
  const deals: DealId[] = [];
  for (const d of r.deals) {
    if (typeof d !== "string" || !(DEAL_IDS as readonly string[]).includes(d)) return null;
    if (!deals.includes(d as DealId)) deals.push(d as DealId);
  }
  return { policies, deals };
}
