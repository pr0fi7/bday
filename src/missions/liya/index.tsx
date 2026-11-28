"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { DOG_NAME, FINAL_LETTER, IS_DEMO_CONTENT, MEMORIES } from "./content";
import { ENTRANCE, FINAL_SPOT, envelopeSpot, roomById, spotById, type Spot } from "./apartment";
import {
  BLACK_BOX,
  BLITZ,
  BLITZ_ID,
  BLITZ_SECONDS,
  MAIN_SECONDS,
  QUESTIONS,
  checkBlackBox,
  checkQuestion,
  matches,
} from "./puzzles";
import { SECTORS, WIN_SCORE, availableSectors, gameOver, isAnswered, score, sectorById, type Records } from "./chgk";
import { formatCoords, isPinCorrect, type LatLon } from "./geo";
import { initialOrder, isOrderCorrect } from "./timeline";
import type { LiyaEvidence } from "./validate";
import { Apartment } from "./ui/Apartment";
import { AtlasMap } from "./ui/Atlas";
import { Passport, PostStamp, Postcard } from "./ui/Cards";
import { PhotoTimeline } from "./ui/Timeline";
import { RoundTable, ScoreBoard, playGong, type SpinResult } from "./ui/RoundTable";
import { AnswerBox, AttentionCard, QuestionHeader, QuestionText, ResultBanner, ViewersBadge, fmtClock } from "./ui/Question";
import { HAND, INK, PAPER, SERIF, TEAL, TERRACOTTA, TYPE, paperBg } from "./ui/theme";

type Tab = "home" | "atlas" | "timeline";

const memIndex = (id: string) => MEMORIES.findIndex((m) => m.id === id);
const VIEWER_TOWNS = ["Zhytomyr", "Novosibirsk", "Lviv", "Haifa", "Tbilisi", "Kharkiv", "Riga"];

