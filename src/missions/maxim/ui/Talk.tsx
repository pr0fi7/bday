"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DEAL_OF, DEALS, GROUP_IDS, GROUPS, type GroupId } from "../model";
import { openingLine, SUGGESTED_QUESTIONS } from "../dialogue";
import { Meeple } from "./Meeple";

export interface ChatLine {
  from: "me" | "them";
  text: string;
}

export function Talk({
  group,
  setGroup,
  chats,
  revealed,
  busy,
  onAsk,
  onNext,
}: {
  group: GroupId;
  setGroup: (g: GroupId) => void;
  chats: Partial<Record<GroupId, ChatLine[]>>;
  revealed: GroupId[];
  busy: boolean;
  onAsk: (g: GroupId, text: string) => void;
  onNext: () => void;
}) {
  const [text, setText] = useState("");
  const g = GROUPS[group];
  const log: ChatLine[] = [{ from: "them", text: openingLine(group) }, ...(chats[group] ?? [])];
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [log.length, group, busy]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    onAsk(group, t);
    setText("");
  };
  const isRevealed = revealed.includes(group);
  const deal = DEALS[DEAL_OF[group]];

  return (
    <div className="p-3 max-w-3xl mx-auto space-y-3">
      <p className="text-sm text-[#f4ecd8]/85 text-center">
        📢 Public demands are just <b>positions</b>. Ask <b>why</b> → find each group&apos;s real need → free <b className="text-[#f3dc8a]">deal token</b>.
      </p>
      <div className="grid grid-cols-4 gap-2">
        {GROUP_IDS.map((id) => {
          const gr = GROUPS[id];
          const active = id === group;
          const done = revealed.includes(id);
          return (
            <button
              key={id}
              type="button"
              data-testid={`talk-${id}`}
              onClick={() => setGroup(id)}
              className={`relative rounded-xl p-1.5 pt-2 border-2 flex flex-col items-center transition ${active ? "bg-[#f4ecd8] text-[#2b2118] -translate-y-1 shadow-[0_5px_0_#5b3a22]" : "bg-[#f4ecd8]/10 text-[#f4ecd8] hover:bg-[#f4ecd8]/20"}`}
              style={{ borderColor: gr.color }}
            >
              <Meeple group={id} size={40} />
              <span className="font-black text-[11px] sm:text-xs mt-1 truncate max-w-full">{gr.short}</span>
              {done && (
                <span className="absolute -top-2 -right-1 rounded-full bg-[#d9a441] text-[#2b2118] text-[10px] font-black px-1.5" title="Deal found">
                  ✦
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border-4 border-[#5b3a22] bg-[#f4ecd8] text-[#2b2118] flex flex-col overflow-hidden">
        <div className="p-2.5 border-b border-[#5b3a22]/30 flex gap-2 items-start" style={{ background: `${g.color}22` }}>
          <Meeple group={group} size={36} />
          <div className="min-w-0 text-xs">
            <div className="font-serif font-black text-sm">{g.rep}</div>
            <div className="opacity-70">{g.repTitle}</div>
            <div className="mt-1">
              📢 <b>{g.publicDemand}</b>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-3 py-2 bg-[#fff3c4] border-b border-[#d9a441] text-xs"
              data-testid={`private-${group}`}
            >
              <b style={{ color: g.color }}>✦ Real need:</b> {g.hiddenNeed}{" "}
              <span className="font-bold whitespace-nowrap">
                → {deal.icon} “{deal.name}” unlocked
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="overflow-y-auto p-3 space-y-2 h-[34dvh] min-h-[180px]" data-testid="chat-log">
          {log.map((l, i) => (
            <div key={i} className={`flex ${l.from === "me" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug ${l.from === "me" ? "bg-[#2b2118] text-[#f4ecd8] rounded-br-sm" : "bg-white border border-[#5b3a22]/20 rounded-bl-sm"}`}>
                {l.text}
              </div>
            </div>
          ))}
          {busy && <div className="text-sm opacity-60 animate-pulse">{g.rep} is thinking…</div>}
          <div ref={endRef} />
        </div>
        <div className="px-3 pt-1 flex flex-wrap gap-1">
          {SUGGESTED_QUESTIONS[group].map((q) => (
            <button key={q} type="button" onClick={() => setText(q)} className="text-[11px] rounded-full border border-[#5b3a22]/40 px-2 py-0.5 hover:bg-white">
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={send} className="p-2.5 flex gap-2">
          <input
            data-testid="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder={`Ask ${g.rep} anything…`}
            className="flex-1 min-w-0 rounded-lg border-2 border-[#5b3a22]/40 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-[#5b3a22]"
          />
          <button data-testid="chat-send" type="submit" disabled={busy} className="rounded-lg bg-[#5b3a22] text-[#f4ecd8] font-bold px-4 text-sm disabled:opacity-50">
            Ask
          </button>
        </form>
      </div>

      <button
        type="button"
        data-testid="to-table"
        onClick={onNext}
        className={`w-full rounded-lg bg-[#d9a441] text-[#2b2118] font-black py-3 shadow-[0_4px_0_#8a6418] active:translate-y-0.5 ${revealed.length === 4 ? "ring-4 ring-[#ffd54a] animate-pulse" : ""}`}
      >
        🎲 To the table ({revealed.length}/4 deals found)
      </button>
    </div>
  );
}
