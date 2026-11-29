"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { DOG_NAME, FINAL_LETTER, MEMORIES, SISTER } from "./content";
import { ENTRANCE, FINAL_SPOT, HUNT_SPOTS, POSTCARD_SPOTS, envelopeSpot, roomById, spotById, type Spot } from "./apartment";
import {
  BLACK_BOX,
  BLITZ_ID,
  BLITZ_SECONDS,
  BLITZ_SIZE,
  BOX_SECONDS,
  ENVELOPES,
  GRACE_SECONDS,
  MAIN_SECONDS,
  THEME_LABEL,
  blitzById,
  checkBlackBox,
  checkQuestion,
  drawBlitz,
  drawQuestion,
  envelopeById,
  seededRandom,
} from "./puzzles";
import {
  SECTORS,
  WIN_SCORE,
  availableSectors,
  envelopeQuestion,
  gameOver,
  isAnswered,
  isClosed,
  score,
  sectorById,
  spinsPlayed,
  type Records,
} from "./chgk";
import { isPinCorrect, nearestMemory, type LatLon } from "./geo";
import { isOrderCorrect, tapOrder } from "./timeline";
import type { LiyaEvidence } from "./validate";
import { Apartment } from "./ui/Apartment";
import { AtlasMap } from "./ui/Atlas";
import { Extras, Passport, PostStamp, Postcard } from "./ui/Cards";
import { PhotoTimeline } from "./ui/Timeline";
import { RoundTable, ScoreBoard, playGong, type SpinResult } from "./ui/RoundTable";
import { AnswerBox, AttentionCard, QuestionHeader, QuestionText, ResultBanner, RuleLine, ViewersBadge, fmtClock } from "./ui/Question";
import { HAND, INK, PAPER, SERIF, TEAL, TERRACOTTA, TYPE, paperBg } from "./ui/theme";

type Tab = "home" | "atlas" | "timeline";

const VIEWER_TOWNS = ["Zhytomyr", "Novosibirsk", "Lviv", "Haifa", "Tbilisi", "Kharkiv", "Riga"];

/**
 * Question ids used in earlier games on this device (oldest first). Deliberately OUTSIDE the
 * `wmm:mission:` namespace, so "Restart mission" keeps it and a replay gets fresh questions.
 */
