"use client";
import { useGame } from "@/lib/persistence/store";
import { useSync } from "@/lib/session/client";

export function SyncBadge() {
  const code = useGame((s) => s.sessionCode);
  const { status, backend } = useSync();
  if (!code)
    return <span className="font-mono text-xs px-2 py-1 rounded border border-white/15 text-white/50" data-testid="sync-badge">SINGLE-DEVICE MODE</span>;
  const color = status === "online" ? "text-emerald-300 border-emerald-400/40" : status === "offline" ? "text-red-300 border-red-400/40" : "text-amber-300 border-amber-400/40";
  return (
    <span className={`font-mono text-xs px-2 py-1 rounded border ${color}`} data-testid="sync-badge">
      PARTY {code} · {status.toUpperCase()}
      {backend && status === "online" ? ` · ${backend}` : ""}
    </span>
  );
}
