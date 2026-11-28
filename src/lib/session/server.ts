/**
 * Shared-session storage. Two backends:
 *  - Supabase (if SUPABASE_URL + SUPABASE_KEY are set): table `wmm_sessions(code text primary key, state jsonb, updated_at timestamptz default now())`
 *  - In-memory (default): works when one Node server hosts the party (e.g. `npm run start` on the host laptop, players on same Wi-Fi).
 * The server only ever merges completions whose proof verifies.
 */
import { FRIEND_IDS, type FriendId, type MissionCompletion } from "@/lib/game-engine/types";
import { buildCompletion, verifyProof } from "@/lib/game-engine/proof";

export interface SessionState {
  code: string;
  completed: Partial<Record<FriendId, MissionCompletion>>;
  decodedSolved: boolean;
  vaultOpen: boolean;
  resetAt: number;
  updatedAt: number;
}

const g = globalThis as unknown as { __wmmSessions?: Map<string, SessionState> };
const mem = (g.__wmmSessions ??= new Map());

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
      return (await sbGet(code)) ?? empty(code);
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

export interface SessionPatch {
  completed?: Partial<Record<string, MissionCompletion>>;
  decodedSolved?: boolean;
  vaultOpen?: boolean;
  reset?: boolean;
  uncomplete?: string;
}

export async function patchSession(code: string, patch: SessionPatch): Promise<SessionState> {
  let s = await getSession(code);
  if (patch.reset) {
    s = { ...empty(code), resetAt: Date.now() };
  }
  if (patch.uncomplete && FRIEND_IDS.includes(patch.uncomplete as FriendId)) {
    const c = { ...s.completed };
    delete c[patch.uncomplete as FriendId];
    s = { ...s, completed: c, decodedSolved: false, vaultOpen: false };
  }
  for (const [id, c] of Object.entries(patch.completed ?? {})) {
    if (!c || !FRIEND_IDS.includes(id as FriendId) || s.completed[id as FriendId]) continue;
    if (!verifyProof(id as FriendId, c.proof)) continue;
    s.completed = { ...s.completed, [id]: { ...buildCompletion(id as FriendId, !!c.forced), completedAt: c.completedAt || Date.now() } };
  }
  if (patch.decodedSolved) s.decodedSolved = true;
  if (patch.vaultOpen) s.vaultOpen = true;
  await save(s);
  return s;
}
