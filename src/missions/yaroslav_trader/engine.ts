/**
 * Pure, deterministic replay engine with leverage, brackets and limit orders.
 * Shared by the UI and validate.ts. Uses ONLY the real daily OHLC bars.
 *
 * Replay semantics
 *  - The replay "day" is the index of the last session whose CLOSE is visible.
 *  - Anything entered while viewing day t acts from session t+1 on (no look-ahead).
 *
 * Margin model (isolated margin, like a CFD / futures broker)
 *  - An entry of `notional` dollars at leverage L reserves margin = notional / L.
 *  - Per-asset cap: total margin of one position <= MAX_PER_ASSET ($4,000 = 40% of the start).
 *  - Buying power: used margin + new margin + fee must be <= equity (marked at that open).
 *  - Maintenance margin = MAINT_RATIO × margin. The position is LIQUIDATED when its unrealized
 *    loss reaches margin − maintenance, i.e. at liqPrice = avg ∓ (1 − MAINT_RATIO) × margin / shares.
 *  - Financing: FIN_RATE_DAILY × (entry notional − margin), charged at every close the position is held.
 *  - Fee: FEE_RATE of the notional of every fill (entries, exits, stops, liquidations).
 *  - Equity = cash + Σ unrealized P&L. Goal / floor are evaluated at closes.
 *
 * Session order for session d (everything uses BARS[s][d]):
 *  1. cancels / bracket changes entered on d−1 take effect.
 *  2. OPEN gap check for positions held overnight: if the open is already past the
 *     stop-loss or the liquidation price, the exit fills AT THE OPEN (worse than the level —
 *     a gap jumps over it). A take-profit gapped through fills at the (better) open.
 *  3. CLOSE orders entered on d−1 fill at the open.
 *  4. Market entries entered on d−1 fill at the open; working limit orders fill at the open
 *     if the open is at or better than the limit.
 *  5. Intraday (real high/low): for every position the adverse level (stop or liquidation,
 *     whichever is closer) is checked FIRST, then the take-profit. If both are inside the
 *     day's range we assume the stop came first (conservative; daily bars can't tell).
 *     Then working limits whose price is inside the range fill AT the limit. A position opened
 *     by an intraday limit fill can be stopped/liquidated that same day but cannot take profit
 *     that day (the high/low may have happened before the fill).
 *  6. Close: financing is charged, equity marked to the close, goal / floor checked.
 */
import {
  BARS,
  DATES,
  FEE_RATE,
  FIN_RATE_DAILY,
  FLOOR_EQUITY,
  GOAL_EQUITY,
  LAST_DAY,
  LEVERAGES,
  MAINT_RATIO,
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
  /** replay day on which the order was entered; it acts from session placedDay + 1 */
  placedDay: number;
  symbol: Sym;
  /**
   * open   = new entry (market or limit), optional bracket in % from the fill price
   * close  = close the whole position at the next open
   * cancel = cancel the working limit order orders[ref]
   * bracket= set / clear the stop-loss & take-profit prices of the open position
   */
  action: "open" | "close" | "cancel" | "bracket";
  side?: Side;
  /** dollars of exposure (position size), for "open" orders. margin = notional / leverage */
  notional?: number;
  /** 1 | 2 | 3 | 5 (default 1) */
  leverage?: number;
  /** "market" (default) or "limit" (good till cancelled) */
  type?: "market" | "limit";
  limitPrice?: number;
  /** bracket attached to an entry, in % from the fill price (e.g. 5 = 5%) */
  slPct?: number;
  tpPct?: number;
  /** for "cancel": index of the limit order in the order log */
  ref?: number;
  /** for "bracket": absolute prices, null = remove */
  sl?: number | null;
  tp?: number | null;
}

export interface Position {
  symbol: Sym;
  side: Side;
  shares: number;
  entryNotional: number;
  avgPrice: number;
  entryFees: number;
  margin: number;
  financing: number;
  sl?: number;
  tp?: number;
  /** session on which the position (first) opened */
  openedDay: number;
}

