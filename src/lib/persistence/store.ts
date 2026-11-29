"use client";
import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { FRIEND_IDS, type FriendId, type MissionCompletion } from "@/lib/game-engine/types";
import { buildCompletion, verifyProof } from "@/lib/game-engine/proof";
import { statsGuided, statsHints, statsRestart, statsRows, statsStart, statsSubmit, type StatsMap, type StatsRow } from "./stats";

export type { MissionStats, StatsMap, StatsRow } from "./stats";
export { formatElapsed, statsRows } from "./stats";

export interface GameState {
  /** Party/session code if connected to a shared session. */
  sessionCode: string | null;
  completed: Partial<Record<FriendId, MissionCompletion>>;
  hintsUsed: Partial<Record<FriendId, number>>;
  /** Fragments the players have physically placed on the host's grid (finale). */
  decodedSolved: boolean;
  vaultOpen: boolean;
  organizer: boolean;
  /** bumps on remote merges so subscribers re-render */
  rev: number;
  /** Local-only per-mission play statistics (see ./stats.ts). Not synced. */
  stats: StatsMap;

  completeMission: (id: FriendId, forced?: boolean) => MissionCompletion;
  /** Accepts a completion from another device (manual code or sync) after verifying its proof. */
  acceptCompletion: (c: MissionCompletion) => boolean;
  uncomplete: (id: FriendId) => void;
  useHint: (id: FriendId) => void;
  /** Stats: first BEGIN of a mission (no-op if already started). */
  markStarted: (id: FriendId) => void;
  /** Stats: a submit() went through the validator. */
  recordSubmit: (id: FriendId, ok: boolean) => void;
  /** Stats: player opened Guided Finish. */
  markGuided: (id: FriendId) => void;
  /** Stats: shell Restart / Replay. */
  noteRestart: (id: FriendId) => void;
  setDecodedSolved: (v: boolean) => void;
  setVaultOpen: (v: boolean) => void;
  setSessionCode: (c: string | null) => void;
  setOrganizer: (v: boolean) => void;
  resetAll: () => void;
  mergeRemote: (remote: { completed?: GameState["completed"]; decodedSolved?: boolean; vaultOpen?: boolean; resetAt?: number }) => void;
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      sessionCode: null,
      completed: {},
      hintsUsed: {},
      decodedSolved: false,
      vaultOpen: false,
      organizer: false,
      rev: 0,
      stats: {},
      completeMission: (id, forced = false) => {
        const existing = get().completed[id];
        if (existing) return existing;
        const c = buildCompletion(id, forced);
        set((s) => ({ completed: { ...s.completed, [id]: c }, rev: s.rev + 1 }));
        return c;
      },
      acceptCompletion: (c) => {
        if (!FRIEND_IDS.includes(c.missionId) || !verifyProof(c.missionId, c.proof)) return false;
        if (get().completed[c.missionId]) return true;
        const fresh = buildCompletion(c.missionId, c.forced);
        set((s) => ({ completed: { ...s.completed, [c.missionId]: { ...fresh, completedAt: c.completedAt || Date.now() } }, rev: s.rev + 1 }));
        return true;
      },
      uncomplete: (id) =>
        set((s) => {
          const next = { ...s.completed };
          delete next[id];
          return { completed: next, rev: s.rev + 1, decodedSolved: false, vaultOpen: false };
        }),
      useHint: (id) =>
        set((s) => {
          const n = Math.min(3, (s.hintsUsed[id] ?? 0) + 1);
          return { hintsUsed: { ...s.hintsUsed, [id]: n }, stats: statsHints(s.stats, id, n) };
        }),
      markStarted: (id) =>
        set((s) => {
          const stats = statsStart(s.stats, id, Date.now());
          return stats === s.stats ? s : { stats };
        }),
      recordSubmit: (id, ok) => set((s) => ({ stats: statsSubmit(s.stats, id, ok, Date.now()) })),
      markGuided: (id) =>
        set((s) => {
          const stats = statsGuided(s.stats, id);
          return stats === s.stats ? s : { stats };
        }),
      noteRestart: (id) => set((s) => ({ stats: statsRestart(s.stats, id) })),
      setDecodedSolved: (v) => set({ decodedSolved: v }),
      setVaultOpen: (v) => set({ vaultOpen: v }),
      setSessionCode: (c) => set({ sessionCode: c }),
      setOrganizer: (v) => set({ organizer: v }),
      resetAll: () => {
        if (typeof window !== "undefined") {
          Object.keys(localStorage)
            .filter((k) => k.startsWith("wmm:mission:"))
            .forEach((k) => localStorage.removeItem(k));
          localStorage.removeItem("wmm:placed");
        }
        set((s) => ({ completed: {}, hintsUsed: {}, stats: {}, decodedSolved: false, vaultOpen: false, rev: s.rev + 1 }));
      },
      mergeRemote: (remote) =>
        set((s) => {
          const completed = { ...s.completed };
          let changed = false;
          for (const c of Object.values(remote.completed ?? {})) {
            if (c && !completed[c.missionId] && verifyProof(c.missionId, c.proof)) {
              completed[c.missionId] = c;
              changed = true;
            }
          }
          const decodedSolved = s.decodedSolved || !!remote.decodedSolved;
          const vaultOpen = s.vaultOpen || !!remote.vaultOpen;
          if (!changed && decodedSolved === s.decodedSolved && vaultOpen === s.vaultOpen) return s;
          return { completed, decodedSolved, vaultOpen, rev: s.rev + 1 };
        }),
    }),
    {
      name: "wmm:game",
      partialize: (s) => ({
        sessionCode: s.sessionCode,
        completed: s.completed,
        hintsUsed: s.hintsUsed,
        stats: s.stats,
        decodedSolved: s.decodedSolved,
        vaultOpen: s.vaultOpen,
        organizer: s.organizer,
      }),
    },
  ),
);

/** Selector for the raw stats map (stable reference). */
export const selectStats = (s: GameState) => s.stats;

/** Hook for the /admin table: one row per mission, memoised on the stats map. */
export function useMissionStatsRows(): StatsRow[] {
  const stats = useGame(selectStats);
  return useMemo(() => statsRows(stats ?? {}), [stats]);
}
