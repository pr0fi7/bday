"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { DEPARTURE, EVENT_POINT, PAUSE_OPTIONS, SEGMENTS, STORM, WAYPOINTS, segmentBetween, type WaypointId } from "./data";
import {
  DEP_MIN,
  UPDATE_MIN,
  checkPlan,
  decide,
  departFromJunction,
  legAscent,
  minutesBetween,
  dinMinutes,
  fmtTime,
  parseNum,
  parseTime,
  routeLegs,
  situation,
  totalPause,
  type CardCells,
  type Decision,
  type LegInput,
  type Outcome,
  type Pauses,
  type Problem,
  type Stop,
} from "./logic";
import { DICTS, fmtKm, problemText, type Dict, type Lang } from "./i18n";
import { MapView, type MapTap } from "./MapView";
import { problemOf } from "./validate";
import { legPolyline, pointAlong, trailLengthM } from "./terrain";

type Stage = "briefing" | "plan" | "approved" | "tour" | "decide" | "result";
type Tab = "brief" | "plan" | "tour";
type Tool = "route" | "measure";
/** `problem` is re-rendered in the current language (the hidden EN toggle works on open verdicts too) */
type Msg = { tone: "ok" | "bad" | "info"; text: string; problem?: Problem } | null;
interface Measure {
  id: string;
  km: number;
}

const ORDER: Stage[] = ["briefing", "plan", "approved", "tour", "decide", "result"];
const EMPTY_DECISION: Decision = { turnaround: "", next: "", pauses: {} };
const LANG_KEY = "wmm:dmitrii:lang";
/** virtual minutes per real second during the tour animation */
const SPEED = 24;

const paper = {
  background: "repeating-linear-gradient(180deg, transparent 0 27px, rgba(46,110,90,0.18) 27px 28px), #f1e6b8",
};

const legKey = (a: WaypointId, b: WaypointId) => `${a}>${b}`;

function useLang() {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === "en" ? "en" : "de";
    } catch {
      return "de";
    }
  });
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* private mode */
    }
  }, []);
  return [lang, setLang] as const;
}

/** Group position on the map at clock `t` for a timetable. */
function groupAt(stops: Stop[], t: number): [number, number] {
  const wp = (id: WaypointId): [number, number] => [WAYPOINTS[id].x, WAYPOINTS[id].y];
  if (!stops.length) return wp("A");
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    if (t <= s.depart || i === stops.length - 1) return wp(s.id);
    const n = stops[i + 1];
    if (t < n.arrive) {
      const pl = legPolyline(s.id, n.id);
      return pl ? pointAlong(pl, (t - s.depart) / (n.arrive - s.depart)) : wp(n.id);
    }
  }
  return wp(stops[stops.length - 1].id);
}

