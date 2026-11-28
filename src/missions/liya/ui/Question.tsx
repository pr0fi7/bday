"use client";
import { motion } from "framer-motion";
import type { Sector } from "../chgk";
import { HAND, INK, SERIF, TERRACOTTA, TEAL, TYPE } from "./theme";

const FELT = "#1f2a44";
const GOLD = "#e0b85a";

export function fmtClock(s: number) {
  const v = Math.ceil(s);
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
}

/** The minute: a draining gold bar, red for the last ten seconds, then the gong. */
export function Clock({ remaining, seconds }: { remaining: number | null; seconds: number }) {
  if (remaining === null) {
    return (
      <span className="text-xs opacity-70" style={{ fontFamily: TYPE }} data-testid="chgk-clock">
        ⏱ no clock
      </span>
    );
  }
  const gong = remaining <= 0;
  const last = remaining <= 10 && !gong;
  return (
    <div className="flex items-center gap-2 min-w-[96px]" data-testid="chgk-clock" data-gong={gong ? "1" : "0"}>
      <div className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden">
        <div className="h-full transition-[width] duration-200" style={{ width: `${(remaining / seconds) * 100}%`, background: last ? "#ff6b57" : GOLD }} />
      </div>
      <motion.span
        animate={last ? { scale: [1, 1.2, 1] } : gong ? { rotate: [0, -8, 8, -4, 0] } : undefined}
        transition={last ? { repeat: Infinity, duration: 1 } : { duration: 0.6 }}
        className="text-sm font-black"
        style={{ fontFamily: TYPE, color: last || gong ? "#ff9b85" : GOLD }}
      >
        {gong ? "🔔 ГОНГ" : fmtClock(remaining)}
      </motion.span>
    </div>
  );
}

export function QuestionHeader({ sector, sub, remaining, seconds, onClose }: {
  sector: Sector;
  sub?: string;
  remaining: number | null;
  seconds: number;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-white" style={{ background: FELT, border: `1px solid ${GOLD}` }}>
      <div className="flex flex-col leading-tight min-w-0">
        <span className="text-[10px] tracking-[.25em] opacity-75" style={{ fontFamily: TYPE }}>
          {sector.kind === "blitz" ? "БЛИЦ · 20 s each" : "ВНИМАНИЕ, ВОПРОС!"}
        </span>
        <span className="font-bold text-sm sm:text-base truncate" style={{ fontFamily: SERIF, color: GOLD }}>
          {sector.icon} {sector.label}
          {sub ? ` · ${sub}` : ""}
        </span>
      </div>
      <div className="ml-auto">
        <Clock remaining={remaining} seconds={seconds} />
      </div>
      <button type="button" className="text-lg leading-none px-1" onClick={onClose} data-testid="question-close" aria-label="Close the question">
        ✕
      </button>
    </div>
  );
}

/** The big ritual card shown while the top settles. */
export function AttentionCard({ sector }: { sector: Sector }) {
  const words = sector.kind === "box" ? "Внимание, чёрный ящик!" : sector.kind === "blitz" ? "Внимание, блиц!" : "Внимание, вопрос!";
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0, rotateX: 60 }}
      animate={{ scale: 1, opacity: 1, rotateX: 0 }}
      transition={{ type: "spring", stiffness: 180, damping: 14 }}
      className="rounded-xl px-6 py-10 text-center text-white"
      style={{ background: `radial-gradient(circle at 50% 40%, #33416a, ${FELT})`, border: `2px solid ${GOLD}` }}
      data-testid="attention-card"
    >
      <div className="text-5xl mb-3">{sector.kind === "box" ? "⬛" : "🦉"}</div>
      <div className="text-2xl sm:text-3xl font-black italic" style={{ fontFamily: SERIF, color: GOLD }}>
        {words}
      </div>
      <div className="text-xs mt-2 opacity-70" style={{ fontFamily: TYPE }}>
        {sector.kind === "blitz" ? "three questions · 20 seconds each" : "one minute of discussion"}
      </div>
    </motion.div>
  );
}

export function AnswerBox({ value, onChange, onSubmit, placeholder = "Your team's answer…" }: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
}) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="off"
        className="flex-1 min-w-0 rounded-lg border-2 px-3 py-2 text-base bg-white/80"
        style={{ borderColor: INK + "55", color: INK, fontFamily: SERIF }}
        data-testid="chgk-input"
      />
      <button
        type="submit"
        disabled={!value.trim()}
        className="px-4 py-2 rounded-lg font-bold text-white disabled:opacity-40"
        style={{ background: TERRACOTTA, fontFamily: SERIF }}
        data-testid="chgk-answer"
      >
        Answer
      </button>
    </form>
  );
}

export function QuestionText({ text }: { text: string }) {
  return (
    <p className="text-base sm:text-lg leading-snug" style={{ fontFamily: HAND, color: INK }} data-testid="question-text">
      {text}
    </p>
  );
}

export function ViewersBadge() {
  return (
    <div className="text-xs rounded px-2 py-1 self-start" style={{ background: "#ffe3dc", color: TERRACOTTA, fontFamily: TYPE }} data-testid="viewers-point">
      📺 This point went to the viewers — but keep arguing: answer it anyway to win the sector (and its postcard).
    </div>
  );
}

export function ResultBanner({ experts, answer, comment }: { experts: boolean; answer: string; comment: string }) {
  return (
    <div className="flex flex-col gap-2">
      <motion.h2
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        className="text-xl sm:text-2xl font-black italic"
        style={{ fontFamily: SERIF, color: experts ? TEAL : TERRACOTTA }}
        data-testid="question-result"
      >
        {experts ? "🦉 Взятие! A point to the знатоки." : "✅ Right — though the viewers keep their point."}
      </motion.h2>
      <p className="text-sm" style={{ fontFamily: SERIF }}>
        <b>Правильный ответ:</b> {answer}
      </p>
      <p className="text-sm italic opacity-80" style={{ fontFamily: SERIF }}>
        {comment}
      </p>
    </div>
  );
}
