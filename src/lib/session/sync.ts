"use client";
/**
 * Client side of the shared session. One engine, used by <SessionSync/> (polling) and by organizer controls.
 *
 *  fetch → apply (resets, per-mission revocations, finale resets, host commands, merge completions)
 *        → reconcile (push any local completion / finale progress the server is missing).
 *
 * Reconciling on every poll (not only on change) is what makes offline → rejoin, server restarts,
 * dropped requests and duplicate submits safe: the server merges per friend and ignores duplicates.
 */
import { FRIEND_IDS, type FriendId, type MissionCompletion } from "@/lib/game-engine/types";
import { useGame } from "@/lib/persistence/store";
import { clearMissionState } from "@/lib/persistence/missionState";
import { setPlacedFragments } from "@/lib/persistence/placement";
import { fetchSession, pushSession, useSync, type SessionResponse } from "./client";
import type { HostCommand, HostCommandType, SessionPatch, SessionState } from "./server";

interface Seen {
  resetAt: number;
  epochs: Partial<Record<FriendId, number>>;
  finaleEpoch: number;
}
const seenKey = (code: string) => `wmm:sync:${code}`;
function loadSeen(code: string): Seen | null {
  try {
    const v = JSON.parse(localStorage.getItem(seenKey(code)) || "null");
    return v && typeof v.resetAt === "number" ? v : null;
  } catch {
    return null;
  }
}
function saveSeen(code: string, s: Seen) {
  try {
    localStorage.setItem(seenKey(code), JSON.stringify(s));
  } catch {}
}
const epochsOf = (st: SessionState) =>
  Object.fromEntries(FRIEND_IDS.map((id) => [id, st.revoked?.[id]?.epoch ?? 0])) as Partial<Record<FriendId, number>>;

