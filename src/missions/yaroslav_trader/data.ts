/**
 * Real historical market data (bundled, never altered) + replay constants.
 * Source string comes straight from the JSON file.
 */
import raw from "@/data/historical-prices/2025-feb-may.json";

export const SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA", "GOOGL"] as const;
export type Sym = (typeof SYMBOLS)[number];

export interface Bar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const data = raw as unknown as { source: string; symbols: string[]; bars: Record<Sym, Bar[]> };

export const DATA_SOURCE: string = data.source;
export const BARS: Record<Sym, Bar[]> = data.bars;
export const DATES: string[] = BARS.AAPL.map((b) => b.date);
export const LAST_DAY = DATES.length - 1;

export const SYMBOL_NAMES: Record<Sym, string> = {
  AAPL: "Apple Inc.",
  MSFT: "Microsoft Corp.",
  NVDA: "NVIDIA Corp.",
  TSLA: "Tesla Inc.",
  GOOGL: "Alphabet Inc. (A)",
};

/**
 * Replay starts after the close of 2025-03-24 (7 weeks of history on the chart). At 1× the tape reaches the
 * 2 April "Liberation Day" headline in ~10 s, so the decision comes fast and nobody waits for the market.
 */
export const START_DATE = "2025-03-24";
export const START_DAY = DATES.indexOf(START_DATE);
export const START_EQUITY = 10_000;
/** Birthday rules: +10% at any close wins. */
export const GOAL_EQUITY = 11_000;
/** Optional "Hard mode" (+25%), off by default. */
export const HARD_GOAL_EQUITY = 12_500;
/** Equity closing below this busts the run. */
export const FLOOR_EQUITY = 8_000;
export const goalFor = (hard: boolean | undefined) => (hard ? HARD_GOAL_EQUITY : GOAL_EQUITY);
/** Max MARGIN committed per asset = 40% of STARTING equity (notional = margin × leverage). */
export const MAX_PER_ASSET = 0.4 * START_EQUITY;
/** Selectable leverage per position. */
export const LEVERAGES = [1, 2, 3, 5] as const;
export type Leverage = (typeof LEVERAGES)[number];
/**
 * Isolated margin: maintenance margin = 50% of the position's initial margin.
 * A position is liquidated when its losses eat half of its margin
 * (5× → a 10% adverse move, 3× → 16.7%, 2× → 25%, 1× → 50%).
 */
export const MAINT_RATIO = 0.5;
/** Financing on the BORROWED part of a position (notional − margin): 6% a year, charged per session at the close. */
export const FIN_RATE_ANNUAL = 0.06;
export const FIN_RATE_DAILY = FIN_RATE_ANNUAL / 252;
/** Fibonacci retracement levels for the drawing tool. */
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const MIN_ORDER = 100;
/** Fee charged on every fill: 0.1% of traded notional. */
export const FEE_RATE = 0.001;

export function isSym(s: unknown): s is Sym {
  return typeof s === "string" && (SYMBOLS as readonly string[]).includes(s);
}

/**
 * Real, widely reported market events. Shown only once the replay has reached the date (no look-ahead).
 */
export const EVENTS: { date: string; text: string; quiet?: boolean }[] = [
  // before the replay starts — shown in the News tab as background
  { date: "2025-03-04", text: "US tariffs on Canada & Mexico take effect." },
  // quiet = shown in the tape strip / News tab, but the tape does not stop for it
  { date: "2025-03-26", text: "US announces 25% tariffs on imported cars, starting in April.", quiet: true },
  { date: "2025-04-02", text: "After the close: US announces sweeping \"Liberation Day\" reciprocal tariffs." },
  { date: "2025-04-03", text: "Worst day since 2020: Nasdaq −6%, S&P 500 −4.8% as tariff shock hits." },
  { date: "2025-04-04", text: "China retaliates with 34% tariffs on all US goods. Nasdaq −5.8% more." },
  { date: "2025-04-09", text: "Midday: US announces a 90-day pause on most reciprocal tariffs." },
  { date: "2025-05-12", text: "US and China agree to cut tariffs for 90 days (Geneva talks)." },
];
