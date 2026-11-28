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

/** Replay starts after the close of 2025-03-03 (index 19): 20 sessions of history visible. */
export const START_DAY = DATES.indexOf("2025-03-03");
export const START_EQUITY = 10_000;
export const GOAL_EQUITY = 11_000;
export const FLOOR_EQUITY = 8_000;
/** Max entry notional per asset = 40% of STARTING equity. */
export const MAX_PER_ASSET = 0.4 * START_EQUITY;
export const MIN_ORDER = 100;
/** Fee charged on every fill: 0.1% of traded notional. */
export const FEE_RATE = 0.001;

export function isSym(s: unknown): s is Sym {
  return typeof s === "string" && (SYMBOLS as readonly string[]).includes(s);
}

/**
 * Real, widely reported market events. Shown only once the replay has reached the date
 * (no look-ahead). `when` describes timing relative to the session.
 */
export const EVENTS: { date: string; text: string }[] = [
  { date: "2025-03-04", text: "US tariffs on Canada & Mexico take effect." },
  { date: "2025-04-02", text: "After the close: US announces sweeping \"Liberation Day\" reciprocal tariffs." },
  { date: "2025-04-03", text: "Worst day since 2020: Nasdaq −6%, S&P 500 −4.8% as tariff shock hits." },
  { date: "2025-04-04", text: "China retaliates with 34% tariffs on all US goods. Nasdaq −5.8% more." },
  { date: "2025-04-09", text: "Midday: US announces a 90-day pause on most reciprocal tariffs." },
  { date: "2025-05-12", text: "US and China agree to cut tariffs for 90 days (Geneva talks)." },
];
