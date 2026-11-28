/**
 * Pure, deterministic replay engine. Shared by the UI and validate.ts.
 *
 * Replay semantics
 *  - The replay "day" is the index of the last session whose CLOSE is visible.
 *  - Orders placed while viewing day t execute at the OPEN of session t+1.
 *    Within a session, CLOSE orders execute first, then OPEN orders, each in placement order.
 *  - Equity is marked to the CLOSE of each session. Goal / floor are evaluated at closes.
 *  - Fee: 0.1% of the notional of every fill (entry and exit). Fractional shares allowed.
 *  - Per-asset cap: total entry notional of a position <= $4,000 (40% of starting equity).
 *  - No leverage: after an entry fill, gross exposure (all positions marked at that open
 *    + the new notional + its fee) must be <= equity marked at that open. Otherwise the
 *    order is REJECTED at execution (no fill).
 *  - One position per symbol. Adding on the same side is allowed (within the cap);
 *    opening the opposite side requires closing first.
 */
import {
  BARS,
  DATES,
  FEE_RATE,
  FLOOR_EQUITY,
  GOAL_EQUITY,
  LAST_DAY,
  MAX_PER_ASSET,
  MIN_ORDER,
  START_DAY,
  START_EQUITY,
  SYMBOLS,
  isSym,
  type Sym,
} from "./data";

export type Side = "long" | "short";

export interface OrderInput {
  /** replay day on which the order was entered; it fills at the open of placedDay + 1 */
  placedDay: number;
  symbol: Sym;
  action: "open" | "close";
  side?: Side;
  /** dollars, for "open" orders */
  notional?: number;
}

export interface Position {
  symbol: Sym;
  side: Side;
  shares: number;
  entryNotional: number;
  avgPrice: number;
  entryFees: number;
}

export interface Fill {
  day: number;
  date: string;
  order: OrderInput;
  status: "filled" | "rejected";
  price?: number;
  shares?: number;
  notional?: number;
  fee?: number;
  realized?: number;
  reason?: string;
}

export type RunStatus = "running" | "won" | "bust" | "expired";

export interface SimResult {
  day: number;
  cash: number;
  positions: Partial<Record<Sym, Position>>;
  realized: number;
  fees: number;
  fills: Fill[];
  equityCurve: { day: number; equity: number }[];
  equity: number;
  peak: number;
  maxDrawdown: number;
  status: RunStatus;
  endDay?: number;
  /** structural errors in the order list (malformed evidence) */
  errors: string[];
}

const EPS = 1e-6;

export function orderShapeError(o: unknown): string | null {
  if (!o || typeof o !== "object") return "order is not an object";
  const r = o as Record<string, unknown>;
  if (!Number.isInteger(r.placedDay)) return "placedDay must be an integer";
  const d = r.placedDay as number;
  if (d < START_DAY || d >= LAST_DAY) return `placedDay ${d} outside replay window`;
  if (!isSym(r.symbol)) return `unknown symbol ${String(r.symbol)}`;
  if (r.action === "close") return null;
  if (r.action !== "open") return "action must be open|close";
  if (r.side !== "long" && r.side !== "short") return "side must be long|short";
  const n = r.notional;
  if (typeof n !== "number" || !Number.isFinite(n)) return "notional must be a number";
  if (n < MIN_ORDER - EPS) return `notional below minimum $${MIN_ORDER}`;
  if (n > MAX_PER_ASSET + EPS) return `notional above per-asset cap $${MAX_PER_ASSET}`;
  return null;
}

export function markEquity(cash: number, positions: Partial<Record<Sym, Position>>, priceOf: (s: Sym) => number) {
  let eq = cash;
  for (const s of SYMBOLS) {
    const p = positions[s];
    if (!p) continue;
    eq += (p.side === "long" ? 1 : -1) * p.shares * priceOf(s);
  }
  return eq;
}

export function grossExposure(positions: Partial<Record<Sym, Position>>, priceOf: (s: Sym) => number) {
  let g = 0;
  for (const s of SYMBOLS) {
    const p = positions[s];
    if (p) g += p.shares * priceOf(s);
  }
  return g;
}

export function unrealizedOf(p: Position, price: number) {
  return p.side === "long" ? p.shares * price - p.entryNotional : p.entryNotional - p.shares * price;
}

/**
 * Simulate from the start of the replay through the CLOSE of `untilDay`.
 * Stops early (terminal) when the goal is reached or the floor is breached.
 */