/* ---------- host command bus (per tab: a refreshed host never replays old commands) ---------- */
type CmdListener = (c: HostCommand) => void;
const listeners = new Set<CmdListener>();
let cmdCursor: { code: string; id: number } | null = null;
export function onHostCommand(fn: CmdListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function emit(c: HostCommand) {
  listeners.forEach((l) => {
    try {
      l(c);
    } catch {}
  });
}

function onMissionPage(id?: FriendId) {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname;
  return id ? p === `/mission/${id}` : p.startsWith("/mission/");
}

/** Applies a server state to this device. Returns the up-to-date "seen" record. */
export function applyRemote(code: string, res: SessionResponse): Seen {
  const st = res.state;
  const game = useGame.getState();
  let seen = loadSeen(code);
  let reload = false;
  if (!seen) {
    // first contact with this session on this device: adopt, never destroy local progress
    seen = { resetAt: st.resetAt, epochs: epochsOf(st), finaleEpoch: st.finaleEpoch ?? 0 };
  } else {
    if (st.resetAt > seen.resetAt) {
      game.resetAll();
      setPlacedFragments([]);
      reload = onMissionPage();
    }
    seen.resetAt = st.resetAt; // also follows a server restart (resetAt back to 0)
    for (const id of FRIEND_IDS) {
      const r = st.revoked?.[id];
      const ep = r?.epoch ?? 0;
      if (r && ep > (seen.epochs[id] ?? 0)) {
        if (useGame.getState().completed[id]) useGame.getState().uncomplete(id);
        if (r.clear) {
          clearMissionState(id);
          if (onMissionPage(id)) reload = true;
        }
      }
      seen.epochs[id] = ep;
    }
    const fe = st.finaleEpoch ?? 0;
    if (fe > seen.finaleEpoch) {
      useGame.getState().setDecodedSolved(false);
      useGame.getState().setVaultOpen(false);
    }
    seen.finaleEpoch = fe;
  }
  saveSeen(code, seen);
  useGame.getState().mergeRemote(st);

  // host commands
  const seq = st.cmdSeq ?? 0;
  if (!cmdCursor || cmdCursor.code !== code || seq < cmdCursor.id) cmdCursor = { code, id: seq };
  else if (seq > cmdCursor.id) {
    const now = Date.now();
    for (const c of st.commands ?? []) if (c.id > cmdCursor.id && now - c.at < 120_000) emit(c);
    cmdCursor = { code, id: seq };
  }

  useSync.getState().set({ status: "online", backend: res.backend, lastSync: Date.now(), remote: st, presence: res.presence ?? useSync.getState().presence });
  if (reload) setTimeout(() => window.location.reload(), 50);
  return seen;
}

/** What this device knows that the server does not. */
function missingOnServer(st: SessionState): SessionPatch | null {
  const local = useGame.getState();
  const completed: Partial<Record<FriendId, MissionCompletion>> = {};
  let any = false;
  for (const id of FRIEND_IDS) {
    if (local.completed[id] && !st.completed[id]) {
      completed[id] = local.completed[id];
      any = true;
    }
  }
  const decoded = local.decodedSolved && !st.decodedSolved;
  const vault = local.vaultOpen && !st.vaultOpen;
  if (!any && !decoded && !vault) return null;
  return { completed, decodedSolved: local.decodedSolved, vaultOpen: local.vaultOpen };
}

let inflight = false;
let again = false;
/** One sync round. Safe to call often (coalesces). */
export async function syncNow(): Promise<void> {
  const code = useGame.getState().sessionCode;
  if (!code) return;
  if (inflight) {
    again = true;
    return;
  }
  inflight = true;
  try {
    const res = await fetchSession(code);
    if (useGame.getState().sessionCode !== code) return;
    const seen = applyRemote(code, res);
    const patch = missingOnServer(res.state);
    if (patch) {
      const r2 = await pushSession(code, { ...patch, epochs: seen.epochs, resetSeen: seen.resetAt, finaleSeen: seen.finaleEpoch });
      if (useGame.getState().sessionCode === code) applyRemote(code, r2);
    }
  } catch {
    useSync.getState().set({ status: "offline" });
  } finally {
    inflight = false;
    if (again) {
      again = false;
      void syncNow();
    }
  }
}

/* ---------- organizer actions (work with or without a shared session) ---------- */
async function organizerPatch(patch: SessionPatch): Promise<boolean> {
  const code = useGame.getState().sessionCode;
  if (!code) return false;
  const res = await pushSession(code, patch);
  applyRemote(code, res);
  return true;
}

export const organizer = {
  async undoCompletion(id: FriendId) {
    const ok = await organizerPatch({ uncomplete: id }).catch(() => false);
    if (!ok) useGame.getState().uncomplete(id);
  },
  async restartMission(id: FriendId) {
    const ok = await organizerPatch({ restartMission: id }).catch(() => false);
    if (!ok) {
      useGame.getState().uncomplete(id);
      clearMissionState(id);
    }
  },
  async restartAll() {
    const ok = await organizerPatch({ reset: true }).catch(() => false);
    if (!ok) {
      useGame.getState().resetAll();
      setPlacedFragments([]);
    }
  },
  async resetFinale() {
    const ok = await organizerPatch({ resetFinale: true }).catch(() => false);
    if (!ok) {
      useGame.getState().setDecodedSolved(false);
      useGame.getState().setVaultOpen(false);
    }
  },
  async forceReveal() {
    const ok = await organizerPatch({ forceReveal: true }).catch(() => false);
    if (!ok) {
      useGame.getState().setDecodedSolved(true);
      useGame.getState().setVaultOpen(true);
      emit({ id: -1, type: "reveal", at: Date.now() });
    }
  },
  start: () => organizerPatch({ start: true }).catch(() => false),
  setJoinOpen: (v: boolean) => organizerPatch({ joinOpen: v }).catch(() => false),
  setAnnouncementsPaused: (v: boolean) => organizerPatch({ announcementsPaused: v }).catch(() => false),
  /** Sends a command to the host TV. Without a session it runs on this device (= the host). */
  async command(type: HostCommandType, arg?: string) {
    const ok = await organizerPatch({ command: { type, arg } }).catch(() => false);
    if (!ok) emit({ id: -1, type, arg, at: Date.now() });
  },
};

export type GamePhase = "lobby" | "playing" | "decrypt" | "vault" | "finale";
export function gamePhase(o: { completedCount: number; startedAt?: number; decodedSolved: boolean; vaultOpen: boolean }): GamePhase {
  if (o.vaultOpen) return "finale";
  if (o.decodedSolved) return "vault";
  if (o.completedCount >= 9) return "decrypt";
  if (o.startedAt || o.completedCount > 0) return "playing";
  return "lobby";
}
