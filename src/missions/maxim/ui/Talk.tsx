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
  const logRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // scroll only the chat box (never the page) to the newest line
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log.length, group, busy]);
  // after 2+ questions that only got the public position, coach the player towards WHY
  const mine = chats[group] ?? [];
  const asked = mine.filter((l) => l.from === "me").length;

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
    <div className="p-2 sm:p-3 max-w-3xl mx-auto space-y-2 sm:space-y-3">
      <p className="text-[14px] sm:text-[15px] text-[#f4ecd8]/90 text-center leading-snug">
        📢 Loud demands are just <b>positions</b>. Ask each group <b>why</b> → real need → free <b className="text-[#f3dc8a]">deal token</b>.
      </p>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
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
              className={`relative rounded-xl p-1 pt-1.5 min-h-[56px] border-2 flex flex-col items-center transition ${active ? "bg-[#f4ecd8] text-[#2b2118] -translate-y-1 shadow-[0_5px_0_#5b3a22]" : "bg-[#f4ecd8]/10 text-[#f4ecd8] hover:bg-[#f4ecd8]/20"}`}
              style={{ borderColor: gr.color }}
            >
              <Meeple group={id} size={32} />
              <span className="font-black text-[12px] sm:text-sm mt-0.5 truncate max-w-full">{gr.short}</span>
              {done && (
                <span className="absolute -top-2 -right-1 rounded-full bg-[#d9a441] text-[#2b2118] text-[12px] font-black px-1.5" title="Deal found">
                  ✦
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border-4 border-[#5b3a22] bg-[#f4ecd8] text-[#2b2118] flex flex-col overflow-hidden">
        <div className="p-2 border-b border-[#5b3a22]/30 flex gap-2 items-start" style={{ background: `${g.color}22` }}>
          <Meeple group={group} size={32} />
          <div className="min-w-0 text-[13px] leading-snug">
            <div>
              <span className="font-serif font-black text-[15px]">{g.rep}</span> <span className="opacity-70">· {g.repTitle}</span>
            </div>
            <div className="mt-0.5">
              📢 <b>{g.publicDemand}</b>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-3 py-1.5 bg-[#fff3c4] border-b border-[#d9a441] text-[13px] leading-snug"
              data-testid={`private-${group}`}
            >
              <b style={{ color: g.color }}>✦ Real need:</b> {g.hiddenNeed}{" "}
              <span className="font-bold whitespace-nowrap">
                → {deal.icon} “{deal.name}” unlocked
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={logRef} className="overflow-y-auto overscroll-contain p-2.5 space-y-2 h-[30dvh] min-h-[150px]" data-testid="chat-log">
          {log.map((l, i) => (
            <div key={i} className={`flex ${l.from === "me" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] rounded-2xl px-3 py-2 text-[15px] leading-snug break-words ${l.from === "me" ? "bg-[#2b2118] text-[#f4ecd8] rounded-br-sm" : "bg-white border border-[#5b3a22]/20 rounded-bl-sm"}`}>
                {l.text}
              </div>
            </div>
          ))}
          {busy && <div className="text-sm opacity-60 animate-pulse">{g.rep} is thinking…</div>}
          {!isRevealed && asked >= 2 && (
            <div className="text-[13px] italic text-[#5b3a22]" data-testid="talk-coach">
              💡 Stuck? Ask a <b>why</b> question about their demand (“Why …?”, “Would … be enough?”).
            </div>
          )}
        </div>
        <div className="px-2.5 pt-1.5 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS[group].map((q) => (
            <button
              key={q}
              type="button"
              data-testid="talk-chip"
              onClick={() => setText(q)}
              className="text-[13px] min-h-[34px] rounded-full border border-[#5b3a22]/40 px-2.5 py-1 hover:bg-white"
            >
              {q}
            </button>
          ))}
        </div>
        <form ref={formRef} onSubmit={send} className="p-2 flex gap-2">
          <input
            data-testid="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            enterKeyHint="send"
            autoComplete="off"
            onFocus={() => {
              // phones: once the keyboard is up, keep the input + Ask button in view
              setTimeout(() => formRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }), 350);
            }}
            placeholder={`Ask ${g.rep.replace(/^(Pani|Madame) /, "").replace(/ the baker$/, "")} why…`}
            className="flex-1 min-w-0 min-h-[44px] rounded-lg border-2 border-[#5b3a22]/40 bg-white px-3 py-2 text-base outline-none focus:border-[#5b3a22]"
          />
          <button data-testid="chat-send" type="submit" disabled={busy} className="min-h-[44px] rounded-lg bg-[#5b3a22] text-[#f4ecd8] font-bold px-4 text-[15px] disabled:opacity-50">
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
