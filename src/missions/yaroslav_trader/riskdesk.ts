/**
 * "Risk Desk" — organizer-approved alternative challenge (pure logic).
 *
 * Scenario (real data): it is 2025-04-02, after the close. A long-only book must carry
 * at least $10,000 of exposure through the close of 2025-04-08 (4 sessions).
 * For each name choose a size (<= $4,000, step $250) and a stop-loss % (1..25, step 0.5).
 * Stops are simulated against real OHLC:
 *   - if a session OPENS at/below the stop -> filled at the OPEN (gap risk!)
 *   - else if the session LOW touches the stop -> filled at the stop price
 *   - never stopped -> marked at the 2025-04-08 close
 * Fees 0.1% on entry and exit. Total loss must be <= $450.
 */
import { BARS, DATES, FEE_RATE, MAX_PER_ASSET, SYMBOLS, isSym, type Sym } from "./data";

export const RD_ENTRY_DAY = DATES.indexOf("2025-04-02");
export const RD_END_DAY = DATES.indexOf("2025-04-08");
export const RD_MIN_EXPOSURE = 10_000;
export const RD_MAX_LOSS = 450;
export const RD_SIZE_STEP = 250;
export const RD_STOP_MIN = 1;
export const RD_STOP_MAX = 25;

export interface RiskLine {
  symbol: Sym;
  size: number;
  stopPct: number;
}

export interface RiskLineResult extends RiskLine {
  entry: number;
  stopPrice: number;
  exitPrice: number;
  exitDate: string;
  exitKind: "gap" | "stop" | "close";
  pnl: number;
}

export interface RiskResult {
  lines: RiskLineResult[];
  exposure: number;
  pnl: number;
  loss: number;
  ok: boolean;
  problems: string[];
}

export function riskLineError(l: unknown): string | null {
  if (!l || typeof l !== "object") return "line is not an object";
  const r = l as Record<string, unknown>;
  if (!isSym(r.symbol)) return `unknown symbol ${String(r.symbol)}`;
  const size = r.size;
  const stop = r.stopPct;
  if (typeof size !== "number" || !Number.isFinite(size) || size < 0 || size > MAX_PER_ASSET) return `${r.symbol}: size must be 0..${MAX_PER_ASSET}`;
  if (Math.abs(size / RD_SIZE_STEP - Math.round(size / RD_SIZE_STEP)) > 1e-9) return `${r.symbol}: size must be a multiple of $${RD_SIZE_STEP}`;
  if (typeof stop !== "number" || !Number.isFinite(stop) || stop < RD_STOP_MIN || stop > RD_STOP_MAX) return `${r.symbol}: stop must be ${RD_STOP_MIN}..${RD_STOP_MAX}%`;
  if (Math.abs(stop * 2 - Math.round(stop * 2)) > 1e-9) return `${r.symbol}: stop step is 0.5%`;
  return null;
}

export function simulateLine(l: RiskLine): RiskLineResult {
  const bars = BARS[l.symbol];
  const entry = bars[RD_ENTRY_DAY].close;
  const stopPrice = entry * (1 - l.stopPct / 100);
  let exitPrice = bars[RD_END_DAY].close;
  let exitDay = RD_END_DAY;
  let exitKind: RiskLineResult["exitKind"] = "close";
  for (let d = RD_ENTRY_DAY + 1; d <= RD_END_DAY; d++) {
    const b = bars[d];
    if (b.open <= stopPrice) {
      exitPrice = b.open;
      exitDay = d;
      exitKind = "gap";
      break;
    }
    if (b.low <= stopPrice) {
      exitPrice = stopPrice;
      exitDay = d;
      exitKind = "stop";
      break;
    }
  }
  const shares = l.size / entry;
  const exitNotional = shares * exitPrice;
  const pnl = l.size === 0 ? 0 : exitNotional - l.size - l.size * FEE_RATE - exitNotional * FEE_RATE;
  return { ...l, entry, stopPrice, exitPrice, exitDate: DATES[exitDay], exitKind, pnl };
}

export function evaluateRisk(lines: unknown): RiskResult {
  const problems: string[] = [];
  if (!Array.isArray(lines)) return { lines: [], exposure: 0, pnl: 0, loss: 0, ok: false, problems: ["book must be a list"] };
  const seen = new Set<string>();
  const good: RiskLine[] = [];
  for (const l of lines) {
    const e = riskLineError(l);
    if (e) {
      problems.push(e);
      continue;
    }
    const rl = l as RiskLine;
    if (seen.has(rl.symbol)) {
      problems.push(`${rl.symbol} listed twice`);
      continue;
    }
    seen.add(rl.symbol);
    good.push({ symbol: rl.symbol, size: rl.size, stopPct: rl.stopPct });
  }
  const results = good.map(simulateLine);
  const exposure = good.reduce((a, l) => a + l.size, 0);
  const pnl = results.reduce((a, r) => a + r.pnl, 0);
  const loss = Math.max(0, -pnl);
  if (exposure < RD_MIN_EXPOSURE) problems.push(`exposure $${exposure.toLocaleString()} < required $${RD_MIN_EXPOSURE.toLocaleString()}`);
  if (loss > RD_MAX_LOSS) problems.push(`loss $${loss.toFixed(2)} > limit $${RD_MAX_LOSS}`);
  return { lines: results, exposure, pnl, loss, ok: problems.length === 0, problems };
}

export const RD_DEFAULT_BOOK: RiskLine[] = SYMBOLS.map((s) => ({ symbol: s, size: 2000, stopPct: 10 }));
