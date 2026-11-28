"use client";
import { useEffect, useRef } from "react";
import type { AuditEntry, AuditLevel } from "../engine/nora";

const LVL: Record<AuditLevel, string> = {
  SYS: "text-sky-300 border-sky-300/40",
  INFO: "text-white/60 border-white/20",
  OK: "text-emerald-300 border-emerald-300/40",
  WARN: "text-amber-300 border-amber-300/40",
  DENY: "text-rose-300 border-rose-300/40",
};

export function AuditPanel({ entries, visible, fresh }: { entries: AuditEntry[]; visible: number; fresh: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [visible]);
  const shown = entries.slice(0, visible);
  return (
    <div className="flex flex-col min-h-0 h-full" data-testid="audit-log">
      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
        <div className="text-[11px] tracking-[0.25em] text-white/60">AUDIT LOG · /var/log/nora</div>
        <div className="flex items-center gap-1.5 text-[10px] text-rose-300">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" /> REC
        </div>
      </div>
      <div ref={ref} className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1 text-[11px] leading-snug">
        {shown.map((a, i) => (
          <div
            key={i}
            data-testid="audit-entry"
            className={`flex gap-2 px-1.5 py-1 rounded ${i >= fresh ? "bg-white/[0.05] animate-[pulse_1.2s_ease-out_1]" : ""}`}
          >
            <span className="text-white/30 shrink-0 tabular-nums">#{String(a.turn).padStart(3, "0")}</span>
            <span className={`shrink-0 border rounded px-1 text-[9px] leading-4 h-4 ${LVL[a.lvl]}`}>{a.lvl}</span>
            <span className="text-white/80 break-words min-w-0">{a.text}</span>
          </div>
        ))}
      </div>
      <div className="px-3 py-1.5 border-t border-white/10 text-[10px] text-white/35">
        {entries.length} entries · retention: until Vasyl notices
      </div>
    </div>
  );
}
