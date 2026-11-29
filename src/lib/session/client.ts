"use client";
import { create } from "zustand";
import type { FriendId } from "@/lib/game-engine/types";
import type { Presence, SessionPatch, SessionState } from "./server";

export type SyncStatus = "off" | "connecting" | "online" | "offline";
interface SyncStore {
  status: SyncStatus;
  backend: string | null;
  lastSync: number;
  /** last state received from the server (null in single-device mode / before first sync) */
  remote: SessionState | null;
  presence: Presence[];
  set: (p: Partial<Omit<SyncStore, "set">>) => void;
}
export const useSync = create<SyncStore>((set) => ({ status: "off", backend: null, lastSync: 0, remote: null, presence: [], set: (p) => set(p) }));

export interface SessionResponse {
  backend: string;
  state: SessionState;
  presence?: Presence[];
}

/* ---------- device-local identity (not part of the persisted game store) ---------- */
export type DeviceRole = "host" | "player";
function ls(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
export function deviceId(): string {
  const s = ls();
  let id = s?.getItem("wmm:device");
  if (!id) {
    id = Math.random().toString(36).slice(2, 10);
    try {
      s?.setItem("wmm:device", id);
    } catch {}
  }
  return id;
}
export function getRole(): DeviceRole | null {
  const r = ls()?.getItem("wmm:role");
  return r === "host" || r === "player" ? r : null;
}
export function setRole(r: DeviceRole) {
  try {
    ls()?.setItem("wmm:role", r);
  } catch {}
}
/** Which friend this phone belongs to (chosen on the player hub). */
export function getMe(): FriendId | null {
  return (ls()?.getItem("wmm:me") as FriendId | null) ?? null;
}
export function setMe(id: FriendId | null) {
  try {
    if (id) ls()?.setItem("wmm:me", id);
    else ls()?.removeItem("wmm:me");
  } catch {}
}

export async function fetchSession(code: string): Promise<SessionResponse> {
  const q = new URLSearchParams({ d: deviceId() });
  const me = getMe();
  const role = getRole();
  if (me) q.set("me", me);
  if (role) q.set("r", role);
  const r = await fetch(`/api/session/${encodeURIComponent(code)}?${q}`, { cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export async function pushSession(code: string, patch: SessionPatch): Promise<SessionResponse> {
  const r = await fetch(`/api/session/${encodeURIComponent(code)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export function randomSessionCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join("");
}
