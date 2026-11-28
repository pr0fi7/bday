"use client";
import { useEffect, useState } from "react";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { useGame } from "./store";

const KEY = "wmm:placed";
const listeners = new Set<(v: FriendId[]) => void>();

function read(): FriendId[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => FRIEND_IDS.includes(x)) : [];
  } catch {
    return [];
  }
}

export function setPlacedFragments(v: FriendId[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
  listeners.forEach((l) => l(v));
}

/** Which fragments the team has filed on the host's 3×3 board (host-local). Only completed ones count. */
export function usePlacedFragments() {
  const completed = useGame((s) => s.completed);
  const [v, setV] = useState<FriendId[]>([]);
  useEffect(() => {
    setV(read());
    listeners.add(setV);
    return () => {
      listeners.delete(setV);
    };
  }, []);
  const none = Object.keys(completed).length === 0;
  useEffect(() => {
    if (none && v.length) setPlacedFragments([]);
  }, [none, v.length]);
  const valid = v.filter((id) => completed[id]);
  return [valid, setPlacedFragments] as const;
}
