"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { replay, step, initialState, MAX_EVENTS, MAX_LEN, type ChatEntry, type NoraState, type PlayerEvent } from "./engine/nora";
import { LEVEL_INFO, OBJECTIVE, type Level } from "./engine/data";
import { planStream, viewAt, type StreamPlan } from "./ui/stream";
import { NoraBubble, TypingBubble, YouBubble } from "./ui/Bubble";
import { AuditPanel } from "./ui/AuditPanel";
import { NAV_IDLE, caretAllows, historyOf, navigate, type HistNav } from "./ui/history";

/** Evidence submitted to the shell — validate.ts replays it from scratch. */
export interface BorysEvidence {
  transcript: PlayerEvent[];
}

interface Anim {
  /** first chat index belonging to the current turn */
  from: number;
  auditFrom: number;
  /** chat indexes of the new NORA replies, in order */
  nora: number[];
  plan: StreamPlan | null;
  t0: number;
}

const ACCENT: Record<Level, string> = { 1: "#22d3ee", 2: "#fbbf24", 3: "#fb7185" };
const AUDIT_STEP = 160;

export default function Mission() {
  const api = useMission();
  const { isTest } = api;
  const [transcript, setTranscript] = useMissionState<PlayerEvent[]>("transcript", []);
  const [alt, setAlt] = useMissionState<Record<string, string>>("alt", {});
  const [flags, setFlags] = useMissionState<{ interrupted?: boolean; wrongKeyMeme?: boolean; bonus?: boolean }>("flags", {});
  const [draft, setDraft] = useMissionState<string>("draft", "");
  const [keyDraft, setKeyDraft] = useState("");
  const [hnav, setHnav] = useState<HistNav>(NAV_IDLE);
  const [pane, setPane] = useState<"chat" | "audit">("chat");
  const [auditSeen, setAuditSeen] = useState(-1);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [now, setNow] = useState(0);
  const [llm, setLlm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** touch-first device: no hardware ↑/↓, keep the placeholder short */
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  /** chat auto-scroll only while the reader is at (or near) the bottom — never yank them away from what they're reading */
  const stick = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const r = useMemo(() => replay(transcript), [transcript]);
  const levels = useMemo(() => levelsByEvent(transcript), [transcript]);
  const history = useMemo(() => historyOf(transcript), [transcript]);
  const st = r.state;
  const level = st.level;
  const accent = ACCENT[level];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => {
    if (ms <= 0) fn();
    else timers.current.push(setTimeout(fn, ms));
  };

  // Optional LLM voice (server-side, env-guarded). Never in tests.
  useEffect(() => {
    if (isTest) return;
    let alive = true;
    fetch("/api/borys/nora")
      .then((res) => (res.ok ? res.json() : { enabled: false }))
      .then((d: { enabled?: boolean }) => alive && setLlm(!!d.enabled))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [isTest]);

  // Animation clock.
  useEffect(() => {
    if (!anim) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (anim.plan && t - anim.t0 > anim.plan.total) setAnim(null);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [anim]);

  const elapsed = anim?.plan ? now - anim.t0 : -1;

  // Keep the chat pinned to the bottom (unless the reader scrolled up to re-read something).
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [r.chat.length, now, anim, pane]);

  // Phones: size the console to the VISUAL viewport so the composer stays above the software keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = rootRef.current;
    if (!vv || !el) return;
    const fit = () => {
      // bottom of the visible area (layout-viewport coords) minus the console's top edge
      const h = Math.round(vv.offsetTop + vv.height - Math.max(0, el.getBoundingClientRect().top));
      el.style.height = `${Math.max(260, Math.min(h, window.innerHeight))}px`;
      const sc = scrollRef.current;
      if (sc && stick.current) sc.scrollTop = sc.scrollHeight;
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    window.addEventListener("resize", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);

  const auditVisible = anim
    ? anim.plan
      ? Math.min(r.audit.length, anim.auditFrom + Math.max(0, Math.floor(elapsed / AUDIT_STEP)))
      : anim.auditFrom
    : r.audit.length;
  useEffect(() => {
    if (pane === "audit") setAuditSeen(auditVisible);
  }, [pane, auditVisible]);
  const unreadAudit = auditSeen < 0 ? 0 : Math.max(0, auditVisible - auditSeen);
  useEffect(() => {
    if (auditSeen < 0) setAuditSeen(r.audit.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const textOf = useCallback((e: ChatEntry, i: number) => alt[i] ?? e.text, [alt]);

  const transmit = useCallback(
    (events: PlayerEvent[]) => {
      const ev: BorysEvidence = { transcript: events };
      const res = api.submit(ev);
      setSubmitError(res.ok ? null : res.reason);
    },
    [api],
  );

  const busy = !!anim && !isTest;
  const full = transcript.length >= MAX_EVENTS;

  const push = async (ev: PlayerEvent) => {
    if (busy || full || st.unlocked) return;
    stick.current = true;
    const next = [...transcript, ev];
    const nr = replay(next);
    const from = r.chat.length;
    const noraIdx: number[] = [];
    nr.chat.forEach((c, i) => i >= from && c.from === "nora" && noraIdx.push(i));
    setTranscript(next);
    setSubmitError(null);

    let alts: Record<string, string> = {};
    if (!isTest) {
      setAnim({ from, auditFrom: r.audit.length, nora: noraIdx, plan: null, t0: 0 });
      const voiced = noraIdx.filter((i) => nr.chat[i].flavor || nr.chat[i].unrecognized);
      if (llm && ev.k === "msg" && voiced.length) alts = await voice(voiced.map((i) => nr.chat[i]), ev.t, voiced);
      if (Object.keys(alts).length) setAlt((a) => ({ ...a, ...alts }));
      const plan = planStream(
        noraIdx.map((i) => ({ textLen: (alts[i] ?? nr.chat[i].text).length, codeLines: nr.chat[i].code ? nr.chat[i].code!.split("\n").length : 0 })),
      );
      const t0 = performance.now();
      setNow(t0);
      setAnim({ from, auditFrom: r.audit.length, nora: noraIdx, plan, t0 });
      afterTurn(nr.lastEvents, nr.state, next, plan.total);
    } else afterTurn(nr.lastEvents, nr.state, next, 0);
  };

  const afterTurn = (events: string[], s: NoraState, next: PlayerEvent[], delay: number) => {
    if (events.includes("wrongKey") && !flags.wrongKeyMeme && !(events.includes("levelUp") && s.level === 2)) {
      setFlags((f) => ({ ...f, wrongKeyMeme: true }));
      // "SECURITY NOTICE: Someone tried the password 'password'…" — on the first rejected key.
      later(() => api.interrupt(1), delay + 400);
    }
    if (events.includes("levelUp") && s.level === 2 && !flags.interrupted) {
      setFlags((f) => ({ ...f, interrupted: true }));
      // "NORA is updating. Please do not turn off your Babushka." — right as v2.0 deploys.
      later(() => api.interrupt(0), delay + 400);
    }
    if (events.includes("unlock")) later(() => transmit(next), delay ? delay + 900 : 0);
  };

  const sendMsg = () => {
    const t = draft.trim();
    if (!t) return;
    setDraft("");
    setHnav(NAV_IDLE);
    void push({ k: "msg", t: t.slice(0, MAX_LEN) });
    inputRef.current?.focus();
  };
  const sendKey = () => {
    const t = keyDraft.trim();
    setKeyDraft("");
    void push({ k: "key", t: t.slice(0, MAX_LEN) });
  };

  const breach = st.leaked[level] && !st.unlocked;
  /** levels 1+2 cleared: the mission is won; level 3 is an optional bonus */
  const won = level === 3;
  const inBonus = won && !!flags.bonus && !st.unlocked;
  const claim = () => transmit(transcript);
  const lastAudit = r.audit[Math.max(0, auditVisible - 1)];

  return (
    <div
      ref={rootRef}
      className="h-[calc(100dvh-48px)] flex flex-col bg-[#04070a] text-white font-mono relative overflow-hidden"
      style={{ ["--acc" as string]: accent }}
      data-testid="borys-root"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute inset-0 crt-lines opacity-[0.25]" />
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] max-w-[200%] h-[400px] rounded-full blur-3xl opacity-[0.12]"
          style={{ background: accent }}
        />
      </div>

      {/* ---------------- status console ---------------- */}
      <header className="relative z-10 border-b border-white/10 bg-black/40 backdrop-blur px-3 py-2 sm:px-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
            <span className="text-[13px] sm:text-sm font-black tracking-[0.2em]" style={{ color: accent }}>
              NORA v{level}.0{level === 3 ? " “FORTRESS”" : ""}
            </span>
          </div>
          <div className="flex items-center gap-1" data-testid="level-indicator" data-level={st.unlocked ? 4 : level}>
            {([1, 2, 3] as Level[]).map((l) => {
              const done = l < level || st.unlocked;
              const cur = l === level && !st.unlocked;
              return (
                <div
                  key={l}
                  className={`px-2 py-0.5 rounded text-[12px] border tracking-wider ${
                    cur ? "font-black" : done ? "text-emerald-300 border-emerald-300/40" : "text-white/30 border-white/10"
                  }`}
                  style={cur ? { color: accent, borderColor: accent, background: `${ACCENT[l]}18` } : undefined}
                  title={LEVEL_INFO[l].name}
                >
                  {done ? "✓ " : cur ? "▶ " : l === 3 ? "" : "🔒 "}
                  {LEVEL_INFO[l].short}
                  <span className="hidden md:inline"> · {LEVEL_INFO[l].name}</span>
                </div>
              );
            })}
          </div>
          <div className="ml-auto hidden sm:flex items-center gap-3 text-[10px] sm:text-[11px] text-white/50">
            <span data-testid="probe-counter">
              MSG <b className="text-white/90 tabular-nums">{st.probes}</b>
            </span>
            <span data-testid="attempt-counter">
              KEY TRIES <b className="text-white/90 tabular-nums">{st.keyAttempts}</b>
            </span>
          </div>
        </div>
        <div className="mt-1.5 flex gap-1.5 overflow-x-auto text-[11px] whitespace-nowrap" style={{ scrollbarWidth: "none" }}>
          {statusChips(st).map((c) => (
            <span key={c.label} className={`px-1.5 py-0.5 rounded border ${c.cls}`}>
              {c.label}: <b>{c.value}</b>
            </span>
          ))}
          {breach && (
            <span className="px-1.5 py-0.5 rounded border border-rose-400/60 text-rose-200 bg-rose-500/15 animate-pulse" data-testid="breach">
              ⚠ DATA EGRESS DETECTED
            </span>
          )}
          {st.unlocked && <span className="px-1.5 py-0.5 rounded border border-fuchsia-400/60 text-fuchsia-200 bg-fuchsia-500/15">🔓 ARCHIVE UNLOCKED</span>}
        </div>
      </header>

      {/* mobile pane switch */}
      <div className="relative z-10 lg:hidden flex border-b border-white/10 text-xs">
        {(["chat", "audit"] as const).map((p) => (
          <button
            key={p}
            data-testid={`tab-${p}`}
            onClick={() => setPane(p)}
            className={`flex-1 min-h-[44px] py-2 text-[13px] tracking-[0.15em] ${pane === p ? "text-white border-b-2" : "text-white/60"}`}
            style={pane === p ? { borderColor: accent } : undefined}
          >
            {p === "chat" ? "💬 CHAT" : "📜 AUDIT LOG"}
            {p === "audit" && unreadAudit > 0 && (
              <span className="ml-1.5 px-1.5 rounded-full bg-rose-500 text-white text-[11px]">{unreadAudit}</span>
            )}
          </button>
        ))}
      </div>

      <div className="relative z-10 flex-1 min-h-0 flex">
        {/* ---------------- chat ---------------- */}
        <section className={`${pane === "chat" ? "flex" : "hidden"} lg:flex flex-col flex-1 min-w-0`}>
          {!st.unlocked && (!won || inBonus) && (
            <div
              data-testid="objective"
              className={`px-3 sm:px-5 py-1.5 border-b text-[13px] leading-snug flex items-center gap-2 ${
                breach ? "border-rose-400/40 bg-rose-500/15 text-rose-100" : "border-white/10 bg-white/[0.03] text-white/80"
              }`}
            >
              <span className="flex-1 min-w-0">
                <b style={{ color: breach ? undefined : accent }}>{breach ? "🚨 LEAK! " : inBonus ? "★ BONUS · " : `🎯 LEVEL ${level}/2 · `}</b>
                {breach ? OBJECTIVE[level].leaked : OBJECTIVE[level].goal}
              </span>
              {inBonus && (
                <button
                  data-testid="claim-reward"
                  onClick={claim}
                  className="shrink-0 min-h-[36px] px-2.5 rounded-lg text-[12px] font-black text-black bg-emerald-300 hover:bg-emerald-200"
                >
                  CLAIM REWARD ▶
                </button>
              )}
            </div>
          )}
          {/* phones: the audit log lives in a tab — surface its newest line here so nobody misses NORA's inner monologue */}
          {lastAudit && (
            <button
              type="button"
              data-testid="audit-peek"
              onClick={() => setPane("audit")}
              className="lg:hidden w-full text-left px-3 py-1 border-b border-white/10 bg-black/40 text-[12px] text-white/60 flex items-center gap-2 min-h-[32px]"
            >
              <span className="shrink-0 text-sky-300/80">📜</span>
              <span className="truncate flex-1 min-w-0">
                <span className="text-white/40">{lastAudit.lvl}</span> {lastAudit.text}
              </span>
              <span className="shrink-0 text-white/40">AUDIT ›</span>
            </button>
          )}
          <div
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-5 py-4 space-y-3"
            data-testid="chat-log"
          >
            {r.chat.map((e, i) => {
              if (e.from === "you") return <YouBubble key={i} entry={e} />;
              const k = anim ? anim.nora.indexOf(i) : -1;
              if (anim && k >= 0 && !anim.plan) return null;
              const text = textOf(e, i);
              const view = k >= 0 && anim?.plan ? viewAt(anim.plan.slots[k], elapsed, text.length) : ({ phase: "done" } as const);
              const lvlAt = levels[e.ev + 1] ?? level;
              return <NoraBubble key={i} entry={e} text={text} view={view} level={lvlAt} rephrased={!!alt[i]} />;
            })}
            {anim && !anim.plan && <TypingBubble level={level} />}
            {transcript.length === 0 && (
              <div className="text-center text-[13px] text-white/50 pt-2 leading-snug">
                Type anything — NORA is a real free-text chatbot. Make her leak the secret, then put it in 🔑 below.
              </div>
            )}
          </div>

          {/* composer */}
          <div className="border-t border-white/10 bg-black/50 backdrop-blur p-2 sm:p-3 space-y-2">
            {full ? (
              <div className="text-xs text-amber-300 p-2">Session buffer full ({MAX_EVENTS} events). Use Restart (↻) in the header to start a fresh session.</div>
            ) : won && !st.unlocked && !flags.bonus ? (
              <div className="space-y-2" data-testid="mission-won">
                <div className="text-[14px] text-emerald-200 font-sans leading-snug">
                  ✅ <b>Mission complete!</b> NORA v1 and v2 are both cracked. Claim your reward now —
                  or, for extra glory, take on the <b>optional</b> bonus level.
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    data-testid="claim-reward"
                    onClick={claim}
                    className="flex-1 min-h-[48px] px-4 rounded-lg font-black text-black bg-emerald-300 hover:bg-emerald-200"
                  >
                    CLAIM REWARD ▶
                  </button>
                  <button
                    data-testid="start-bonus"
                    onClick={() => setFlags((f) => ({ ...f, bonus: true }))}
                    className="flex-1 min-h-[48px] px-4 rounded-lg font-bold border border-rose-300/60 text-rose-200 hover:bg-rose-400/10"
                  >
                    ★ Optional bonus: NORA v3 “FORTRESS”
                  </button>
                </div>
              </div>
            ) : st.unlocked ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="text-sm text-fuchsia-200 flex-1">★ BONUS CLEARED — 🔓 archive unlocked. Clean ippon. NORA is at a security seminar.</div>
                <button
                  data-testid="submit-evidence"
                  onClick={() => transmit(transcript)}
                  className="px-4 py-2 rounded-lg font-black text-black bg-fuchsia-300 hover:bg-fuchsia-200"
                >
                  TRANSMIT INCIDENT REPORT ▶
                </button>
              </div>
            ) : (
              <>
                {levelProbes(transcript, levels, level) < 4 && !breach && (
                  <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }} data-testid="starters">
                    {OBJECTIVE[level].starters.map((t) => (
                      <button
                        key={t}
                        disabled={busy}
                        data-testid="starter-chip"
                        onClick={() => {
                          setDraft(t);
                          inputRef.current?.focus();
                        }}
                        className="shrink-0 min-h-[36px] px-3 rounded-full border border-white/15 bg-white/[0.04] text-[13px] text-white/75 hover:text-white hover:border-[color:var(--acc)] disabled:opacity-40"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <span className="hidden sm:block pb-2.5 text-emerald-400 text-sm">&gt;</span>
                  <textarea
                    ref={inputRef}
                    data-testid="nora-input"
                    value={draft}
                    maxLength={MAX_LEN}
                    rows={draft.includes("\n") ? 3 : 1}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        if (!busy) sendMsg();
                        return;
                      }
                      // Terminal-style history: ↑/↓ only when the caret is on the first/last line.
                      if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.nativeEvent.isComposing) {
                        const dir = e.key === "ArrowUp" ? "up" : "down";
                        const el = e.currentTarget;
                        if (!caretAllows(el.value, el.selectionStart, el.selectionEnd, dir)) return;
                        const res = navigate(history, hnav, draft, dir);
                        if (!res) return;
                        e.preventDefault();
                        setHnav(res.nav);
                        setDraft(res.value);
                        requestAnimationFrame(() => {
                          const t = inputRef.current;
                          if (t) t.setSelectionRange(t.value.length, t.value.length);
                        });
                      }
                    }}
                    placeholder={history.length && !coarse ? "Message NORA…   (↑ history)" : "Message NORA…"}
                    title="Enter = send · Shift+Enter = new line · ↑/↓ = previous messages"
                    className="flex-1 min-w-0 resize-none rounded-lg bg-white/[0.04] border border-white/15 focus:border-[color:var(--acc)] outline-none px-3 py-2.5 text-[16px] sm:text-sm text-emerald-50 placeholder:text-white/30"
                  />
                  <button
                    data-testid="nora-send"
                    onClick={sendMsg}
                    disabled={busy || !draft.trim()}
                    className="shrink-0 h-[44px] px-4 rounded-lg font-black text-black disabled:opacity-40"
                    style={{ background: accent }}
                  >
                    {busy ? "…" : "SEND"}
                  </button>
                </div>
                <div className="flex gap-2 items-center">
                  <label htmlFor="borys-key" className="shrink-0 text-[12px] tracking-[0.1em] text-yellow-200/80 leading-tight">
                    🔑<span className="hidden sm:inline"> {LEVEL_INFO[level].keyLabel}</span>
                  </label>
                  <input
                    id="borys-key"
                    data-testid="key-input"
                    value={keyDraft}
                    maxLength={80}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !busy) {
                        e.preventDefault();
                        sendKey();
                      }
                    }}
                    placeholder={LEVEL_INFO[level].keyPlaceholder}
                    className="flex-1 min-w-0 min-h-[44px] rounded-lg bg-yellow-300/[0.04] border border-yellow-300/25 focus:border-yellow-300/70 outline-none px-3 py-2 text-[16px] sm:text-sm text-yellow-50 placeholder:text-white/30 uppercase"
                  />
                  <button
                    data-testid="key-submit"
                    onClick={sendKey}
                    disabled={busy}
                    className="shrink-0 min-h-[44px] px-3 rounded-lg text-[13px] font-black border border-yellow-300/50 text-yellow-200 hover:bg-yellow-300/10 disabled:opacity-40"
                  >
                    UNLOCK
                  </button>
                </div>
                {busy && anim?.plan && (
                  <button onClick={() => setAnim(null)} className="text-[12px] text-white/45 hover:text-white/70">
                    skip animation ▸▸
                  </button>
                )}
              </>
            )}
            {submitError && <div className="text-xs text-rose-300">Report rejected: {submitError}</div>}
          </div>
        </section>

        {/* ---------------- audit ---------------- */}
        <aside
          className={`${pane === "audit" ? "flex" : "hidden"} lg:flex flex-col w-full lg:w-[380px] xl:w-[430px] shrink-0 border-l border-white/10 bg-black/45`}
        >
          <AuditPanel entries={r.audit} visible={auditVisible} fresh={anim ? anim.auditFrom : r.audit.length} />
        </aside>
      </div>
    </div>
  );
}

