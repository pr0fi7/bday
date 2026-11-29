/**
 * Data room for "The Investment Committee".
 * Every number in the game is a Token — either a CLAIM on a pitch slide or a RAW fact
 * (billing dashboard, bank chart, burn chart). Single source of truth for UI + validator.
 */

export type CompanyId = "pawbnb" | "excuseflow" | "routesage";
export const COMPANY_IDS: CompanyId[] = ["pawbnb", "excuseflow", "routesage"];

export interface Company {
  id: CompanyId;
  name: string;
  tagline: string;
  emoji: string;
  founder: string;
  /** one-liner sticky note in the data room */
  note: { text: string; by: string };
  slideFoot: string;
  billingTitle: string;
  billingExtra: string;
  /** bank balance, Jul..Oct (€) */
  balance: [number, number, number, number];
  /** monthly net burn, Aug..Oct (€) */
  burnBars: [number, number, number];
  /** opening pre-money ask (€) */
  ask: number;
}

export const COMPANIES: Company[] = [
  {
    id: "pawbnb",
    name: "Pawbnb",
    tagline: "Airbnb for pets",
    emoji: "🐶",
    founder: "Chief Woof Officer",
    note: { text: "Numbers are a social construct. The ARR looked lonely, so we gave it some company. 🐶", by: "founder@pawbnb.pet" },
    slideFoot: "Figures prepared by Biscuit, Head of Finance (golden retriever, 4). Very good boy.",
    billingTitle: "Stripe · billing export Oct",
    billingExtra: "Churn 0%* — *the Cancel button opens a video of a sad beagle",
    balance: [460_000, 440_000, 420_000, 400_000],
    burnBars: [19_000, 21_000, 20_000],
    ask: 3_000_000,
  },
  {
    id: "excuseflow",
    name: "ExcuseFlow",
    tagline: "B2B excuses-as-a-service",
    emoji: "🙇",
    founder: "CEO (running late)",
    note: { text: "Runway is a state of mind. Also my uncle might have some money in a sock.", by: "CEO, ExcuseFlow" },
    slideFoot: "*assuming we stop paying salaries, rent and the espresso machine — and the machine agrees.",
    billingTitle: "Auditor letter · Kowalczyk & Daughters",
    billingExtra: "Verified & reconciled to bank receipts ✔",
    balance: [175_000, 140_000, 105_000, 70_000],
    burnBars: [34_000, 36_000, 35_000],
    ask: 2_000_000,
  },
  {
    id: "routesage",
    name: "RouteSage",
    tagline: "Route optimisation for small fleets",
    emoji: "🚚",
    founder: "CEO (owns one suit)",
    note: { text: "I deliver only to my mother. Twice a day. It found a route that avoids my ex. 10/10.", by: "customer #88" },
    slideFoot: "We optimise routes. That's it. That's the deck.",
    billingTitle: "customer_metrics_oct.xlsx",
    billingExtra: "Logo churn 3% · NRR 104% · NPS 61",
    balance: [216_000, 204_000, 192_000, 180_000],
    burnBars: [11_000, 13_000, 12_000],
    ask: 1_200_000,
  },
];

export const COMPANY: Record<CompanyId, Company> = Object.fromEntries(COMPANIES.map((c) => [c.id, c])) as Record<CompanyId, Company>;

/** Ground truth — what the raw records say. */
export const TRUTH: Record<CompanyId, { customers: number; price: number; arr: number; cash: number; burn: number; runway: number }> = {
  pawbnb: { customers: 240, price: 25, arr: 72_000, cash: 400_000, burn: 20_000, runway: 20 },
  excuseflow: { customers: 500, price: 40, arr: 240_000, cash: 70_000, burn: 35_000, runway: 2 },
  routesage: { customers: 150, price: 160, arr: 288_000, cash: 180_000, burn: 12_000, runway: 15 },
};

export const MANDATE = {
  fund: 100_000,
  minArr: 200_000,
  minRunway: 9,
  minOwnership: 0.1,
  /** the lowest pre-money any founder will sign after the partner's stare (= exactly 10% for €100k) */
  agreedPreMoney: 900_000,
};

export type RawKind = "customers" | "price" | "cash" | "burn";
export type Metric = "arr" | "runway" | "customers";

export interface RawToken {
  id: string;
  type: "raw";
  company: CompanyId;
  kind: RawKind;
  value: number;
}

export interface ClaimToken {
  id: string;
  type: "claim";
  company: CompanyId;
  metric: Metric;
  value: number;
  /** Big bold slide text */
  text: string;
  lie: boolean;
  /** token ids / result ids that bust this claim (only for lies) */
  bustedBy: string[];
  /** founder's reaction when caught */
  sustained?: string;
  /** judge's reaction when you object to a true claim */
  overruled: string;
}

