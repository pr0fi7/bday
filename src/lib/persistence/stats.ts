/**
 * Per-mission play statistics (local only, persisted inside `wmm:game`). Pure helpers so they can be unit-tested;
 * the zustand store in ./store.ts wires them to actions.
 */
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";

export interface MissionStats {
  /** First BEGIN (kept across restarts / reloads). */
  startedAt?: number;
  /** First successful submit. */
  completedAt?: number;
  /** completedAt - startedAt */
  elapsedMs?: number;
  hintsUsed: number;
  attempts: number;
  failures: number;
  /** Player opened Guided Finish. */
  guided?: boolean;
  /** Times the shell's Restart / Replay was used. */
  restarts?: number;
}

export type StatsMap = Partial<Record<FriendId, MissionStats>>;

const EMPTY: MissionStats = { hintsUsed: 0, attempts: 0, failures: 0 };

export function statOf(stats: StatsMap, id: FriendId): MissionStats {
  return stats[id] ?? EMPTY;
}

function patch(stats: StatsMap, id: FriendId, fn: (s: MissionStats) => MissionStats): StatsMap {
  return { ...stats, [id]: fn({ ...statOf(stats, id) }) };
}

/** Sets startedAt only the first time. Returns the same object when nothing changes. */
export function statsStart(stats: StatsMap, id: FriendId, now: number): StatsMap {
  if (stats[id]?.startedAt != null) return stats;
  return patch(stats, id, (s) => ({ ...s, startedAt: now }));
}

/** Every submit is an attempt; rejected ones are failures; the first success records completion time. */
export function statsSubmit(stats: StatsMap, id: FriendId, ok: boolean, now: number): StatsMap {
  return patch(stats, id, (s) => {
    const next: MissionStats = { ...s, attempts: s.attempts + 1, failures: s.failures + (ok ? 0 : 1) };
    if (ok && next.completedAt == null) {
      const startedAt = next.startedAt ?? now;
      next.startedAt = startedAt;
      next.completedAt = now;
      next.elapsedMs = Math.max(0, now - startedAt);
    }
    return next;
  });
}

export function statsHints(stats: StatsMap, id: FriendId, hintsUsed: number): StatsMap {
  if (statOf(stats, id).hintsUsed === hintsUsed && stats[id]) return stats;
  return patch(stats, id, (s) => ({ ...s, hintsUsed }));
}

export function statsGuided(stats: StatsMap, id: FriendId): StatsMap {
  if (stats[id]?.guided) return stats;
  return patch(stats, id, (s) => ({ ...s, guided: true }));
}

export function statsRestart(stats: StatsMap, id: FriendId): StatsMap {
  return patch(stats, id, (s) => ({ ...s, restarts: (s.restarts ?? 0) + 1 }));
}

export interface StatsRow extends MissionStats {
  id: FriendId;
}

/** One row per mission (in FRIEND_IDS order) — for the read-only /admin table. Pure; memoise in components. */
export function statsRows(stats: StatsMap): StatsRow[] {
  return FRIEND_IDS.map((id) => ({ id, ...statOf(stats, id) }));
}

/** "m:ss" for elapsed ms (or "—"). */
export function formatElapsed(ms?: number): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
