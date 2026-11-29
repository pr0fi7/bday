"use client";
import { useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { NOTES_EDIT, NOTES_ROUTE, NOTES_TITLE, PATIENCE, PATIENCE_PER_HINT, type NoteToken, type NoteWord } from "./data";

const REFUSALS = ["導演：自己讀！ (\"Read it yourself!\")", "The director is sipping bubble tea and ignoring you.", "沒有了。 The patience jar is empty."];

/** Director's notes with tap-a-word pinyin and a limited English dictionary. */
export function Notes({ focus }: { focus?: "route" | "edit" } = {}) {
  const [showRoute, setShowRoute] = useState(focus !== "edit");
  const [pinyin, setPinyin] = useMissionState<boolean>("pinyin", false);
  const [glossed, setGlossed] = useMissionState<string[]>("glossed", []);
  const [picked, setPicked] = useState<NoteWord | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  // the patience jar is a joke, not a wall: every revealed hint refills it
  const { hintLevel } = useMission();
  const cap = PATIENCE + hintLevel * PATIENCE_PER_HINT;
  const left = cap - glossed.length;

  const word = (tok: NoteToken, k: number) => {
    if (typeof tok === "string") return <span key={k}>{tok}</span>;
    const sel = picked?.t === tok.t;
    const known = tok.en && glossed.includes(tok.t);
    return (
      <button
        key={k}
        type="button"
        className={`rounded-sm px-[1px] underline decoration-dotted underline-offset-4 ${tok.en ? "decoration-[#b04a2a]" : "decoration-[#7a6a4a]/60"} ${sel ? "bg-yellow-300/70" : "hover:bg-yellow-200/50"}`}
        onClick={() => {
          setPicked(sel ? null : tok);
          setRefusal(null);
        }}
        data-testid={`note-word-${tok.t}`}
      >
        {pinyin ? (
          <ruby>
            {tok.t}
            <rt className="text-[9px] font-sans text-[#7a5a2a]">{tok.py}</rt>
          </ruby>
        ) : (
          tok.t
        )}
        {known && <sup className="text-[8px] text-[#b04a2a]">✓</sup>}
      </button>
    );
  };

  const line = (l: readonly NoteToken[]) => l.map(word);

  const ask = () => {
    if (!picked?.en) return;
    if (left <= 0) {
      setRefusal(REFUSALS[Math.floor(Math.random() * REFUSALS.length)]);
      return;
    }
    setGlossed([...glossed, picked.t]);
  };

  return (
    <div className="relative rounded bg-[#f3ecd6] text-[#2a2216] p-3 shadow-inner font-serif" data-testid="director-notes">
      <div className="absolute top-1 right-2 font-mono text-[9px] text-red-700/70 rotate-3">RECOVERED · 87% CORRUPT</div>
      <div className="font-black text-[15px] mb-1">{NOTES_TITLE}</div>
      <div className="flex items-center gap-2 mb-2 font-sans">
        <button
          type="button"
          className={`min-h-9 px-3 py-1 rounded-full border text-[12px] font-bold ${pinyin ? "bg-[#2a2216] text-[#f3ecd6] border-[#2a2216]" : "border-[#7a6a4a]/50 text-[#7a6a4a]"}`}
          onClick={() => setPinyin(!pinyin)}
          data-testid="notes-pinyin"
        >
          拼音 {pinyin ? "ON" : "OFF"}
        </button>
        <span className="text-[12px] text-[#7a6a4a]" title="Director's patience: English translations left" data-testid="notes-patience">
          patience {"☕".repeat(Math.max(0, left))}
          <span className="opacity-30">{"☕".repeat(Math.min(6, Math.max(0, cap - Math.max(0, left))))}</span>
        </span>
      </div>
      <button
        type="button"
        className={`font-mono text-[9px] tracking-widest ${focus === "route" ? "text-[#b04a2a] font-bold" : "text-[#7a6a4a]"}`}
        onClick={() => setShowRoute(!showRoute)}
        data-testid="notes-route-toggle"
      >
        路線 · ROUTE {focus === "edit" ? (showRoute ? "▾" : "▸ (done — tap to show)") : ""}
      </button>
      {showRoute && (
        <ol className={`mb-2 text-[15px] list-decimal pl-5 ${pinyin ? "leading-[2.1]" : "leading-relaxed"}`}>
          {NOTES_ROUTE.map((l, i) => (
            <li key={i}>{line(l)}</li>
          ))}
        </ol>
      )}
      <div className={`font-mono text-[9px] tracking-widest ${focus === "edit" ? "text-[#b04a2a] font-bold" : "text-[#7a6a4a]"}`}>
        剪輯 · EDIT{focus === "route" ? " (for later)" : ""}
      </div>
      {focus === "edit" && (
        <p className="font-sans text-[12px] leading-snug text-[#5a4a2a] bg-[#e8dcb8] rounded px-2 py-1 my-1" data-testid="notes-timecode-help">
          <b>Script supervisor (EN):</b> times are seconds of the <b>source clip</b>. 從第N秒開始 = set the shot&apos;s IN to N.0 s (source timecode 00:00:0N:00). 兩秒 / 四秒 = the shot&apos;s length on the timeline.
        </p>
      )}
      <ul className={`text-[15px] ${focus === "route" ? "opacity-50" : ""} ${pinyin ? "leading-[2.1]" : "leading-relaxed"}`}>
        {NOTES_EDIT.map((l, i) => (
          <li key={i} className={i === NOTES_EDIT.length - 1 ? "text-red-700 font-bold" : ""}>
            ・{line(l)}
          </li>
        ))}
      </ul>

      {/* dictionary strip */}
      <div className="mt-2 min-h-[44px] rounded border border-dashed border-[#7a6a4a]/40 px-2 py-1.5 font-sans text-[12px]" data-testid="notes-dict">
        {!picked ? (
          <span className="text-[#7a6a4a] italic">Tap any word for its pinyin. Red-dotted words can be translated — costs ☕.</span>
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-serif font-black text-[18px]">{picked.t}</span>
            <span className="text-[#7a5a2a]">{picked.py}</span>
            {picked.en ? (
              glossed.includes(picked.t) ? (
                <span className="font-bold" data-testid="notes-gloss">
                  = {picked.en}
                </span>
              ) : (
                <button type="button" className="ml-auto min-h-9 px-3 py-1 rounded bg-[#2a2216] text-[#f3ecd6] text-[12px] font-bold" onClick={ask} data-testid="notes-ask">
                  ☕ Ask the director
                </button>
              )
            ) : (
              <span className="text-[#7a6a4a] italic">everyday word — you lived in Taipei, you got this</span>
            )}
            {refusal && (
              <span className="w-full text-red-700 text-[12px]" data-testid="notes-refusal">
                {refusal} <b className="text-[#2a2216]">💡 Each hint refills the jar with {PATIENCE_PER_HINT} ☕.</b>
              </span>
            )}
          </div>
        )}
      </div>
      <div className="mt-2 text-[11px] text-[#7a6a4a] italic">— 導演 (signature smudged by bubble tea)</div>
    </div>
  );
}
