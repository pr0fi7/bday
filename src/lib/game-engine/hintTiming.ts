/**
 * Hint pacing (pure, unit-tested). Hints are ALWAYS manually available; these thresholds only decide
 * when the shell nudges the player (💡 pulse + toast) and when the "Guided finish" button appears.
 * Elapsed time is measured from the persisted `stats[id].startedAt`, so reloads keep the clock.
 */
export const HINT_UNLOCK_MS = [75_000, 150_000, 210_000] as const;
export const GUIDED_AT_MS = 240_000;

/** How many hints have "unlocked" (0..3) after `elapsedMs`. */
export function unlockedHints(elapsedMs: number): number {
  return HINT_UNLOCK_MS.filter((t) => elapsedMs >= t).length;
}

export function guidedAvailable(elapsedMs: number): boolean {
  return elapsedMs >= GUIDED_AT_MS;
}

/** ms until the next pacing event (hint unlock or guided), or null when nothing is left. */
export function nextPacingDelay(elapsedMs: number): number | null {
  const next = [...HINT_UNLOCK_MS, GUIDED_AT_MS].find((t) => t > elapsedMs);
  return next == null ? null : next - Math.max(0, elapsedMs);
}

/**
 * Which hint level should be announced (toast + pulse), or 0 for none.
 * We only nudge for a level the player has not revealed yet and has not already been nudged about.
 */
export function hintToNudge(elapsedMs: number, hintsRevealed: number, alreadyNudged: number): number {
  const unlocked = unlockedHints(elapsedMs);
  if (unlocked <= alreadyNudged || unlocked <= hintsRevealed) return 0;
  return unlocked;
}
