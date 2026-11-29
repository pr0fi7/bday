"use client";
import { useEffect } from "react";
import { useGame } from "@/lib/persistence/store";
import { useSync } from "@/lib/session/client";
import { syncNow } from "@/lib/session/sync";

/**
 * Polls the shared session (if a party code is set), applies organizer changes and pushes anything the server is
 * missing. Silent when offline; resyncs immediately on reconnect / tab focus / local progress.
 */
export function SessionSync() {
  const code = useGame((s) => s.sessionCode);
  const completed = useGame((s) => s.completed);
  const decodedSolved = useGame((s) => s.decodedSolved);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const setSync = useSync((s) => s.set);

  useEffect(() => {
    if (!code) {
      setSync({ status: "off", remote: null, presence: [] });
      return;
    }
    setSync({ status: "connecting", remote: null });
    void syncNow();
    const t = setInterval(() => void syncNow(), 2500);
    const kick = () => void syncNow();
    const vis = () => document.visibilityState === "visible" && kick();
    window.addEventListener("online", kick);
    window.addEventListener("focus", kick);
    document.addEventListener("visibilitychange", vis);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", kick);
      window.removeEventListener("focus", kick);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [code, setSync]);

  // local progress → push right away (reconcile pushes only what the server is missing)
  const sig = JSON.stringify([Object.keys(completed).sort(), decodedSolved, vaultOpen]);
  useEffect(() => {
    if (code) void syncNow();
  }, [code, sig]);

  return null;
}
