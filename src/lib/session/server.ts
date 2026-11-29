/**
 * Shared-session storage. Two backends:
 *  - Supabase (if SUPABASE_URL + SUPABASE_KEY are set): table `wmm_sessions(code text primary key, state jsonb, updated_at timestamptz default now())`
 *  - In-memory (default): works when one Node server hosts the party (e.g. `npm run start` on the host laptop, players on same Wi-Fi).
 *
 * Sync rules (see src/lib/session/sync.ts for the client side):
 *  - The server only ever merges completions whose proof verifies; completions are merged PER FRIEND and never
 *    overwrite another friend's completion. Duplicate submissions are no-ops.
 *  - Organizer "undo/restart mission" bumps `revoked[id].epoch`. A device pushing a completion must send the epoch it
 *    has seen (`epochs[id]`); stale devices (seen < current) are ignored and drop their local copy on their next poll.
 *  - "Restart all" (`reset`) bumps `resetAt`; pushes carrying an older `resetSeen` are ignored.
 *  - Finale progress has its own `finaleEpoch` (reset by the organizer / any undo).
 *  - All patches for one code are serialised (no read-modify-write races inside one server process).
 */
import { FRIEND_IDS, type FriendId, type MissionCompletion } from "@/lib/game-engine/types";
import { buildCompletion, verifyProof } from "@/lib/game-engine/proof";

export type HostCommandType = "meme" | "song" | "skipMedia" | "reveal";
export interface HostCommand {
  id: number;
  type: HostCommandType;
  arg?: string;
  at: number;
}

export interface Revocation {
  epoch: number;
  /** true = also wipe the mission's local progress on every device ("restart mission") */
  clear: boolean;
  at: number;
}

export interface SessionState {
  code: string;
  completed: Partial<Record<FriendId, MissionCompletion>>;
  decodedSolved: boolean;
  vaultOpen: boolean;
  resetAt: number;
  updatedAt: number;
  /** 0 = lobby; otherwise the time the organizer pressed "Start game" (or the first completion arrived). */
  startedAt?: number;
  /** undefined / true = new phones may join */
  joinOpen?: boolean;
  /** true = the TV shows no meme / celebration popups */
  announcementsPaused?: boolean;
  revoked?: Partial<Record<FriendId, Revocation>>;
  finaleEpoch?: number;
  commands?: HostCommand[];
  cmdSeq?: number;
}

/** Ephemeral presence (memory only, not persisted): which phones polled recently and who they said they are. */
export interface Presence {
  device: string;
  me?: FriendId;
  role?: string;
  at: number;
}

const g = globalThis as unknown as {
  __wmmSessions?: Map<string, SessionState>;
  __wmmPresence?: Map<string, Map<string, Presence>>;
  __wmmLocks?: Map<string, Promise<unknown>>;
};
const mem = (g.__wmmSessions ??= new Map());
const presence = (g.__wmmPresence ??= new Map());
const locks = (g.__wmmLocks ??= new Map());

export { normalizeSessionCode } from "./code";
function empty(code: string): SessionState {
  return { code, completed: {}, decodedSolved: false, vaultOpen: false, resetAt: 0, updatedAt: Date.now() };
}

const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const backend = SB_URL && SB_KEY ? "supabase" : "memory";

