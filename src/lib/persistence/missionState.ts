"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FriendId } from "@/lib/game-engine/types";

const PREFIX = "wmm:mission:";

export function missionKey(id: FriendId, key: string) {
  return `${PREFIX}${id}:${key}`;
}

export function clearMissionState(id: FriendId) {
  if (typeof window === "undefined") return;
  Object.keys(localStorage)
    .filter((k) => k.startsWith(`${PREFIX}${id}:`))
    .forEach((k) => localStorage.removeItem(k));
}

function read<T>(k: string, initial: T): T {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(k);
    return raw == null ? initial : (JSON.parse(raw) as T);
  } catch {
    return initial;
  }
}

/**
 * useState that survives reloads. Scoped to a mission; cleared by "Restart mission".
 * Values must be JSON-serialisable.
 */
export function usePersistentState<T>(id: FriendId, key: string, initial: T) {
  const k = missionKey(id, key);
  const [value, setValue] = useState<T>(() => read(k, initial));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      localStorage.setItem(k, JSON.stringify(value));
    } catch {
      /* storage full / private mode: keep in memory */
    }
  }, [k, value]);
  const set = useCallback((v: T | ((prev: T) => T)) => setValue(v), []);
  return [value, set] as const;
}
