"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import {
  BARS,
  DATA_SOURCE,
  DATES,
  EVENTS,
  FEE_RATE,
  FLOOR_EQUITY,
  GOAL_EQUITY,
  LAST_DAY,
  MAX_PER_ASSET,
  MIN_ORDER,
  START_DAY,
  START_EQUITY,
  SYMBOLS,
  SYMBOL_NAMES,
  type Sym,
} from "./data";
import { markEquity, precheck, simulate, unrealizedOf, type Fill, type OrderInput, type Side, type SimResult } from "./engine";
import { intradayPrice, partialBar, sessionClock } from "./intraday";
import { pauseReason, type Breaking } from "./autopause";
import { ATTEMPTS_FOR_RISK_DESK, MIN_SESSIONS_FOR_FAILED_RUN, type FailedRun, type RiskEvidence, type TradeEvidence } from "./validate";
import { EquitySpark, PriceChart, TV } from "./Chart";
import { RiskDesk } from "./RiskDesk";
import { money, pct, signedMoney } from "./format";

type BottomTab = "positions" | "orders" | "history" | "news";

/** The session right after the "Liberation Day" announcement — the crash. */
const CRASH_DAY = DATES.indexOf("2025-04-03");

const SIZE_PRESETS = [1000, 2000, 4000];

/** One replay session every 1.2 s at 1× (≈ 75 s for the whole tape). */
const BASE_TICK_MS = 1200;
const TEST_TICK_MS = 40;
const SPEEDS = [1, 2, 4] as const;

