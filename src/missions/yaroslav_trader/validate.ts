import type { MissionValidator, ValidationResult } from "@/lib/game-engine/types";
import { BARS, DATES, LAST_DAY, LEVERAGES, MAX_PER_ASSET, START_DAY, goalFor } from "./data";
import { liqPrice, simulate, type OrderInput } from "./engine";
import { evaluateRisk } from "./riskdesk";

/** Minimum sessions an abandoned run must have played to count as a genuine failed attempt. */
export const MIN_SESSIONS_FOR_FAILED_RUN = 5;
/** The Risk Desk fallback unlocks after this many verified failed runs (or once the player has revealed 2 hints). */
export const ATTEMPTS_FOR_RISK_DESK = 2;
export const HINTS_FOR_RISK_DESK = 2;

export interface TradeEvidence {
  mode: "trade";
  orders: OrderInput[];
  claimDay: number;
  /** optional Hard mode: goal $12,500 instead of $11,000 */
  hard?: boolean;
}
export interface FailedRun {
  orders: OrderInput[];
  endDay: number;
  hard?: boolean;
}
export interface RiskEvidence {
  mode: "riskdesk";
  book: unknown;
  unlock: { by: "organizer" } | { by: "hints" } | { by: "attempts"; failedRuns: FailedRun[] };
}

const fail = (reason: string): ValidationResult => ({ ok: false, reason });

export function checkTrade(orders: unknown, claimDay: unknown, hard = false): ValidationResult {
  const goal = goalFor(hard);
  if (!Array.isArray(orders)) return fail("orders must be an array");
  if (!Number.isInteger(claimDay) || (claimDay as number) <= START_DAY || (claimDay as number) > LAST_DAY) return fail("invalid claimDay");
  const cd = claimDay as number;
  const sim = simulate(orders as OrderInput[], cd, { goal });
  if (sim.errors.length) return fail(`malformed order log — ${sim.errors[0]}`);
  if ((orders as OrderInput[]).some((o) => o.placedDay >= cd)) return fail("order log contains orders placed after the claimed session");
  // independent re-check of every fill against the margin cap and the leverage menu
  const margin: Record<string, number> = {};
  for (const f of sim.fills) {
    if (f.status !== "filled") continue;
    if (f.kind === "entry" || f.kind === "limit") {
      const L = f.order.leverage ?? 1;
      if (!(LEVERAGES as readonly number[]).includes(L)) return fail(`illegal leverage ${L}`);
      margin[f.order.symbol] = (margin[f.order.symbol] ?? 0) + (f.notional ?? 0) / L;
      if (margin[f.order.symbol] > MAX_PER_ASSET + 1e-6) return fail(`per-asset margin cap violated in ${f.order.symbol}`);
    } else if (f.kind !== "bracket" && f.kind !== "cancel") margin[f.order.symbol] = 0;
  }
  // no position may survive a close beyond its liquidation price
  for (const p of Object.values(sim.positions)) {
    if (!p) continue;
    const c = BARS[p.symbol][sim.day].close;
    if (p.side === "long" ? c <= liqPrice(p) : c >= liqPrice(p)) return fail(`${p.symbol} should have been liquidated`);
  }
  if (sim.status === "bust") return fail(`equity fell below the floor on ${DATES[sim.endDay!]}`);
  if (sim.status !== "won" || sim.endDay !== cd)
    return fail(`replayed equity on ${DATES[cd]} is $${sim.equity.toFixed(2)}, goal is $${goal.toLocaleString()}`);
  return { ok: true };
}

export function checkFailedRun(r: unknown): string | null {
  if (!r || typeof r !== "object") return "failed run is not an object";
  const { orders, endDay, hard } = r as FailedRun;
  if (!Array.isArray(orders) || !Number.isInteger(endDay) || endDay < START_DAY || endDay > LAST_DAY) return "failed run malformed";
  const sim = simulate(orders, endDay, { goal: goalFor(hard === true) });
  if (sim.errors.length) return "failed run has a malformed order log";
  if (sim.status === "won") return "that run actually reached the goal";
  if (sim.status === "running" && endDay - START_DAY < MIN_SESSIONS_FOR_FAILED_RUN)
    return `abandoned runs must play at least ${MIN_SESSIONS_FOR_FAILED_RUN} sessions`;
  return null;
}

export function checkRisk(e: RiskEvidence): ValidationResult {
  const u = e.unlock as Record<string, unknown> | undefined;
  if (!u || (u.by !== "organizer" && u.by !== "attempts" && u.by !== "hints")) return fail("Risk Desk is locked");
  if (u.by === "attempts") {
    const runs = u.failedRuns;
    if (!Array.isArray(runs) || runs.length < ATTEMPTS_FOR_RISK_DESK) return fail(`Risk Desk needs ${ATTEMPTS_FOR_RISK_DESK} verified failed attempts`);
    for (const r of runs) {
      const err = checkFailedRun(r);
      if (err) return fail(`unlock evidence rejected: ${err}`);
    }
  }
  const res = evaluateRisk(e.book);
  if (!res.ok) return fail(`Risk Desk: ${res.problems[0]}`);
  return { ok: true };
}

export const validate: MissionValidator = (evidence) => {
  if (!evidence || typeof evidence !== "object") return fail("no evidence");
  const e = evidence as Record<string, unknown>;
  if (e.mode === "trade") return checkTrade(e.orders, e.claimDay, e.hard === true);
  if (e.mode === "riskdesk") return checkRisk(e as unknown as RiskEvidence);
  return fail("unknown evidence mode");
};