export function simulate(orders: OrderInput[], untilDay: number): SimResult {
  const errors: string[] = [];
  orders.forEach((o, i) => {
    const e = orderShapeError(o);
    if (e) errors.push(`order #${i + 1}: ${e}`);
  });
  const valid = orders.filter((o) => !orderShapeError(o));
  const end = Math.max(START_DAY, Math.min(untilDay, LAST_DAY));

  let cash = START_EQUITY;
  const positions: Partial<Record<Sym, Position>> = {};
  let realized = 0;
  let fees = 0;
  const fills: Fill[] = [];
  const equityCurve = [{ day: START_DAY, equity: START_EQUITY }];
  let peak = START_EQUITY;
  let maxDrawdown = 0;
  let status: RunStatus = "running";
  let endDay: number | undefined;
  let day = START_DAY;
  let equity = START_EQUITY;

  for (let d = START_DAY + 1; d <= end; d++) {
    day = d;
    const openOf = (s: Sym) => BARS[s][d].open;
    const todays = valid.filter((o) => o.placedDay === d - 1);
    const ordered = [...todays.filter((o) => o.action === "close"), ...todays.filter((o) => o.action === "open")];
    for (const o of ordered) {
      const px = openOf(o.symbol);
      const base = { day: d, date: DATES[d], order: o };
      const pos = positions[o.symbol];
      if (o.action === "close") {
        if (!pos) {
          fills.push({ ...base, status: "rejected", reason: "no open position" });
          continue;
        }
        const notional = pos.shares * px;
        const fee = notional * FEE_RATE;
        const gross = unrealizedOf(pos, px);
        cash += pos.side === "long" ? notional - fee : -notional - fee;
        const r = gross - fee - pos.entryFees;
        realized += r;
        fees += fee;
        delete positions[o.symbol];
        fills.push({ ...base, status: "filled", price: px, shares: pos.shares, notional, fee, realized: r });
        continue;
      }
      const side = o.side as Side;
      const n = o.notional as number;
      if (pos && pos.side !== side) {
        fills.push({ ...base, status: "rejected", reason: `opposite ${pos.side} position open — close it first` });
        continue;
      }
      if ((pos?.entryNotional ?? 0) + n > MAX_PER_ASSET + EPS) {
        fills.push({ ...base, status: "rejected", reason: `per-asset cap $${MAX_PER_ASSET} exceeded` });
        continue;
      }
      const fee = n * FEE_RATE;
      const eqOpen = markEquity(cash, positions, openOf);
      if (grossExposure(positions, openOf) + n + fee > eqOpen + EPS) {
        fills.push({ ...base, status: "rejected", reason: "no leverage: gross exposure would exceed equity" });
        continue;
      }
      const shares = n / px;
      cash += side === "long" ? -n - fee : n - fee;
      fees += fee;
      if (pos) {
        pos.shares += shares;
        pos.entryNotional += n;
        pos.entryFees += fee;
        pos.avgPrice = pos.entryNotional / pos.shares;
      } else {
        positions[o.symbol] = { symbol: o.symbol, side, shares, entryNotional: n, avgPrice: px, entryFees: fee };
      }
      fills.push({ ...base, status: "filled", price: px, shares, notional: n, fee });
    }
    equity = markEquity(cash, positions, (s) => BARS[s][d].close);
    equityCurve.push({ day: d, equity });
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, (peak - equity) / peak);
    if (equity < FLOOR_EQUITY) {
      status = "bust";
      endDay = d;
      break;
    }
    if (equity >= GOAL_EQUITY) {
      status = "won";
      endDay = d;
      break;
    }
  }
  if (status === "running" && day === LAST_DAY) {
    status = "expired";
    endDay = LAST_DAY;
  }
  return { day, cash, positions, realized, fees, fills, equityCurve, equity, peak, maxDrawdown, status, endDay, errors };
}

/** Pre-trade check used by the order ticket (estimates with the last visible close). */
export function precheck(
  sim: SimResult,
  pending: OrderInput[],
  o: OrderInput,
): string | null {
  const shape = orderShapeError(o);
  if (shape) return shape;
  if (sim.status !== "running") return "replay finished";
  const pos = sim.positions[o.symbol];
  const samePending = pending.filter((p) => p.symbol === o.symbol);
  if (o.action === "close") {
    if (!pos) return "no open position in " + o.symbol;
    if (samePending.some((p) => p.action === "close")) return "close already pending";
    return null;
  }
  if (samePending.some((p) => p.action === "close")) return "close pending for this symbol — wait for it to fill";
  if (pos && pos.side !== o.side) return `you hold a ${pos.side} ${o.symbol} position — close it first`;
  if (samePending.some((p) => p.action === "open" && p.side !== o.side)) return "opposite order already pending";
  const committed = (pos?.entryNotional ?? 0) + samePending.reduce((a, p) => a + (p.action === "open" ? p.notional ?? 0 : 0), 0);
  if (committed + (o.notional ?? 0) > MAX_PER_ASSET + EPS)
    return `cap: $${MAX_PER_ASSET.toLocaleString()} per asset ($${Math.max(0, MAX_PER_ASSET - committed).toFixed(0)} left)`;
  const closeOf = (s: Sym) => BARS[s][sim.day].close;
  const closing = new Set(pending.filter((p) => p.action === "close").map((p) => p.symbol));
  let gross = 0;
  for (const s of SYMBOLS) if (sim.positions[s] && !closing.has(s)) gross += sim.positions[s]!.shares * closeOf(s);
  const pend = pending.reduce((a, p) => a + (p.action === "open" ? (p.notional ?? 0) * (1 + FEE_RATE) : 0), 0);
  if (gross + pend + (o.notional ?? 0) * (1 + FEE_RATE) > sim.equity + EPS)
    return "no leverage: gross exposure would exceed equity";
  return null;
}