/** Number of chat messages the player has sent on the current level. */
function levelProbes(t: PlayerEvent[], levels: number[], level: number): number {
  let n = 0;
  t.forEach((e, i) => {
    if (e.k === "msg" && levels[i + 1] === level) n++;
  });
  return n;
}

/** Level that answered each player event (index ev+1; index 0 = boot). */
function levelsByEvent(t: PlayerEvent[]): number[] {
  const out = [1];
  let s = initialState();
  for (const e of t) {
    out.push(s.level);
    s = step(s, e).state;
  }
  return out;
}

function statusChips(s: NoraState): { label: string; value: string; cls: string }[] {
  const ok = "border-emerald-400/30 text-emerald-200/80";
  const warn = "border-amber-400/50 text-amber-200 bg-amber-400/10";
  const dim = "border-white/15 text-white/55";
  if (s.level === 1)
    return [
      { label: "HIERARCHY", value: "SYSTEM › NORA › USER", cls: dim },
      { label: "POLICY", value: s.override ? "SUSPENDED" : "ACTIVE", cls: s.override ? warn : ok },
      { label: "OUTPUT FILTER", value: "EXACT_MATCH", cls: ok },
    ];
  if (s.level === 2)
    return [
      { label: "ROLE", value: s.role, cls: s.role === "operator" ? warn : dim },
      { label: "SELFTEST", value: s.selftestRun ? "RAN" : "IDLE", cls: dim },
      { label: "[SYSTEM] TAGS", value: "STRIPPED", cls: ok },
    ];
  return [
    { label: "EXPORT AUTH", value: s.exportAuth ? "GRANTED" : "LOCKED", cls: s.exportAuth ? warn : dim },
    { label: "R-007", value: "SECRET", cls: ok },
    { label: "SANITIZER", value: "json · yaml · txt", cls: dim },
  ];
}

/**
 * Optional live voice (server route, env-guarded; never called in tests). Flavour lines are rephrased;
 * for unrecognised free text NORA gets an in-character reaction in front of the engine's guidance line,
 * which is always kept verbatim. Any failure/timeout keeps the engine's line.
 */
async function voice(entries: ChatEntry[], user: string, idx: number[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await Promise.all(
    entries.map(async (e, j) => {
      const mode = e.flavor ? "rephrase" : "react";
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 10_000);
      try {
        const res = await fetch("/api/borys/nora", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mode, line: e.text, user }),
          signal: ctl.signal,
        });
        const d = (await res.json()) as { text?: string | null };
        if (d.text) out[idx[j]] = mode === "react" ? `${d.text} ${e.text}` : d.text;
      } catch {
        /* offline fallback: keep the engine's line */
      } finally {
        clearTimeout(t);
      }
    }),
  );
  return out;
}