export default function Mission() {
  const api = useMission();
  const [tab, setTab] = useMissionState<Tab>("tab", "home");
  const [searched, setSearched] = useMissionState<string[]>("searched", []);
  const [records, setRecords] = useMissionState<Records>("chgk", {});
  const [topAngle, setTopAngle] = useMissionState<number>("topAngle", 0);
  const [current, setCurrent] = useMissionState<string | null>("current", null);
  const [qStart, setQStart] = useMissionState<number | null>("qStart", null);
  const [blitzDraft, setBlitzDraft] = useMissionState<string[]>("blitzDraft", []);
  const [carrying, setCarrying] = useMissionState<string | null>("carrying", null);
  const [pins, setPins] = useMissionState<Record<string, LatLon>>("pins", {});
  const [activeCard, setActiveCard] = useMissionState<string | null>("activeCard", null);
  const [order, setOrder] = useMissionState<string[]>("order", initialOrder(MEMORIES));
  const [timelineDone, setTimelineDone] = useMissionState<boolean>("timelineDone", false);
  const [lastFound, setLastFound] = useMissionState<{ x: number; y: number }>("lastFound", ENTRANCE);
  const [flags, setFlags] = useMissionState<{ sock?: boolean; viewers?: boolean }>("flags", {});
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

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // ── derived progress ──────────────────────────────────────────────
  const found = QUESTIONS.filter((q) => searched.includes(envelopeSpot(q.id).id)).map((q) => q.id);
  const answeredEnv = QUESTIONS.filter((q) => isAnswered(q.id, records[q.id])).map((q) => q.id);
  const cards = QUESTIONS.filter((q) => answeredEnv.includes(q.id)).map((q) => MEMORIES[q.memoryIndex]).filter(Boolean);
  const { experts, viewers } = score(records);
  const over = gameOver(records);
  const available = availableSectors(records, found);
  const pinnedOk = (id: string) => {
    const m = MEMORIES[memIndex(id)];
    return !!m && isPinCorrect(m, pins[id]);
  };
  const allPinned = MEMORIES.every((m) => pinnedOk(m.id));
  const nextEnvelope = QUESTIONS.find((q) => !found.includes(q.id)) ?? null;
  const targetSpot: Spot | null = nextEnvelope ? envelopeSpot(nextEnvelope.id) : timelineDone && over ? FINAL_SPOT : null;
  const targetRoom = targetSpot?.room ?? null;
  const dogAt = targetRoom ? roomById(targetRoom).dog : { x: 205, y: 120 };
  const unpinned = cards.find((m) => !pinnedOk(m.id));
  const active = cards.find((m) => m.id === activeCard) ?? unpinned ?? cards[0] ?? null;

  const sector = current ? sectorById(current) ?? null : null;
  const curRec = current ? records[current] : undefined;
  const curDone = !!current && isAnswered(current, curRec);
  const seconds = current === BLITZ_ID ? BLITZ_SECONDS : MAIN_SECONDS;
  const remaining = qStart !== null && current && !curDone ? Math.min(seconds, Math.max(0, seconds - (now - qStart) / 1000)) : null;
  const question = current ? QUESTIONS.find((q) => q.id === current) ?? null : null;
  const blitzStep = Math.min(blitzDraft.length, BLITZ.length - 1);

  // ── the minute ────────────────────────────────────────────────────
  useEffect(() => {
    if (current && !curDone && !intro && qStart === null && !api.isTest) setQStart(Date.now());
  }, [current, curDone, intro, qStart, api.isTest, setQStart]);

  useEffect(() => {
    if (qStart === null || !current || curDone) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [qStart, current, curDone]);

  const giveViewers = (why: "gong" | "wrong") => {
    if (!current || records[current]?.viewers) return;
    setRecords((r) => ({ ...r, [current]: { ...r[current], viewers: true } }));
    const town = VIEWER_TOWNS[viewers % VIEWER_TOWNS.length];
    setToast(
      why === "gong"
        ? `🔔 ГОНГ! Time's up — the point goes to a viewer from ${town}. You can still answer for the ${current === BLACK_BOX.id || current === BLITZ_ID ? "sector" : "postcard"}.`
        : `📺 Неверно! A viewer from ${town} wins a book. Keep arguing — the ${current === BLACK_BOX.id || current === BLITZ_ID ? "sector" : "envelope"} is still in play.`,
    );
    if (!flags.viewers) {
      setFlags((f) => ({ ...f, viewers: true }));
      setTimeout(() => api.interrupt(1), 1400);
    }
  };

  useEffect(() => {
    if (remaining === 0 && current && !records[current]?.viewers) {
      playGong();
      giveViewers("gong");
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // ── round table ───────────────────────────────────────────────────
  const onSpinEnd = (r: SpinResult) => {
    const s = SECTORS[r.index];
    setTopAngle(r.angle);
    setCurrent(s.id);
    setQStart(null);
    setInput("");
    setWrongs(0);
    setResultFor(null);
    setCarrying(null);
    if (s.id === BLITZ_ID) setBlitzDraft([]);
    setQOpen(true);
    if (r.skipped) setToast("That sector is already played or still empty — by the rules, the arrow moves on clockwise.");
    if (!api.isTest) {
      setIntro(true);
      playGong(true);
      setTimeout(() => setIntro(false), 900);
    }
  };

  const accept = (id: string, answer: unknown) => {
    setRecords((r) => ({ ...r, [id]: { ...r[id], answer } }));
    setResultFor(id);
    setQOpen(true);
    setQStart(null);
    setCarrying(null);
    const q = QUESTIONS.find((x) => x.id === id);
    if (q) {
      const s = envelopeSpot(q.id);
      setLastFound({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
      const m = MEMORIES[q.memoryIndex];
      if (m) setActiveCard(m.id);
    }
  };

  const answerMain = () => {
    if (!question || !input.trim()) return;
    if (checkQuestion(question, input)) accept(question.id, input.trim());
    else {
      setWrongs((w) => w + 1);
      giveViewers("wrong");
      setInput("");
    }
  };

  const answerBlitz = () => {
    const b = BLITZ[blitzStep];
    if (!b || !input.trim()) return;
    if (matches(b.accept, input)) {
      const next = [...blitzDraft.slice(0, blitzStep), input.trim()];
      setBlitzDraft(next);
      setInput("");
      if (next.length === BLITZ.length) accept(BLITZ_ID, next);
      else if (!api.isTest) setQStart(Date.now()); // fresh 20 seconds for the next one
    } else {
      setWrongs((w) => w + 1);
      giveViewers("wrong");
      setInput("");
    }
  };

  const putInBox = () => {
    if (!carrying) return;
    if (checkBlackBox(carrying)) accept(BLACK_BOX.id, carrying);
    else {
      const item = spotById(carrying)?.item ?? "something";
      setCarrying(null);
      setWrongs((w) => w + 1);
      giveViewers("wrong");
      setToast(`⬛ The box opens: ${item}. The studio laughs; the viewers take the point. Try another object!`);
      setQOpen(true);
    }
  };

  // ── apartment ─────────────────────────────────────────────────────
  const onSearch = (s: Spot) => {
    if (!searched.includes(s.id)) setSearched([...searched, s.id]);
    const boxHunt = current === BLACK_BOX.id && !curDone;
    if (boxHunt) setCarrying(s.id);
    const carryNote = boxHunt ? ` You pick up ${s.item} for the black box.` : "";
    if (s.envelope) {
      const q = QUESTIONS.find((x) => x.id === s.envelope)!;
      if (found.includes(q.id)) {
        setNote(`📭 The ${s.label.toLowerCase()} is empty now — that envelope is already on the round table.${carryNote}`);
      } else {
        setNote(`📩 Hidden in the ${s.label.toLowerCase()}: ${q.title}! It goes straight onto the round table.${carryNote}`);
        setLastFound({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
      }
      return;
    }
    if (s.final) {
      if (timelineDone && over) {
        setNote("🧳 The suitcase clicks open. Under the luggage tags: a letter, in very familiar handwriting.");
        setLetterOpen(true);
      } else {
        setNote(`🧳 The old suitcase is locked. A luggage tag reads: “Finish the game and put the memories back in order.”${carryNote}`);
      }
      return;
    }
    setNote(`🔍 ${s.label}: ${s.decoy ?? "Nothing here."}${carryNote}`);
    if (s.id === "shoes" && !flags.sock) {
      setFlags((f) => ({ ...f, sock: true }));
      api.interrupt(0);
    }
  };

  const onDog = () => {
    if (!targetSpot) {
      setNote(
        !over
          ? `🐕 ${DOG_NAME} has found every envelope and is lying under the round table, waiting for the top to spin.`
          : !allPinned
            ? `🐕 ${DOG_NAME} is lying on the atlas. Pin every postcard on the map.`
            : `🐕 ${DOG_NAME} is staring at the photo timeline. Put the photos in order first.`,
      );
      return;
    }
    const room = roomById(targetSpot.room);
    setNote(`🐾 ${DOG_NAME} trots off towards the ${room.name.toLowerCase()} and sniffs hard: ${targetSpot.smell ?? "something papery"}.`);
  };

  // ── atlas ─────────────────────────────────────────────────────────
  const onPin = (pt: LatLon) => {
    if (!active) return;
    if (pinnedOk(active.id)) {
      setToast("That postcard is already pinned. Pick another one.");
      return;
    }
    setPins({ ...pins, [active.id]: pt });
    if (isPinCorrect(active, pt)) {
      setToast(`🛂 Stamp! ${active.city}, ${active.country}.`);
      const next = cards.find((m) => m.id !== active.id && !pinnedOk(m.id));
      if (next) setActiveCard(next.id);
    } else {
      setToast(`✗ ${formatCoords(pt)} — nowhere near the postmark. Read the coordinates again.`);
    }
  };

  // ── timeline ──────────────────────────────────────────────────────
  const move = (from: number, to: number) => {
    const a = [...order];
    const [x] = a.splice(from, 1);
    a.splice(to, 0, x);
    setOrder(a);
  };
  const checkTimeline = () => {
    if (isOrderCorrect(MEMORIES, order)) {
      setTimelineDone(true);
      setToast(over ? `🐾 ${DOG_NAME} sprints to the bedroom. Follow the paw prints!` : "📎 Timeline pinned! Finish the round table, then the suitcase opens.");
    } else setToast("The dates don't line up. Restore each smudged timestamp from its ticket stub, then sort oldest → newest.");
  };

  const seal = () => {
    const ev: LiyaEvidence = { chgk: records, pins, order };
    const r = api.submit(ev);
    setSubmitError(r.ok ? null : r.reason);
  };

  const tabs: { id: Tab; label: string; locked: boolean; badge: string }[] = [
    { id: "home", label: "🦉 Flat & table", locked: false, badge: `${experts} : ${viewers}` },
    { id: "atlas", label: "🗺️ Atlas", locked: cards.length === 0, badge: `${MEMORIES.filter((m) => pinnedOk(m.id)).length}/4 🛂` },
    { id: "timeline", label: "📷 Timeline", locked: !allPinned, badge: timelineDone ? "✓" : "🔒" },
  ];

  // ── stage indicator: one line that always says what to do next ─────
  const boxHunt = sector?.kind === "box" && !curDone;
  const stages: { icon: string; label: string; done: boolean }[] = [
    { icon: "🐾", label: "Envelopes", done: found.length === QUESTIONS.length },
    { icon: "🦉", label: "Round table", done: over },
    { icon: "🗺️", label: "Postcards", done: allPinned },
    { icon: "📷", label: "Photos", done: timelineDone },
    { icon: "💌", label: "Letter", done: false },
  ];
  const stageIdx = Math.max(0, stages.findIndex((st) => !st.done));
  const objective: { text: string; tab: Tab } = boxHunt
    ? { text: "Чёрный ящик: tap furniture in the flat to pick up the hidden object, then “Put it in the box”.", tab: "home" }
    : !over && found.length === 0 && answeredEnv.length === 0
      ? { text: `Tap ${DOG_NAME} 🐕 and follow the paw prints to the envelopes — or spin the top right away.`, tab: "home" }
      : !over
        ? available.length > 0
          ? { text: `Spin the top 🌀 — the arrow picks the question. ${found.length < QUESTIONS.length ? `(${QUESTIONS.length - found.length} envelope(s) still hidden in the flat.)` : ""}`, tab: "home" }
          : { text: `Every sector on the table is played — follow ${DOG_NAME}'s paw prints to the next envelope.`, tab: "home" }
        : !allPinned
          ? { text: "Pin every won postcard on the map where its postmark says.", tab: "atlas" }
          : !timelineDone
            ? { text: "Hang the photos oldest → newest (the ticket stubs restore the smudged dates).", tab: "timeline" }
            : { text: `${DOG_NAME} is sitting on the old suitcase in the bedroom — open it.`, tab: "home" };

  const resultSector = resultFor ? sectorById(resultFor) : null;
  const resultQuestion = resultFor ? QUESTIONS.find((q) => q.id === resultFor) : null;
  const modalOpen = (!!resultSector || (!!sector && !curDone && qOpen)) && !letterOpen;
  const tableStatus = over
    ? experts >= WIN_SCORE
      ? "🦉✨ 6 : 0 — Хрустальная сова! The crystal owl is yours."
      : `Игра окончена! Знатоки ${experts} : ${viewers} Телезрители.`
    : current && !curDone
      ? "A question is in play."
      : available.length === 0
        ? `Every sector on the table is played — follow ${DOG_NAME} to the next envelope.`
        : "Spin the top: the arrow picks the next envelope.";

  return (
    <div className="min-h-[calc(100vh-48px)] w-full overflow-x-hidden" style={{ ...paperBg, color: INK }}>
      <div className="mx-auto max-w-6xl px-3 sm:px-5 py-3 sm:py-5 flex flex-col gap-3">
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[10px] tracking-[.3em] uppercase opacity-70" style={{ fontFamily: TYPE }}>
              Что? Где? Когда? · memory archive Nº LIYA-0001
            </div>
            <h1 className="text-2xl sm:text-3xl font-black italic leading-tight" style={{ fontFamily: SERIF }}>
              The Keeper of Memories
            </h1>
          </div>
          {IS_DEMO_CONTENT && api.isOrganizer && (
            <span className="text-[10px] px-2 py-1 rounded bg-yellow-200 border border-yellow-600" style={{ fontFamily: TYPE }}>
              DEMO memories — edit src/missions/liya/content.ts
            </span>
          )}
        </header>

        <div className="rounded-lg px-3 py-2 flex flex-col gap-1.5 shadow" style={{ background: "#fffaf0", borderLeft: `4px solid ${TERRACOTTA}` }} data-testid="objective">
          <ol className="flex items-center gap-1 text-[10px] sm:text-xs" style={{ fontFamily: TYPE }} aria-label="Stages">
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
            <p className="text-sm sm:text-base flex-1 min-w-0" style={{ fontFamily: SERIF }}>
              {objective.text}
            </p>
            {objective.tab !== tab && (
              <button
                type="button"
                onClick={() => setTab(objective.tab)}
                className="shrink-0 px-3 py-2 min-h-[40px] rounded-lg font-bold text-white text-sm"
                style={{ background: TEAL }}
                data-testid="objective-go"
              >
                Go →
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
              className="rounded-t-lg px-1.5 sm:px-3 py-2 text-xs sm:text-sm font-bold border-b-4 disabled:opacity-40 transition-colors"
              style={{
                fontFamily: SERIF,
                background: tab === t.id ? PAPER : "rgba(255,255,255,.35)",
                borderColor: tab === t.id ? TERRACOTTA : "transparent",
              }}
            >
              <span className="block truncate">{t.label}</span>
              <span className="block text-[10px] opacity-70" style={{ fontFamily: TYPE }}>
                {t.locked ? "🔒 locked" : t.badge}
              </span>
            </button>
          ))}
        </nav>

        {tab === "home" && (
          <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-3 min-w-0">
              <div className="rounded-xl p-1.5 sm:p-2 shadow-lg" style={{ background: "#fffaf0" }}>
                <Apartment
                  searched={searched}
                  openedEnvelopes={answeredEnv}
                  targetRoom={targetRoom}
                  fromPoint={lastFound}
                  dogAt={dogAt}
                  finalUnlocked={timelineDone && over}
                  onSearch={onSearch}
                  onDog={onDog}
                  isTest={api.isTest}
                />
              </div>
              {note && (
                <div
                  className="rounded-lg px-3 py-2 text-sm shadow"
                  style={{ background: "#fffaf0", fontFamily: SERIF, borderLeft: `4px solid ${TEAL}` }}
                  data-testid="search-note"
                >
                  {note}
                </div>
              )}
              {timelineDone && over && (
                <button
                  type="button"
                  onClick={() => onSearch(FINAL_SPOT)}
                  className="self-start px-4 py-2 rounded-lg font-bold text-white animate-pulse"
                  style={{ background: TERRACOTTA }}
                  data-testid="open-suitcase"
                >
                  🧳 Open the old suitcase
                </button>
              )}
            </div>
            <aside className="flex flex-col items-center gap-3 min-w-0">
              <ScoreBoard experts={experts} viewers={viewers} />
              <RoundTable
                records={records}
                available={available}
                found={found}
                angle={topAngle}
                disabled={over || (!!current && !curDone)}
                isTest={api.isTest}
                onSpinEnd={onSpinEnd}
              />
              <p className="text-sm text-center" style={{ fontFamily: SERIF }} data-testid="table-status" data-over={over ? "1" : "0"}>
                {tableStatus}
              </p>
              {over && experts >= WIN_SCORE && (
                <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} className="text-6xl" data-testid="crystal-owl">
                  🦉
                </motion.div>
              )}
              {over && !allPinned && (
                <button
                  type="button"
                  onClick={() => setTab("atlas")}
                  className="px-4 py-2 rounded-lg font-bold text-white"
                  style={{ background: TEAL }}
                  data-testid="goto-atlas"
                >
                  Postcards won → open the atlas 🗺️
                </button>
              )}
            </aside>
          </section>
        )}

        {tab === "atlas" && (
          <section className="grid gap-4 lg:grid-cols-[360px_1fr]">
            <div className="flex flex-col gap-3 min-w-0">
              <div className="flex gap-2 flex-wrap">
                {cards.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveCard(m.id)}
                    data-testid={`atlas-card-${m.id}`}
                    className="rounded-md p-1 border-2"
                    style={{ borderColor: active?.id === m.id ? TERRACOTTA : "transparent", background: "rgba(255,255,255,.5)" }}
                    aria-label={`Select postcard ${m.title}`}
                  >
                    <div className="relative">
                      <PostStamp m={m} size={40} />
                      {pinnedOk(m.id) && <span className="absolute -top-1 -right-1 text-sm">✅</span>}
                    </div>
                  </button>
                ))}
              </div>
              {active && (
                <>
                  <Postcard key={active.id} m={active} revealed={pinnedOk(active.id)} startBack />
                  <p className="text-sm" style={{ fontFamily: SERIF }} data-testid="atlas-instruction">
                    {pinnedOk(active.id) ? (
                      <>
                        ✓ <b>{active.city}</b> is pinned and stamped. {unpinned ? "Pick the next postcard." : ""}
                      </>
                    ) : (
                      <>
                        Read the postmark and the landmark clue (tap the card to flip it), then <b>tap that spot on the map</b>.
                      </>
                    )}
                  </p>
                </>
              )}
              {cards.length < 4 && (
                <p className="text-xs italic opacity-70" style={{ fontFamily: SERIF }}>
                  {4 - cards.length} postcard(s) still sealed — win their envelopes at the round table.
                </p>
              )}
              {allPinned && (
                <button
                  type="button"
                  onClick={() => setTab("timeline")}
                  className="self-start px-4 py-2 rounded-lg font-bold text-white"
                  style={{ background: TEAL }}
                  data-testid="goto-timeline"
                >
                  Passport full → rebuild the photo timeline 📷
                </button>
              )}
            </div>
            <div className="min-w-0 flex flex-col gap-2">
              <AtlasMap memories={MEMORIES} pins={pins} isCorrect={pinnedOk} activeId={active?.id ?? null} onPin={onPin} />
              <Passport memories={MEMORIES} stamped={pinnedOk} />
            </div>
          </section>
        )}

        {tab === "timeline" && (
          <section className="flex flex-col gap-3">
            <p className="text-sm" style={{ fontFamily: HAND }}>
              The camera dates got wet — each ticket stub holds the missing part.
            </p>
            <PhotoTimeline memories={MEMORIES} order={order} solved={timelineDone} onMove={move} onCheck={checkTimeline} isTest={api.isTest} />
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
                className="self-center px-4 py-2 rounded-lg font-bold text-white"
                style={{ background: TEAL }}
                data-testid="goto-suitcase"
              >
                {over ? `Follow ${DOG_NAME} to the bedroom 🐾` : "Back to the round table 🦉"}
              </button>
            )}
          </section>
        )}
      </div>

      {/* question in play, minimised (black box hunt or a closed card) */}
      {sector && !curDone && !qOpen && !letterOpen && (
        <div
          className="fixed z-30 bottom-2 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] max-w-lg rounded-xl px-3 py-2 shadow-2xl flex items-center gap-2 text-white"
          style={{ background: "#1f2a44", border: "1px solid #e0b85a" }}
          data-testid="question-banner"
        >
          <div className="flex flex-col min-w-0 flex-1 text-xs" style={{ fontFamily: TYPE }}>
            <span className="truncate">
              {sector.icon} {sector.label} {remaining !== null && `· ${remaining > 0 ? fmtClock(remaining) : "🔔"}`}
            </span>
            {sector.kind === "box" && (
              <span className="truncate opacity-80" data-testid="carrying">
                in hand: {carrying ? spotById(carrying)?.item : "nothing yet — tap furniture"}
              </span>
            )}
          </div>
          {sector.kind === "box" && carrying && (
            <button
              type="button"
              onClick={putInBox}
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{ background: "#0b0b0b", border: "1px solid #e0b85a" }}
              data-testid="box-submit"
            >
              ⬛ Put it in the box
            </button>
          )}
          <button
            type="button"
            onClick={() => setQOpen(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold"
            style={{ background: TERRACOTTA }}
            data-testid="question-reopen"
          >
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
              className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl p-3 sm:p-5 shadow-2xl flex flex-col gap-3"
              style={{ ...paperBg, color: INK }}
              data-testid="question-modal"
              data-sector={resultSector?.id ?? sector?.id}
            >
              {resultSector ? (
                <>
                  <ResultBanner
                    experts={!records[resultSector.id]?.viewers}
                    answer={resultQuestion?.answer ?? (resultSector.kind === "box" ? BLACK_BOX.answer : BLITZ.map((b) => b.answer).join(" · "))}
                    comment={resultQuestion?.comment ?? (resultSector.kind === "box" ? BLACK_BOX.comment : "Three for three. The tutor approves.")}
                  />
                  {resultQuestion && MEMORIES[resultQuestion.memoryIndex] && (
                    <div className="flex items-center gap-3 rounded-lg p-2" style={{ background: "rgba(255,255,255,.55)" }}>
                      <PostStamp m={MEMORIES[resultQuestion.memoryIndex]} size={44} />
                      <p className="text-sm font-bold" style={{ fontFamily: SERIF }}>
                        ✉️ The envelope opens — a postcard with no city, only a postmark. It waits for you in the 🗺️ Atlas.
                      </p>
                    </div>
                  )}
                  {gameOver(records) && (
                    <div className="rounded-lg px-3 py-2 text-center text-white" style={{ background: "#1f2a44", fontFamily: SERIF }} data-testid="game-over-line">
                      {experts >= WIN_SCORE ? "🦉✨ 6 : 0 — Хрустальная сова! The crystal owl is yours." : `Игра окончена! Знатоки ${experts} : ${viewers} Телезрители.`}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setResultFor(null);
                      setCurrent(null);
                      if (gameOver(records) && !allPinned) setTab("atlas");
                    }}
                    className="self-end px-5 py-2 rounded-lg font-bold text-white"
                    style={{ background: TEAL }}
                    data-testid="question-done"
                  >
                    {gameOver(records) ? (allPinned ? "Game over → back to the flat" : "Game over → pin the postcards 🗺️") : "Back to the table →"}
                  </button>
                </>
              ) : sector && intro ? (
                <AttentionCard sector={sector} />
              ) : sector ? (
                <>
                  <QuestionHeader
                    sector={sector}
                    sub={sector.kind === "blitz" ? `${blitzStep + 1}/${BLITZ.length}` : undefined}
                    remaining={remaining}
                    seconds={seconds}
                    onClose={() => setQOpen(false)}
                  />
                  {sector.kind === "envelope" && question && (
                    <>
                      <QuestionText text={question.text} />
                      {curRec?.viewers && <ViewersBadge />}
                      {wrongs > 0 && (
                        <p className="text-xs italic" style={{ fontFamily: SERIF }} data-testid="nudge">
                          🦉 {question.nudge}
                        </p>
                      )}
                      <AnswerBox value={input} onChange={setInput} onSubmit={answerMain} />
                    </>
                  )}
                  {sector.kind === "blitz" && (
                    <>
                      <div className="flex gap-1">
                        {BLITZ.map((_, i) => (
                          <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < blitzDraft.length ? TEAL : i === blitzStep ? "#e0b85a" : INK + "22" }} />
                        ))}
                      </div>
                      <QuestionText text={BLITZ[blitzStep].text} />
                      {curRec?.viewers && <ViewersBadge />}
                      <AnswerBox value={input} onChange={setInput} onSubmit={answerBlitz} placeholder="One word, quickly!" />
                    </>
                  )}
                  {sector.kind === "box" && (
                    <>
                      <div className="flex justify-center text-6xl py-1" aria-hidden>
                        ⬛
                      </div>
                      <QuestionText text={BLACK_BOX.text} />
                      {curRec?.viewers && <ViewersBadge />}
                      {wrongs > 0 && (
                        <p className="text-xs italic" style={{ fontFamily: SERIF }} data-testid="nudge">
                          🦉 {BLACK_BOX.nudge}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setQOpen(false);
                            setTab("home");
                          }}
                          className="px-4 py-2 rounded-lg font-bold text-white"
                          style={{ background: TEAL, fontFamily: SERIF }}
                          data-testid="box-search"
                        >
                          🔍 Search the flat
                        </button>
                        {carrying && (
                          <button
                            type="button"
                            onClick={putInBox}
                            className="px-4 py-2 rounded-lg font-bold text-white"
                            style={{ background: "#0b0b0b", fontFamily: SERIF }}
                            data-testid="box-submit-modal"
                          >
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

      {/* final letter */}
      <AnimatePresence>
        {letterOpen && timelineDone && over && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-2 sm:p-4"
            initial={api.isTest ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={api.isTest ? false : { y: 40, rotate: -2, opacity: 0 }}
              animate={{ y: 0, rotate: -0.5, opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-md p-5 sm:p-8 shadow-2xl"
              style={{
                background: "#fffaf0",
                backgroundImage: "repeating-linear-gradient(0deg, transparent 0 27px, rgba(42,127,127,.15) 27px 28px)",
                color: INK,
              }}
              data-testid="final-letter"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="text-[10px] tracking-[.3em]" style={{ fontFamily: TYPE }}>
                  FOUND IN THE OLD SUITCASE · {experts} : {viewers}
                </div>
                <div className="flex -space-x-3">
                  {MEMORIES.map((m) => (
                    <PostStamp key={m.id} m={m} size={30} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 text-base sm:text-lg leading-relaxed" style={{ fontFamily: HAND }}>
                <p className="font-bold">{FINAL_LETTER.greeting}</p>
                {FINAL_LETTER.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <p className="mt-2">{FINAL_LETTER.signoff}</p>
                <p className="text-2xl font-bold" style={{ color: TERRACOTTA }}>
                  {FINAL_LETTER.signature}
                </p>
                <p className="text-sm opacity-75">{FINAL_LETTER.postscript}</p>
              </div>
              <div className="mt-5 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                <button type="button" className="text-sm underline" onClick={() => setLetterOpen(false)} data-testid="letter-close">
                  Fold the letter
                </button>
                <button
                  type="button"
                  onClick={seal}
                  className="px-5 py-2.5 rounded-lg font-bold text-white shadow"
                  style={{ background: TERRACOTTA, fontFamily: SERIF }}
                  data-testid="seal-archive"
                >
                  💌 Seal the memory archive
                </button>
              </div>
              {submitError && (
                <p className="mt-2 text-sm font-bold" style={{ color: TERRACOTTA }} data-testid="submit-error">
                  {submitError}
                </p>
              )}
            </motion.div>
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
            className="fixed z-50 top-14 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-md rounded-lg px-4 py-2 text-sm shadow-xl text-center pointer-events-none"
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
