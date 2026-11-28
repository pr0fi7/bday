"use client";
import { useGame } from "@/lib/persistence/store";
import { useSync } from "@/lib/session/client";

export function SyncBadge() {
  const code = useGame((s) => s.sessionCode);
  const { status, backend } = useSync();
  if (!code)
    return <span className="font-mono text-[11px] tracking-wider px-2 py-1 rounded-[2px] border border-[var(--line)] text-muted" data-testid="sync-badge">SINGLE-DEVICE MODE</span>;
  const color = status === "online" ? "text-verdigris border-verdigris/40" : status === "offline" ? "text-stamp border-stamp/40" : "text-phosphor border-phosphor/40";
  return (
    <span className={`font-mono text-[11px] tracking-wider px-2 py-1 rounded-[2px] border ${color}`} data-testid="sync-badge">
      PARTY {code} · {status.toUpperCase()}
      {backend && status === "online" ? ` · ${backend}` : ""}
    </span>
  );
}