export type FillKind = "entry" | "limit" | "close" | "stop" | "takeprofit" | "liquidation" | "bracket" | "cancel";

export interface Fill {
  day: number;
  date: string;
  order: OrderInput;
  /** index of the order in the log (undefined for automatic exits) */
  idx?: number;
  kind: FillKind;
  status: "filled" | "rejected";
  /** an automatic exit that filled at the open because the price gapped past the level */
  gap?: boolean;
  price?: number;
  shares?: number;
  notional?: number;
  fee?: number;
  realized?: number;
  reason?: string;
}

export type RunStatus = "running" | "won" | "bust" | "expired";

export interface WorkingOrder {
  idx: number;
  order: OrderInput;
}

export interface SimResult {
  day: number;
  cash: number;
  positions: Partial<Record<Sym, Position>>;
  realized: number;
  fees: number;
  financing: number;
  fills: Fill[];
  /** limit orders still working after the close of `day` (cancels entered on `day` already applied) */
  working: WorkingOrder[];
  equityCurve: { day: number; equity: number }[];
  equity: number;
  usedMargin: number;
  peak: number;
  maxDrawdown: number;
  liquidations: number;
  status: RunStatus;
  endDay?: number;
  /** structural errors in the order list (malformed evidence) */
  errors: string[];
}

const EPS = 1e-6;
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export const levOf = (o: OrderInput) => o.leverage ?? 1;
export const marginOf = (o: OrderInput) => (o.notional ?? 0) / levOf(o);

export function orderShapeError(o: unknown, idx = -1, all: unknown[] = []): string | null {
  if (!o || typeof o !== "object") return "order is not an object";
  const r = o as Record<string, unknown>;
  if (!Number.isInteger(r.placedDay)) return "placedDay must be an integer";
  const d = r.placedDay as number;
  if (d < START_DAY || d >= LAST_DAY) return `placedDay ${d} outside replay window`;
  if (!isSym(r.symbol)) return `unknown symbol ${String(r.symbol)}`;
  if (r.action === "close") return null;
  if (r.action === "cancel") {
    const ref = r.ref;
    if (!Number.isInteger(ref) || (ref as number) < 0 || (idx >= 0 && (ref as number) >= idx)) return "cancel must reference an earlier order";
    const t = all[ref as number] as Record<string, unknown> | undefined;
    if (idx >= 0 && (!t || t.type !== "limit" || t.symbol !== r.symbol || (t.placedDay as number) > d)) return "cancel must reference an earlier limit order";
    return null;
  }
  if (r.action === "bracket") {
    for (const k of ["sl", "tp"] as const) if (r[k] !== undefined && r[k] !== null && !(isNum(r[k]) && (r[k] as number) > 0)) return `${k} must be a positive price or null`;
    return null;
  }
  if (r.action !== "open") return "action must be open|close|cancel|bracket";
  if (r.side !== "long" && r.side !== "short") return "side must be long|short";
  const n = r.notional;
  if (!isNum(n)) return "notional must be a number";
  const L = r.leverage === undefined ? 1 : r.leverage;
  if (!(LEVERAGES as readonly unknown[]).includes(L)) return `leverage must be one of ${LEVERAGES.join("/")}`;
  if (n < MIN_ORDER - EPS) return `notional below minimum $${MIN_ORDER}`;
  if (n / (L as number) > MAX_PER_ASSET + EPS) return `margin above per-asset cap $${MAX_PER_ASSET}`;
  if (r.type !== undefined && r.type !== "market" && r.type !== "limit") return "type must be market|limit";
  if (r.type === "limit" && !(isNum(r.limitPrice) && r.limitPrice > 0)) return "limit order needs a positive limitPrice";
  for (const k of ["slPct", "tpPct"] as const)
    if (r[k] !== undefined && !(isNum(r[k]) && (r[k] as number) > 0 && (r[k] as number) < 100)) return `${k} must be between 0 and 100`;
  return null;
}

