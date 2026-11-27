import { FRIEND_IDS, type FriendId, type MissionCompletion } from "./types";
import { FRAGMENTS } from "./cipher";
import { FRIENDS } from "@/content/friends";

const SALT = "WMMWIA-2911-protocol";
const ALPH = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O/1/I/L

/** Tiny deterministic string hash (FNV-1a 32bit, run twice). Not crypto; anti-typo + anti-casual-guess. */
function fnv(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function encode(n: number, len: number) {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += ALPH[n % ALPH.length];
    n = Math.floor(n / ALPH.length);
  }
  return out;
}

export function codePrefix(id: FriendId) {
  return FRIENDS[id].codePrefix;
}

/** Completion proof == manual completion code, e.g. "OLYA-7KQ3MX". */
export function makeProof(id: FriendId): string {
  const f = FRAGMENTS[id];
  const h1 = fnv(`${SALT}|${id}|${f.fragment}|${f.grid.row}${f.grid.col}`);
  const h2 = fnv(`${h1}|${SALT}|${id}`);
  return `${codePrefix(id)}-${encode(h1, 3)}${encode(h2, 3)}`;
}

export function verifyProof(id: FriendId, proof: string): boolean {
  return normalizeCode(proof) === makeProof(id);
}

export function normalizeCode(code: string) {
  return code.toUpperCase().replace(/\s+/g, "").replace(/[–—_]/g, "-");
}

/** Accepts a manual code typed on the host; returns the mission it unlocks or null. */
export function missionForCode(code: string): FriendId | null {
  const c = normalizeCode(code);
  return FRIEND_IDS.find((id) => makeProof(id) === c) ?? null;
}

export function buildCompletion(id: FriendId, forced = false): MissionCompletion {
  const f = FRAGMENTS[id];
  return {
    missionId: id,
    proof: makeProof(id),
    fragment: f.fragment,
    grid: f.grid,
    memoryId: `memory:${id}`,
    mediaRewardId: `meme:${id}`,
    completedAt: Date.now(),
    forced,
  };
}
