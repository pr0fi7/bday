"use client";
import { useEffect, useRef } from "react";
import { useGame } from "@/lib/persistence/store";
import { fetchSession, pushSession, useSync } from "@/lib/session/client";

const RESET_KEY = "wmm:lastResetSeen";

/** Polls the shared session (if a party code is set) and pushes local completions. Silent when offline. */
export function SessionSync() {
  const code = useGame((s) => s.sessionCode);
  const completed = useGame((s) => s.completed);
  const decodedSolved = useGame((s) => s.decodedSolved);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const setSync = useSync((s) => s.set);
  const pushed = useRef<string>("");

  // poll
  useEffect(() => {
    if (!code) {
      setSync({ status: "off" });
      return;
    }
    let alive = true;
    setSync({ status: "connecting" });
    const tick = async () => {
      try {
        const { backend, state } = await fetchSession(code);
        if (!alive) return;
        const seen = Number(localStorage.getItem(RESET_KEY) || 0);
        if (state.resetAt > seen) {
          localStorage.setItem(RESET_KEY, String(state.resetAt));
          if (seen !== 0) useGame.getState().resetAll();
        }
        useGame.getState().mergeRemote(state);
        setSync({ status: "online", backend, lastSync: Date.now() });
      } catch {
        if (alive) setSync({ status: "offline" });
      }
    };
    tick();
    const t = setInterval(tick, 2500);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [code, setSync]);

  // push local changes
  useEffect(() => {
    if (!code) return;
    const sig = JSON.stringify([Object.keys(completed).sort(), decodedSolved, vaultOpen]);
    if (sig === pushed.current) return;
    pushed.current = sig;
    pushSession(code, { completed, decodedSolved, vaultOpen }).catch(() => {
      pushed.current = "";
    });
  }, [code, completed, decodedSolved, vaultOpen]);

  return null;
}