export function unrealizedOf(p: Position, price: number) {
  return p.side === "long" ? p.shares * price - p.entryNotional : p.entryNotional - p.shares * price;
}

/** Equity = cash + Σ unrealized P&L (margin is reserved, not spent). */
export function markEquity(cash: number, positions: Partial<Record<Sym, Position>>, priceOf: (s: Sym) => number) {
  let eq = cash;
  for (const s of SYMBOLS) {
    const p = positions[s];
    if (p) eq += unrealizedOf(p, priceOf(s));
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

export function usedMarginOf(positions: Partial<Record<Sym, Position>>) {
  let m = 0;
  for (const s of SYMBOLS) m += positions[s]?.margin ?? 0;
  return m;
}

/** Price at which the position's margin falls to maintenance. */
export function liqPrice(p: Position) {
  const buffer = ((1 - MAINT_RATIO) * p.margin) / p.shares;
  return p.side === "long" ? p.avgPrice - buffer : p.avgPrice + buffer;
}

/** Position margin level: (margin + unrealized) / margin. Liquidation at MAINT_RATIO. */
export function marginLevel(p: Position, price: number) {
  return (p.margin + unrealizedOf(p, price)) / p.margin;
}

/** Effective leverage of a position (entry notional / margin). */
export const posLeverage = (p: Position) => p.entryNotional / p.margin;

/** The adverse exit level (stop or liquidation, whichever is hit first). */
function adverseLevel(p: Position): { price: number; kind: "stop" | "liquidation" } {
  const lq = liqPrice(p);
  if (p.sl === undefined) return { price: lq, kind: "liquidation" };
  if (p.side === "long") return p.sl >= lq ? { price: p.sl, kind: "stop" } : { price: lq, kind: "liquidation" };
  return p.sl <= lq ? { price: p.sl, kind: "stop" } : { price: lq, kind: "liquidation" };
}

/**
 * Simulate from the start of the replay through the CLOSE of `untilDay`.
 * Stops early (terminal) when the goal is reached or the floor is breached.
 */
export interface SimOptions {
  /** equity at a close that wins the run (default GOAL_EQUITY; Hard mode = HARD_GOAL_EQUITY) */
  goal?: number;
}

export function simulate(orders: OrderInput[], untilDay: number, opts: SimOptions = {}): SimResult {
  const goal = opts.goal ?? GOAL_EQUITY;
  const errors: string[] = [];
  const validIdx = new Set<number>();
  orders.forEach((o, i) => {
    const e = orderShapeError(o, i, orders);
    if (e) errors.push(`order #${i + 1}: ${e}`);
    else validIdx.add(i);
  });
  const end = Math.max(START_DAY, Math.min(untilDay, LAST_DAY));

  let cash = START_EQUITY;
  const positions: Partial<Record<Sym, Position>> = {};
  let realized = 0;
  let fees = 0;
  let financing = 0;
  let liquidations = 0;
  const fills: Fill[] = [];
  const equityCurve = [{ day: START_DAY, equity: START_EQUITY }];
  let peak = START_EQUITY;
  let maxDrawdown = 0;
  let status: RunStatus = "running";
  let endDay: number | undefined;
  let day = START_DAY;
  let equity = START_EQUITY;
  /** live limit orders (index → order) */
  const working = new Map<number, OrderInput>();

  const exit = (d: number, s: Sym, price: number, kind: FillKind, order: OrderInput, idx?: number, gap?: boolean) => {
    const pos = positions[s]!;
    const notional = pos.shares * price;
    const fee = notional * FEE_RATE;
    const gross = unrealizedOf(pos, price);
    cash += gross - fee;
    const r = gross - fee - pos.entryFees - pos.financing;
    realized += r;
    fees += fee;
    if (kind === "liquidation") liquidations++;
    delete positions[s];
    fills.push({ day: d, date: DATES[d], order, idx, kind, status: "filled", gap, price, shares: pos.shares, notional, fee, realized: r });
  };
  const autoOrder = (d: number, s: Sym): OrderInput => ({ placedDay: d - 1, symbol: s, action: "close" });

  const enter = (d: number, o: OrderInput, idx: number, price: number, kind: "entry" | "limit", eqRef: number): boolean => {
    const base = { day: d, date: DATES[d], order: o, idx, kind };
    const side = o.side as Side;
    const n = o.notional as number;
    const m = n / levOf(o);
    const pos = positions[o.symbol];
    if (pos && pos.side !== side) {
      fills.push({ ...base, status: "rejected", reason: `opposite ${pos.side} position open — close it first` });
      return false;
    }
    if ((pos?.margin ?? 0) + m > MAX_PER_ASSET + EPS) {
      fills.push({ ...base, status: "rejected", reason: `per-asset margin cap $${MAX_PER_ASSET} exceeded` });
      return false;
    }
    const fee = n * FEE_RATE;
    if (usedMarginOf(positions) + m + fee > eqRef + EPS) {
      fills.push({ ...base, status: "rejected", reason: "insufficient buying power (margin would exceed equity)" });
      return false;
    }
    const shares = n / price;
    cash -= fee;
    fees += fee;
    const sl = o.slPct !== undefined ? price * (side === "long" ? 1 - o.slPct / 100 : 1 + o.slPct / 100) : undefined;
    const tp = o.tpPct !== undefined ? price * (side === "long" ? 1 + o.tpPct / 100 : 1 - o.tpPct / 100) : undefined;
    if (pos) {
      pos.shares += shares;
      pos.entryNotional += n;
      pos.entryFees += fee;
      pos.margin += m;
      pos.avgPrice = pos.entryNotional / pos.shares;
      if (sl !== undefined) pos.sl = sl;
      if (tp !== undefined) pos.tp = tp;
    } else {
      positions[o.symbol] = { symbol: o.symbol, side, shares, entryNotional: n, avgPrice: price, entryFees: fee, margin: m, financing: 0, sl, tp, openedDay: d };
    }
    fills.push({ ...base, status: "filled", price, shares, notional: n, fee });
    return true;
  };

  /** intraday adverse / take-profit check against the real high/low */
  const intraday = (d: number, s: Sym, allowTp: boolean) => {
    const p = positions[s];
    if (!p) return;
    const b = BARS[s][d];
    const adv = adverseLevel(p);
    const hitAdv = p.side === "long" ? b.low <= adv.price : b.high >= adv.price;
    if (hitAdv) return exit(d, s, adv.price, adv.kind, autoOrder(d, s));
    if (allowTp && p.tp !== undefined && (p.side === "long" ? b.high >= p.tp : b.low <= p.tp)) exit(d, s, p.tp, "takeprofit", autoOrder(d, s));
  };

  for (let d = START_DAY + 1; d <= end; d++) {
    day = d;
    const bar = (s: Sym) => BARS[s][d];
    const todays: number[] = [];
    for (let i = 0; i < orders.length; i++) if (validIdx.has(i) && orders[i].placedDay === d - 1) todays.push(i);

    // 1. new limit orders start working; cancels and bracket edits
    for (const i of todays) if (orders[i].action === "open" && orders[i].type === "limit") working.set(i, orders[i]);
    for (const i of todays) {
      const o = orders[i];
      if (o.action === "cancel") {
        const ok = working.delete(o.ref!);
        fills.push({ day: d, date: DATES[d], order: o, idx: i, kind: "cancel", status: ok ? "filled" : "rejected", reason: ok ? undefined : "limit order no longer working" });
      } else if (o.action === "bracket") {
        const p = positions[o.symbol];
        if (!p) {
          fills.push({ day: d, date: DATES[d], order: o, idx: i, kind: "bracket", status: "rejected", reason: "no open position" });
          continue;
        }
        if (o.sl !== undefined) p.sl = o.sl ?? undefined;
        if (o.tp !== undefined) p.tp = o.tp ?? undefined;
        fills.push({ day: d, date: DATES[d], order: o, idx: i, kind: "bracket", status: "filled" });
      }
    }

    // 2. gaps at the open for positions held overnight
    for (const s of SYMBOLS) {
      const p = positions[s];
      if (!p) continue;
      const o = bar(s).open;
      const adv = adverseLevel(p);
      if (p.side === "long" ? o <= adv.price : o >= adv.price) exit(d, s, o, adv.kind, autoOrder(d, s), undefined, true);
      else if (p.tp !== undefined && (p.side === "long" ? o >= p.tp : o <= p.tp)) exit(d, s, o, "takeprofit", autoOrder(d, s), undefined, true);
    }

    // 3. close orders
    for (const i of todays) {
      const o = orders[i];
      if (o.action !== "close") continue;
      if (!positions[o.symbol]) {
        fills.push({ day: d, date: DATES[d], order: o, idx: i, kind: "close", status: "rejected", reason: "no open position" });
        continue;
      }
      exit(d, o.symbol, bar(o.symbol).open, "close", o, i);
    }

    // 4. entries at the open (market orders of d−1, limits whose open is at/better than the limit)
    const eqOpen = () => markEquity(cash, positions, (s) => bar(s).open);
    const entryIdx = [...todays.filter((i) => orders[i].action === "open" && orders[i].type !== "limit"), ...working.keys()].sort((a, b) => a - b);
    for (const i of entryIdx) {
      const o = orders[i];
      const open = bar(o.symbol).open;
      if (o.type === "limit") {
        const better = o.side === "long" ? open <= o.limitPrice! : open >= o.limitPrice!;
        if (!better) continue;
        working.delete(i);
        enter(d, o, i, open, "limit", eqOpen());
      } else enter(d, o, i, open, "entry", eqOpen());
    }

    // 5. intraday: brackets / liquidation, then limit touches
    for (const s of SYMBOLS) intraday(d, s, true);
    const fresh: Sym[] = [];
    for (const i of [...working.keys()].sort((a, b) => a - b)) {
      const o = orders[i];
      const b = bar(o.symbol);
      const touched = o.side === "long" ? b.low <= o.limitPrice! : b.high >= o.limitPrice!;
      if (!touched) continue;
      working.delete(i);
      const had = !!positions[o.symbol];
      if (enter(d, o, i, o.limitPrice!, "limit", eqOpen()) && !had) fresh.push(o.symbol);
    }
    for (const s of fresh) intraday(d, s, false);

    // 6. financing, mark to the close
    for (const s of SYMBOLS) {
      const p = positions[s];
      if (!p) continue;
      const f = (p.entryNotional - p.margin) * FIN_RATE_DAILY;
      p.financing += f;
      financing += f;
      cash -= f;
    }
    equity = markEquity(cash, positions, (s) => bar(s).close);
    equityCurve.push({ day: d, equity });
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, (peak - equity) / peak);
    if (equity < FLOOR_EQUITY) {
      status = "bust";
      endDay = d;
      break;
    }
    if (equity >= goal) {
      status = "won";
      endDay = d;
      break;
    }
  }
  if (status === "running" && day === LAST_DAY) {
    status = "expired";
    endDay = LAST_DAY;
  }
  // cancels entered on the last visible day already hide the order in the UI
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (validIdx.has(i) && o.placedDay === day && o.action === "cancel") working.delete(o.ref!);
    if (validIdx.has(i) && o.placedDay === day && o.action === "open" && o.type === "limit") working.set(i, o);
  }
  const workingList = [...working.entries()].sort((a, b) => a[0] - b[0]).map(([idx, order]) => ({ idx, order }));
  return {
    day, cash, positions, realized, fees, financing, fills, working: workingList, equityCurve, equity,
    usedMargin: usedMarginOf(positions), peak, maxDrawdown, liquidations, status, endDay, errors,
  };
}