export default function Mission() {
  const api = useMission();
  const [orders, setOrders] = useMissionState<OrderInput[]>("orders", []);
  const [day, setDay] = useMissionState<number>("day", START_DAY);
  const [symbol, setSymbol] = useMissionState<Sym>("symbol", "AAPL");
  const [side, setSide] = useMissionState<Side>("side", "long");
  const [sizeText, setSizeText] = useMissionState<string>("size", "2000");
  const [failedRuns, setFailedRuns] = useMissionState<FailedRun[]>("failedRuns", []);
  const [crashSeen, setCrashSeen] = useMissionState<boolean>("crashSeen", false);
  const [tab, setTab] = useMissionState<BottomTab>("tab", "positions");
  const [rdOpen, setRdOpen] = useMissionState<boolean>("rdOpen", false);
  const [speed, setSpeed] = useMissionState<number>("speed", 1);
  const [floorWarned, setFloorWarned] = useMissionState<boolean>("floorWarned", false);
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  // Live replay: auto-plays (off in e2e so the solver stays deterministic).
  const [playing, setPlaying] = useState<boolean>(!api.isTest);
  const [breaking, setBreaking] = useState<Breaking | null>(null);
  const [anim, setAnim] = useState<{ t0: number; dur: number } | null>(null);
  const [frac, setFrac] = useState(1);

  const sim = useMemo(() => simulate(orders, day), [orders, day]);
  const today = sim.day;
  const pending = useMemo(() => orders.filter((o) => o.placedDay === today), [orders, today]);
  const running = sim.status === "running";
  /** the current session is still "trading" (cosmetic intraday animation) */
  const animating = anim !== null && frac < 1;

  // Latest values for the timer callbacks (no stale closures).
  const latest = useRef({ orders, day: today, floorWarned, halt: false });
  latest.current = { ...latest.current, orders, day: today, floorWarned };

  /** Advance one session. Returns the reason to auto-pause, if any. */
  const stepOnce = (animMs: number): Breaking | null => {
    const L = latest.current;
    if (L.day >= LAST_DAY) return null;
    if (simulate(L.orders, L.day).status !== "running") return null;
    const d = L.day + 1;
    const next = simulate(L.orders, d);
    L.day = d;
    setDay(d);
    if (animMs > 0) {
      setAnim({ t0: performance.now(), dur: animMs });
      setFrac(0);
    } else {
      setAnim(null);
      setFrac(1);
    }
    const r = pauseReason(next, L.floorWarned);
    if (r?.floor) {
      L.floorWarned = true;
      setFloorWarned(true);
    }
    return r;
  };
  const stepRef = useRef(stepOnce);
  stepRef.current = stepOnce;

  useEffect(() => {
    if (api.isTest) setPlaying(false);
  }, [api.isTest]);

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
    setPlaying(true);
  };
  const pause = () => setPlaying(false);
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
  const attempt = failedRuns.length + 1;
  const rdUnlockedByAttempts = failedRuns.length >= ATTEMPTS_FOR_RISK_DESK;
  const rdAvailable = rdUnlockedByAttempts || api.isOrganizer;
  const unlock: RiskEvidence["unlock"] = rdUnlockedByAttempts ? { by: "attempts", failedRuns } : { by: "organizer" };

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
  const newFills = sim.fills.filter((f) => f.day === today && today > START_DAY);
  const visibleNews = EVENTS.filter((e) => e.date < DATES[today] || (e.date === DATES[today] && !animating));
  const shownBreaking = breaking && !animating ? breaking : null;
  const freshNews = animating || shownBreaking?.kind === "news" ? undefined : EVENTS.find((e) => e.date === DATES[today]);

  const notional = Number(sizeText.replace(/[$,\s]/g, ""));
  /** last REAL close (yesterday's while today's session is still forming) — used for the share estimate */
  const lastRealClose = animating ? BARS[symbol][today - 1].close : BARS[symbol][today].close;
  const draft: OrderInput = { placedDay: today, symbol, action: "open", side, notional };
  const draftErr = sizeText.trim() === "" || !Number.isFinite(notional) ? "enter a dollar size" : precheck(sim, pending, draft);

  const place = () => {
    if (draftErr) {
      setTicketMsg(draftErr);
      return;
    }
    setOrders([...orders, draft]);
    setTicketMsg(`Queued ${side.toUpperCase()} ${symbol} ${money(notional, 0)} — fills at the next open.`);
    setTab("orders");
  };

  const closePos = (s: Sym) => {
    const o: OrderInput = { placedDay: today, symbol: s, action: "close" };
    const err = precheck(sim, pending, o);
    if (err) {
      setTicketMsg(err);
      return;
    }
    setOrders([...orders, o]);
    setTicketMsg(`Queued CLOSE ${s} — fills at the next open.`);
  };

  const cancel = (idx: number) => {
    const k = orders.indexOf(pending[idx]);
    if (k >= 0) setOrders(orders.filter((_, i) => i !== k));
  };

  // stale "Queued …" messages would hide why the ticket is disabled later on
  useEffect(() => setTicketMsg(null), [today]);
  const filledNow = newFills.some((f) => f.status === "filled");
  useEffect(() => {
    if (filledNow && !animating && tab === "orders" && pending.length === 0) setTab("positions");
  }, [filledNow, animating, tab, pending.length, setTab]);

  const runEnd = sim.endDay ?? today;
  const canAbandon = running && today - START_DAY >= MIN_SESSIONS_FOR_FAILED_RUN;
  const newAttempt = () => {
    if (sim.status === "won") return;
    if (!running || canAbandon) {
      const run: FailedRun = { orders: orders.filter((o) => o.placedDay < runEnd), endDay: runEnd };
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
    const ev: TradeEvidence = { mode: "trade", orders: orders.filter((o) => o.placedDay < runEnd), claimDay: runEnd };
    const r = api.submit(ev);
    setSubmitMsg(r.ok ? null : r.reason);
  };

  const realBar = BARS[symbol][today];
  const bar = animating ? { ...realBar, ...partialBar(realBar, frac) } : realBar;
  const prev = BARS[symbol][today - 1];
  const chg = bar.close / prev.close - 1;
  const progress = Math.max(0, Math.min(1, (equity - FLOOR_EQUITY) / (GOAL_EQUITY - FLOOR_EQUITY)));
  const tape = (today - START_DAY) / (LAST_DAY - START_DAY);

  return (
    <div className="min-h-[calc(100dvh-48px)] flex flex-col text-[13px]" style={{ background: TV.bg, color: TV.text }} data-testid="trader-terminal" data-playing={playing ? "true" : "false"}>
      {/* Top bar: date + live replay controls (sticky under the shell header so ❚❚ / Resume stay reachable on phones) */}
      <div className="sticky top-[45px] z-20">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2 sm:px-3 py-2 border-b" style={{ borderColor: TV.border, background: TV.panel }}>
        <div className="font-mono text-[10px] tracking-widest" style={{ color: TV.amber }}>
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
          <span style={{ color: TV.dim }}> / goal {money(GOAL_EQUITY, 0)}</span>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            className="min-w-[44px] h-9 px-3 rounded font-bold text-white disabled:opacity-40"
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
                className="h-9 px-2 font-mono text-xs"
                style={{ background: speed === sp ? TV.blue : "transparent", color: speed === sp ? "#fff" : TV.dim }}
                onClick={() => setSpeed(sp)}
                data-testid={`speed-${sp}`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            className="h-9 px-2 rounded border font-mono disabled:opacity-40"
            style={{ borderColor: TV.border }}
            disabled={!running}
            onClick={() => step(1)}
            data-testid="advance-day"
            title="Step one session (pauses the replay)"
          >
            ⏭
          </button>
          <button
            className="h-9 px-2 rounded border font-mono text-xs disabled:opacity-40"
            style={{ borderColor: TV.border }}
            disabled={!running}
            onClick={() => step(5)}
            data-testid="advance-week"
            title="Jump 5 sessions (stops at news or if the run ends)"
          >
            +5
          </button>
          <button
            className="h-9 px-2 rounded border font-mono text-xs disabled:opacity-40"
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

      {!shownBreaking && orders.length === 0 && running && (
        <div className="px-2 sm:px-3 py-1.5 border-b font-mono text-[11px] leading-snug" style={{ borderColor: TV.border, background: "#16203a" }} data-testid="objective">
          <b style={{ color: TV.amber }}>GOAL</b> turn {money(START_EQUITY, 0)} into <b style={{ color: TV.up }}>{money(GOAL_EQUITY, 0)}</b> at any close · under{" "}
          <b style={{ color: TV.down }}>{money(FLOOR_EQUITY, 0)}</b> = bust. Tap a stock → LONG/SHORT → size → place (fills next open). ❚❚ to think.
        </div>
      )}

      {shownBreaking && (
        <div
          className="flex items-center gap-2 px-2 sm:px-3 py-2 border-b"
          style={{
            borderColor: TV.border,
            background: shownBreaking.kind === "won" ? "rgba(38,166,154,0.18)" : shownBreaking.kind === "news" ? "#3a1114" : "rgba(247,166,0,0.15)",
          }}
          data-testid="breaking-banner"
          data-kind={shownBreaking.kind}
        >
          <span
            className="shrink-0 px-1.5 py-0.5 rounded font-black text-[11px] tracking-widest animate-pulse"
            style={{ background: shownBreaking.kind === "won" ? TV.up : shownBreaking.kind === "floor" ? TV.amber : TV.down, color: "#000" }}
          >
            {shownBreaking.kind === "news" ? "BREAKING" : shownBreaking.kind === "floor" ? "RISK" : shownBreaking.kind === "won" ? "GOAL" : "HALT"}
          </span>
          <span className="flex-1 min-w-0 font-mono text-xs leading-snug" style={{ color: TV.text }}>
            {shownBreaking.text}
          </span>
          {running && (
            <button className="shrink-0 h-8 px-3 rounded font-bold text-white text-xs" style={{ background: TV.blue }} onClick={play} data-testid="resume">
              ▶ Resume
            </button>
          )}
        </div>
      )}
      </div>

      {/* Ticker strip */}
      <div className="flex overflow-x-auto border-b" style={{ borderColor: TV.border }}>
        {SYMBOLS.map((s) => {
          const last = px(s);
          const c = last / BARS[s][today - 1].close - 1;
          const active = s === symbol;
          const pos = sim.positions[s];
          return (
            <button
              key={s}
              onClick={() => setSymbol(s)}
              className="flex-1 min-w-[84px] px-2 py-1.5 text-left border-b-2 font-mono"
              style={{ borderColor: active ? TV.blue : "transparent", background: active ? "#1c2333" : "transparent" }}
              data-testid={`ticker-${s}`}
            >
              <div className="flex items-center gap-1 font-bold text-xs">
                {s}
                {pos && (
                  <span className="text-[9px] px-1 rounded" style={{ background: pos.side === "long" ? TV.up : TV.down, color: "#000" }}>
                    {pos.side === "long" ? "L" : "S"}
                  </span>
                )}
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
            <div key={i} style={{ color: f.status === "filled" ? TV.text : TV.down }}>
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
              daily OHLC real (Yahoo Finance) · intraday wiggle is a simulated animation — fills use the real next open
            </span>
          </div>
          <div className="order-1 relative h-[260px] sm:h-[380px] lg:h-auto lg:flex-1 lg:min-h-[360px]">
            <PriceChart
              symbol={symbol}
              day={today}
              fills={sim.fills}
              position={sim.positions[symbol]}
              live={animating ? { ...bar, frac } : null}
            />
          </div>

          {/* Bottom panel */}
          <div className="order-3 border-t" style={{ borderColor: TV.border, background: TV.panel }}>
            <div className="flex overflow-x-auto border-b" style={{ borderColor: TV.border }}>
              {(
                [
                  ["positions", `Positions (${Object.keys(sim.positions).length})`],
                  ["orders", `Pending (${pending.length})`],
                  ["history", `History (${sim.fills.length})`],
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
            <div className="max-h-[260px] overflow-y-auto p-2 font-mono text-xs tabular-nums">
              {tab === "positions" && <Positions sim={sim} px={px} onClose={closePos} canTrade={running} pending={pending} />}
              {tab === "orders" &&
                (pending.length === 0 ? (
                  <Empty text="No pending orders. Orders placed now fill at the next session's open." />
                ) : (
                  pending.map((o, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 py-1 border-b" style={{ borderColor: TV.border }} data-testid="pending-order">
                      <span>
                        {o.action === "close" ? (
                          <b style={{ color: TV.amber }}>CLOSE</b>
                        ) : (
                          <b style={{ color: o.side === "long" ? TV.up : TV.down }}>{o.side!.toUpperCase()}</b>
                        )}{" "}
                        {o.symbol} {o.action === "open" ? money(o.notional!, 0) : "all"} · @ next open
                      </span>
                      <button className="min-h-[36px] px-3 rounded border" style={{ borderColor: TV.border }} onClick={() => cancel(i)} data-testid={`cancel-order-${i}`}>
                        cancel
                      </button>
                    </div>
                  ))
                ))}
              {tab === "history" &&
                (sim.fills.length === 0 ? (
                  <Empty text="No executions yet." />
                ) : (
                  [...sim.fills].reverse().map((f, i) => (
                    <div key={i} className="py-1 border-b" style={{ borderColor: TV.border, color: f.status === "filled" ? TV.text : TV.down }}>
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
        <aside className="order-2 lg:w-[340px] shrink-0 lg:border-l flex flex-col gap-3 p-3" style={{ borderColor: TV.border, background: TV.panel }}>
          <section className="order-2 lg:order-none" data-testid="account">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] tracking-widest font-mono" style={{ color: TV.dim }}>
                {animating ? "EQUITY · LIVE (sim path)" : "EQUITY @ CLOSE"}
              </span>
              <span className="text-[10px] font-mono" style={{ color: TV.dim }}>
                goal {money(GOAL_EQUITY, 0)} · floor {money(FLOOR_EQUITY, 0)}
              </span>
            </div>
            <div className="text-2xl font-mono font-bold tabular-nums" data-testid="equity" style={{ color: equity >= START_EQUITY ? TV.up : TV.down }}>
              {money(equity)}
            </div>
            <div className="h-1.5 rounded mt-1 overflow-hidden" style={{ background: TV.bg }}>
              <div className="h-full" style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${TV.down}, ${TV.amber}, ${TV.up})` }} />
            </div>
            <EquitySpark curve={curve} floor={FLOOR_EQUITY} goal={GOAL_EQUITY} />
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
              <Stat k="Cash" v={money(sim.cash)} />
              <Stat k="Gross exp." v={money(gross, 0)} />
              <Stat k="Unrealized" v={signedMoney(unrealized)} color={unrealized >= 0 ? TV.up : TV.down} />
              <Stat k="Realized" v={signedMoney(sim.realized)} color={sim.realized >= 0 ? TV.up : TV.down} />
              <Stat k="Fees paid" v={money(sim.fees)} />
              <Stat k="Max DD" v={`${(sim.maxDrawdown * 100).toFixed(2)}%`} color={sim.maxDrawdown > 0.1 ? TV.down : undefined} testid="max-dd" />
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
              <p className="text-xs mt-1">Risk manager&apos;s verdict: reset, reflect, retry. Every failed attempt is logged.</p>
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
                  {playing || animating ? "market live · " : ""}fills at next open
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {(["long", "short"] as Side[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSide(s)}
                    className="py-2 rounded font-bold"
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
              <label className="block mt-2 text-[11px] font-mono" style={{ color: TV.dim }}>
                Size (USD notional, {money(MIN_ORDER, 0)}–{money(MAX_PER_ASSET, 0)} per asset)
              </label>
              <input
                inputMode="decimal"
                className="w-full mt-1 px-2 py-2 rounded font-mono text-base outline-none border"
                style={{ background: TV.panel, borderColor: TV.border, color: TV.text }}
                value={sizeText}
                onChange={(e) => {
                  setSizeText(e.target.value);
                  setTicketMsg(null);
                }}
                data-testid="order-size"
              />
              <div className="flex gap-1 mt-1">
                {SIZE_PRESETS.map((p) => (
                  <button
                    key={p}
                    className="flex-1 min-h-[36px] rounded border font-mono text-xs"
                    style={{ borderColor: TV.border }}
                    onClick={() => setSizeText(String(p))}
                    data-testid={`size-${p}`}
                  >
                    {money(p, 0)}
                  </button>
                ))}
              </div>
              <div className="mt-2 font-mono text-[11px]" style={{ color: TV.dim }}>
                ≈ {Number.isFinite(notional) && notional > 0 ? (notional / lastRealClose).toFixed(3) : "0"} sh @ last close {lastRealClose.toFixed(2)} · fee ≈{" "}
                {money(Number.isFinite(notional) ? notional * FEE_RATE : 0)}
              </div>
              <button
                className="mt-2 w-full py-2 rounded font-bold disabled:opacity-40"
                style={{ background: side === "long" ? TV.up : TV.down, color: "#000" }}
                disabled={!!draftErr}
                onClick={place}
                data-testid="place-order"
              >
                {side === "long" ? "Buy" : "Short"} {symbol} {Number.isFinite(notional) && notional > 0 ? money(notional, 0) : ""}
              </button>
              {sim.positions[symbol] && (
                <button
                  className="mt-2 w-full py-2 rounded font-bold border disabled:opacity-40"
                  style={{ borderColor: TV.amber, color: TV.amber }}
                  disabled={pending.some((o) => o.symbol === symbol && o.action === "close")}
                  onClick={() => closePos(symbol)}
                  data-testid="ticket-close"
                >
                  {pending.some((o) => o.symbol === symbol && o.action === "close")
                    ? `Closing ${symbol} at next open…`
                    : `Close ${sim.positions[symbol]!.side.toUpperCase()} ${symbol} (${signedMoney(unrealizedOf(sim.positions[symbol]!, px(symbol)))})`}
                </button>
              )}
              {(ticketMsg || draftErr) && (
                <div className="mt-1 text-xs" style={{ color: ticketMsg ? TV.text : TV.down }} data-testid="ticket-msg">
                  {ticketMsg ?? draftErr}
                </div>
              )}
            </section>
          )}

          {running && (
            <section className="order-3 lg:order-none text-[11px]" style={{ color: TV.dim }}>
              The tape runs live — pause any time. No leverage, max {money(MAX_PER_ASSET, 0)} per asset, {(FEE_RATE * 100).toFixed(1)}% fee. Goal/floor
              are checked at each close. ↺ restarts{canAbandon ? " (logs a failed attempt)" : ""}.
            </section>
          )}

          <section className="order-3 lg:order-none rounded border p-2 text-[11px]" style={{ borderColor: TV.border }} data-testid="risk-desk-gate">
            {rdAvailable ? (
              <button className="w-full py-1.5 rounded font-bold text-black" style={{ background: TV.amber }} onClick={() => setRdOpen(true)} data-testid="open-risk-desk">
                Open the Risk Desk challenge
              </button>
            ) : (
              <span style={{ color: TV.dim }}>
                Failed attempts logged: {failedRuns.length}/{ATTEMPTS_FOR_RISK_DESK}. After {ATTEMPTS_FOR_RISK_DESK} the organizer-approved Risk Desk alternative unlocks.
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

function fillLine(f: Fill): string {
  const o = f.order;
  const what = o.action === "close" ? `CLOSE ${o.symbol}` : `${o.side!.toUpperCase()} ${o.symbol} ${money(o.notional!, 0)}`;
  if (f.status === "rejected") return `${f.date} REJECTED ${what}: ${f.reason}`;
  const pnl = f.realized !== undefined ? ` · realized ${signedMoney(f.realized)}` : "";
  return `${f.date} FILLED ${what} · ${f.shares!.toFixed(3)} sh @ ${f.price!.toFixed(2)} · fee ${money(f.fee!)}${pnl}`;
}

function Positions({
  sim,
  px,
  onClose,
  canTrade,
  pending,
}: {
  sim: SimResult;
  px: (s: Sym) => number;
  onClose: (s: Sym) => void;
  canTrade: boolean;
  pending: OrderInput[];
}) {
  const list = SYMBOLS.filter((s) => sim.positions[s]);
  if (!list.length) return <Empty text="Flat. No open positions." />;
  return (
    <div>
      {list.map((s) => {
        const p = sim.positions[s]!;
        const last = px(s);
        const u = unrealizedOf(p, last);
        const closing = pending.some((o) => o.symbol === s && o.action === "close");
        return (
          <div key={s} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-1.5 border-b" style={{ borderColor: TV.border }} data-testid={`position-${s}`}>
            <b className="w-12">{s}</b>
            <b style={{ color: p.side === "long" ? TV.up : TV.down }}>{p.side.toUpperCase()}</b>
            <span>{p.shares.toFixed(3)} sh</span>
            <span style={{ color: TV.dim }}>
              avg {p.avgPrice.toFixed(2)} → {last.toFixed(2)}
            </span>
            <span style={{ color: u >= 0 ? TV.up : TV.down }}>
              {signedMoney(u)} ({pct(u / p.entryNotional, 1)})
            </span>
            {canTrade && (
              <button
                className="ml-auto min-h-[36px] px-3 rounded border disabled:opacity-40"
                style={{ borderColor: TV.amber, color: TV.amber }}
                disabled={closing}
                onClick={() => onClose(s)}
                data-testid={`close-${s}`}
              >
                {closing ? "closing…" : "close"}
              </button>
            )}
          </div>
        );
      })}
    </div>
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