async function sbGet(code: string): Promise<SessionState | null> {
  const r = await fetch(`${SB_URL}/rest/v1/wmm_sessions?code=eq.${encodeURIComponent(code)}&select=state`, {
    headers: { apikey: SB_KEY!, Authorization: `Bearer ${SB_KEY}` },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  const rows = (await r.json()) as { state: SessionState }[];
  return rows[0]?.state ?? null;
}
async function sbPut(s: SessionState) {
  const r = await fetch(`${SB_URL}/rest/v1/wmm_sessions`, {
    method: "POST",
    headers: {
      apikey: SB_KEY!,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({ code: s.code, state: s, updated_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
}

export async function getSession(code: string): Promise<SessionState> {
  if (backend === "supabase") {
    try {
      return (await sbGet(code)) ?? mem.get(code) ?? empty(code);
    } catch {
      /* fall through to memory */
    }
  }
  return mem.get(code) ?? empty(code);
}

async function save(s: SessionState) {
  s.updatedAt = Date.now();
  mem.set(s.code, s);
  if (backend === "supabase") {
    try {
      await sbPut(s);
    } catch {
      /* memory copy still valid */
    }
  }
}

export function touchPresence(code: string, p: Presence) {
  if (!p.device) return;
  let m = presence.get(code);
  if (!m) presence.set(code, (m = new Map()));
  m.set(p.device.slice(0, 64), { ...p, device: p.device.slice(0, 64), at: Date.now() });
  if (m.size > 60) {
    const oldest = [...m.values()].sort((a, b) => a.at - b.at)[0];
    m.delete(oldest.device);
  }
}
/** Devices seen in the last `windowMs`. */
export function listPresence(code: string, windowMs = 20_000): Presence[] {
  const now = Date.now();
  return [...(presence.get(code)?.values() ?? [])].filter((p) => now - p.at < windowMs);
}

export interface SessionPatch {
  completed?: Partial<Record<string, MissionCompletion>>;
  /** revocation epochs this device has seen (required to (re)submit a completion of a revoked mission) */
  epochs?: Partial<Record<string, number>>;
  /** resetAt this device has seen; pushes from before the last "restart all" are ignored */
  resetSeen?: number;
  /** finaleEpoch this device has seen */
  finaleSeen?: number;
  decodedSolved?: boolean;
  vaultOpen?: boolean;
  reset?: boolean;
  /** undo a completion (keeps the device's mission progress) */
  uncomplete?: string;
  /** undo a completion AND tell every device to wipe that mission's local progress */
  restartMission?: string;
  resetFinale?: boolean;
  start?: boolean;
  joinOpen?: boolean;
  announcementsPaused?: boolean;
  command?: { type: HostCommandType; arg?: string };
  /** organizer: jump the room straight to the final reveal */
  forceReveal?: boolean;
}

const isFriend = (id: unknown): id is FriendId => typeof id === "string" && FRIEND_IDS.includes(id as FriendId);
const COMMANDS: HostCommandType[] = ["meme", "song", "skipMedia", "reveal"];

function revoke(s: SessionState, id: FriendId, clear: boolean): SessionState {
  const c = { ...s.completed };
  delete c[id];
  const prev = s.revoked?.[id]?.epoch ?? 0;
  return {
    ...s,
    completed: c,
    revoked: { ...s.revoked, [id]: { epoch: prev + 1, clear, at: Date.now() } },
    decodedSolved: false,
    vaultOpen: false,
    finaleEpoch: (s.finaleEpoch ?? 0) + 1,
  };
}

function apply(code: string, cur: SessionState, patch: SessionPatch): SessionState {
  let s: SessionState = { ...cur };
  const now = Date.now();
  if (patch.reset) {
    s = { ...empty(code), resetAt: now, joinOpen: cur.joinOpen, cmdSeq: cur.cmdSeq ?? 0, commands: [] };
  }
  if (isFriend(patch.uncomplete)) s = revoke(s, patch.uncomplete, false);
  if (isFriend(patch.restartMission)) s = revoke(s, patch.restartMission, true);
  if (patch.resetFinale) s = { ...s, decodedSolved: false, vaultOpen: false, finaleEpoch: (s.finaleEpoch ?? 0) + 1 };

  // pushes from a device that has not yet seen the last reset are stale
  const fresh = patch.resetSeen == null || patch.resetSeen >= s.resetAt;
  if (fresh && !patch.reset) {
    for (const [id, c] of Object.entries(patch.completed ?? {})) {
      if (!c || !isFriend(id) || s.completed[id]) continue; // already there: duplicate submit = no-op
      if (typeof c.proof !== "string" || !verifyProof(id, c.proof)) continue;
      const need = s.revoked?.[id]?.epoch ?? 0;
      if ((patch.epochs?.[id] ?? 0) < need) continue; // device has not seen the organizer's undo yet
      // client clocks drift; keep their timestamp only when plausible
      const at = typeof c.completedAt === "number" && Math.abs(c.completedAt - now) < 15 * 60_000 ? c.completedAt : now;
      s.completed = { ...s.completed, [id]: { ...buildCompletion(id, !!c.forced), completedAt: at } };
      if (!s.startedAt) s.startedAt = now;
    }
    const finaleOk = (patch.finaleSeen ?? 0) >= (s.finaleEpoch ?? 0);
    if (finaleOk && patch.decodedSolved) s.decodedSolved = true;
    if (finaleOk && patch.vaultOpen) s.vaultOpen = true;
  }
  if (patch.forceReveal) {
    s.decodedSolved = true;
    s.vaultOpen = true;
  }
  if (patch.start && !s.startedAt) s.startedAt = now;
  if (typeof patch.joinOpen === "boolean") s.joinOpen = patch.joinOpen;
  if (typeof patch.announcementsPaused === "boolean") s.announcementsPaused = patch.announcementsPaused;
  const cmd = patch.command ?? (patch.forceReveal ? { type: "reveal" as const } : undefined);
  if (cmd && COMMANDS.includes(cmd.type)) {
    const id = (s.cmdSeq ?? 0) + 1;
    s.cmdSeq = id;
    s.commands = [...(s.commands ?? []), { id, type: cmd.type, arg: typeof cmd.arg === "string" ? cmd.arg.slice(0, 40) : undefined, at: now }].slice(-20);
  }
  return s;
}

/** Serialises all patches for one code, so concurrent completions can never lose each other. */
export async function patchSession(code: string, patch: SessionPatch): Promise<SessionState> {
  const prev = locks.get(code) ?? Promise.resolve();
  const run = prev.catch(() => {}).then(async () => {
    const s = apply(code, await getSession(code), patch);
    await save(s);
    return s;
  });
  locks.set(code, run);
  try {
    return await run;
  } finally {
    if (locks.get(code) === run) locks.delete(code);
  }
}