/** Pre-trade check used by the order ticket (estimates with the last visible close). */
export function precheck(sim: SimResult, orders: OrderInput[], o: OrderInput): string | null {
  const shape = orderShapeError(o, orders.length, [...orders, o]);
  if (shape) return shape;
  if (sim.status !== "running") return "replay finished";
  const today = sim.day;
  const pending = orders.filter((p) => p.placedDay === today);
  const pos = sim.positions[o.symbol];
  const samePending = pending.filter((p) => p.symbol === o.symbol);
  const closeOf = (s: Sym) => BARS[s][today].close;
  if (o.action === "close") {
    if (!pos) return "no open position in " + o.symbol;
    if (samePending.some((p) => p.action === "close")) return "close already pending";
    return null;
  }
  if (o.action === "cancel") return null;
  if (o.action === "bracket") {
    if (!pos) return "no open position in " + o.symbol;
    const c = closeOf(o.symbol);
    const long = pos.side === "long";
    if (isNum(o.sl) && (long ? o.sl >= c : o.sl <= c)) return `stop must be ${long ? "below" : "above"} the last price ${c.toFixed(2)}`;
    if (isNum(o.tp) && (long ? o.tp <= c : o.tp >= c)) return `take-profit must be ${long ? "above" : "below"} the last price ${c.toFixed(2)}`;
    return null;
  }
  if (samePending.some((p) => p.action === "close")) return "close pending for this symbol — wait for it to fill";
  if (pos && pos.side !== o.side) return `you hold a ${pos.side} ${o.symbol} position — close it first`;
  const workingSame = sim.working.filter((w) => w.order.symbol === o.symbol && !pending.some((p) => p.action === "cancel" && p.ref === w.idx));
  const queuedOpens = [...samePending.filter((p) => p.action === "open" && p.type !== "limit"), ...workingSame.map((w) => w.order)];
  if (queuedOpens.some((p) => p.side !== o.side)) return "opposite order already working";
  const committed = (pos?.margin ?? 0) + queuedOpens.reduce((a, p) => a + marginOf(p), 0);
  if (committed + marginOf(o) > MAX_PER_ASSET + EPS)
    return `cap: $${MAX_PER_ASSET.toLocaleString()} margin per asset ($${Math.max(0, MAX_PER_ASSET - committed).toFixed(0)} left)`;
  if (o.type === "limit") {
    const c = closeOf(o.symbol);
    if (o.side === "long" ? o.limitPrice! >= c : o.limitPrice! <= c)
      return `a ${o.side === "long" ? "buy" : "sell"} limit must be ${o.side === "long" ? "below" : "above"} the last price ${c.toFixed(2)} — use a market order`;
  }
  if (marginOf(o) + (o.notional ?? 0) * FEE_RATE > availableMargin(sim, orders) + EPS) return "insufficient buying power: margin would exceed equity";
  return null;
}

/**
 * Margin you can still commit (the engine's buying-power rule): equity − margin of open positions (not being closed)
 * − margin + fee of queued market entries and working limits. Shown in the account panel as "Avail. margin".
 */
export function availableMargin(sim: SimResult, orders: OrderInput[]): number {
  const pending = orders.filter((p) => p.placedDay === sim.day);
  const closing = new Set(pending.filter((p) => p.action === "close").map((p) => p.symbol));
  let used = 0;
  for (const s of SYMBOLS) if (sim.positions[s] && !closing.has(s)) used += sim.positions[s]!.margin;
  const cancelled = new Set(pending.filter((p) => p.action === "cancel").map((p) => p.ref));
  const allWorking = [...pending.filter((p) => p.action === "open" && p.type !== "limit"), ...sim.working.filter((w) => !cancelled.has(w.idx)).map((w) => w.order)];
  const pend = allWorking.reduce((a, p) => a + marginOf(p) + (p.notional ?? 0) * FEE_RATE, 0);
  return sim.equity - used - pend;
}
