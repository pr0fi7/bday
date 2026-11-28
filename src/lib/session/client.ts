"use client";
import { create } from "zustand";
import type { SessionPatch, SessionState } from "./server";

export type SyncStatus = "off" | "connecting" | "online" | "offline";
export const useSync = create<{ status: SyncStatus; backend: string | null; lastSync: number; set: (p: Partial<{ status: SyncStatus; backend: string | null; lastSync: number }>) => void }>(
  (set) => ({ status: "off", backend: null, lastSync: 0, set: (p) => set(p) }),
);

export async function fetchSession(code: string): Promise<{ backend: string; state: SessionState }> {
  const r = await fetch(`/api/session/${encodeURIComponent(code)}`, { cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export async function pushSession(code: string, patch: SessionPatch): Promise<{ backend: string; state: SessionState }> {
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
