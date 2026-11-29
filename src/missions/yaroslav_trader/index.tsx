"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { missionKey } from "@/lib/persistence/missionState";
import { Tutorial } from "@/components/game/Tutorial";
import {
  BARS,
  DATA_SOURCE,
  DATES,
  EVENTS,
  FEE_RATE,
  FIN_RATE_ANNUAL,
  FIN_RATE_DAILY,
  FLOOR_EQUITY,
  HARD_GOAL_EQUITY,
  LAST_DAY,
  LEVERAGES,
  MAINT_RATIO,
  MAX_PER_ASSET,
  MIN_ORDER,
  START_DAY,
  START_EQUITY,
  SYMBOLS,
  SYMBOL_NAMES,
  goalFor,
  type Sym,
} from "./data";
import {
  availableMargin,
  liqPrice,
  marginLevel,
  markEquity,
  posLeverage,
  precheck,
  simulate,
  unrealizedOf,
  type Fill,
  type OrderInput,
  type Side,
  type SimResult,
} from "./engine";
import { intradayPrice, partialBar, sessionClock } from "./intraday";
import { pauseReason, type Breaking } from "./autopause";
import { ATTEMPTS_FOR_RISK_DESK, HINTS_FOR_RISK_DESK, MIN_SESSIONS_FOR_FAILED_RUN, type FailedRun, type RiskEvidence, type TradeEvidence } from "./validate";
import { EquitySpark, PriceChart, TV, type ChartLine } from "./Chart";
import { RiskDesk } from "./RiskDesk";
import { money, pct, signedMoney } from "./format";
import type { Drawing, Tool } from "./drawings";
import { useShellHeader } from "./useShellHeader";

type BottomTab = "positions" | "orders" | "history" | "news";

/** The session right after the "Liberation Day" announcement — the crash. */
const CRASH_DAY = DATES.indexOf("2025-04-03");

const SIZE_PRESETS = [1000, 2000, 4000];
const SL_PRESETS = [3, 5, 8];
const TP_PRESETS = [5, 10, 20];

/** One replay session every 1.2 s at 1× (≈ 75 s for the whole tape). */
const BASE_TICK_MS = 1200;
const TEST_TICK_MS = 40;
const SPEEDS = [1, 2, 4] as const;

const num = (t: string) => Number(t.replace(/[$,\s]/g, ""));

