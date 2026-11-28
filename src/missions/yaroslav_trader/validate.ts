import type { MissionValidator, ValidationResult } from "@/lib/game-engine/types";
import { DATES, GOAL_EQUITY, LAST_DAY, MAX_PER_ASSET, START_DAY } from "./data";
import { simulate, type OrderInput } from "./engine";
import { evaluateRisk } from "./riskdesk";

/** Minimum sessions an abandoned run must have played to count as a genuine failed attempt. */
export const MIN_SESSIONS_FOR_FAILED_RUN = 5;
export const ATTEMPTS_FOR_RISK_DESK = 3;

export interface TradeEvidence {
  mode: "trade";
  orders: OrderInput[];
  claimDay: number;
}
export interface FailedRun {
  orders: OrderInput[];
  endDay: number;
}
export interface RiskEvidence {
  mode: "riskdesk";
  book: unknown;
  unlock: { by: "organizer" } | { by: "attempts"; failedRuns: FailedRun[] };
}

const fail = (reason: string): ValidationResult => ({ ok: false, reason });

export function checkTrade(orders: unknown, claimDay: unknown): ValidationResult {
  if (!Array.isArray(orders)) return fail("orders must be an array");
  if (!Number.isInteger(claimDay) || (claimDay as number) <= START_DAY || (claimDay as number) > LAST_DAY) return fail("invalid claimDay");
  const cd = claimDay as number;
  const sim = simulate(orders as OrderInput[], cd);
  if (sim.errors.length) return fail(`malformed order log — ${sim.errors[0]}`);
  if ((orders as OrderInput[]).some((o) => o.placedDay >= cd)) return fail("order log contains orders placed after the claimed session");
  // independent re-check of every fill against the caps
  const entry: Record<string, number> = {};
  for (const f of sim.fills) {
    if (f.status !== "filled") continue;
    if (f.order.action === "open") {
      entry[f.order.symbol] = (entry[f.order.symbol] ?? 0) + (f.notional ?? 0);
      if (entry[f.order.symbol] > MAX_PER_ASSET + 1e-6) return fail(`per-asset cap violated in ${f.order.symbol}`);
    } else entry[f.order.symbol] = 0;
  }
  if (sim.status === "bust") return fail(`equity fell below the floor on ${DATES[sim.endDay!]}`);
  if (sim.status !== "won" || sim.endDay !== cd)
    return fail(`replayed equity on ${DATES[cd]} is $${sim.equity.toFixed(2)}, goal is $${GOAL_EQUITY.toLocaleString()}`);
  return { ok: true };
}

export function checkFailedRun(r: unknown): string | null {
  if (!r || typeof r !== "object") return "failed run is not an object";
  const { orders, endDay } = r as FailedRun;
  if (!Array.isArray(orders) || !Number.isInteger(endDay) || endDay < START_DAY || endDay > LAST_DAY) return "failed run malformed";
  const sim = simulate(orders, endDay);
  if (sim.errors.length) return "failed run has a malformed order log";
  if (sim.status === "won") return "that run actually reached the goal";
  if (sim.status === "running" && endDay - START_DAY < MIN_SESSIONS_FOR_FAILED_RUN)
    return `abandoned runs must play at least ${MIN_SESSIONS_FOR_FAILED_RUN} sessions`;
  return null;
}

export function checkRisk(e: RiskEvidence): ValidationResult {
  const u = e.unlock as Record<string, unknown> | undefined;
  if (!u || (u.by !== "organizer" && u.by !== "attempts")) return fail("Risk Desk is locked");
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
  if (e.mode === "trade") return checkTrade(e.orders, e.claimDay);
  if (e.mode === "riskdesk") return checkRisk(e as unknown as RiskEvidence);
  return fail("unknown evidence mode");
};