const USED_KEY = "wmm:liya:used-questions";
function readUsed(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(USED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function markUsed(ids: string[]) {
  try {
    const rest = readUsed().filter((x) => !ids.includes(x));
    localStorage.setItem(USED_KEY, JSON.stringify([...rest, ...ids]));
  } catch {
    /* private mode — draws are still random */
  }
}
/** "Journey and journal" → "J______ a__ j______" (hint 3). */
const maskAnswer = (a: string) =>
  a
    .split(/[(—]/)[0]
    .trim()
    .replace(/[A-Za-z]+/g, (w) => w[0] + "_".repeat(w.length - 1));

/** Which postcards are won: round-table sectors that are closed + postcards found in the flat. */
function wonMemoryIds(records: Records, searched: string[]): string[] {
  const ids = new Set<string>();
  for (const s of SECTORS) if (isClosed(s.id, records[s.id]) && MEMORIES[s.memoryIndex]) ids.add(MEMORIES[s.memoryIndex].id);
  for (const s of POSTCARD_SPOTS) if (searched.includes(s.id) && s.postcard) ids.add(s.postcard);
  return MEMORIES.filter((m) => ids.has(m.id)).map((m) => m.id);
}

export default function Mission() {
  const api = useMission();
  const [tab, setTab] = useMissionState<Tab>("tab", "home");
  const [searched, setSearched] = useMissionState<string[]>("searched", []);
  // v3 keys: the round table shrank to three sectors (old saves are ignored, not misread)
  const [records, setRecords] = useMissionState<Records>("chgk3", {});
  const [topAngle, setTopAngle] = useMissionState<number>("topAngle", 0);
  const [storedCurrent, setCurrent] = useMissionState<string | null>("current3", null);
  const [qStart, setQStart] = useMissionState<number | null>("qStart", null);
  const [carrying, setCarrying] = useMissionState<string | null>("carrying", null);
  const [pins, setPins] = useMissionState<Record<string, LatLon>>("pins3", {});
  const [activeCard, setActiveCard] = useMissionState<string | null>("activeCard", null);
  const [order, setOrder] = useMissionState<string[]>("order3", []);
  const [timelineDone, setTimelineDone] = useMissionState<boolean>("timeline3", false);
  const [lastFound, setLastFound] = useMissionState<{ x: number; y: number }>("lastFound", ENTRANCE);
  const [flags, setFlags] = useMissionState<{ meme?: boolean; viewers?: boolean; dogHelp?: boolean }>("flags3", {});
  const [letterOpen, setLetterOpen] = useMissionState<boolean>("letterOpen", false);
  const [qOpen, setQOpen] = useState(true);
  const [intro, setIntro] = useState(false);
  const [resultFor, setResultFor] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [wrongs, setWrongs] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [note, setNote] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const gongRung = useRef<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // ── derived progress ──────────────────────────────────────────────
  const current = storedCurrent && sectorById(storedCurrent) ? storedCurrent : null;
  const found = ENVELOPES.filter((e) => searched.includes(envelopeSpot(e.id).id)).map((e) => e.id);
  const won = wonMemoryIds(records, searched);
  const cards = MEMORIES.filter((m) => won.includes(m.id));
  const { experts, viewers } = score(records);
  const over = gameOver(records);
  const available = availableSectors(records, found);
  const pinnedOk = (id: string) => {
    const m = MEMORIES.find((x) => x.id === id);
    return !!m && isPinCorrect(m, pins[id], MEMORIES);
  };
  const allPinned = MEMORIES.every((m) => pinnedOk(m.id));
  const unlocked = over && allPinned && timelineDone;

  const sector = current ? sectorById(current) ?? null : null;
  const curRec = current ? records[current] : undefined;
  const curDone = !!current && isClosed(current, curRec);
  const isBlitz = sector?.kind === "blitz";
  const boxHunt = sector?.kind === "box" && !curDone;
  const nextHunt = HUNT_SPOTS.find((s) => !searched.includes(s.id)) ?? null;
  const targetSpot: Spot | null = boxHunt
    ? flags.dogHelp
      ? spotById(BLACK_BOX.spot) ?? null
      : null
    : nextHunt ?? (unlocked ? FINAL_SPOT : null);
  const targetRoom = targetSpot?.room ?? null;
  const dogAt = targetRoom ? roomById(targetRoom).dog : { x: 205, y: 120 };
  const unpinned = cards.find((m) => !pinnedOk(m.id));
  const active = cards.find((m) => m.id === activeCard) ?? unpinned ?? cards[0] ?? null;

  /** the point is already decided (viewers) — the sector stays open only for its contents, no clock */
  const decided = !!curRec?.viewers;
  const seconds = isBlitz ? BLITZ_SECONDS : (sector?.kind === "box" ? BOX_SECONDS : MAIN_SECONDS) + GRACE_SECONDS;
  const grace = isBlitz ? 0 : GRACE_SECONDS;
  const remaining =
    qStart !== null && current && !curDone && !decided ? Math.min(seconds, Math.max(0, seconds - (now - qStart) / 1000)) : null;
  const timeUp = remaining === 0;
  const question = current ? envelopeQuestion(current, curRec) ?? null : null;
  const blitzIds = isBlitz ? curRec?.qs ?? [] : [];
  const blitzAnswers = isBlitz && Array.isArray(curRec?.answer) ? (curRec.answer as string[]) : [];
  const blitzStep = Math.min(blitzAnswers.length, BLITZ_SIZE - 1);
  const blitzQ = blitzById(blitzIds[blitzStep]);

  // ── the clock ─────────────────────────────────────────────────────
  useEffect(() => {
    if (current && !curDone && !decided && !intro && qStart === null && !api.isTest) setQStart(Date.now());
  }, [current, curDone, decided, intro, qStart, api.isTest, setQStart]);

  useEffect(() => {
    if (qStart === null || !current || curDone || decided) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [qStart, current, curDone, decided]);

  const firstViewersMeme = () => {
    if (flags.viewers) return;
    setFlags((f) => ({ ...f, viewers: true }));
    setTimeout(() => api.interrupt(1), 1400);
  };

  const giveViewers = (why: "gong" | "wrong") => {
    if (!current || records[current]?.viewers) return;
    setRecords((r) => ({ ...r, [current]: { ...r[current], viewers: true } }));
    const town = VIEWER_TOWNS[viewers % VIEWER_TOWNS.length];
    setToast(
      why === "gong"
        ? `🔔 ГОНГ! The point goes to a viewer from ${town}. No clock now — crack it for the postcard.`
        : `📺 Неверно! A viewer from ${town} wins a book. No clock now — keep trying for the postcard.`,
    );
    firstViewersMeme();
  };

  /** Strict blitz: one miss or the gong ends it; the viewers take the point, the postcard is still released. */
  const loseBlitz = (why: "gong" | "wrong", given?: string) => {
    if (!current || records[current]?.viewers) return;
    setRecords((r) => {
      const rec = r[BLITZ_ID] ?? {};
      const prev = Array.isArray(rec.answer) ? (rec.answer as string[]) : [];
      return { ...r, [BLITZ_ID]: { ...rec, answer: given !== undefined ? [...prev, given] : prev, viewers: true } };
    });
    setInput("");
    setQStart(null);
    setResultFor(BLITZ_ID);
    setQOpen(true);
    const m = MEMORIES[sectorById(BLITZ_ID)!.memoryIndex];
    if (m) setActiveCard(m.id);
    setToast(why === "gong" ? "🔔 ГОНГ! Time's up — the blitz point goes to the viewers." : "📺 Неверно! All three or nothing — the point goes to the viewers.");
    firstViewersMeme();
  };

  useEffect(() => {
    if (remaining === null || !current) return;
    const key = `${current}:${qStart}`;
    // the minute is over: gong, then «Время! Ответ!» (envelope / black box only)
    if (!isBlitz && remaining <= GRACE_SECONDS && remaining > 0 && gongRung.current !== key) {
      gongRung.current = key;
      playGong();
    }
    if (remaining === 0 && !records[current]?.viewers) {
      if (isBlitz) {
        playGong();
        loseBlitz("gong");
      } else {
        playGong(true);
        giveViewers("gong");
      }
    }
  });

  // ── round table ───────────────────────────────────────────────────
  const onSpinEnd = (r: SpinResult) => {
    const s = SECTORS[r.index];
    const inGame = Object.values(records).flatMap((x) => [...(x?.q ? [x.q] : []), ...(x?.qs ?? [])]);
    const used = api.isTest ? [] : readUsed();
    const rnd = api.isTest ? seededRandom(spinsPlayed(records) + 1) : Math.random;
    if (s.kind === "envelope") {
      const q = drawQuestion(used, inGame, rnd);
      setRecords((x) => ({ ...x, [s.id]: { q } }));
      if (!api.isTest) markUsed([q]);
    } else if (s.kind === "blitz") {
      const qs = drawBlitz(used, inGame, rnd);
      setRecords((x) => ({ ...x, [s.id]: { qs, answer: [] } }));
      if (!api.isTest) markUsed(qs);
    } else {
      setRecords((x) => ({ ...x, [s.id]: {} }));
    }
    setTopAngle(r.angle);
    setCurrent(s.id);
    setQStart(null);
    setInput("");
    setWrongs(0);
    setResultFor(null);
    setCarrying(null);
    setQOpen(true);
    if (r.skipped) setToast("That sector is played or still empty — by the rules, the arrow moves on clockwise.");
    if (!api.isTest) {
      setIntro(true);
      playGong(true);
      setTimeout(() => setIntro(false), 650);
    }
  };

  const accept = (id: string, answer: unknown) => {
    setRecords((r) => ({ ...r, [id]: { ...r[id], answer } }));
    setResultFor(id);
    setQOpen(true);
    setQStart(null);
    setCarrying(null);
    const m = MEMORIES[sectorById(id)?.memoryIndex ?? -1];
    if (m) setActiveCard(m.id);
  };

  const answerMain = () => {
    if (!question || !input.trim() || timeUp) return;
    if (checkQuestion(question, input)) accept(current!, input.trim());
    else {
      setWrongs((w) => w + 1);
      if (!decided) giveViewers("wrong");
      else setToast("Not that either. Read the 🦉 nudge under the question.");
      setInput("");
    }
  };

  const answerBlitz = () => {
    if (!blitzQ || !input.trim() || timeUp || decided) return;
    if (checkQuestion(blitzQ, input)) {
      const next = [...blitzAnswers.slice(0, blitzStep), input.trim()];
      setInput("");
      if (next.length === BLITZ_SIZE) accept(BLITZ_ID, next);
      else {
        setRecords((r) => ({ ...r, [BLITZ_ID]: { ...r[BLITZ_ID], answer: next } }));
        if (!api.isTest) setQStart(Date.now()); // fresh 20 seconds for the next one
      }
    } else loseBlitz("wrong", input.trim());
  };

  const putInBox = () => {
    if (!carrying || timeUp) return;
    if (checkBlackBox(carrying)) accept(BLACK_BOX.id, carrying);
    else {
      const item = spotById(carrying)?.item ?? "something";
      setCarrying(null);
      setWrongs((w) => w + 1);
      if (!decided) giveViewers("wrong");
      setToast(`⬛ The box opens: ${item}. The studio laughs. Try another object — or tap ${DOG_NAME}.`);
    }
  };

  // ── apartment ─────────────────────────────────────────────────────
  const onSearch = (s: Spot) => {
    if (!searched.includes(s.id)) setSearched([...searched, s.id]);
    if (boxHunt) {
      setCarrying(s.id);
      setNote(`🖐️ You pick up ${s.item}. Tap “Put it in the box” below — or pick something else.`);
      return;
    }
    if (s.envelope) {
      const env = envelopeById(s.envelope)!;
      setNote(
        found.includes(env.id)
          ? `📭 The ${s.label.toLowerCase()} is empty now — the envelope is already on the round table.`
          : `📩 Hidden in the ${s.label.toLowerCase()}: a sealed envelope with a ЧГК question! It goes straight onto the round table.`,
      );
      setLastFound({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
      return;
    }
    if (s.postcard) {
      const m = MEMORIES.find((x) => x.id === s.postcard);
      if (!searched.includes(s.id) && m) {
        setNote(`📮 Under ${DOG_NAME}'s blanket: a postcard — “${m.title}”. ${DOG_NAME} looks extremely proud. It waits in the 🗺️ Atlas.`);
        setActiveCard(m.id);
        setLastFound({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
      } else setNote(`🐶 Just ${DOG_NAME}'s bed now. He would like it back.`);
      return;
    }
    if (s.final) {
      if (unlocked) {
        setNote("🧳 The suitcase clicks open. Under the luggage tags: a letter.");
        setToast(null);
        setLetterOpen(true);
      } else {
        setNote("🧳 The old suitcase is locked. A luggage tag reads: “Finish the game, pin the postcards and put the memories in order.”");
      }
      return;
    }
    setNote(`🔍 ${s.label}: ${s.decoy ?? "Nothing here."}`);
    if (!flags.meme && !current) {
      setFlags((f) => ({ ...f, meme: true }));
      api.interrupt(0);
    }
  };

  const onDog = () => {
    if (boxHunt) {
      setFlags((f) => ({ ...f, dogHelp: true }));
      setNote(`🐾 ${DOG_NAME} trots into the hallway and sniffs at ${spotById(BLACK_BOX.spot)?.smell ?? "something"}. Subtle.`);
      return;
    }
    if (!targetSpot) {
      setNote(
        !over
          ? `🐕 ${DOG_NAME} has found everything in the flat and is lying under the round table, waiting for the top to spin.`
          : !allPinned
            ? `🐕 ${DOG_NAME} is lying on the atlas. Pin every postcard on the map.`
            : `🐕 ${DOG_NAME} is staring at the photo timeline. Put the photos in order first.`,
      );
      return;
    }
    const room = roomById(targetSpot.room);
    setNote(`🐾 ${DOG_NAME} trots off to the ${room.name.toLowerCase()} and sniffs at the glowing ${targetSpot.label.toLowerCase()}: ${targetSpot.smell ?? "something papery"}.`);
  };

  // ── atlas ─────────────────────────────────────────────────────────
  const onPin = (pt: LatLon) => {
    if (!active) return;
    if (pinnedOk(active.id)) {
      setToast("That postcard is already pinned. Pick another stamp.");
      return;
    }
    setPins({ ...pins, [active.id]: pt });
    if (isPinCorrect(active, pt, MEMORIES)) {
      setToast(`🛂 Stamp! ${active.place}, ${active.country}.`);
      const next = cards.find((m) => m.id !== active.id && !pinnedOk(m.id));
      if (next) setActiveCard(next.id);
    } else {
      const near = nearestMemory(MEMORIES, pt);
      setToast(near ? "✗ Close to another memory, not this one — read the postcard again." : "✗ Nowhere near — read the postcard again and tap its country.");
    }
  };

  // ── timeline ──────────────────────────────────────────────────────
  const checkTimeline = () => {
    if (isOrderCorrect(MEMORIES, order)) {
      setTimelineDone(true);
      setToast(over ? `🐾 ${DOG_NAME} sprints to the bedroom. The suitcase is open!` : "📎 Timeline pinned! Finish the round table, then the suitcase opens.");
    } else {
      setOrder([]);
      setToast("✗ The dates don't line up. Read the tickets and tap again, oldest first.");
    }
  };

  const seal = () => {
    const ev: LiyaEvidence = { chgk: records, searched, pins, order };
    const r = api.submit(ev);
    setSubmitError(r.ok ? null : r.reason);
  };

  const tabs: { id: Tab; label: string; locked: boolean; badge: string }[] = [
    { id: "home", label: "🦉 Flat & table", locked: false, badge: `${experts} : ${viewers}` },
    { id: "atlas", label: "🗺️ Atlas", locked: cards.length === 0, badge: `${MEMORIES.filter((m) => pinnedOk(m.id)).length}/4 🛂` },
    { id: "timeline", label: "📷 Timeline", locked: !allPinned, badge: timelineDone ? "✓" : "🔒" },
  ];

  // ── objective: one line that always says what to do next ──────────
  const stages: { icon: string; label: string; done: boolean }[] = [
    { icon: "🐾", label: "Flat", done: !nextHunt },
    { icon: "🦉", label: "Round table", done: over },
    { icon: "🗺️", label: "Map", done: allPinned },
    { icon: "📷", label: "Photos", done: timelineDone },
    { icon: "💌", label: "Letter", done: false },
  ];
  const stageIdx = Math.max(0, stages.findIndex((st) => !st.done));
  type Objective = { text: string; tab: Tab; table?: boolean };
  const objective: Objective = boxHunt
    ? { text: `Чёрный ящик: tap furniture in the flat to pick up the hidden object, then “Put it in the box”. Stuck? Tap ${DOG_NAME}.`, tab: "home" }
    : nextHunt
      ? { text: `Tap ${DOG_NAME} 🐕, then tap the glowing ${nextHunt.label.toLowerCase()} he sniffs at.`, tab: "home" }
      : !over
        ? { text: "Spin the top 🌀 — the arrow picks the next sector: ✉️ envelope, ⬛ Чёрный ящик or ⚡ Блиц.", tab: "home", table: true }
        : !allPinned
          ? { text: "Pin each won postcard on the map: pick a stamp, then tap the place it describes.", tab: "atlas" }
          : !timelineDone
            ? { text: "Tap the photos from oldest to newest (read the tickets), then pin the timeline.", tab: "timeline" }
            : { text: `${DOG_NAME} is sitting on the old suitcase in the bedroom — open it.`, tab: "home" };

  const resultSector = resultFor ? sectorById(resultFor) : null;
  const resultQuestion = resultFor ? envelopeQuestion(resultFor, records[resultFor]) ?? null : null;
  const resultRec = resultFor ? records[resultFor] : undefined;
  const resultMemory = resultSector ? MEMORIES[resultSector.memoryIndex] : undefined;
  const blitzLost = resultSector?.kind === "blitz" && !isAnswered(BLITZ_ID, resultRec);
  const blitzReview =
    resultSector?.kind === "blitz" ? (
      <span className="flex flex-col gap-1 mt-1" data-testid="blitz-review">
        {(resultRec?.qs ?? []).map((id, i) => {
          const b = blitzById(id);
          const given = Array.isArray(resultRec?.answer) ? (resultRec.answer as string[])[i] : undefined;
          const ok = !!b && given !== undefined && checkQuestion(b, given);
          return (
            <span key={id} className="block text-[13px]">
              {ok ? "✅" : given !== undefined ? "❌" : i === ((resultRec?.answer as string[] | undefined)?.length ?? 0) ? "🔔" : "·"} {b?.text} → <b>{b?.answer}</b>
              {given !== undefined && !ok ? <i> (you: “{given}”)</i> : null}
            </span>
          );
        })}
      </span>
    ) : null;
  const modalOpen = (!!resultSector || (!!sector && !curDone && qOpen)) && !letterOpen;
  const tableStatus = over
    ? experts >= WIN_SCORE
      ? `🦉✨ ${WIN_SCORE} : 0 — Хрустальная сова! The crystal owl is yours.`
      : `Игра окончена! Знатоки ${experts} : ${viewers} Телезрители.`
    : current && !curDone
      ? "A question is in play."
      : available.length === 0
        ? `Every sector on the table is played — follow ${DOG_NAME} to the envelope.`
        : "Spin the top: the arrow picks the next sector.";

  const goObjective = () => {
    if (objective.tab !== tab) setTab(objective.tab);
    else if (objective.table) tableRef.current?.scrollIntoView({ behavior: api.isTest ? "auto" : "smooth", block: "center" });
  };
  const showGo = objective.tab !== tab || (!!objective.table && tab === "home");

  return (
    <div className="min-h-[calc(100vh-48px)] w-full overflow-x-hidden" style={{ ...paperBg, color: INK }}>
      <div className="mx-auto max-w-6xl px-3 sm:px-5 py-3 sm:py-5 flex flex-col gap-3">
        <header>
          <div className="text-[11px] tracking-[.25em] uppercase opacity-70" style={{ fontFamily: TYPE }}>
            Что? Где? Когда? · memory archive · {SISTER}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black italic leading-tight" style={{ fontFamily: SERIF }}>
            The Keeper of Memories
          </h1>
        </header>

        <div className="rounded-lg px-3 py-2 flex flex-col gap-1.5 shadow" style={{ background: "#fffaf0", borderLeft: `4px solid ${TERRACOTTA}` }} data-testid="objective">
          <ol className="flex items-center gap-1 text-[11px] sm:text-xs" style={{ fontFamily: TYPE }} aria-label="Stages">
            {stages.map((st, i) => (
              <li
                key={st.label}
                className="flex items-center gap-1 min-w-0"
                style={{ opacity: i === stageIdx ? 1 : st.done ? 0.75 : 0.4, fontWeight: i === stageIdx ? 700 : 400 }}
                data-testid={`stage-${i + 1}`}
                data-state={st.done ? "done" : i === stageIdx ? "current" : "todo"}
              >
                {i > 0 && <span className="opacity-40">›</span>}
                <span>{st.done ? "✓" : st.icon}</span>
                <span className={i === stageIdx ? "" : "hidden sm:inline"}>{st.label}</span>
              </li>
            ))}
            <li className="ml-auto opacity-60 shrink-0">
              {stageIdx + 1}/{stages.length}
            </li>
          </ol>
          <div className="flex items-center gap-2">
            <p className="text-[15px] sm:text-base flex-1 min-w-0 leading-snug" style={{ fontFamily: SERIF }} data-testid="objective-text">
              {objective.text}
            </p>
            {showGo && (
              <button
                type="button"
                onClick={goObjective}
                className="shrink-0 px-3 py-2 min-h-[44px] rounded-lg font-bold text-white text-sm"
                style={{ background: TEAL }}
                data-testid={objective.tab !== tab ? "objective-go" : "objective-table"}
              >
                {objective.tab !== tab ? "Go →" : "Table ↓"}
              </button>
            )}
          </div>
        </div>

        <nav className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={t.locked}
              onClick={() => setTab(t.id)}
              data-testid={`tab-${t.id}`}
              className="rounded-t-lg px-1.5 sm:px-3 py-2 min-h-[44px] text-[13px] sm:text-sm font-bold border-b-4 disabled:opacity-40 transition-colors"
              style={{
                fontFamily: SERIF,
                background: tab === t.id ? PAPER : "rgba(255,255,255,.35)",
                borderColor: tab === t.id ? TERRACOTTA : "transparent",
              }}
            >
              <span className="block truncate">{t.label}</span>
              <span className="block text-[11px] opacity-70" style={{ fontFamily: TYPE }}>
                {t.locked ? "🔒 locked" : t.badge}
              </span>
            </button>
          ))}
        </nav>

        {tab === "home" && (
          <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-3 min-w-0">
              <div className="rounded-xl p-1.5 sm:p-2 shadow-lg scroll-mt-14" style={{ background: "#fffaf0" }} ref={planRef}>
                <Apartment
                  searched={searched}
                  openedEnvelopes={found}
                  targetRoom={targetRoom}
                  fromPoint={lastFound}
                  dogAt={dogAt}
                  glowSpot={boxHunt ? (flags.dogHelp ? BLACK_BOX.spot : null) : targetSpot?.id ?? null}
                  carrying={boxHunt ? carrying : null}
                  onSearch={onSearch}
                  onDog={onDog}
                  isTest={api.isTest}
                />
              </div>
              {note && (
                <div className="rounded-lg px-3 py-2 text-[15px] shadow" style={{ background: "#fffaf0", fontFamily: SERIF, borderLeft: `4px solid ${TEAL}` }} data-testid="search-note">
                  {note}
                </div>
              )}
              {cards.length > 0 && !over && (
                <div className="flex items-center gap-2 text-[13px]" style={{ fontFamily: TYPE }} data-testid="won-postcards">
                  <span>Postcards won:</span>
                  {cards.map((m) => (
                    <PostStamp key={m.id} m={m} size={28} />
                  ))}
                  <span className="opacity-60">{cards.length}/4</span>
                </div>
              )}
              {unlocked && (
                <button
                  type="button"
                  onClick={() => onSearch(FINAL_SPOT)}
                  className="self-start px-5 py-3 min-h-[44px] rounded-lg font-bold text-white animate-pulse"
                  style={{ background: TERRACOTTA, fontFamily: SERIF }}
                  data-testid="open-suitcase"
                >
                  🧳 Open the old suitcase
                </button>
              )}
            </div>
            <aside className="flex flex-col items-center gap-3 min-w-0" ref={tableRef} id="liya-table">
              <ScoreBoard experts={experts} viewers={viewers} />
              <RoundTable records={records} available={available} found={found} angle={topAngle} disabled={over || (!!current && !curDone)} isTest={api.isTest} onSpinEnd={onSpinEnd} />
              <p className="text-sm text-center" style={{ fontFamily: SERIF }} data-testid="table-status" data-over={over ? "1" : "0"}>
                {tableStatus}
              </p>
              {over && experts >= WIN_SCORE && (
                <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} className="text-6xl" data-testid="crystal-owl">
                  🦉
                </motion.div>
              )}
              {over && !allPinned && (
                <button type="button" onClick={() => setTab("atlas")} className="px-4 py-3 min-h-[44px] rounded-lg font-bold text-white" style={{ background: TEAL }} data-testid="goto-atlas">
                  Postcards won → open the atlas 🗺️
                </button>
              )}
            </aside>
          </section>
        )}

        {tab === "atlas" && (
          <section className="grid gap-3 lg:gap-4 lg:grid-cols-[1fr_1.1fr]">
            <div className="min-w-0 flex flex-col gap-2 lg:order-2">
              <div className="flex gap-1.5 flex-wrap items-center">
                {cards.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveCard(m.id)}
                    data-testid={`atlas-card-${m.id}`}
                    className="rounded-md p-1 border-2 min-w-[44px] min-h-[44px]"
                    style={{ borderColor: active?.id === m.id ? TERRACOTTA : "transparent", background: "rgba(255,255,255,.5)" }}
                    aria-label={`Select postcard ${m.title}`}
                    aria-pressed={active?.id === m.id}
                  >
                    <div className="relative">
                      <PostStamp m={m} size={36} />
                      {pinnedOk(m.id) && <span className="absolute -top-1 -right-1 text-sm">✅</span>}
                    </div>
                  </button>
                ))}
                {cards.length < 4 && (
                  <span className="text-[13px] italic opacity-70" style={{ fontFamily: SERIF }}>
                    +{4 - cards.length} still sealed at the round table
                  </span>
                )}
              </div>
              {active && (
                <p className="text-[15px] leading-snug" style={{ fontFamily: SERIF }} data-testid="atlas-instruction">
                  {pinnedOk(active.id) ? (
                    <>
                      ✓ <b>{active.title}</b> — {active.markerNote}. {unpinned ? "Pick the next stamp." : ""}
                    </>
                  ) : (
                    <>
                      Where was <b>“{active.title}”</b>? Read the postcard, then <b>tap that place on the map</b> (country names help).
                    </>
                  )}
                </p>
              )}
              <AtlasMap memories={MEMORIES} pins={pins} isCorrect={pinnedOk} activeId={active?.id ?? null} onPin={onPin} />
              {allPinned && (
                <button
                  type="button"
                  onClick={() => setTab("timeline")}
                  className="self-start px-4 py-3 min-h-[44px] rounded-lg font-bold text-white"
                  style={{ background: TEAL }}
                  data-testid="goto-timeline"
                >
                  Passport full → put the photos in order 📷
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3 min-w-0 lg:order-1">
              {active && <Postcard key={active.id} m={active} revealed={pinnedOk(active.id)} />}
              {active && pinnedOk(active.id) && <Extras m={active} />}
              <Passport memories={MEMORIES} stamped={pinnedOk} />
            </div>
          </section>
        )}

        {tab === "timeline" && (
          <section className="flex flex-col gap-3">
            <p className="text-[15px]" style={{ fontFamily: SERIF }}>
              {timelineDone ? "Our story, in order:" : "Tap the four photos from oldest to newest — each ticket tells you when. Tap a numbered photo to take it back."}
            </p>
            <PhotoTimeline
              memories={MEMORIES}
              order={order}
              solved={timelineDone}
              onTap={(id) => setOrder(tapOrder(order, id))}
              onCheck={checkTimeline}
              onClear={() => setOrder([])}
            />
            {timelineDone && (
              <button
                type="button"
                onClick={() => {
                  setTab("home");
                  setNote(
                    over
                      ? `🐾 Fresh paw prints lead to the bedroom. ${DOG_NAME} is sitting on the old suitcase, looking very proud.`
                      : `🐾 ${DOG_NAME} sits by the round table: finish the game first.`,
                  );
                }}
                className="self-center px-5 py-3 min-h-[44px] rounded-lg font-bold text-white"
                style={{ background: TEAL }}
                data-testid="goto-suitcase"
              >
                {over ? `Follow ${DOG_NAME} to the suitcase 🐾` : "Back to the round table 🦉"}
              </button>
            )}
            {timelineDone && (
              <div className="grid gap-3 sm:grid-cols-2">
                {MEMORIES.filter((m) => m.extras.length > 0).map((m) => (
                  <Extras key={m.id} m={m} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* question in play, minimised (black-box hunt or a closed card) */}
      {sector && !curDone && !qOpen && !letterOpen && (
        <div
          className="fixed z-30 bottom-2 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] max-w-lg rounded-xl px-3 py-2 shadow-2xl flex items-center gap-2 text-white"
          style={{ background: "#1f2a44", border: "1px solid #e0b85a" }}
          data-testid="question-banner"
        >
          <div className="flex flex-col min-w-0 flex-1 text-[13px]" style={{ fontFamily: TYPE }}>
            <span className="truncate">
              {sector.icon} {sector.label}{" "}
              {remaining !== null && `· ${remaining > grace ? fmtClock(remaining - grace) : remaining > 0 ? `ОТВЕТ! ${Math.ceil(remaining)}` : "🔔"}`}
            </span>
            {sector.kind === "box" && (
              <span className="truncate opacity-80" data-testid="carrying">
                in hand: {carrying ? spotById(carrying)?.item : "nothing yet — tap furniture"}
              </span>
            )}
          </div>
          {sector.kind === "box" && carrying && (
            <button type="button" onClick={putInBox} className="px-3 py-2 min-h-[44px] rounded-lg text-[13px] font-bold" style={{ background: "#0b0b0b", border: "1px solid #e0b85a" }} data-testid="box-submit">
              ⬛ Put it in the box
            </button>
          )}
          <button type="button" onClick={() => setQOpen(true)} className="px-3 py-2 min-h-[44px] rounded-lg text-[13px] font-bold" style={{ background: TERRACOTTA }} data-testid="question-reopen">
            Question
          </button>
        </div>
      )}

      {/* question card */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 flex items-end sm:items-center justify-center p-2 sm:p-4"
            initial={api.isTest ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-xl p-3 sm:p-5 shadow-2xl flex flex-col gap-3"
              style={{ ...paperBg, color: INK }}
              data-testid="question-modal"
              data-sector={resultSector?.id ?? sector?.id}
              data-question={resultSector ? undefined : (question?.id ?? blitzQ?.id)}
            >
              {resultSector ? (
                <>
                  <ResultBanner
                    experts={!records[resultSector.id]?.viewers}
                    heading={blitzLost ? "📺 Блиц проигран! The viewers take the point." : resultSector.kind === "blitz" ? "⚡🦉 Блиц взят! Three for three." : undefined}
                    answer={resultQuestion?.answer ?? (resultSector.kind === "box" ? BLACK_BOX.answer : blitzReview)}
                    comment={
                      resultQuestion?.comment ??
                      (resultSector.kind === "box"
                        ? BLACK_BOX.comment
                        : blitzLost
                          ? "ЧГК blitz rules: all three or nothing. The postcard is yours anyway."
                          : "Three for three in twenty-second bursts. The tutor approves.")
                    }
                  />
                  {resultMemory && (
                    <div className="flex items-center gap-3 rounded-lg p-2" style={{ background: "rgba(255,255,255,.55)" }} data-testid="postcard-released">
                      <PostStamp m={resultMemory} size={44} />
                      <p className="text-[15px] font-bold" style={{ fontFamily: SERIF }}>
                        ✉️ A postcard is released: “{resultMemory.title}”. It waits for you in the 🗺️ Atlas.
                      </p>
                    </div>
                  )}
                  {gameOver(records) && (
                    <div className="rounded-lg px-3 py-2 text-center text-white" style={{ background: "#1f2a44", fontFamily: SERIF }} data-testid="game-over-line">
                      {experts >= WIN_SCORE ? `🦉✨ ${WIN_SCORE} : 0 — Хрустальная сова! The crystal owl is yours.` : `Игра окончена! Знатоки ${experts} : ${viewers} Телезрители.`}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setResultFor(null);
                      setCurrent(null);
                      if (gameOver(records) && !nextHunt && !allPinned) setTab("atlas");
                    }}
                    className="self-end px-5 py-3 min-h-[44px] rounded-lg font-bold text-white"
                    style={{ background: TEAL }}
                    data-testid="question-done"
                  >
                    {gameOver(records) ? (nextHunt ? "Game over → back to the flat" : allPinned ? "Game over → back to the flat" : "Game over → pin the postcards 🗺️") : "Back to the table →"}
                  </button>
                </>
              ) : sector && intro ? (
                <AttentionCard sector={sector} />
              ) : sector ? (
                <>
                  <QuestionHeader
                    sector={sector}
                    sub={isBlitz ? `${blitzStep + 1}/${BLITZ_SIZE}` : question ? THEME_LABEL[question.theme] : undefined}
                    remaining={remaining}
                    seconds={seconds}
                    grace={grace}
                    onClose={() => setQOpen(false)}
                  />
                  <RuleLine kind={sector.kind} decided={decided} />
                  {!isBlitz && remaining !== null && remaining <= GRACE_SECONDS && remaining > 0 && (
                    <motion.p initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="text-center font-black italic text-lg" style={{ fontFamily: SERIF, color: TERRACOTTA }} data-testid="answer-call">
                      🔔 Время! Ответ! — {sector.kind === "box" ? "put your object in the box" : "type your final answer"} now.
                    </motion.p>
                  )}
                  {sector.kind === "envelope" && question && (
                    <>
                      <QuestionText text={question.text} />
                      {decided && <ViewersBadge prize="its postcard" />}
                      {(wrongs > 0 || api.hintLevel >= 2) && (
                        <p className="text-[13px] italic" style={{ fontFamily: SERIF }} data-testid="nudge">
                          🦉 {question.nudge}
                          {api.hintLevel >= 3 && <b className="not-italic tracking-wider"> · {maskAnswer(question.answer)}</b>}
                        </p>
                      )}
                      <AnswerBox value={input} onChange={setInput} onSubmit={answerMain} locked={timeUp} label={!decided && remaining !== null && remaining <= GRACE_SECONDS ? "Ответ!" : "Answer"} />
                      <p className="text-[13px] opacity-70" style={{ fontFamily: SERIF }}>
                        One word (or the two words asked for) — not a list of guesses.
                      </p>
                    </>
                  )}
                  {isBlitz && blitzQ && (
                    <>
                      <div className="flex gap-1" data-testid="blitz-progress" data-step={blitzStep}>
                        {Array.from({ length: BLITZ_SIZE }, (_, i) => (
                          <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < blitzAnswers.length ? TEAL : i === blitzStep ? "#e0b85a" : INK + "22" }} />
                        ))}
                      </div>
                      <QuestionText key={blitzQ.id} text={blitzQ.text} />
                      <AnswerBox value={input} onChange={setInput} onSubmit={answerBlitz} placeholder="One answer — make it count!" locked={timeUp || decided} />
                    </>
                  )}
                  {sector.kind === "box" && (
                    <>
                      <div className="flex justify-center text-5xl py-1" aria-hidden>
                        ⬛
                      </div>
                      <QuestionText text={BLACK_BOX.text} />
                      {decided && <ViewersBadge prize="its postcard" />}
                      {(wrongs > 0 || api.hintLevel >= 2) && (
                        <p className="text-[13px] italic" style={{ fontFamily: SERIF }} data-testid="nudge">
                          🦉 {BLACK_BOX.nudge}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setQOpen(false);
                            setTab("home");
                            setTimeout(() => planRef.current?.scrollIntoView({ behavior: api.isTest ? "auto" : "smooth", block: "center" }), 50);
                          }}
                          className="px-4 py-3 min-h-[44px] rounded-lg font-bold text-white"
                          style={{ background: TEAL, fontFamily: SERIF }}
                          data-testid="box-search"
                        >
                          🔍 Search the flat
                        </button>
                        {carrying && !timeUp && (
                          <button type="button" onClick={putInBox} className="px-4 py-3 min-h-[44px] rounded-lg font-bold text-white" style={{ background: "#0b0b0b", fontFamily: SERIF }} data-testid="box-submit-modal">
                            ⬛ Put {spotById(carrying)?.item} in the box
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* final letter: the suitcase opens, the letter slides out */}
      <AnimatePresence>
        {letterOpen && unlocked && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-2 sm:p-4"
            initial={api.isTest ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setLetterOpen(false)}
          >
            <div className="relative w-full max-w-xl flex flex-col items-center">
              <motion.div
                className="text-6xl sm:text-7xl -mb-6 z-10 select-none"
                initial={api.isTest ? false : { scale: 0.6, rotate: -8 }}
                animate={api.isTest ? undefined : { scale: [0.6, 1.1, 1], rotate: [-8, 6, 0], y: [0, 0, 0] }}
                transition={{ duration: 0.7 }}
                aria-hidden
              >
                🧳
              </motion.div>
              <motion.div
                initial={api.isTest ? false : { y: 60, opacity: 0, rotate: -2 }}
                animate={{ y: 0, opacity: 1, rotate: -0.4 }}
                transition={{ duration: 0.6, delay: api.isTest ? 0 : 0.35 }}
                className="w-full max-h-[78dvh] overflow-y-auto rounded-md shadow-2xl flex flex-col"
                style={{
                  background: "#fffaf0",
                  backgroundImage: "repeating-linear-gradient(0deg, transparent 0 31px, rgba(42,127,127,.12) 31px 32px)",
                  color: INK,
                }}
                data-testid="final-letter"
                role="dialog"
                aria-label={`A letter to ${SISTER}`}
              >
                <div className="flex justify-between items-start gap-2 px-5 sm:px-8 pt-6">
                  <div className="text-[11px] tracking-[.25em]" style={{ fontFamily: TYPE }}>
                    FOUND IN THE OLD SUITCASE
                  </div>
                  <button type="button" className="w-11 h-11 -mt-3 -mr-3 text-xl shrink-0" onClick={() => setLetterOpen(false)} aria-label="Fold the letter" data-testid="letter-x">
                    ✕
                  </button>
                </div>
                <div className="px-5 sm:px-8 pb-4 flex flex-col gap-4 text-[17px] sm:text-lg leading-relaxed" style={{ fontFamily: HAND }}>
                  <p className="text-2xl font-bold italic" style={{ color: TERRACOTTA }}>
                    {FINAL_LETTER.greeting}
                  </p>
                  {FINAL_LETTER.paragraphs.map((p, i) => (
                    <p key={i} className={i === FINAL_LETTER.paragraphs.length - 1 ? "font-bold italic" : undefined}>
                      {p}
                    </p>
                  ))}
                  <div className="flex gap-1 pt-1" aria-hidden>
                    {MEMORIES.map((m) => (
                      <PostStamp key={m.id} m={m} size={30} />
                    ))}
                  </div>
                </div>
                <div className="sticky bottom-0 px-5 sm:px-8 py-3 flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between border-t" style={{ background: "#fffaf0", borderColor: INK + "22" }}>
                  <button type="button" className="text-[15px] underline min-h-[44px]" onClick={() => setLetterOpen(false)} data-testid="letter-close">
                    Fold the letter
                  </button>
                  <button type="button" onClick={seal} className="px-5 py-3 min-h-[44px] rounded-lg font-bold text-white shadow" style={{ background: TERRACOTTA, fontFamily: SERIF }} data-testid="seal-archive">
                    💌 Seal the memory archive
                  </button>
                </div>
                {submitError && (
                  <p className="px-5 pb-3 text-sm font-bold" style={{ color: TERRACOTTA }} data-testid="submit-error">
                    {submitError}
                  </p>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={api.isTest ? false : { y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed z-50 top-14 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-md rounded-lg px-4 py-2 text-[15px] shadow-xl text-center pointer-events-none"
            style={{ background: INK, color: PAPER, fontFamily: SERIF }}
            data-testid="toast"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