export type Token = RawToken | ClaimToken;

const raw = (company: CompanyId, kind: RawKind, value: number): RawToken => ({
  id: `${company[0]}-${kind}`,
  type: "raw",
  company,
  kind,
  value,
});

export const RAW_TOKENS: RawToken[] = COMPANY_IDS.flatMap((c) => [
  raw(c, "customers", TRUTH[c].customers),
  raw(c, "price", TRUTH[c].price),
  raw(c, "cash", TRUTH[c].cash),
  raw(c, "burn", TRUTH[c].burn),
]);

export const resultId = (c: CompanyId, m: "arr" | "runway") => `res:${c}:${m}`;

export const CLAIMS: ClaimToken[] = [
  {
    id: "p-claim-arr",
    type: "claim",
    company: "pawbnb",
    metric: "arr",
    value: 720_000,
    text: "€720K ARR 🚀",
    lie: true,
    bustedBy: ["p-customers", "p-price", resultId("pawbnb", "arr")],
    sustained: "Biscuit… did you add a zero again? (Biscuit wags guiltily.)",
    overruled: "",
  },
  {
    id: "p-claim-customers",
    type: "claim",
    company: "pawbnb",
    metric: "customers",
    value: 240,
    text: "240 happy households",
    lie: false,
    bustedBy: [],
    overruled: "240 is exactly what Stripe says. Biscuit is smug now. Thanks.",
  },
  {
    id: "e-claim-arr",
    type: "claim",
    company: "excuseflow",
    metric: "arr",
    value: 240_000,
    text: "€240K ARR (audited!)",
    lie: false,
    bustedBy: [],
    overruled: "The auditors signed it: 500 × €40 × 12 = €240k. Annoyingly, it's true.",
  },
  {
    id: "e-claim-runway",
    type: "claim",
    company: "excuseflow",
    metric: "runway",
    value: 18,
    text: "18 MONTHS RUNWAY*",
    lie: true,
    bustedBy: ["e-cash", "e-burn", resultId("excuseflow", "runway")],
    sustained: "So sorry — our product generated that slide. And this apology.",
    overruled: "",
  },
  {
    id: "r-claim-arr",
    type: "claim",
    company: "routesage",
    metric: "arr",
    value: 290_000,
    text: "≈ €290K ARR",
    lie: false,
    bustedBy: [],
    overruled: "“≈” means approximately. €288k → €290k is rounding, not fraud. The CEO adjusts his one suit nervously.",
  },
  {
    id: "r-claim-runway",
    type: "claim",
    company: "routesage",
    metric: "runway",
    value: 15,
    text: "15 months runway",
    lie: false,
    bustedBy: [],
    overruled: "€180k ÷ €12k = 15. Boring. Correct. Boringly correct.",
  },
];

export const TOKENS: Token[] = [...RAW_TOKENS, ...CLAIMS];
export const TOKEN: Record<string, Token> = Object.fromEntries(TOKENS.map((t) => [t.id, t]));

export const REQUIRED_OBJECTIONS = ["p-claim-arr", "e-claim-runway"] as const;

/** Opening asks in the #negotiation chat. The founders' live answer comes from rules.founderReply(). */
export const NEGOTIATION: { who: string; text: string; side: "them" | "us" }[] = [
  { who: "🐶 Pawbnb", text: "€3M pre-money. Because dogs.", side: "them" },
  { who: "🙇 ExcuseFlow", text: "€2M pre. Sorry this message is 3 h late.", side: "them" },
  { who: "🚚 RouteSage", text: "€1.2M pre. Negotiable — we're reasonable people.", side: "them" },
  { who: "Our partner", text: "*stares silently at each founder for 11 minutes*", side: "us" },
  { who: "All founders", text: "…OK, OK. €900k pre-money is our absolute floor. Not one euro less.", side: "them" },
];

// ───────── formatting ─────────
export function fmtEUR(n: number): string {
  return "€" + Math.round(n).toLocaleString("en-US");
}
export function fmtK(n: number): string {
  if (n >= 1_000_000) return `€${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  return `€${Math.round(n / 1000)}k`;
}
export function fmtMonths(n: number): string {
  return `${(Math.round(n * 10) / 10).toLocaleString("en-US")} mo`;
}
export function tokenLabel(t: Token): string {
  if (t.type === "claim") return t.text;
  switch (t.kind) {
    case "customers":
      return `${t.value} customers`;
    case "price":
      return `€${t.value}/mo`;
    case "cash":
      return fmtEUR(t.value);
    case "burn":
      return `${fmtEUR(t.value)}/mo`;
  }
}
