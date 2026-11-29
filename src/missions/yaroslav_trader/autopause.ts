/**
 * When should the live replay stop by itself? (pure)
 * Big news days, liquidations, goal hit, bust, end of data, and once per run as a
 * risk alert (equity near the floor, or a position close to its liquidation price = margin call).
 */
import { BARS, DATES, EVENTS, FLOOR_EQUITY, GOAL_EQUITY, SYMBOLS } from "./data";
import { marginLevel, type SimResult } from "./engine";

/** Warn (and pause) the first time equity closes below this. */
export const FLOOR_WARNING = FLOOR_EQUITY + 750;
/** Margin call: a position's margin level (margin + P&L) / margin closes below this. Liquidation is at 50%. */
export const MARGIN_CALL_LEVEL = 0.7;

export type BreakingKind = "news" | "floor" | "liq" | "won" | "bust" | "expired";
export interface Breaking {
  kind: BreakingKind;
  date: string;
  text: string;
  /** this pause also carries the (once per run) risk alert */
  floor?: boolean;
}

export function pauseReason(sim: SimResult, floorWarned: boolean, goal: number = GOAL_EQUITY): Breaking | null {
  const date = DATES[sim.day];
  const liq = sim.fills.filter((f) => f.day === sim.day && f.kind === "liquidation");
  const liqText = liq.length
    ? `LIQUIDATED: ${liq.map((f) => `${f.order.symbol} @ ${f.price!.toFixed(2)}${f.gap ? " (gapped through at the open)" : ""}`).join(", ")}. `
    : "";
  if (sim.status === "won") return { kind: "won", date, text: `Goal hit — equity closed at or above $${goal.toLocaleString()}.` };
  if (sim.status === "bust") return { kind: "bust", date, text: `${liqText}Equity closed under the $${FLOOR_EQUITY.toLocaleString()} floor. Desk shut down.` };
  if (sim.status === "expired") return { kind: "expired", date, text: "End of the tape — the replay is over." };
  let alert = "";
  if (!floorWarned) {
    const call = SYMBOLS.find((s) => sim.positions[s] && marginLevel(sim.positions[s]!, BARS[s][sim.day].close) < MARGIN_CALL_LEVEL);
    if (call) alert = `MARGIN CALL: ${call} margin level ${(marginLevel(sim.positions[call]!, BARS[call][sim.day].close) * 100).toFixed(0)}% (liquidation at 50%).`;
    else if (sim.equity < FLOOR_WARNING) alert = `Risk alert: equity is only $${Math.round(sim.equity - FLOOR_EQUITY)} above the floor.`;
  }
  const ev = EVENTS.find((e) => e.date === date && !e.quiet);
  const text = [liqText.trim(), ev?.text, alert].filter(Boolean).join(" ");
  if (!text) return null;
  const kind: BreakingKind = liq.length ? "liq" : ev ? "news" : "floor";
  return alert ? { kind, date, text, floor: true } : { kind, date, text };
}
