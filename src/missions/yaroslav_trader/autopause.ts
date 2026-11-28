/**
 * When should the live replay stop by itself? (pure)
 * Big news days, goal hit, bust, end of data, and once per run when equity nears the floor.
 */
import { DATES, EVENTS, FLOOR_EQUITY, GOAL_EQUITY } from "./data";
import type { SimResult } from "./engine";

/** Warn (and pause) the first time equity closes below this. */
export const FLOOR_WARNING = FLOOR_EQUITY + 750;

export type BreakingKind = "news" | "floor" | "won" | "bust" | "expired";
export interface Breaking {
  kind: BreakingKind;
  date: string;
  text: string;
  /** this pause also carries the (once per run) near-the-floor warning */
  floor?: boolean;
}

export function pauseReason(sim: SimResult, floorWarned: boolean): Breaking | null {
  const date = DATES[sim.day];
  if (sim.status === "won") return { kind: "won", date, text: `Goal hit — equity closed above $${GOAL_EQUITY.toLocaleString()}.` };
  if (sim.status === "bust") return { kind: "bust", date, text: `Equity closed under the $${FLOOR_EQUITY.toLocaleString()} floor. Desk shut down.` };
  if (sim.status === "expired") return { kind: "expired", date, text: "End of the tape — the replay is over." };
  const warn = !floorWarned && sim.equity < FLOOR_WARNING;
  const alert = `Risk alert: equity is only $${Math.round(sim.equity - FLOOR_EQUITY)} above the floor.`;
  const ev = EVENTS.find((e) => e.date === date);
  if (ev) return warn ? { kind: "news", date, text: `${ev.text} ${alert}`, floor: true } : { kind: "news", date, text: ev.text };
  if (warn) return { kind: "floor", date, text: alert, floor: true };
  return null;
}