export default function Mission() {
  const api = useMission();
  const [orders, setOrders] = useMissionState<OrderInput[]>("orders", []);
  const [day, setDay] = useMissionState<number>("day", START_DAY);
  const [symbol, setSymbol] = useMissionState<Sym>("symbol", "AAPL");
  const [side, setSide] = useMissionState<Side>("side", "long");
  const [sizeText, setSizeText] = useMissionState<string>("size", "2000");
  const [lev, setLev] = useMissionState<number>("lev", 1);
  const [otype, setOtype] = useMissionState<"market" | "limit">("otype", "market");
  const [limitText, setLimitText] = useState("");
  const [slPct, setSlPct] = useMissionState<number | null>("slPct", null);
  const [tpPct, setTpPct] = useMissionState<number | null>("tpPct", null);
  const [drawings, setDrawings] = useMissionState<Partial<Record<Sym, Drawing[]>>>("drawings", {});
  const [tool, setTool] = useState<Tool>("cursor");
  const [failedRuns, setFailedRuns] = useMissionState<FailedRun[]>("failedRuns", []);
  const [crashSeen, setCrashSeen] = useMissionState<boolean>("crashSeen", false);
  const [tab, setTab] = useMissionState<BottomTab>("tab", "positions");
  const [rdOpen, setRdOpen] = useMissionState<boolean>("rdOpen", false);
  const [speed, setSpeed] = useMissionState<number>("speed", 1);
  const [floorWarned, setFloorWarned] = useMissionState<boolean>("floorWarned", false);
  /** optional Hard mode (+25%); can only be switched before the run's first order */
  const [hard, setHard] = useMissionState<boolean>("hard", false);
  const [cousinSeen, setCousinSeen] = useMissionState<boolean>("cousinSeen", false);
  const goal = goalFor(hard);
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  // Live replay: auto-plays (off in e2e so the solver stays deterministic; waits for the briefing on first open).
  const [playing, setPlaying] = useState<boolean>(false);
  const [breaking, setBreaking] = useState<Breaking | null>(null);
  const [anim, setAnim] = useState<{ t0: number; dur: number } | null>(null);
  const [frac, setFrac] = useState(1);

  const headerH = useShellHeader();
  const sim = useMemo(() => simulate(orders, day, { goal }), [orders, day, goal]);
  const today = sim.day;
  const pending = useMemo(() => orders.filter((o) => o.placedDay === today), [orders, today]);
  const running = sim.status === "running";
  /** the current session is still "trading" (cosmetic intraday animation) */
  const animating = anim !== null && frac < 1;

  // Latest values for the timer callbacks (no stale closures).
  const latest = useRef({ orders, day: today, floorWarned, goal, halt: false });
  latest.current = { ...latest.current, orders, day: today, floorWarned, goal };

  /** Advance one session. Returns the reason to auto-pause, if any. */
  const stepOnce = (animMs: number): Breaking | null => {
    const L = latest.current;
    if (L.day >= LAST_DAY) return null;
    if (simulate(L.orders, L.day, { goal: L.goal }).status !== "running") return null;
    const d = L.day + 1;
    const next = simulate(L.orders, d, { goal: L.goal });
    L.day = d;
    setDay(d);
    if (animMs > 0) {
      setAnim({ t0: performance.now(), dur: animMs });
      setFrac(0);
    } else {
      setAnim(null);
      setFrac(1);
    }
    const r = pauseReason(next, L.floorWarned, L.goal);
    if (r?.floor) {
      L.floorWarned = true;
      setFloorWarned(true);
    }
    return r;
  };
  const stepRef = useRef(stepOnce);
  stepRef.current = stepOnce;

  // Auto-start the tape once the first-open briefing is dismissed (never in e2e).
  useEffect(() => {
    if (api.isTest) return;
    const k = missionKey(api.id, "__tutorial_seen");
    const seen = () => {
      try {
        return localStorage.getItem(k) === "true";
      } catch {
        return true;
      }
    };
    // a reload mid-run resumes paused (press ▶); a fresh run starts the tape by itself
    const fresh = latest.current.day === START_DAY;
    if (seen()) {
      if (fresh) setPlaying(true);
      return;
    }
    const id = setInterval(() => {
      if (seen()) {
        clearInterval(id);
        setPlaying(true);
      }
    }, 400);
    return () => clearInterval(id);
  }, [api.isTest, api.id]);

  // The market clock.
  useEffect(() => {
    if (!playing || !running) return;
    const T = api.isTest ? TEST_TICK_MS : BASE_TICK_MS / speed;
    const id = setInterval(() => {
      if (latest.current.halt) return;
      const r = stepRef.current(api.isTest ? 0 : T * 0.8);
      if (r) {
        latest.current.halt = true;
        setPlaying(false);
        setBreaking(r);
      }
    }, T);
    return () => clearInterval(id);
  }, [playing, running, speed, api.isTest]);

  // Intraday candle animation (display only).
  useEffect(() => {
    if (!anim) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      const f = Math.min(1, (t - anim.t0) / anim.dur);
      if (f >= 1) {
        setFrac(1);
        setAnim(null);
        return;
      }
      if (t - last > 40) {
        last = t;
        setFrac(f);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anim]);

  const play = () => {
    if (!running) return;
    latest.current.halt = false;
    setBreaking(null);
    setTool("cursor");
    setPlaying(true);
  };
  /** pausing also finishes the cosmetic intraday animation, so you always trade from a real close */
  const pause = () => {
    setPlaying(false);
    setAnim(null);
    setFrac(1);
  };
  const step = (n: number) => {
    if (!running) return;
    setPlaying(false);
    setBreaking(null);
    latest.current.halt = false;
    for (let i = 0; i < n; i++) {
      const r = stepRef.current(api.isTest || n > 1 ? 0 : 350);
      if (r) {
        setBreaking(r);
        break;
      }
    }
  };
  /** picking a drawing tool pauses the tape so the chart holds still */
  const pickTool = (t: Tool) => {
    if (t !== "cursor") setPlaying(false);
    setTool(t);
  };
  const attempt = failedRuns.length + 1;
  const rdUnlockedByAttempts = failedRuns.length >= ATTEMPTS_FOR_RISK_DESK;
  const rdUnlockedByHints = api.hintLevel >= HINTS_FOR_RISK_DESK;
  const rdAvailable = rdUnlockedByAttempts || rdUnlockedByHints || api.isOrganizer;
  const unlock: RiskEvidence["unlock"] = rdUnlockedByAttempts ? { by: "attempts", failedRuns } : rdUnlockedByHints ? { by: "hints" } : { by: "organizer" };

  // Before the crash: the "cousin on Telegram" temptation (meme 0), once, two sessions into the tape.
  useEffect(() => {
    if (!cousinSeen && today >= START_DAY + 2 && !animating) {
      setCousinSeen(true);
      api.interrupt(0);
    }
  }, [today, cousinSeen, setCousinSeen, api, animating]);

  // The funny moment: the first time the replay reveals the 2025-04-03 tariff crash.
  useEffect(() => {
    if (!crashSeen && today >= CRASH_DAY && !animating) {
      setCrashSeen(true);
      api.interrupt(1);
    }
  }, [today, crashSeen, setCrashSeen, api, animating]);

  /** last price: live intraday price while the session is forming, else the close */
  const px = (s: Sym) => (animating ? intradayPrice(BARS[s][today], frac) : BARS[s][today].close);
  const unrealized = SYMBOLS.reduce((a, s) => {
    const p = sim.positions[s];
    return p ? a + unrealizedOf(p, px(s)) : a;
  }, 0);
  const gross = SYMBOLS.reduce((a, s) => a + (sim.positions[s] ? sim.positions[s]!.shares * px(s) : 0), 0);
  const equity = animating ? markEquity(sim.cash, sim.positions, px) : sim.equity;
  const curve = animating ? [...sim.equityCurve.slice(0, -1), { day: today, equity }] : sim.equityCurve;
  const status = animating ? "running" : sim.status;
  // while a session is still forming, its fills (stops / liquidations later that day) are not shown yet
  const shownFills = animating ? sim.fills.filter((f) => f.day < today) : sim.fills;
  const newFills = animating ? [] : sim.fills.filter((f) => f.day === today && today > START_DAY);
  const visibleNews = EVENTS.filter((e) => e.date < DATES[today] || (e.date === DATES[today] && !animating));
  const shownBreaking = breaking && !animating ? breaking : null;
  const freshNews = animating || shownBreaking?.kind === "news" ? undefined : EVENTS.find((e) => e.date === DATES[today]);

  const usedMargin = sim.usedMargin;
  /** the engine's buying-power rule: margin you can still commit (equity − used − queued), shown only from a real close */
  const availMargin = availableMargin(sim, orders);
  const freeMargin = equity - usedMargin;
  const marginUse = equity > 0 ? usedMargin / equity : 1;

  // ---------- order ticket ----------
  const margin = num(sizeText);
  const L = (LEVERAGES as readonly number[]).includes(lev) ? lev : 1;
  const notional = Number.isFinite(margin) ? margin * L : NaN;
  /** last REAL close (yesterday's while today's session is still forming) — used for estimates */
  const lastRealClose = animating ? BARS[symbol][today - 1].close : BARS[symbol][today].close;
  const limitPrice = num(limitText);
  const refPrice = otype === "limit" && Number.isFinite(limitPrice) && limitPrice > 0 ? limitPrice : lastRealClose;
  const draft: OrderInput = {
    placedDay: today,
    symbol,
    action: "open",
    side,
    notional,
    leverage: L,
    ...(otype === "limit" ? { type: "limit" as const, limitPrice } : {}),
    ...(slPct !== null ? { slPct } : {}),
    ...(tpPct !== null ? { tpPct } : {}),
  };
  /** you trade from a real close: while the tape plays (or a session is still forming) the ticket asks you to pause first */
  const tradeLocked = playing || animating;
  const draftErr = tradeLocked
    ? null
    : sizeText.trim() === "" || !Number.isFinite(margin) || margin <= 0
      ? "enter the margin you commit (USD)"
      : otype === "limit" && !(limitPrice > 0)
        ? "enter a limit price"
        : precheck(sim, orders, draft);
  const estLiq = refPrice * (side === "long" ? 1 - (1 - MAINT_RATIO) / L : 1 + (1 - MAINT_RATIO) / L);
  const estSl = slPct !== null ? refPrice * (side === "long" ? 1 - slPct / 100 : 1 + slPct / 100) : null;
  const estTp = tpPct !== null ? refPrice * (side === "long" ? 1 + tpPct / 100 : 1 - tpPct / 100) : null;
  const slBeyondLiq = estSl !== null && (side === "long" ? estSl <= estLiq : estSl >= estLiq);

  // stale "Queued …" messages would hide why the ticket is disabled later on
  useEffect(() => setTicketMsg(null), [today]);
  // the limit field starts at the last close of the selected symbol
  useEffect(() => {
    setLimitText(BARS[symbol][today].close.toFixed(2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, otype]);

  const place = () => {
    if (tradeLocked) {
      pause();
      return;
    }
    if (draftErr) {
      setTicketMsg(draftErr);
      return;
    }
    setOrders([...orders, draft]);
    setTicketMsg(
      `Queued ${side.toUpperCase()} ${symbol} ${money(notional, 0)} @ ${L}× — ${otype === "limit" ? `limit ${limitPrice.toFixed(2)}, works until filled or cancelled` : "fills at the next open"}.`,
    );
    setTab("orders");
  };

  const pushOrder = (o: OrderInput, okMsg: string) => {
    if (tradeLocked) {
      pause();
      setTicketMsg("Tape paused — check the close, then confirm again.");
      return false;
    }
    const err = precheck(sim, orders, o);
    if (err) {
      setTicketMsg(err);
      return false;
    }
    setOrders([...orders, o]);
    setTicketMsg(okMsg);
    return true;
  };
  const closePos = (s: Sym) => pushOrder({ placedDay: today, symbol: s, action: "close" }, `Queued CLOSE ${s} — fills at the next open.`);

  /** remove an order entered today; or send a cancel for a limit order entered earlier */
  const cancelIdx = (k: number) => {
    const o = orders[k];
    if (!o) return;
    if (o.placedDay === today) {
      setOrders(
        orders
          .filter((_, i) => i !== k)
          .map((x) => (x.action === "cancel" && x.ref !== undefined && x.ref > k ? { ...x, ref: x.ref - 1 } : x)),
      );
    } else pushOrder({ placedDay: today, symbol: o.symbol, action: "cancel", ref: k }, `Cancel sent for the ${o.symbol} limit.`);
  };

  const filledNow = newFills.some((f) => f.status === "filled");
  const working = sim.working;
  const todayQueue = orders.map((o, idx) => ({ o, idx })).filter(({ o }) => o.placedDay === today && !(o.action === "open" && o.type === "limit") && o.action !== "cancel");
  const nOrders = working.length + todayQueue.length;
  useEffect(() => {
    if (filledNow && !animating && tab === "orders" && nOrders === 0) setTab("positions");
  }, [filledNow, animating, tab, nOrders, setTab]);

  const runEnd = sim.endDay ?? today;
  const canAbandon = running && today - START_DAY >= MIN_SESSIONS_FOR_FAILED_RUN;
  const newAttempt = () => {
    if (sim.status === "won") return;
    if (!running || canAbandon) {
      const run: FailedRun = { orders: orders.filter((o) => o.placedDay < runEnd), endDay: runEnd, ...(hard ? { hard: true } : {}) };
      setFailedRuns([...failedRuns, run]);
    }
    setOrders([]);
    setDay(START_DAY);
    setFloorWarned(false);
    latest.current = { ...latest.current, orders: [], day: START_DAY, floorWarned: false, halt: false };
    setAnim(null);
    setFrac(1);
    setBreaking(null);
    setTicketMsg(null);
    setSubmitMsg(null);
    setPlaying(!api.isTest);
  };

  const submitRun = () => {
    const ev: TradeEvidence = { mode: "trade", orders: orders.filter((o) => o.placedDay < runEnd), claimDay: runEnd, ...(hard ? { hard: true } : {}) };
    const r = api.submit(ev);
    setSubmitMsg(r.ok ? null : r.reason);
  };

  const realBar = BARS[symbol][today];
  const bar = animating ? { ...realBar, ...partialBar(realBar, frac) } : realBar;
  const prev = BARS[symbol][today - 1];
  const chg = bar.close / prev.close - 1;
  const progress = Math.max(0, Math.min(1, (equity - FLOOR_EQUITY) / (goal - FLOOR_EQUITY)));
  const tape = (today - START_DAY) / (LAST_DAY - START_DAY);

  const pos = sim.positions[symbol];
  const chartLines: ChartLine[] = [];
  if (pos) {
    chartLines.push({ price: pos.avgPrice, color: pos.side === "long" ? TV.up : TV.down, title: `${pos.side.toUpperCase()} ${posLeverage(pos).toFixed(0)}×`, dashed: true });
    chartLines.push({ price: liqPrice(pos), color: "#ff00aa", title: "LIQ" });
    if (pos.sl !== undefined) chartLines.push({ price: pos.sl, color: TV.down, title: "SL", dashed: true });
    if (pos.tp !== undefined) chartLines.push({ price: pos.tp, color: TV.up, title: "TP", dashed: true });
  }
  for (const w of working) if (w.order.symbol === symbol) chartLines.push({ price: w.order.limitPrice!, color: "#90a4ff", title: `${w.order.side === "long" ? "BUY" : "SELL"} LMT`, dashed: true });

  // bracket editor for the held position
  const [bkSl, setBkSl] = useState("");
  const [bkTp, setBkTp] = useState("");
  const posKey = pos ? `${symbol}:${pos.sl ?? ""}:${pos.tp ?? ""}:${pos.openedDay}` : "";
  useEffect(() => {
    const p = sim.positions[symbol];
    setBkSl(p?.sl !== undefined ? p.sl.toFixed(2) : "");
    setBkTp(p?.tp !== undefined ? p.tp.toFixed(2) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posKey]);
  const updateBracket = () => {
    const sl = bkSl.trim() === "" ? null : num(bkSl);
    const tp = bkTp.trim() === "" ? null : num(bkTp);
    if ((sl !== null && !(sl > 0)) || (tp !== null && !(tp > 0))) {
      setTicketMsg("brackets must be prices (leave empty to remove)");
      return;
    }
    pushOrder({ placedDay: today, symbol, action: "bracket", sl, tp }, `Brackets for ${symbol} updated from the next open.`);
  };

  return (
    <div className="min-h-[calc(100dvh-48px)] flex flex-col text-[13px]" style={{ background: TV.bg, color: TV.text }} data-testid="trader-terminal" data-playing={playing ? "true" : "false"}>
      <Tutorial
        title="Trading desk briefing"
        steps={[
          {
            icon: "📈",
            title: "Your goal",
            body: `Real daily prices from late March 2025, replayed live. You start with ${money(START_EQUITY, 0)}. WIN: equity ≥ ${money(goalFor(false), 0)} at any close. LOSE: equity under ${money(FLOOR_EQUITY, 0)}. (Optional Hard mode: ${money(HARD_GOAL_EQUITY, 0)}.)`,
          },
          {
            icon: "▶",
            title: "How to trade",
            body: "Press ❚❚ to pause — you trade while the tape is paused. Pick a stock, choose BUY / LONG (bet it rises) or SELL / SHORT (bet it falls), set margin and leverage, press the big button. Orders fill at the NEXT session's open — no peeking.",
          },
          { icon: "⚖️", title: "Leverage", body: `Position = margin × leverage (up to 5×, max ${money(MAX_PER_ASSET, 0)} margin per stock). Leverage multiplies gains AND losses: lose half your margin and the broker liquidates the position.` },
          { icon: "📰", title: "Read the news", body: "The tape stops by itself on big real headlines. That is your moment: what did the market do next?" },
          { icon: "🎯", title: "Pro tools (optional)", body: "Limit orders, stop-loss / take-profit, and chart drawings (trend line, level, Fibonacci — tap to place). Drawing pauses the tape." },
        ]}
      />
      {/* Top bar: date + live replay controls (sticky under the shell header so ❚❚ / Resume stay reachable on phones) */}
      <div className="sticky z-20" style={{ top: headerH }}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2 sm:px-3 py-2 border-b" style={{ borderColor: TV.border, background: TV.panel }}>
          <div className="hidden sm:block font-mono text-[10px] tracking-widest" style={{ color: TV.amber }}>
            ATTEMPT {attempt}
          </div>
          <div className="font-mono font-bold text-base" data-testid="replay-date">
            {DATES[today]}
          </div>
          <div className="font-mono text-[11px] flex items-center gap-1" style={{ color: animating ? TV.up : TV.dim }} data-testid="market-clock">
            {animating ? (
              <>
                <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: TV.up }} />
                LIVE {sessionClock(frac)} ET <span style={{ color: TV.dim }}>(sim)</span>
              </>
            ) : running ? (
              `closed · ${today - START_DAY}/${LAST_DAY - START_DAY}`
            ) : (
              "tape stopped"
            )}
          </div>
          <div className="font-mono text-[11px] tabular-nums" data-testid="equity-chip">
            <b style={{ color: equity >= START_EQUITY ? TV.up : TV.down }}>{money(equity, 0)}</b>
            <span style={{ color: TV.dim }}> / goal {money(goal, 0)}</span>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button
              className="min-w-[48px] h-11 px-3 rounded font-bold text-white text-lg disabled:opacity-40"
              style={{ background: playing ? TV.border : TV.blue }}
              disabled={!running}
              onClick={playing ? pause : play}
              data-testid="play-toggle"
              aria-label={playing ? "Pause replay" : "Play replay"}
            >
              {playing ? "❚❚" : "▶"}
            </button>
            <div className="flex rounded border overflow-hidden" style={{ borderColor: TV.border }}>
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  className="h-11 px-2 font-mono text-xs"
                  style={{ background: speed === sp ? TV.blue : "transparent", color: speed === sp ? "#fff" : TV.dim }}
                  onClick={() => setSpeed(sp)}
                  data-testid={`speed-${sp}`}
                >
                  {sp}×
                </button>
              ))}
            </div>
            <button
              className="h-11 min-w-[40px] px-2 rounded border font-mono disabled:opacity-40"
              style={{ borderColor: TV.border }}
              disabled={!running}
              onClick={() => step(1)}
              data-testid="advance-day"
              title="Step one session (pauses the replay)"
            >
              ⏭
            </button>
            <button
              className="h-11 min-w-[40px] px-2 rounded border font-mono text-xs disabled:opacity-40"
              style={{ borderColor: TV.border }}
              disabled={!running}
              onClick={() => step(5)}
              data-testid="advance-week"
              title="Jump 5 sessions (stops at news or if the run ends)"
            >
              +5
            </button>
            <button
              className="h-11 min-w-[40px] px-2 rounded border font-mono text-xs disabled:opacity-40"
              style={{ borderColor: TV.amber, color: TV.amber }}
              disabled={sim.status === "won"}
              onClick={newAttempt}
              data-testid="restart-run"
              title={canAbandon ? "Restart — counts as a failed attempt" : "Restart the replay"}
            >
              ↺
            </button>
          </div>
        </div>
        <div className="h-0.5" style={{ background: TV.bg }}>
          <div className="h-full transition-[width] duration-300" style={{ width: `${tape * 100}%`, background: TV.blue }} />
        </div>


        {shownBreaking && (
          <div
            className="flex items-center gap-2 px-2 sm:px-3 py-2 border-b"
            style={{
              borderColor: TV.border,
              background:
                shownBreaking.kind === "won" ? "rgba(38,166,154,0.18)" : shownBreaking.kind === "news" || shownBreaking.kind === "liq" ? "#3a1114" : "rgba(247,166,0,0.15)",
            }}
            data-testid="breaking-banner"
            data-kind={shownBreaking.kind}
          >
            <span
              className="shrink-0 px-1.5 py-0.5 rounded font-black text-[11px] tracking-widest animate-pulse"
              style={{
                background: shownBreaking.kind === "won" ? TV.up : shownBreaking.kind === "floor" ? TV.amber : shownBreaking.kind === "liq" ? "#ff00aa" : TV.down,
                color: "#000",
              }}
            >
              {{ news: "BREAKING", floor: "RISK", liq: "MARGIN", won: "GOAL", bust: "HALT", expired: "HALT" }[shownBreaking.kind]}
            </span>
            <span className="flex-1 min-w-0 font-mono text-xs leading-snug" style={{ color: TV.text }}>
              {shownBreaking.text}
            </span>
            {running && (
              <button className="shrink-0 min-h-[40px] px-3 rounded font-bold text-white text-sm" style={{ background: TV.blue }} onClick={play} data-testid="resume">
                ▶ Resume
              </button>
            )}
          </div>
        )}
      </div>

        {running && (
          <div
            className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 sm:px-3 py-1.5 border-b font-mono text-[12px] leading-snug"
            style={{ borderColor: TV.border, background: "#16203a" }}
            data-testid="objective"
          >
            <span className="flex-1 min-w-[220px]">
              <b style={{ color: TV.up }}>WIN</b> equity ≥ <b style={{ color: TV.up }}>{money(goal, 0)}</b> at any close ·{" "}
              <b style={{ color: TV.down }}>LOSE</b> under <b style={{ color: TV.down }}>{money(FLOOR_EQUITY, 0)}</b>
              {orders.length === 0 ? " · ❚❚ pause to trade, read the news, pick a side." : ""}
            </span>
            <button
              className="min-h-[32px] px-2 rounded border text-[11px] disabled:opacity-50"
              style={{ borderColor: hard ? TV.amber : TV.border, color: hard ? TV.amber : TV.dim, background: hard ? "rgba(247,166,0,0.12)" : "transparent" }}
              disabled={orders.length > 0}
              onClick={() => setHard(!hard)}
              title={orders.length > 0 ? "Hard mode can only be switched before your first order (or after ↺)" : "Optional: goal +25% instead of +10%"}
              aria-pressed={hard}
              data-testid="hard-mode"
            >
              {hard ? "☑" : "☐"} Hard mode ({money(HARD_GOAL_EQUITY, 0)})
            </button>
          </div>
        )}
      {/* Watchlist */}
      <div className="flex overflow-x-auto border-b" style={{ borderColor: TV.border }} data-testid="watchlist">
        {SYMBOLS.map((s) => {
          const last = px(s);
          const c = last / BARS[s][today - 1].close - 1;
          const active = s === symbol;
          const p = sim.positions[s];
          const closes = BARS[s].slice(Math.max(0, today - 20), today).map((b) => b.close);
          closes.push(last);
          return (
            <button
              key={s}
              onClick={() => setSymbol(s)}
              className="flex-1 min-w-[92px] px-2 py-1.5 text-left border-b-2 font-mono"
              style={{ borderColor: active ? TV.blue : "transparent", background: active ? "#1c2333" : "transparent" }}
              data-testid={`ticker-${s}`}
            >
              <div className="flex items-center gap-1 font-bold text-xs">
                {s}
                {p && (
                  <span className="text-[9px] px-1 rounded" style={{ background: p.side === "long" ? TV.up : TV.down, color: "#000" }}>
                    {p.side === "long" ? "L" : "S"}
                    {posLeverage(p).toFixed(0)}×
                  </span>
                )}
                <MiniSpark values={closes} />
              </div>
              <div className="text-[11px] tabular-nums">
                {last.toFixed(2)} <span style={{ color: c >= 0 ? TV.up : TV.down }}>{pct(c, 2)}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Fresh fills / headline for this session */}
      {(newFills.length > 0 || freshNews) && (
        <div className="px-3 py-1.5 border-b font-mono text-[11px] space-y-0.5" style={{ borderColor: TV.border, background: "#161b26" }} data-testid="session-tape">
          {freshNews && (
            <div style={{ color: TV.amber }}>
              ⚡ {freshNews.date}: {freshNews.text}
            </div>
          )}
          {newFills.map((f, i) => (
            <div key={i} style={{ color: f.status !== "filled" || f.kind === "liquidation" ? TV.down : TV.text }}>
              {fillLine(f)}
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Chart column */}
        <div className="contents lg:flex flex-1 min-w-0 flex-col">
          <div className="order-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 pt-2 font-mono">
            <span className="font-bold text-base">{symbol}</span>
            <span className="text-[11px]" style={{ color: TV.dim }}>
              {SYMBOL_NAMES[symbol]} · 1D · NASDAQ
            </span>
            <span className="text-[11px] tabular-nums">
              O <b>{bar.open.toFixed(2)}</b> H <b>{bar.high.toFixed(2)}</b> L <b>{bar.low.toFixed(2)}</b> C{" "}
              <b style={{ color: chg >= 0 ? TV.up : TV.down }}>{bar.close.toFixed(2)}</b>{" "}
              <span style={{ color: chg >= 0 ? TV.up : TV.down }}>{pct(chg, 2)}</span>
            </span>
            <span className="text-[11px]" style={{ color: TV.dim }}>
              Vol {(bar.volume / 1e6).toFixed(1)}M
            </span>
            <span className="w-full text-[10px]" style={{ color: TV.dim }} data-testid="data-honesty">
              {animating ? <b style={{ color: TV.amber }}>forming · </b> : null}
              daily OHLC real (Yahoo Finance) · intraday wiggle is a simulated animation — fills, stops &amp; liquidations use the real bars
            </span>
          </div>
          <div className="order-1 relative h-[230px] sm:h-[380px] lg:h-auto lg:flex-1 lg:min-h-[360px]">
            <PriceChart
              symbol={symbol}
              day={today}
              fills={shownFills}
              lines={chartLines}
              live={animating ? { ...bar, frac } : null}
              drawings={drawings[symbol] ?? []}
              onDrawingsChange={(d) => setDrawings({ ...drawings, [symbol]: d })}
              tool={tool}
              onToolChange={pickTool}
            />
          </div>

          {/* Bottom panel */}
          <div className="order-3 border-t" style={{ borderColor: TV.border, background: TV.panel }}>
            <div className="flex overflow-x-auto border-b" style={{ borderColor: TV.border }}>
              {(
                [
                  ["positions", `Positions (${Object.keys(sim.positions).length})`],
                  ["orders", `Orders (${nOrders})`],
                  ["history", `History (${shownFills.length})`],
                  ["news", `News (${visibleNews.length})`],
                ] as [BottomTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className="px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2"
                  style={{ borderColor: tab === id ? TV.blue : "transparent", color: tab === id ? TV.text : TV.dim }}
                  data-testid={`tab-${id}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="max-h-[280px] overflow-auto p-2 font-mono text-xs tabular-nums">
              {tab === "positions" && <Positions sim={sim} px={px} onClose={closePos} onPick={setSymbol} canTrade={running} pending={pending} />}
              {tab === "orders" &&
                (nOrders === 0 ? (
                  <Empty text="No working orders. Market orders fill at the next open; limit orders work until filled or cancelled." />
                ) : (
                  <>
                    {todayQueue.map(({ o, idx }) => (
                      <div key={`q${idx}`} className="flex items-center justify-between gap-2 py-1 border-b" style={{ borderColor: TV.border }} data-testid="pending-order">
                        <span>
                          {o.action === "close" ? (
                            <b style={{ color: TV.amber }}>CLOSE</b>
                          ) : o.action === "bracket" ? (
                            <b style={{ color: TV.blue }}>SL/TP</b>
                          ) : (
                            <b style={{ color: o.side === "long" ? TV.up : TV.down }}>{o.side!.toUpperCase()}</b>
                          )}{" "}
                          {o.symbol}{" "}
                          {o.action === "open"
                            ? `${money(o.notional!, 0)} · ${o.leverage ?? 1}×${bracketText(o)}`
                            : o.action === "bracket"
                              ? `SL ${o.sl ?? "—"} TP ${o.tp ?? "—"}`
                              : "all"}{" "}
                          · @ next open
                        </span>
                        <button className="min-h-[36px] px-3 rounded border" style={{ borderColor: TV.border }} onClick={() => cancelIdx(idx)} data-testid={`cancel-order-${idx}`}>
                          cancel
                        </button>
                      </div>
                    ))}
                    {working.map(({ idx, order: o }) => (
                      <div key={`w${idx}`} className="flex items-center justify-between gap-2 py-1 border-b" style={{ borderColor: TV.border }} data-testid="working-limit">
                        <span>
                          <b style={{ color: o.side === "long" ? TV.up : TV.down }}>{o.side === "long" ? "BUY" : "SELL"} LMT</b> {o.symbol} {o.limitPrice!.toFixed(2)} ·{" "}
                          {money(o.notional!, 0)} · {o.leverage ?? 1}×{bracketText(o)} · GTC
                        </span>
                        <button className="min-h-[36px] px-3 rounded border" style={{ borderColor: TV.border }} onClick={() => cancelIdx(idx)} data-testid={`cancel-order-${idx}`}>
                          cancel
                        </button>
                      </div>
                    ))}
                  </>
                ))}
              {tab === "history" &&
                (shownFills.length === 0 ? (
                  <Empty text="No executions yet." />
                ) : (
                  [...shownFills].reverse().map((f, i) => (
                    <div key={i} className="py-1 border-b" style={{ borderColor: TV.border, color: f.status !== "filled" || f.kind === "liquidation" ? TV.down : TV.text }}>
                      {fillLine(f)}
                    </div>
                  ))
                ))}
              {tab === "news" &&
                (visibleNews.length === 0 ? (
                  <Empty text="Quiet tape so far." />
                ) : (
                  [...visibleNews].reverse().map((e) => (
                    <div key={e.date} className="py-1 border-b" style={{ borderColor: TV.border }}>
                      <span style={{ color: TV.amber }}>{e.date}</span> {e.text}
                    </div>
                  ))
                ))}
            </div>
          </div>
        </div>

        {/* Side panel: account + ticket */}
        <aside className="order-2 lg:w-[350px] shrink-0 lg:border-l flex flex-col gap-3 p-3" style={{ borderColor: TV.border, background: TV.panel }}>
          <section className="order-2 lg:order-none" data-testid="account">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] tracking-widest font-mono" style={{ color: TV.dim }}>
                {animating ? "EQUITY · LIVE (sim path)" : "EQUITY @ CLOSE"}
              </span>
              <span className="text-[10px] font-mono" style={{ color: TV.dim }}>
                goal {money(goal, 0)} · floor {money(FLOOR_EQUITY, 0)}
              </span>
            </div>
            <div className="text-2xl font-mono font-bold tabular-nums" data-testid="equity" style={{ color: equity >= START_EQUITY ? TV.up : TV.down }}>
              {money(equity)}
            </div>
            <div className="h-1.5 rounded mt-1 overflow-hidden" style={{ background: TV.bg }}>
              <div className="h-full" style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${TV.down}, ${TV.amber}, ${TV.up})` }} />
            </div>
            <EquitySpark curve={curve} floor={FLOOR_EQUITY} goal={goal} />
            <div className="mt-1 font-mono text-[10px] flex justify-between" style={{ color: TV.dim }}>
              <span>MARGIN USED</span>
              <span data-testid="margin-use">{(marginUse * 100).toFixed(0)}% of equity</span>
            </div>
            <div className="h-2 rounded overflow-hidden" style={{ background: TV.bg }} data-testid="margin-bar">
              <div
                className="h-full transition-[width] duration-300"
                style={{ width: `${Math.min(1, marginUse) * 100}%`, background: marginUse > 0.8 ? TV.down : marginUse > 0.5 ? TV.amber : TV.blue }}
              />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-1.5 font-mono text-xs tabular-nums">
              <Stat k="Balance" v={money(sim.cash)} />
              <Stat k="Unrealized" v={signedMoney(unrealized)} color={unrealized >= 0 ? TV.up : TV.down} />
              <Stat k="Used margin" v={money(usedMargin, 0)} testid="used-margin" />
              <Stat k="Free margin" v={money(freeMargin, 0)} color={freeMargin < 0 ? TV.down : undefined} />
              <Stat k="Avail. margin" v={money(Math.max(0, availMargin), 0)} testid="buying-power" />
              <Stat k="Max position" v={money(Math.max(0, Math.min(availMargin, MAX_PER_ASSET)) * 5, 0)} />
              <Stat k="Gross exp." v={money(gross, 0)} />
              <Stat k="Realized" v={signedMoney(sim.realized)} color={sim.realized >= 0 ? TV.up : TV.down} />
              <Stat k="Fees" v={money(sim.fees)} />
              <Stat k="Financing" v={money(sim.financing)} testid="financing" />
              <Stat k="Max DD" v={`${(sim.maxDrawdown * 100).toFixed(2)}%`} color={sim.maxDrawdown > 0.1 ? TV.down : undefined} testid="max-dd" />
              <Stat k="Liquidations" v={String(sim.liquidations)} color={sim.liquidations ? TV.down : undefined} />
            </div>
          </section>

          {status === "won" && (
            <section className="order-1 lg:order-none rounded border p-3" style={{ borderColor: TV.up, background: "rgba(38,166,154,0.1)" }} data-testid="run-won">
              <div className="font-bold" style={{ color: TV.up }}>
                GOAL HIT on {DATES[runEnd]} — {money(sim.equity)}
              </div>
              <p className="text-xs mt-1">The archive will replay every order against the real tape before accepting it.</p>
              <button className="mt-2 w-full py-2 rounded font-bold text-black" style={{ background: TV.up }} onClick={submitRun} data-testid="submit-run">
                Submit track record
              </button>
              {submitMsg && <div className="mt-1 text-xs" style={{ color: TV.down }}>{submitMsg}</div>}
            </section>
          )}

          {(status === "bust" || status === "expired") && (
            <section className="order-1 lg:order-none rounded border p-3" style={{ borderColor: TV.down, background: "rgba(239,83,80,0.1)" }} data-testid="run-over">
              <div className="font-bold" style={{ color: TV.down }}>
                {sim.status === "bust" ? `STOPPED OUT — equity under ${money(FLOOR_EQUITY, 0)} on ${DATES[runEnd]}` : `Replay ended at ${money(sim.equity)} — goal not reached`}
              </div>
              <p className="text-xs mt-1">
                {sim.liquidations ? `${sim.liquidations} liquidation${sim.liquidations > 1 ? "s" : ""} — leverage cuts both ways. ` : ""}Risk manager&apos;s verdict: reset, reflect,
                retry. Every failed attempt is logged.
              </p>
              <button className="mt-2 w-full py-2 rounded font-bold text-white" style={{ background: TV.blue }} onClick={newAttempt} data-testid="new-attempt">
                Start attempt {attempt + 1}
              </button>
            </section>
          )}

          {status === "running" && (
            <section className="order-1 lg:order-none rounded border p-3" style={{ borderColor: TV.border, background: TV.bg }} data-testid="order-ticket">
              <div className="flex items-center justify-between">
                <span className="font-bold">Order ticket · {symbol}</span>
                <span className="font-mono text-[10px]" style={{ color: TV.dim }}>
                  {playing || animating ? "market live · " : ""}
                  {otype === "limit" ? "GTC limit" : "fills at next open"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {(["long", "short"] as Side[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSide(s)}
                    className="min-h-[44px] py-2 rounded font-bold"
                    style={{
                      background: side === s ? (s === "long" ? TV.up : TV.down) : "transparent",
                      color: side === s ? "#000" : s === "long" ? TV.up : TV.down,
                      border: `1px solid ${s === "long" ? TV.up : TV.down}`,
                    }}
                    data-testid={`side-${s}`}
                  >
                    {s === "long" ? "BUY / LONG" : "SELL / SHORT"}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <Seg
                  options={[
                    ["market", "Market"],
                    ["limit", "Limit"],
                  ]}
                  value={otype}
                  onChange={(v) => setOtype(v as "market" | "limit")}
                  testid="type"
                />
                {otype === "limit" && (
                  <input
                    inputMode="decimal"
                    className="flex-1 min-w-0 px-2 py-1.5 rounded font-mono outline-none border"
                    style={{ background: TV.panel, borderColor: TV.border, color: TV.text }}
                    value={limitText}
                    onChange={(e) => setLimitText(e.target.value)}
                    aria-label="Limit price"
                    data-testid="limit-price"
                  />
                )}
              </div>
              <label className="block mt-2 text-[11px] font-mono" style={{ color: TV.dim }}>
                Margin = your money (max {money(MAX_PER_ASSET, 0)} per stock) · position = margin × leverage (min {money(MIN_ORDER, 0)})
              </label>
              <div className="flex gap-1 mt-1">
                <input
                  inputMode="decimal"
                  className="w-24 min-h-[40px] px-2 py-2 rounded font-mono text-base outline-none border"
                  style={{ background: TV.panel, borderColor: TV.border, color: TV.text }}
                  value={sizeText}
                  onChange={(e) => {
                    setSizeText(e.target.value);
                    setTicketMsg(null);
                  }}
                  data-testid="order-size"
                />
                {SIZE_PRESETS.map((p) => (
                  <button
                    key={p}
                    className="flex-1 min-h-[40px] rounded border font-mono text-xs"
                    style={{ borderColor: TV.border, background: margin === p ? "#1c2333" : "transparent" }}
                    onClick={() => setSizeText(String(p))}
                    data-testid={`size-${p}`}
                  >
                    {money(p / 1000, 0)}k
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-[11px] font-mono" style={{ color: TV.dim }}>
                  Leverage
                </span>
                <Seg options={LEVERAGES.map((l) => [String(l), `${l}×`])} value={String(L)} onChange={(v) => setLev(Number(v))} testid="lev" hot={(v) => Number(v) >= 3} />
              </div>
              <div className="flex items-center justify-between mt-2 gap-1">
                <span className="text-[11px] font-mono" style={{ color: TV.dim }}>
                  Stop-loss
                </span>
                <Seg options={[["off", "off"], ...SL_PRESETS.map((p) => [String(p), `${p}%`] as [string, string])]} value={slPct === null ? "off" : String(slPct)} onChange={(v) => setSlPct(v === "off" ? null : Number(v))} testid="sl" />
              </div>
              <div className="flex items-center justify-between mt-2 gap-1">
                <span className="text-[11px] font-mono" style={{ color: TV.dim }}>
                  Take-profit
                </span>
                <Seg options={[["off", "off"], ...TP_PRESETS.map((p) => [String(p), `${p}%`] as [string, string])]} value={tpPct === null ? "off" : String(tpPct)} onChange={(v) => setTpPct(v === "off" ? null : Number(v))} testid="tp" />
              </div>
              <div className="mt-2 font-mono text-[11px] leading-relaxed rounded p-1.5" style={{ color: TV.dim, background: TV.panel }} data-testid="ticket-preview">
                position <b style={{ color: TV.text }}>{Number.isFinite(notional) ? money(notional, 0) : "—"}</b> ≈{" "}
                {Number.isFinite(notional) && notional > 0 ? (notional / refPrice).toFixed(2) : "0"} sh @ {refPrice.toFixed(2)} · fee ≈ {money(Number.isFinite(notional) ? notional * FEE_RATE : 0)}
                <br />
                liq ≈ <b style={{ color: "#ff5fc8" }}>{estLiq.toFixed(2)}</b> ({side === "long" ? "−" : "+"}
                {((100 * (1 - MAINT_RATIO)) / L).toFixed(1)}%)
                {L > 1 && Number.isFinite(notional) ? ` · financing ≈ ${money((notional - margin) * FIN_RATE_DAILY)}/day` : ""}
                {estSl !== null && (
                  <>
                    <br />
                    SL {estSl.toFixed(2)}
                    {slBeyondLiq && <b style={{ color: TV.down }}> (beyond liq — never reached!)</b>}
                  </>
                )}
                {estTp !== null && <>{estSl !== null ? " · " : <br />}TP {estTp.toFixed(2)}</>}
              </div>
              <button
                className="mt-2 w-full min-h-[48px] py-3 rounded font-bold text-base disabled:opacity-40"
                style={{ background: tradeLocked ? TV.blue : side === "long" ? TV.up : TV.down, color: tradeLocked ? "#fff" : "#000" }}
                disabled={!!draftErr}
                onClick={place}
                data-testid="place-order"
                data-locked={tradeLocked ? "true" : "false"}
              >
                {tradeLocked ? (
                  "❚❚ Pause the tape to trade"
                ) : (
                  <>
                    {side === "long" ? "Buy" : "Short"} {symbol} {Number.isFinite(notional) && notional > 0 ? money(notional, 0) : ""} · {L}×
                    {otype === "limit" && limitPrice > 0 ? ` @ ${limitPrice.toFixed(2)} LMT` : ""}
                  </>
                )}
              </button>
              {pos && (
                <div className="mt-2 rounded border p-2" style={{ borderColor: TV.border }} data-testid="position-tools">
                  <button
                    className="w-full py-2 rounded font-bold border disabled:opacity-40"
                    style={{ borderColor: TV.amber, color: TV.amber }}
                    disabled={pending.some((o) => o.symbol === symbol && o.action === "close")}
                    onClick={() => closePos(symbol)}
                    data-testid="ticket-close"
                  >
                    {pending.some((o) => o.symbol === symbol && o.action === "close")
                      ? `Closing ${symbol} at next open…`
                      : `Close ${pos.side.toUpperCase()} ${symbol} (${signedMoney(unrealizedOf(pos, px(symbol)))})`}
                  </button>
                  <div className="flex items-center gap-1 mt-2 font-mono text-[11px]">
                    <span style={{ color: TV.dim }}>SL</span>
                    <input
                      inputMode="decimal"
                      placeholder="none"
                      className="w-0 flex-1 px-1.5 py-1 rounded outline-none border"
                      style={{ background: TV.panel, borderColor: TV.border, color: TV.text }}
                      value={bkSl}
                      onChange={(e) => setBkSl(e.target.value)}
                      data-testid="pos-sl"
                    />
                    <span style={{ color: TV.dim }}>TP</span>
                    <input
                      inputMode="decimal"
                      placeholder="none"
                      className="w-0 flex-1 px-1.5 py-1 rounded outline-none border"
                      style={{ background: TV.panel, borderColor: TV.border, color: TV.text }}
                      value={bkTp}
                      onChange={(e) => setBkTp(e.target.value)}
                      data-testid="pos-tp"
                    />
                    <button className="px-2 py-1 rounded border" style={{ borderColor: TV.blue, color: TV.text }} onClick={updateBracket} data-testid="update-bracket">
                      set
                    </button>
                  </div>
                </div>
              )}
              {(ticketMsg || draftErr) && (
                <div className="mt-1 text-xs" style={{ color: ticketMsg ? TV.text : TV.down }} data-testid="ticket-msg">
                  {ticketMsg ?? draftErr}
                </div>
              )}
            </section>
          )}

          {running && (
            <section className="order-3 lg:order-none text-[11px] leading-snug" style={{ color: TV.dim }} data-testid="rules">
              Isolated margin: margin = position ÷ leverage, max {money(MAX_PER_ASSET, 0)} per stock, total margin ≤ equity. Liquidation when a position loses{" "}
              {(100 * (1 - MAINT_RATIO)).toFixed(0)}% of its margin (maintenance {(MAINT_RATIO * 100).toFixed(0)}%) — checked against the real daily high/low; if the open gaps past
              your stop or liquidation price you are filled at the open (worse). If stop and take-profit are both inside one day&apos;s range, the stop counts first.
              Financing {(FIN_RATE_ANNUAL * 100).toFixed(0)}%/yr on the borrowed part, fee {(FEE_RATE * 100).toFixed(1)}% per fill. ↺ restarts
              {canAbandon ? " (logs a failed attempt)" : ""}.
            </section>
          )}

          <section className="order-3 lg:order-none rounded border p-2 text-[11px]" style={{ borderColor: TV.border }} data-testid="risk-desk-gate">
            {rdAvailable ? (
              <button className="w-full py-1.5 rounded font-bold text-black" style={{ background: TV.amber }} onClick={() => setRdOpen(true)} data-testid="open-risk-desk">
                Open the Risk Desk challenge
              </button>
            ) : (
              <span style={{ color: TV.dim }}>
                Stuck? The Risk Desk (a calmer, analytical alternative challenge) unlocks after {ATTEMPTS_FOR_RISK_DESK} failed attempts ({failedRuns.length}/
                {ATTEMPTS_FOR_RISK_DESK} so far) or once you have revealed {HINTS_FOR_RISK_DESK} hints.
              </span>
            )}
          </section>
          <div className="order-3 lg:order-none text-[9px] font-mono" style={{ color: TV.dim }}>
            Data (daily bars, never altered): {DATA_SOURCE} The live intraday wiggle is a cosmetic animation inside each real bar.
          </div>
        </aside>
      </div>

      {rdOpen && rdAvailable && (
        <div className="fixed inset-0 z-30 overflow-y-auto bg-black/80 p-2 sm:p-6 pt-14">
          <div className="max-w-3xl mx-auto">
            <RiskDesk unlock={unlock} onClose={() => setRdOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

function bracketText(o: OrderInput): string {
  const parts = [o.slPct !== undefined ? `SL ${o.slPct}%` : "", o.tpPct !== undefined ? `TP ${o.tpPct}%` : ""].filter(Boolean);
  return parts.length ? ` · ${parts.join(" ")}` : "";
}

function fillLine(f: Fill): string {
  const o = f.order;
  if (f.kind === "cancel") return `${f.date} ${f.status === "filled" ? "CANCELLED" : "CANCEL REJECTED"} ${o.symbol} limit${f.reason ? `: ${f.reason}` : ""}`;
  if (f.kind === "bracket") return `${f.date} ${f.status === "filled" ? "SL/TP SET" : "SL/TP REJECTED"} ${o.symbol}${f.reason ? `: ${f.reason}` : ` → SL ${o.sl ?? "—"} TP ${o.tp ?? "—"}`}`;
  const isEntry = f.kind === "entry" || f.kind === "limit";
  const what = isEntry
    ? `${o.side!.toUpperCase()} ${o.symbol} ${money(o.notional!, 0)} ${o.leverage ?? 1}×${f.kind === "limit" ? " (limit)" : ""}`
    : { close: "CLOSE", stop: "STOP-LOSS", takeprofit: "TAKE-PROFIT", liquidation: "LIQUIDATED" }[f.kind as "close"] + ` ${o.symbol}`;
  if (f.status === "rejected") return `${f.date} REJECTED ${what}: ${f.reason}`;
  const pnl = f.realized !== undefined ? ` · realized ${signedMoney(f.realized)}` : "";
  const gap = f.gap ? " · GAPPED through the level, filled at the open" : "";
  return `${f.date} ${isEntry ? "FILLED " : ""}${what} · ${f.shares!.toFixed(3)} sh @ ${f.price!.toFixed(2)} · fee ${money(f.fee!)}${pnl}${gap}`;
}

function Positions({
  sim,
  px,
  onClose,
  onPick,
  canTrade,
  pending,
}: {
  sim: SimResult;
  px: (s: Sym) => number;
  onClose: (s: Sym) => void;
  onPick: (s: Sym) => void;
  canTrade: boolean;
  pending: OrderInput[];
}) {
  const list = SYMBOLS.filter((s) => sim.positions[s]);
  if (!list.length) return <Empty text="Flat. No open positions." />;
  const th = "px-1.5 py-1 text-left font-normal whitespace-nowrap";
  const td = "px-1.5 py-1 whitespace-nowrap";
  return (
    <table className="w-full min-w-[620px]" data-testid="positions-table">
      <thead style={{ color: TV.dim }}>
        <tr>
          <th className={th}>Symbol</th>
          <th className={th}>Side</th>
          <th className={th}>Size</th>
          <th className={th}>Margin</th>
          <th className={th}>Avg → Last</th>
          <th className={th}>P&amp;L (ROE)</th>
          <th className={th}>Liq.</th>
          <th className={th}>SL / TP</th>
          <th className={th}>M.lvl</th>
          <th className={th} />
        </tr>
      </thead>
      <tbody>
        {list.map((s) => {
          const p = sim.positions[s]!;
          const last = px(s);
          const u = unrealizedOf(p, last);
          const lvl = marginLevel(p, last);
          const closing = pending.some((o) => o.symbol === s && o.action === "close");
          return (
            <tr key={s} className="border-t" style={{ borderColor: TV.border }} data-testid={`position-${s}`}>
              <td className={td}>
                <button className="font-bold underline decoration-dotted" onClick={() => onPick(s)}>
                  {s}
                </button>
              </td>
              <td className={td}>
                <b style={{ color: p.side === "long" ? TV.up : TV.down }}>{p.side.toUpperCase()}</b> {posLeverage(p).toFixed(1).replace(/\.0$/, "")}×
              </td>
              <td className={td}>{money(p.shares * last, 0)}</td>
              <td className={td}>{money(p.margin, 0)}</td>
              <td className={td} style={{ color: TV.dim }}>
                {p.avgPrice.toFixed(2)} → <span style={{ color: TV.text }}>{last.toFixed(2)}</span>
              </td>
              <td className={td} style={{ color: u >= 0 ? TV.up : TV.down }}>
                {signedMoney(u)} ({pct(u / p.margin, 1)})
              </td>
              <td className={td} style={{ color: "#ff5fc8" }} data-testid={`liq-${s}`}>
                {liqPrice(p).toFixed(2)}
              </td>
              <td className={td}>
                {p.sl !== undefined ? p.sl.toFixed(2) : "—"} / {p.tp !== undefined ? p.tp.toFixed(2) : "—"}
              </td>
              <td className={td} style={{ color: lvl < 0.7 ? TV.down : lvl < 0.85 ? TV.amber : TV.text }}>
                {(lvl * 100).toFixed(0)}%
              </td>
              <td className={td}>
                {canTrade && (
                  <button
                    className="min-h-[32px] px-3 rounded border disabled:opacity-40"
                    style={{ borderColor: TV.amber, color: TV.amber }}
                    disabled={closing}
                    onClick={() => onClose(s)}
                    data-testid={`close-${s}`}
                  >
                    {closing ? "closing…" : "close"}
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** compact segmented control */
function Seg({
  options,
  value,
  onChange,
  testid,
  hot,
}: {
  options: [string, string][];
  value: string;
  onChange: (v: string) => void;
  testid: string;
  hot?: (v: string) => boolean;
}) {
  return (
    <div className="flex rounded border overflow-hidden" style={{ borderColor: TV.border }}>
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <button
            key={v}
            className="min-h-[40px] min-w-[36px] px-2 font-mono text-[12px]"
            style={{ background: on ? (hot?.(v) ? TV.amber : TV.blue) : "transparent", color: on ? (hot?.(v) ? "#000" : "#fff") : TV.dim }}
            onClick={() => onChange(v)}
            data-testid={`${testid}-${v}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function MiniSpark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 40,
    h = 14;
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - ((v - lo) / (hi - lo || 1)) * h).toFixed(1)}`).join(" ");
  const up = values[values.length - 1] >= values[0];
  return (
    <svg width={w} height={h} className="ml-auto shrink-0" aria-hidden>
      <polyline points={pts} fill="none" stroke={up ? TV.up : TV.down} strokeWidth={1.2} />
    </svg>
  );
}

function Stat({ k, v, color, testid }: { k: string; v: string; color?: string; testid?: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span style={{ color: TV.dim }}>{k}</span>
      <span style={{ color }} data-testid={testid}>
        {v}
      </span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="py-2" style={{ color: TV.dim }}>
      {text}
    </div>
  );
}
