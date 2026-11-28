/**
 * Shell-style input history for the NORA chat (↑ / ↓ like a terminal). Pure — unit-tested.
 * `index` points into the history list (oldest → newest); null = editing the live draft.
 */
import type { PlayerEvent } from "../engine/nora";

export interface HistNav {
  index: number | null;
  /** the draft the player was typing before they started browsing history */
  stash: string;
}
export const NAV_IDLE: HistNav = { index: null, stash: "" };

/** Sent chat messages only (no key attempts), consecutive duplicates collapsed like bash's ignoredups. */
export function historyOf(transcript: PlayerEvent[]): string[] {
  const out: string[] = [];
  for (const e of transcript) {
    if (e.k !== "msg" || !e.t.trim()) continue;
    if (out[out.length - 1] !== e.t) out.push(e.t);
  }
  return out;
}

/** One ↑/↓ press. Returns the new nav state + the value to put in the box, or null when nothing changes. */
export function navigate(hist: string[], nav: HistNav, draft: string, dir: "up" | "down"): { nav: HistNav; value: string } | null {
  if (dir === "up") {
    if (!hist.length) return null;
    if (nav.index === null) return { nav: { index: hist.length - 1, stash: draft }, value: hist[hist.length - 1] };
    if (nav.index <= 0) return null;
    const i = Math.min(nav.index, hist.length) - 1;
    return { nav: { index: i, stash: nav.stash }, value: hist[i] };
  }
  if (nav.index === null) return null;
  if (nav.index < hist.length - 1) return { nav: { index: nav.index + 1, stash: nav.stash }, value: hist[nav.index + 1] };
  return { nav: NAV_IDLE, value: nav.stash };
}

/** History only kicks in when the caret is on the first (↑) / last (↓) line and nothing is selected. */
export function caretAllows(value: string, selStart: number, selEnd: number, dir: "up" | "down"): boolean {
  if (selStart !== selEnd) return false;
  return dir === "up" ? !value.slice(0, selStart).includes("\n") : !value.slice(selEnd).includes("\n");
}