export default function Mission() {
  const api = useMission();
  const [lang, setLang] = useLang();
  const t = DICTS[lang];

  const [stage, setStage] = useMissionState<Stage>("stage", "briefing");
  const [route, setRoute] = useMissionState<WaypointId[]>("route", []);
  const [legInputs, setLegInputs] = useMissionState<Record<string, LegInput>>("legs", {});
  const [pauses, setPauses] = useMissionState<Pauses>("pauses", {});
  const [measures, setMeasures] = useMissionState<Measure[]>("measures", []);
  const [ruler, setRuler] = useMissionState<[number, number][]>("ruler", []);
  const [decision, setDecision] = useMissionState<Decision>("decision", EMPTY_DECISION);
  const [radioSeen, setRadioSeen] = useMissionState<boolean>("radioSeen", false);
  const [fails, setFails] = useMissionState<number>("fails", 0);

  const [tool, setTool] = useState<Tool>("route");
  const [tab, setTab] = useState<Tab>(() => (stage === "briefing" ? "brief" : stage === "plan" || stage === "approved" ? "plan" : "tour"));
  const [measured, setMeasured] = useState<string | null>(null);
  const [info, setInfo] = useState<WaypointId | null>(null);
  const [planMsg, setPlanMsg] = useState<Msg>(null);
  const [mapMsg, setMapMsg] = useState<Msg>(null);
  const [submitMsg, setSubmitMsg] = useState<Msg>(null);
  const [decideMsg, setDecideMsg] = useState<Msg>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cells, setCells] = useState<CardCells[] | null>(null);
  const [clock, setClock] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const compassTaps = useRef<number[]>([]);

  const reached = (s: Stage) => ORDER.indexOf(stage) >= ORDER.indexOf(s);
  const planLocked = reached("approved");

  /* -------------------------------------------------------------- derived */
  // km come from the Kurvimeter automatically; the leader only works out the walking time
  const legsList = useMemo(
    () =>
      route.slice(1).map((to, i) => {
        const seg = segmentBetween(route[i], to);
        // descents count 0 → the leg time is distance only; the Kurvimeter fills it in (fewer typed numbers)
        const auto = seg && legAscent(route[i], to) === 0 ? String(Math.round(minutesBetween(route[i], to)!)) : null;
        return { km: seg ? fmtKm(t, seg.km, 1) : "", minutes: auto ?? legInputs[legKey(route[i], to)]?.minutes ?? "", auto: auto !== null };
      }),
    [route, legInputs, t],
  );
  const planPauses = useMemo(() => {
    const p: Pauses = {};
    for (const w of route.slice(1, -1)) if (pauses[w]) p[w] = pauses[w];
    return p;
  }, [route, pauses]);
  const planEvidence = useMemo(() => ({ route, legs: legsList.map(({ km, minutes }) => ({ km, minutes })), pauses: planPauses }), [route, legsList, planPauses]);
  const plan = useMemo(() => (planLocked ? checkPlan(planEvidence) : null), [planLocked, planEvidence]);
  const planStops = plan?.ok ? plan.stops : null;
  const sit = useMemo(() => (plan?.ok ? situation(plan.route, plan.pauses) : null), [plan]);
  const outcome: Outcome | null = useMemo(
    () => (stage === "result" && plan?.ok ? decide(plan.route, plan.pauses, decision) : null),
    [stage, plan, decision],
  );

  /* -------------------------------------------------------------- language easter egg */
  const flipLang = () => {
    const next: Lang = lang === "de" ? "en" : "de";
    setLang(next);
    setMapMsg(null);
    setToast(DICTS[next].langToast);
    setTimeout(() => setToast(null), 2600);
  };
  const tripleTap = () => {
    const now = Date.now();
    compassTaps.current = [...compassTaps.current.filter((x) => now - x < 1500), now];
    if (compassTaps.current.length >= 3) {
      compassTaps.current = [];
      flipLang();
    }
  };

  /* -------------------------------------------------------------- animation */
  const animate = useCallback(
    (stops: Stop[], from: number, to: number, done: () => void) => {
      if (api.isTest) {
        setClock(to);
        done();
        return () => {};
      }
      let raf = 0;
      const t0 = performance.now();
      const tick = (now: number) => {
        const c = Math.min(to, from + ((now - t0) / 1000) * SPEED);
        setClock(c);
        if (c >= to) done();
        else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    },
    [api.isTest],
  );

  // walk A → B, then the radio message
  useEffect(() => {
    if (stage !== "tour" || !planStops || !sit) return;
    return animate(planStops, DEP_MIN, sit.time, () => setStage("decide"));
  }, [stage, planStops, sit, animate, setStage]);

  // walk the decision
  useEffect(() => {
    if (stage !== "result" || !outcome || !playing) return;
    return animate(outcome.stops, sit?.time ?? DEP_MIN, outcome.end, () => setPlaying(false));
  }, [stage, outcome, playing, sit, animate]);

  const shownClock = stage === "decide" ? sit?.time ?? null : stage === "result" ? (playing ? clock : outcome?.end ?? null) : stage === "tour" ? clock : null;
  const groupStops: Stop[] | null = stage === "result" && outcome ? outcome.stops : planStops;
  const group: [number, number] | null = shownClock !== null && groupStops && reached("tour") ? groupAt(groupStops, shownClock) : null;
  const liveStorm = reached("decide") && radioSeen;
  const lightning = stage === "result" && !!outcome && (outcome.kind === "lightning" ? !playing : (shownClock ?? 0) >= UPDATE_MIN);

  /* -------------------------------------------------------------- map taps */
  const onTap = (tp: MapTap) => {
    if (tool === "measure") {
      if (tp.trail && !tp.waypoint) {
        const km = Math.round(trailLengthM(tp.trail)) / 1000;
        setMeasured(tp.trail);
        setMeasures([{ id: tp.trail, km }, ...measures.filter((m) => m.id !== tp.trail)].slice(0, 9));
        setMapMsg({ tone: "info", text: t.measured(tp.trail.replace("-", "–"), fmtKm(t, km)) });
      } else {
        setRuler([...ruler, [Math.round(tp.x), Math.round(tp.y)]]);
        setMeasured(null);
      }
      return;
    }
    if (!tp.waypoint) {
      setInfo(null);
      return;
    }
    tapWaypoint(tp.waypoint);
  };

  /** Same action for a tap on the map or on a "next point" button in the notebook. */
  const tapWaypoint = (w: WaypointId) => {
    setInfo(w);
    if (stage === "decide") {
      if (w !== EVENT_POINT && segmentBetween(EVENT_POINT, w)) setNext(w);
      return;
    }
    if (stage === "briefing") return setMapMsg({ tone: "info", text: t.mapMsgStartFirst });
    if (planLocked) return setMapMsg({ tone: "info", text: t.mapMsgLocked });
    setPlanMsg(null);
    setCells(null);
    if (route.length && route[route.length - 1] === w) {
      setRoute(route.slice(0, -1));
      return setMapMsg({ tone: "info", text: t.mapMsgRemoved(w) });
    }
    if (!route.length) {
      if (w !== "A") return setMapMsg({ tone: "bad", text: t.mapMsgStart });
      setRoute(["A"]);
      return setMapMsg({ tone: "ok", text: t.mapMsgStartOk });
    }
    const last = route[route.length - 1];
    const seg = segmentBetween(last, w);
    if (!seg) return setMapMsg({ tone: "bad", text: t.mapMsgNoTrail(last, w) });
    if (route.includes(w)) return setMapMsg({ tone: "bad", text: t.mapMsgTwice(w) });
    setRoute([...route, w]);
    if (seg.status === "open" && !measures.some((m) => m.id === seg.id))
      setMeasures([{ id: seg.id, km: Math.round(trailLengthM(seg.id)) / 1000 }, ...measures].slice(0, 9));
    setMapMsg({ tone: seg.status === "open" ? "ok" : "bad", text: `${last} → ${w}: ${t.segs[seg.id]}` });
  };

  /* -------------------------------------------------------------- actions */
  const submitPlan = () => {
    const r = checkPlan(planEvidence);
    if (!r.ok) {
      setPlanMsg({ tone: "bad", text: "", problem: r.problem });
      const card = r.problem.code === "legKm" || r.problem.code === "legMin" ? (r as { cells?: CardCells[] }).cells : null;
      setCells(card ?? null);
      if (r.problem.code === "technical" || r.problem.code === "closed") api.interrupt(0);
      return;
    }
    setCells(r.cells);
    setPlanMsg(null);
    setStage("approved");
  };

  const unlockPlan = () => {
    if (!confirm(t.confirmUnlock)) return;
    setStage("plan");
    setCells(null);
  };

  const depart = () => {
    setDecision({ ...EMPTY_DECISION, pauses: planPauses.B ? { B: planPauses.B } : {} });
    setRadioSeen(false);
    setStage("tour");
    setTab("tour");
    setTool("route");
    api.interrupt(1);
  };

  const setNext = (w: WaypointId) => {
    const keep: Pauses = {};
    if (decision.pauses.B) keep.B = decision.pauses.B;
    if (w === "H") keep.H = planPauses.H || 10; // cheese stop at the Alm
    setDecision({ ...decision, next: w, pauses: keep });
  };

  const go = () => {
    if (!plan?.ok) return;
    const out = decide(plan.route, plan.pauses, decision);
    if (out.kind === "turn" || out.kind === "invalid") {
      setDecideMsg({ tone: "bad", text: "", problem: out.problem });
      return;
    }
    setDecideMsg(null);
    if (!out.ok && fails === 0) api.interrupt(0);
    if (!out.ok) setFails(fails + 1);
    setPlaying(true);
    setClock(sit?.time ?? null);
    setStage("result");
  };

  const retry = () => {
    setStage("decide");
    setPlaying(false);
    setSubmitMsg(null);
  };

  const sign = () => {
    const ev = { ...planEvidence, decision };
    const res = api.submit(ev);
    // the shell's reason is German; show the same validator verdict in the current language
    setSubmitMsg(res.ok ? { tone: "ok", text: t.signed } : { tone: "bad", text: res.reason, problem: problemOf(ev) ?? undefined });
  };

  const setLeg = (i: number, k: keyof LegInput, v: string) => {
    const key = legKey(route[i], route[i + 1]);
    setLegInputs({ ...legInputs, [key]: { ...(legInputs[key] ?? { km: "", minutes: "" }), [k]: v } });
    setCells(null);
    setPlanMsg(null);
  };

  /* -------------------------------------------------------------- live preview of the player's own numbers */
  const preview = useMemo(() => {
    const arr: (number | null)[] = [];
    let tt: number | null = DEP_MIN;
    for (let i = 0; i < legsList.length; i++) {
      const m = parseNum(legsList[i].minutes);
      tt = tt === null || m === null ? null : tt + m;
      arr.push(tt);
      if (tt !== null && i < legsList.length - 1) tt += pauses[route[i + 1]] ?? 0;
    }
    return arr;
  }, [legsList, route, pauses]);
  const planMood = moodOf(totalPause(planPauses), !!planPauses.H);

  const marks: Partial<Record<WaypointId, string>> = {};
  if (stage === "decide" && decision.next) marks[decision.next] = "→";

  const tabs: [Tab, string, boolean][] = [
    ["brief", t.tabBrief, true],
    ["plan", t.tabPlan, reached("plan")],
    ["tour", t.tabTour, reached("tour")],
  ];
  const stepNo = stage === "briefing" ? 1 : stage === "plan" || stage === "approved" ? 2 : 3;

  return (
    <div className="flex flex-col md:flex-row md:h-[calc(100dvh-49px)] bg-[#1f2a24]" data-testid="dm-root" data-lang={lang}>
      {/* ------------------------------------------------ MAP */}
      <section className="relative h-[56dvh] md:h-full md:flex-1 border-b-4 md:border-b-0 md:border-r-4 border-[#e8641b]">
        <MapView
          route={stage === "result" && outcome ? [...route.slice(0, route.indexOf(EVENT_POINT) + 1), ...outcome.path.slice(1)] : route}
          measuredTrail={tool === "measure" ? measured : null}
          ruler={tool === "measure" ? ruler : []}
          storm={liveStorm}
          stormTime={STORM.update}
          lightning={lightning}
          hutStatus={liveStorm}
          marks={marks}
          group={group}
          clock={shownClock !== null && reached("tour") ? fmtTime(shownClock) : null}
          onTap={onTap}
          onCompass={tripleTap}
          cursor={tool === "measure" ? "crosshair" : "pointer"}
          t={t}
        />
        <div className="absolute left-2 right-40 top-2 flex flex-wrap gap-1 pointer-events-none">
          <div className="pointer-events-auto flex rounded-lg overflow-hidden shadow border border-[#1f2a24]">
            <button
              data-testid="dm-tool-route"
              className={`px-2.5 min-h-11 text-xs font-bold font-mono ${tool === "route" ? "bg-[#e8641b] text-white" : "bg-[#fffdf5] text-[#1f2a24]"}`}
              onClick={() => setTool("route")}
            >
              {t.toolRoute}
            </button>
            <button
              data-testid="dm-tool-measure"
              className={`px-2.5 min-h-11 text-xs font-bold font-mono ${tool === "measure" ? "bg-[#1565c0] text-white" : "bg-[#fffdf5] text-[#1f2a24]"}`}
              onClick={() => {
                setTool("measure");
                setMapMsg({ tone: "info", text: t.measureHelp });
              }}
            >
              {t.toolMeasure}
            </button>
          </div>
          {tool === "measure" && (ruler.length > 0 || measured) && (
            <button
              className="pointer-events-auto rounded-lg px-2 py-1.5 text-xs font-mono bg-[#fffdf5] text-[#1f2a24] border border-[#1f2a24] shadow"
              onClick={() => {
                setRuler([]);
                setMeasured(null);
              }}
              data-testid="dm-measure-clear"
            >
              {t.measureClear}
            </button>
          )}
        </div>
        {mapMsg && (
          <div
            className={`absolute left-2 bottom-2 right-14 md:right-auto md:max-w-md rounded px-3 py-1.5 text-xs font-mono shadow ${
              mapMsg.tone === "bad" ? "bg-[#c81e3a] text-white" : mapMsg.tone === "ok" ? "bg-[#2e6e5a] text-white" : "bg-[#fffdf5] text-[#1f2a24] border border-[#1f2a24]"
            }`}
            data-testid="dm-map-msg"
            onClick={() => setMapMsg(null)}
          >
            {mapMsg.text}
          </div>
        )}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute left-1/2 -translate-x-1/2 top-28 z-20 rounded-full bg-[#1f2a24] text-[#ffd400] text-xs font-bold px-4 py-2 shadow-lg whitespace-nowrap"
              data-testid="dm-lang-toast"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* ------------------------------------------------ FIELD NOTEBOOK */}
      <aside className="md:w-[440px] md:overflow-y-auto text-[#24261f]" style={paper}>
        <div className="sticky top-[57px] md:top-0 z-10 bg-[#2e4a3c] text-[#f1e6b8] px-3 pt-2 shadow">
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.2em]">
            <span className="truncate">{t.fileTitle}</span>
            <span className="flex items-center gap-2 shrink-0">
              <span>{t.stage(stepNo)}</span>
              <button
                onClick={flipLang}
                title={t.langBtnTitle}
                aria-label={t.langBtnTitle}
                data-testid="dm-lang-toggle"
                className="min-w-11 min-h-8 rounded-full border border-[#f1e6b8]/60 px-2 py-1 tracking-normal font-black text-[11px] bg-white/10"
              >
                {lang === "de" ? "EN" : "DE"} ⇄
              </button>
            </span>
          </div>
          <div className="flex gap-1 mt-1.5 overflow-x-auto">
            {tabs
              .filter(([, , on]) => on)
              .map(([id, label]) => (
                <button
                  key={id}
                  data-testid={`dm-tab-${id}`}
                  onClick={() => setTab(id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-t-md whitespace-nowrap ${tab === id ? "bg-[#f1e6b8] text-[#24261f]" : "bg-white/10 text-[#f1e6b8]"}`}
                >
                  {label}
                </button>
              ))}
          </div>
        </div>

        <div className="px-3 py-2 bg-[#fff4d0] border-b-2 border-[#e8641b] text-[13px] leading-snug font-bold" data-testid="dm-objective">
          <span className="font-mono text-[10px] tracking-widest text-[#c81e3a] mr-1.5">🎯 {t.objLabel}</span>
          {stage === "result" ? (playing ? t.objective.tour : outcome?.ok ? t.objective.resultOk : t.objective.resultBad) : t.objective[stage]}
        </div>
        <div className="p-4 pb-16 space-y-4">
          {tab === "brief" && (
            <Briefing
              t={t}
              done={stage !== "briefing"}
              onLegend={tripleTap}
              onAccept={() => {
                // phones: bring the map back on screen (the button sits far down the notebook)
                window.scrollTo({ top: 0, behavior: api.isTest ? "auto" : "smooth" });
                setStage("plan");
                setTab("plan");
                setTool("route");
              }}
            />
          )}

          {/* ---------------------------------------------------------- PLAN */}
          {tab === "plan" && reached("plan") && (
            <div className="space-y-3">
              <H>{t.planTitle}</H>
              {!planLocked && <p className="text-sm">{t.planHelp}</p>}
              <div className="flex flex-wrap items-center gap-1 font-mono text-lg font-black min-h-10 rounded border-2 border-dashed border-[#2e6e5a]/50 px-2 py-1" data-testid="dm-route-chips">
                {route.length === 0 && <span className="text-sm font-normal text-[#24261f]/50">{t.noPoints}</span>}
                {route.map((p, i) => (
                  <span key={p} className="flex items-center gap-1">
                    {i > 0 && <LegMark from={route[i - 1]} to={p} />}
                    <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-[#e8641b] text-white">{p}</span>
                  </span>
                ))}
              </div>
              {!planLocked && route[route.length - 1] !== "F" && (
                <div className="flex flex-wrap items-center gap-1.5" data-testid="dm-next-points">
                  <span className="text-xs font-bold">{route.length ? t.nextPoints : t.startPoint}</span>
                  {(route.length
                    ? SEGMENTS.filter((sg) => sg.a === route[route.length - 1] || sg.b === route[route.length - 1])
                        .map((sg) => (sg.a === route[route.length - 1] ? sg.b : sg.a))
                        .filter((w) => !route.includes(w))
                    : (["A"] as WaypointId[])
                  ).map((w) => (
                    <button
                      key={w}
                      onClick={() => tapWaypoint(w)}
                      data-testid={`dm-pick-${w}`}
                      className="min-h-11 rounded-lg border-2 border-[#2e4a3c] bg-white/60 px-2.5 py-1 text-xs font-bold text-left leading-tight"
                    >
                      <span className="font-mono text-base font-black mr-1">{w}</span>
                      {t.names[w]}
                    </button>
                  ))}
                </div>
              )}
              {info && <WaypointCard id={info} t={t} />}

              {/* route card */}
              {route.length > 1 && (
                <div className="space-y-1.5" data-testid="dm-card">
                  <div className="flex justify-between font-mono text-xs px-1">
                    <span>A · {WAYPOINTS.A.h} m</span>
                    <b>{DEPARTURE}</b>
                  </div>
                  {route.slice(1).map((to, i) => {
                    const from = route[i];
                    const c = cells?.[i];
                    const last = i === route.length - 2;
                    return (
                      <div key={legKey(from, to)} className="rounded border border-[#24261f]/30 bg-white/45 p-2" data-testid={`dm-leg-${i}`}>
                        <div className="flex items-center gap-2">
                          <div className="font-mono text-xs font-bold flex-1 leading-tight">
                            {from} <span className="font-normal">{WAYPOINTS[from].h}</span> → {to} <span className="font-normal">{WAYPOINTS[to].h}</span>
                            <span className="block font-normal text-[11px] text-[#5b4a3a]">{legsList[i]?.auto ? t.autoLeg : t.ascentShort(legAscent(from, to))}</span>
                          </div>
                          <div className="shrink-0 w-14 font-mono" title={t.kmAuto} data-testid={`dm-leg-${i}-km`} data-value={legsList[i]?.km ?? ""}>
                            <span className="block text-[9px] uppercase tracking-wide font-bold leading-tight mb-0.5 whitespace-nowrap">{t.colKm} 📏</span>
                            <span className="block py-1 text-sm font-bold text-[#1565c0]">{legsList[i]?.km}</span>
                          </div>
                          {legsList[i]?.auto ? (
                            <div className="shrink-0 w-20 font-mono" title={t.autoLeg} data-testid={`dm-leg-${i}-minutes-auto`}>
                              <span className="block text-[9px] uppercase tracking-wide font-bold leading-tight mb-0.5 whitespace-nowrap">{t.colMin}</span>
                              <span className="block py-1 text-sm font-bold text-[#1565c0]">{legsList[i].minutes} ✓</span>
                            </div>
                          ) : (
                            <Field label={t.colMin} value={legsList[i]?.minutes ?? ""} onChange={(v) => setLeg(i, "minutes", v)} testid={`dm-leg-${i}-minutes`} inputMode="numeric" state={c?.minutes} disabled={planLocked} w="w-20" />
                          )}
                          <div className="w-12 text-right font-mono text-sm font-bold" data-testid={`dm-leg-${i}-arrival`}>
                            {preview[i] != null ? fmtTime(preview[i]!) : "—"}
                          </div>
                        </div>
                        {!last && (
                          <PauseChips label={t.pauseAt(to)} value={pauses[to] ?? 0} onChange={(v) => { setPauses({ ...pauses, [to]: v }); setPlanMsg(null); }} testid={`dm-pause-${to}`} disabled={planLocked} />
                        )}
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded bg-[#2e4a3c] text-[#f1e6b8] px-3 py-2">
                    <span className="text-xs">
                      {t.moodLabel}: <span className="text-lg">{planMood.emoji}</span> <i>{t[planMood.key]}</i>
                    </span>
                    <span className="font-mono text-sm">
                      {t.yourArrival}: <b className="text-[#ffd400]" data-testid="dm-arrival">{preview[preview.length - 1] != null ? fmtTime(preview[preview.length - 1]!) : "—"}</b>
                    </span>
                  </div>
                </div>
              )}

              {!planLocked ? (
                <div className="flex flex-wrap gap-2">
                  <Btn onClick={() => setRoute(route.slice(0, -1))} disabled={!route.length} testid="dm-route-undo" ghost>
                    {t.undo}
                  </Btn>
                  <Btn onClick={() => { setRoute([]); setPlanMsg(null); setCells(null); }} disabled={!route.length} testid="dm-route-clear" ghost>
                    {t.clear}
                  </Btn>
                  <Btn onClick={submitPlan} disabled={route.length < 2} testid="dm-plan-submit">
                    {t.submitPlan}
                  </Btn>
                </div>
              ) : (
                stage === "approved" && (
                  <Btn onClick={unlockPlan} testid="dm-plan-unlock" ghost>
                    {t.unlockPlan}
                  </Btn>
                )
              )}
              <Verdict msg={planMsg} testid="dm-plan-verdict" t={t} />
              {planLocked && plan?.ok && (
                <div className="rounded-lg p-3 text-sm border-2 border-[#2e6e5a] bg-[#dff0e4] space-y-2" data-testid="dm-plan-approved">
                  <Stamp ok text={t.approved} />
                  <p>{t.planOk(fmtTime(plan.stops[plan.stops.length - 1].arrive))}</p>
                  <DinExtra route={plan.route} t={t} />
                  {stage === "approved" && (
                    <Btn onClick={depart} testid="dm-depart">
                      {t.depart}
                    </Btn>
                  )}
                </div>
              )}
              <MeasureLog measures={measures} t={t} />
            </div>
          )}

          {/* ---------------------------------------------------------- TOUR */}
          {tab === "tour" && reached("tour") && (
            <div className="space-y-3">
              {stage === "tour" && (
                <div className="rounded-lg border-2 border-[#7b2cbf] bg-white/50 p-3 text-sm font-bold animate-pulse" data-testid="dm-walking">
                  🥾 {t.tourWalking}
                </div>
              )}
              {stage === "decide" && sit && (
                <DecisionPanel
                  t={t}
                  sit={sit}
                  decision={decision}
                  setDecision={setDecision}
                  setNext={(w) => {
                    setNext(w);
                    setDecideMsg(null);
                  }}
                  onGo={go}
                  msg={decideMsg}
                />
              )}
              {stage === "result" && outcome && sit && (
                <OutcomePanel t={t} outcome={outcome} playing={playing} clock={shownClock} planRoute={route} strike={sit.strike} onRetry={retry} onSign={sign} submitMsg={submitMsg} />
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ------------------------------------------------ RADIO MESSAGE */}
      <AnimatePresence>
        {stage === "decide" && !radioSeen && sit && (
          <motion.div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              initial={api.isTest ? false : { scale: 0.8, rotate: -3 }}
              animate={{ scale: 1, rotate: 0 }}
              className="max-w-md w-full rounded-lg border-4 border-[#c81e3a] bg-[#fffdf5] text-[#1f2a24] p-5 shadow-2xl"
              data-testid="dm-weather-alert"
            >
              <div className="font-mono text-xs tracking-[0.3em] text-[#c81e3a] font-black animate-pulse">{t.radioKicker}</div>
              <h2 className="text-2xl font-black mt-2">{t.radioTitle}</h2>
              <p className="mt-2 text-sm">{t.radioText(sit.at, fmtTime(sit.time), fmtTime(sit.storm))}</p>
              <div className="mt-2 text-sm">
                <b>{t.radioHuts}</b>
                <ul className="mt-1 space-y-0.5 text-xs">
                  <li>❌ {t.hutD}</li>
                  <li>✅ {t.hutH}</li>
                </ul>
              </div>
              {sit.strike && <p className="mt-2 text-xs italic bg-[#fff4d0] rounded p-2">{t.strike}</p>}
              <button className="mt-4 w-full py-3 rounded-lg bg-[#c81e3a] text-white font-black" onClick={() => setRadioSeen(true)} data-testid="dm-weather-ack">
                {t.radioAck}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== pieces */

function moodOf(total: number, cheese: boolean): { emoji: string; key: "mood0" | "mood1" | "mood2" } {
  if (total <= 0) return { emoji: "😩", key: "mood0" };
  if (total >= 20 || cheese) return { emoji: "😄", key: "mood2" };
  return { emoji: "🙂", key: "mood1" };
}

function DecisionPanel({
  t,
  sit,
  decision,
  setDecision,
  setNext,
  onGo,
  msg,
}: {
  msg: Msg;
  t: Dict;
  sit: NonNullable<ReturnType<typeof situation>>;
  decision: Decision;
  setDecision: (d: Decision) => void;
  setNext: (w: WaypointId) => void;
  onGo: () => void;
}) {
  const toD = routeLegs(["B", "D"])![0].minutes;
  const opts: { id: WaypointId; label: string; dir: string; min: number | null; tone: string }[] = [
    { id: "D", label: t.nextD, dir: "↗", min: toD, tone: "bg-[#fbe0e0]" },
    { id: "H", label: t.nextH, dir: "↘", min: routeLegs(["B", "H"])![0].minutes, tone: "bg-[#dff0e4]" },
    { id: "C", label: t.nextC, dir: "↑", min: null, tone: "bg-[#e5e5e5]" },
    { id: "A", label: t.nextA, dir: "↙", min: routeLegs(["B", "A"])![0].minutes, tone: "bg-white/70" },
  ];
  const tu = parseTime(decision.turnaround);
  const step = (d: number) => setDecision({ ...decision, turnaround: fmtTime((tu ?? sit.storm) + d) });
  const dep = departFromJunction(sit, decision.pauses);
  const depExtra = sit.strike ? t.checkStrikeExtra : dep > sit.time ? t.checkPauseExtra(dep - sit.time) : "";
  // the comparison uses the PLAYER's turnaround, so the col/forest choice follows from their own maths
  const jochOk = tu !== null && dep <= tu;
  const facts: [string, string][] = [
    [fmtTime(sit.time), t.factNow],
    [fmtTime(sit.storm), t.factStorm],
    [`${STORM.buffer} min`, t.factBuffer],
    [`${Math.round(toD)} min ↗`, t.factWalk],
  ];
  return (
    <div className="space-y-3" data-testid="dm-decide">
      <div className="rounded-lg border-2 border-[#c81e3a] bg-[#fff4f0] p-3 text-sm">
        <div className="font-mono text-[10px] tracking-[0.25em] text-[#c81e3a] font-black">{t.radioKicker}</div>
        <p className="mt-1">{t.radioText(sit.at, fmtTime(sit.time), fmtTime(sit.storm))}</p>
        <p className="mt-1 text-xs">❌ {t.hutD}<br />✅ {t.hutH}</p>
        {sit.strike && <p className="mt-1 text-xs italic">{t.strike}</p>}
      </div>
      <H>{t.decideTitle}</H>

      <div className="rounded border-2 border-[#2e4a3c] bg-white/50 p-2 space-y-2">
        <div className="font-mono text-[10px] tracking-widest font-black">{t.lage}</div>
        <div className="grid grid-cols-4 gap-1 text-center" data-testid="dm-facts">
          {facts.map(([v, l]) => (
            <div key={l} className="rounded bg-[#2e4a3c] text-[#f1e6b8] px-1 py-1.5">
              <div className="font-mono text-sm font-black text-[#ffd400] whitespace-nowrap">{v}</div>
              <div className="text-[10px] leading-tight">{l}</div>
            </div>
          ))}
        </div>
        <div className="text-sm font-bold">
          <span className="font-mono text-[#c81e3a] mr-1">{t.stepTurn}</span>
          {t.turnLabel}
        </div>
        <div className="flex items-center gap-1.5">
          <button className="w-11 h-11 rounded bg-[#2e4a3c] text-white font-black text-sm" onClick={() => step(-5)} data-testid="dm-turn-minus">
            −5
          </button>
          <button className="w-11 h-11 rounded bg-[#2e4a3c]/80 text-white font-black text-sm" onClick={() => step(-1)} data-testid="dm-turn-minus1">
            −1
          </button>
          <input
            className="w-[5.5rem] text-center rounded border-2 border-[#24261f]/40 bg-white/80 px-1 py-1.5 font-mono text-xl font-black outline-none focus:border-[#e8641b]"
            value={decision.turnaround}
            placeholder="hh:mm"
            inputMode="numeric"
            onChange={(e) => setDecision({ ...decision, turnaround: e.target.value })}
            data-testid="dm-turnaround"
            autoComplete="off"
          />
          <button className="w-11 h-11 rounded bg-[#2e4a3c]/80 text-white font-black text-sm" onClick={() => step(1)} data-testid="dm-turn-plus1">
            +1
          </button>
          <button className="w-11 h-11 rounded bg-[#2e4a3c] text-white font-black text-sm" onClick={() => step(5)} data-testid="dm-turn-plus">
            +5
          </button>
        </div>
        <p className="text-[11px] italic">{t.turnHelp}</p>
        <div className={`rounded px-2 py-1.5 text-xs font-bold ${tu === null ? "bg-white/60" : jochOk ? "bg-[#fbe9c8]" : "bg-[#dff0e4]"}`} data-testid="dm-turn-check" data-joch={tu === null ? "" : jochOk ? "ok" : "late"}>
          <div className="font-mono text-[10px] tracking-widest">{t.checkTitle}</div>
          <div>{t.checkDepart(fmtTime(dep), depExtra)}</div>
          <div>{tu === null ? t.checkNeedTurn : jochOk ? t.checkJochOk(fmtTime(tu)) : t.checkJochLate(fmtTime(tu))}</div>
        </div>
      </div>

      {/* signpost */}
      <div className="rounded-lg bg-[#5b3a1e] p-2 shadow-inner">
        <div className="text-center font-mono text-[10px] tracking-[0.3em] text-[#f1e6b8] font-black mb-1">
          {t.stepDir} · {t.signpost} · B {WAYPOINTS.B.h} m
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {opts.map((o) => (
            <button
              key={o.id}
              onClick={() => setNext(o.id)}
              data-testid={`dm-next-${o.id}`}
              className={`relative text-left rounded-sm px-2 py-1.5 min-h-12 font-bold text-sm border-2 ${o.tone} ${decision.next === o.id ? "border-[#e8641b] ring-2 ring-[#e8641b]" : "border-[#3a2612]"}`}
              style={{ clipPath: o.dir.includes("↙") || o.dir === "↑" ? undefined : "polygon(0 0, 92% 0, 100% 50%, 92% 100%, 0 100%)" }}
            >
              {o.dir} {o.label}
              <span className="block text-[11px] font-mono font-normal">
                {o.min != null ? `${Math.round(o.min)} min · ${WAYPOINTS[o.id].h} m` : t.closedShort}
              </span>
            </button>
          ))}
        </div>
      </div>

      {decision.next === "H" && <p className="text-xs" data-testid="dm-cheese">{t.cheeseStop(decision.pauses.H ?? 10)}</p>}
      <Btn onClick={onGo} disabled={!decision.next} testid="dm-go">
        {decision.next ? t.go : t.pickNext}
      </Btn>
      <Verdict msg={msg} testid="dm-decide-verdict" t={t} />
    </div>
  );
}

function OutcomePanel({
  t,
  outcome,
  playing,
  clock,
  planRoute,
  strike,
  onRetry,
  onSign,
  submitMsg,
}: {
  t: Dict;
  outcome: Outcome;
  playing: boolean;
  clock: number | null;
  planRoute: WaypointId[];
  strike: boolean;
  onRetry: () => void;
  onSign: () => void;
  submitMsg: Msg;
}) {
  if (playing)
    return (
      <div className="rounded-lg border-2 border-[#7b2cbf] bg-white/50 p-3 text-sm font-bold animate-pulse" data-testid="dm-walking">
        🥾 {t.tourWalking} {clock !== null && <span className="font-mono">{fmtTime(clock)}</span>}
        {clock !== null && clock >= UPDATE_MIN && <span> ⛈</span>}
      </div>
    );
  const ok = outcome.ok;
  const pausedAtH = outcome.stops.some((s) => s.id === "H" && s.pause > 0);
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`rounded-lg p-4 border-4 space-y-2 ${ok ? "border-[#2e6e5a] bg-[#dff0e4]" : "border-[#c81e3a] bg-[#fbe0e0]"}`}
      data-testid="dm-outcome"
      data-ok={ok ? "1" : "0"}
    >
      <Stamp ok={ok} text={ok ? t.outcomeOk : t.outcomeBad} />
      {ok ? (
        <>
          <p className="font-bold">{t.okStory(fmtTime(outcome.end))}</p>
          <ul className="text-sm space-y-1">
            <li>💧 {t.okSoaked}</li>
            {pausedAtH && <li>🧀 {t.okCheese}</li>}
            {strike && <li>🍫 {t.okStrike}</li>}
            <li>{planRoute.includes("H") ? `🌲 ${t.okPlanHeld}` : `🔁 ${t.okReplan}`}</li>
          </ul>
          <p className="text-xs italic">
            {t.marmot}: {t.marmotOk}
          </p>
          <Btn onClick={onSign} testid="dm-sign">
            {t.sign}
          </Btn>
          <Verdict msg={submitMsg} testid="dm-sign-verdict" t={t} />
        </>
      ) : (
        <>
          <p className="text-sm" data-testid="dm-outcome-text">
            {outcome.kind === "lightning" ? "⚡ " : outcome.kind === "back" ? "🅿️ " : outcome.kind === "closed" ? "🪨 " : "📋 "}
            {outcome.problem ? problemText(t, outcome.problem) : ""}
          </p>
          <p className="text-xs italic">
            {t.marmot}: {t.marmotBad}
          </p>
          <Btn onClick={onRetry} testid="dm-retry">
            {t.retry}
          </Btn>
        </>
      )}
    </motion.div>
  );
}

function DinExtra({ route, t }: { route: WaypointId[]; t: Dict }) {
  const din = dinMinutes(route);
  const legs = routeLegs(route);
  if (din === null || !legs) return null;
  const exam = legs.reduce((a, l) => a + l.minutes, 0);
  const h = Math.floor(din / 60);
  const m = Math.round(din % 60);
  return (
    <p className="text-xs italic text-[#2e4a3c]" data-testid="dm-din">
      🤓 {t.dinExtra(`${h}:${String(m).padStart(2, "0")} h`, Math.round(exam - din))}
    </p>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-black text-lg tracking-tight border-b-2 border-[#2e4a3c] pb-0.5">{children}</h2>;
}

function Btn({ children, onClick, disabled, testid, ghost }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; testid?: string; ghost?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      data-testid={testid}
      className={`px-4 py-2 rounded-lg font-bold text-sm shadow-sm disabled:opacity-40 ${
        ghost ? "border-2 border-[#2e4a3c] text-[#2e4a3c] bg-white/30" : "bg-[#e8641b] text-white border-2 border-[#b2470d]"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  testid,
  inputMode,
  state,
  disabled,
  w,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  testid: string;
  inputMode: "decimal" | "numeric";
  state?: boolean;
  disabled?: boolean;
  w: string;
}) {
  const border = state === undefined ? "border-[#24261f]/40" : state ? "border-[#2e6e5a] bg-[#dff0e4]" : "border-[#c81e3a] bg-[#fbe0e0]";
  return (
    <label className={`block shrink-0 ${w}`}>
      <span className="block text-[9px] uppercase tracking-wide font-bold leading-tight mb-0.5 whitespace-nowrap">{label}</span>
      <input
        className={`w-full rounded border-2 bg-white/70 px-1.5 py-1 font-mono text-sm outline-none focus:border-[#e8641b] disabled:opacity-80 ${border}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode}
        data-testid={testid}
        disabled={disabled}
        autoComplete="off"
      />
    </label>
  );
}

function PauseChips({ label, value, onChange, testid, disabled }: { label: string; value: number; onChange: (v: number) => void; testid: string; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-1.5 mt-1.5 text-xs" data-testid={testid}>
      <span className="flex-1 font-bold">{label}</span>
      {PAUSE_OPTIONS.map((v) => (
        <button
          key={v}
          disabled={disabled}
          onClick={() => onChange(v)}
          data-testid={`${testid}-${v}`}
          className={`min-w-11 min-h-9 rounded-full px-2 py-1 font-mono border-2 disabled:opacity-60 ${value === v ? "bg-[#7b2cbf] border-[#7b2cbf] text-white" : "border-[#7b2cbf]/40 bg-white/60"}`}
        >
          {v === 0 ? "0" : `${v}′`}
        </button>
      ))}
    </div>
  );
}

function Verdict({ msg, testid, t }: { msg: Msg; testid: string; t: Dict }) {
  if (!msg) return null;
  return (
    <div className={`rounded-lg p-3 text-sm border-2 ${msg.tone === "bad" ? "border-[#c81e3a] bg-[#fbe0e0]" : "border-[#2e6e5a] bg-[#dff0e4]"}`} data-testid={testid}>
      <Stamp ok={msg.tone !== "bad"} text={msg.tone === "bad" ? t.rejected : t.approved} />
      <p className="mt-2">{msg.problem ? problemText(t, msg.problem) : msg.text}</p>
    </div>
  );
}

function Stamp({ ok, text }: { ok: boolean; text: string }) {
  return <span className={`stamp text-xs ${ok ? "text-[#2e6e5a]" : "text-[#c81e3a]"}`}>{text}</span>;
}

function LegMark({ from, to }: { from: WaypointId; to: WaypointId }) {
  const s = segmentBetween(from, to);
  const color = s?.status === "open" ? "#c0392b" : s?.status === "closed" ? "#7d7d7d" : "#1d1d1d";
  return (
    <span className="text-sm" style={{ color }}>
      {s?.status === "open" ? (s.forest ? "🌲" : "—") : s?.status === "closed" ? "✕" : "⚠"}
    </span>
  );
}

function WaypointCard({ id, t }: { id: WaypointId; t: Dict }) {
  const w = WAYPOINTS[id];
  const segs = SEGMENTS.filter((s) => s.a === id || s.b === id);
  return (
    <div className="rounded border border-[#24261f]/30 bg-white/50 p-2 text-sm" data-testid="dm-wp-info">
      <div className="font-bold">
        {w.id} · {t.names[id]} <span className="font-mono">({w.h} m)</span>
      </div>
      <div className="text-xs mt-0.5">{t.notes[id]}</div>
      <div className="text-xs mt-1 font-mono">
        {t.ways}: {segs.map((s) => `${s.a}–${s.b}${s.status === "closed" ? ` (${t.closedShort})` : s.status === "technical" ? " (T4)" : ""}`).join(" · ")}
      </div>
    </div>
  );
}

function MeasureLog({ measures, t }: { measures: Measure[]; t: Dict }) {
  return (
    <div className="rounded border border-dashed border-[#1565c0]/60 p-2" data-testid="dm-measure-log">
      <div className="font-mono text-[10px] tracking-widest text-[#1565c0] font-bold">{t.measureLog}</div>
      {measures.length === 0 ? (
        <p className="text-xs mt-1 text-[#24261f]/60">{t.measureEmpty}</p>
      ) : (
        <ul className="mt-1 font-mono text-xs grid grid-cols-2 gap-x-3">
          {measures.map((m) => (
            <li key={m.id}>
              {m.id.replace("-", "–")}: <b>{fmtKm(t, m.km)} km</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Briefing({ t, done, onAccept, onLegend }: { t: Dict; done: boolean; onAccept: () => void; onLegend: () => void }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed" data-testid="dm-briefing">
      <div className="font-mono text-[10px] tracking-[0.3em] text-[#c81e3a] font-black">{t.briefKicker}</div>
      <H>{t.briefTitle}</H>
      <ul className="space-y-1.5">
        <li>👥 {t.briefGroup}</li>
        <li>🕑 {t.briefTime}</li>
        <li>⛈ {t.briefStorm}</li>
        <li>☕ {t.briefPause}</li>
      </ul>
      <div className="rounded border-2 border-[#2e4a3c] bg-white/50 p-2">
        <div className="font-mono text-[10px] tracking-widest font-black">{t.formulaTitle}</div>
        <p className="font-mono text-xs mt-1">
          {t.formula[0]}
          <br />
          {t.formula[1]}
          <br />
          {t.formula[2]}
        </p>
      </div>
      <div className="rounded border-2 border-[#c81e3a] bg-[#fff4f0] p-2">
        <div className="font-mono text-[10px] tracking-widest font-black text-[#c81e3a]">{t.bergwachtTitle}</div>
        <ul className="list-disc pl-5 text-xs mt-1 space-y-0.5">
          {t.bw.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>
      <Legend t={t} onTitle={onLegend} />
      <p className="text-xs italic text-[#5b4a3a]">{t.briefFoot}</p>
      {!done ? (
        <Btn onClick={onAccept} testid="dm-briefing-accept">
          {t.briefAccept}
        </Btn>
      ) : (
        <Stamp ok text={t.briefDone} />
      )}
    </div>
  );
}

function Legend({ t, onTitle }: { t: Dict; onTitle: () => void }) {
  const row = (sym: React.ReactNode, text: string) => (
    <li className="flex items-center gap-2">
      <svg width="34" height="14" className="shrink-0">
        {sym}
      </svg>
      <span>{text}</span>
    </li>
  );
  return (
    <details className="rounded border border-[#24261f]/30 bg-white/40 p-2">
      <summary className="font-mono text-[10px] tracking-widest font-black select-none cursor-pointer min-h-6" onClick={onTitle} data-testid="dm-legend-title">
        {t.legend} ▾
      </summary>
      <ul className="text-xs mt-1 grid grid-cols-1 sm:grid-cols-2 gap-1">
        {row(<line x1="2" y1="7" x2="32" y2="7" stroke="#c0392b" strokeWidth="2.4" />, t.lg.open)}
        {row(<line x1="2" y1="7" x2="32" y2="7" stroke="#1d1d1d" strokeWidth="2.4" strokeDasharray="7 5" />, t.lg.tech)}
        {row(<line x1="2" y1="7" x2="32" y2="7" stroke="#7d7d7d" strokeWidth="2.2" strokeDasharray="3 5" />, t.lg.closed)}
        {row(<line x1="2" y1="7" x2="32" y2="7" stroke="#c81e3a" strokeWidth="1.6" strokeDasharray="2 5" />, t.lg.storm)}
        {row(<line x1="2" y1="7" x2="32" y2="7" stroke="#b5743c" strokeWidth="1.4" />, t.lg.contour)}
        {row(<g><circle cx="10" cy="7" r="5" fill="#7fae6a" opacity=".7" /><circle cx="22" cy="7" r="5" fill="#7fae6a" opacity=".7" /></g>, t.lg.forest)}
        {row(<path d="M17 1L24 13H10Z" fill="#ffd400" stroke="#1f2a24" />, t.lg.hazard)}
        {row(<path d="M12 6l5-4 5 4v6h-10z" fill="#c0392b" />, t.lg.hut)}
        {row(<path d="M17 2L22 12H12Z" fill="#3a2a1d" />, t.lg.peak)}
      </ul>
    </details>
  );
}
