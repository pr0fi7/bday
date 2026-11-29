"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { sfx } from "@/lib/sfx";
import { MAX_LEN, MIN_LEN, MIN_WORDS, wordCount, aiConsistent, classifyOffline, dragonReply, isClear, isValidClass, letterFeedback, type RavenClass } from "../raven";
import { GOLD, PARCHMENT } from "./theme";

export interface RavenResult {
  message: string;
  via: "offline" | "ai";
  cls: RavenClass;
  reply: string;
}

async function askClaude(message: string): Promise<{ cls: RavenClass; reply: string | null } | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10_000);
  try {
    const res = await fetch("/api/valeria/raven", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      signal: ctl.signal,
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { cls?: unknown; reply?: unknown };
    if (!isValidClass(j.cls)) return null;
    return { cls: j.cls, reply: typeof j.reply === "string" && j.reply.trim() ? j.reply : null };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function RavenStage({ bribes, onCalm, onFunny }: { bribes: number; onCalm: (r: RavenResult) => void; onFunny: () => void }) {
  const { isTest } = useMission();
  const [draft, setDraft] = useMissionState<string>("ravenDraft", "");
  const [letters, setLetters] = useMissionState<RavenResult[]>("ravenLetters", []);
  const [busy, setBusy] = useState(false);
  const last = letters[letters.length - 1];
  const words = wordCount(draft);
  const tooShort = draft.trim().length < MIN_LEN || words < MIN_WORDS;
  const parts = last ? letterFeedback(last.message, last.cls) : [];
  // after each letter, bring the raven's feedback into view (on a phone it sits above the letter box)
  const fbRef = useRef<HTMLDivElement>(null);
  const seen = useRef(letters.length);
  useEffect(() => {
    if (letters.length !== seen.current) fbRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    seen.current = letters.length;
  }, [letters.length]);

  const send = async () => {
    const message = draft.trim().slice(0, MAX_LEN);
    if (message.length < MIN_LEN || wordCount(message) < MIN_WORDS || busy) return;
    setBusy(true);
    sfx("click");
    const off = classifyOffline(message);
    let out: RavenResult = { message, via: "offline", cls: off, reply: dragonReply(message, off) };
    if (!isTest) {
      const ai = await askClaude(message);
      // Claude is there to be MORE generous (any language, natural phrasing): a letter the offline reader
      // already accepts is never rejected because of the AI. An AI "clear" only counts if it is consistent with
      // the text (same check as validate.ts), so the UI never shows success that the validator would refuse.
      if (ai && !isClear(off)) {
        if (aiConsistent(message, ai.cls)) out = { message, via: "ai", cls: ai.cls, reply: ai.reply ?? dragonReply(message, ai.cls) };
        else if (!isClear(ai.cls)) out = { message, via: "ai", cls: ai.cls, reply: ai.reply ?? dragonReply(message, ai.cls) };
      }
    }
    setBusy(false);
    setLetters([...letters, out].slice(-6));
    if (isClear(out.cls)) {
      sfx("unlock");
      onCalm(out);
    } else {
      sfx("error");
      if (letters.length === 0) onFunny();
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-black/40 p-3 text-sm">
        <div className="flex items-center gap-3">
          <span className="text-5xl">🐉</span>
          <div>
            <b>The dragon is sulking on the dessert buffet.</b> It has eaten <b data-testid="bribe-count">{bribes}</b> bribe{bribes === 1 ? "" : "s"} so far. Mood: unchanged.
            <div className="text-white/60 text-xs mt-1">📖 Bestiary: <i>Sand-dragon. Immune to snacks, shouting and “you always…”. Weakness: honest, clear words.</i></div>
            <div className="mt-1 text-amber-200 text-sm">Write it a short letter in your own words (any wording is fine). It listens for four things: how you feel, why, what you&apos;d like — and no blame.</div>
          </div>
        </div>
      </div>

      {!last ? (
        <div className="flex flex-wrap gap-2 justify-center" data-testid="raven-seals">
          {["❤️ how you feel", "🏺 why", "🌙 what you'd like", "🕊️ no blame"].map((x) => (
            <span key={x} className="rounded-full px-3 py-1 text-xs border border-white/20 text-white/80">
              {x}
            </span>
          ))}
        </div>
      ) : (
        <div ref={fbRef} className="scroll-mt-16 rounded-xl border border-white/15 bg-black/30 p-3 space-y-1.5" data-testid="raven-seals">
          <div className="text-sm font-semibold" style={{ color: GOLD }}>
            {parts.filter((p) => p.ok).length === 4
              ? "All four seals glow. 🕊️"
              : `The raven noticed ${parts.filter((p) => p.ok).length} of 4 already — ${parts.filter((p) => p.ok).length >= 2 ? "nearly there!" : "a good start."} Edit your letter and send it again.`}
          </div>
          {parts.map((p) => (
            <div key={p.key} className="flex gap-2 text-sm" data-testid={`seal-${p.key}`} data-ok={p.ok}>
              <span className={`self-start shrink-0 rounded-full px-2 text-xs leading-6 border ${p.ok ? "border-emerald-400 bg-emerald-400/15" : "border-amber-300/70 bg-amber-300/10"}`}>
                {p.icon} {p.ok ? "✓" : "…"}
              </span>
              <span className={p.ok ? "text-white/80" : "text-amber-100"}>
                <b className="font-semibold">{p.label}:</b> {p.note}
              </span>
            </div>
          ))}
        </div>
      )}

      {last && (
        <motion.div key={letters.length} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-lg border border-white/15 bg-white/5 p-3 text-sm" data-testid="dragon-reply">
          🐦‍⬛ <span className="text-white/50">The raven returns:</span> {last.reply}
        </motion.div>
      )}

      <div className="rounded-xl p-3 text-[#3a2a10]" style={{ background: PARCHMENT }}>
        <label className="text-xs font-bold uppercase tracking-widest" htmlFor="raven-input">
          ✒️ Letter to the dragon
        </label>
        <textarea
          id="raven-input"
          className="mt-2 w-full rounded-md bg-white/60 p-2 text-base text-[#2a1d08] placeholder:text-[#2a1d08]/40"
          rows={4}
          maxLength={MAX_LEN}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Dear dragon, I feel … because … Could you …?"
          data-testid="raven-input"
        />
        <button
          className="mt-2 w-full rounded-lg py-3 font-black text-black disabled:opacity-40"
          style={{ background: GOLD }}
          onClick={send}
          disabled={busy || tooShort}
          data-testid="raven-send"
        >
          {busy ? "The raven is flying… 🐦‍⬛" : "Send the raven 🐦‍⬛"}
        </button>
        {draft.trim() && tooShort && <div className="mt-1 text-xs text-[#5a3d10]">A few more words — a raven won&apos;t fly for fewer than {MIN_WORDS}.</div>}
      </div>
    </div>
  );
}
