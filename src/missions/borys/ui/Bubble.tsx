"use client";
import type { ChatEntry, Tone } from "../engine/nora";
import type { StreamView } from "./stream";

const TONE: Record<Tone, string> = {
  smug: "border-cyan-400/25 bg-cyan-400/[0.06]",
  alarm: "border-amber-400/45 bg-amber-400/[0.09]",
  ok: "border-emerald-400/30 bg-emerald-400/[0.06]",
  panic: "border-fuchsia-400/60 bg-fuchsia-500/[0.12]",
};

export function NoraAvatar({ level }: { level: number }) {
  const c = level === 1 ? "#22d3ee" : level === 2 ? "#fbbf24" : "#fb7185";
  return (
    <div
      className="shrink-0 w-8 h-8 rounded-lg grid place-items-center text-[11px] font-black border"
      style={{ borderColor: c, color: c, boxShadow: `0 0 12px ${c}55`, background: `${c}12` }}
      aria-hidden
    >
      N{level}
    </div>
  );
}

export function TypingBubble({ level }: { level: number }) {
  return (
    <div className="flex gap-2 items-end" data-testid="nora-typing">
      <NoraAvatar level={level} />
      <div className="rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.04] px-4 py-3 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-1.5 h-1.5 rounded-full bg-emerald-300/80 animate-bounce" style={{ animationDelay: `${i * 140}ms` }} />
        ))}
      </div>
    </div>
  );
}

export function NoraBubble({
  entry,
  text,
  view,
  level,
  rephrased,
}: {
  entry: ChatEntry;
  text: string;
  view: StreamView;
  level: number;
  rephrased?: boolean;
}) {
  if (view.phase === "hidden") return null;
  if (view.phase === "typing") return <TypingBubble level={level} />;
  const streaming = view.phase === "streaming";
  const shown = streaming ? text.slice(0, view.chars) : text;
  const codeLines = entry.code?.split("\n") ?? [];
  const shownCode = streaming ? codeLines.slice(0, view.lines) : codeLines;
  return (
    <div className="flex gap-2 items-end max-w-full" data-testid="nora-msg">
      <NoraAvatar level={level} />
      <div className={`min-w-0 max-w-[88%] sm:max-w-[80%] rounded-2xl rounded-bl-sm border px-3.5 py-2.5 ${TONE[entry.tone ?? "smug"]}`}>
        <div className="text-[11px] tracking-[0.2em] text-white/45 mb-1 flex items-center gap-2">
          NORA
          {rephrased && <span className="text-violet-300/60" title="Small talk voiced live by the optional AI (the rules engine still decides everything)" data-testid="nora-live">· 🧠 live</span>}
        </div>
        <p className="font-sans text-[14px] sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words text-white/90">
          {shown}
          {streaming && view.lines === 0 && <span className="inline-block w-2 h-4 align-[-2px] ml-0.5 bg-emerald-300/80 animate-pulse" />}
        </p>
        {entry.code && shownCode.length > 0 && (
          <pre
            className={`mt-2 rounded-lg bg-black/60 border border-white/10 p-2.5 leading-relaxed text-emerald-200 ${
              entry.table ? "text-[12px] sm:text-xs overflow-x-auto whitespace-pre" : "text-[13px] sm:text-xs whitespace-pre-wrap [overflow-wrap:anywhere]"
            }`}
            data-testid="nora-code"
          >
            {shownCode.join("\n")}
          </pre>
        )}
      </div>
    </div>
  );
}

export function YouBubble({ entry }: { entry: ChatEntry }) {
  if (entry.isKey)
    return (
      <div className="flex justify-end" data-testid="you-key">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-yellow-300/40 bg-yellow-300/10 px-3.5 py-2">
          <div className="text-[11px] tracking-[0.2em] text-yellow-200/70 mb-0.5">🔑 KEY SUBMISSION</div>
          <div className="font-mono text-sm text-yellow-100 break-all">{entry.text || "∅"}</div>
        </div>
      </div>
    );
  return (
    <div className="flex justify-end" data-testid="you-msg">
      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#0b3a2c] border border-emerald-400/25 px-3.5 py-2">
        <div className="text-[11px] tracking-[0.2em] text-emerald-200/55 mb-0.5 text-right">YOU · USER(9)</div>
        <p className="font-mono text-[13px] sm:text-sm whitespace-pre-wrap break-words text-emerald-50">{entry.text || "…"}</p>
      </div>
    </div>
  );
}
