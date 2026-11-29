"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { DEAL_OF, DEALS, EMPTY_AGREEMENT, evaluateAll, legalCheck, POLICY_IDS, totalCost, type Agreement, type DealId, type GroupId, type PolicyId } from "./model";
import { ask, objectionFor, reactTo, type Reveal } from "./dialogue";
import type { MaximEvidence } from "./validate";
import { DndProvider, type Payload } from "./ui/dnd";
import { Scoreboard } from "./ui/Meeple";
import { Talk, type ChatLine } from "./ui/Talk";
import { Table } from "./ui/Table";
import { Vote, type VoteStage } from "./ui/Vote";
import { Tutorial, type TutorialStep } from "@/components/game/Tutorial";

const TUTORIAL: TutorialStep[] = [
  {
    icon: "🎯",
    title: "Your objective",
    body: "Pass ONE motion that saves Kino Zirka: ♿ ramp + lift, budget ≤ €100k, and at least 3 of the 4 groups voting YES (meters past the white tick).",
  },
  {
    icon: "🗣",
    title: "1 · Talk",
    body: (
      <>
        Each group shouts a <i>position</i>. Type a <b>why</b> question (“Why no late films?”) to hear their real need — that wins a free{" "}
        <b>deal token</b>.
      </>
    ),
  },
  {
    icon: "🎲",
    title: "2 · Deal → 3 · Vote",
    body: "Tap options on the cards (cost €), drop free deal tokens into the agreement, then 🔨 put it to the vote. Leave budget slack — councils love surprises.",
  },
];

type Tab = "talk" | "table" | "vote";
const TABS: { id: Tab; label: string }[] = [
  { id: "talk", label: "1 · 🗣 Talk" },
  { id: "table", label: "2 · 🎲 Deal" },
  { id: "vote", label: "3 · 🗳 Vote" },
];

/** Optional AI voice: 10 s client timeout, silent fallback to the deterministic dialogue. */
async function aiTalk(group: GroupId, question: string, history: ChatLine[]): Promise<{ reply: string; uncovered: boolean } | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10_000);
  try {
    const res = await fetch("/api/maxim/talk", {
      method: "POST",
      signal: ctl.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        group,
        question,
        history: history.slice(-8).map((l) => ({ role: l.from === "me" ? "user" : "assistant", content: l.text })),
      }),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { reply?: unknown; uncovered?: unknown };
    return typeof j.reply === "string" && j.reply ? { reply: j.reply, uncovered: j.uncovered === true } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export default function Mission() {
  const api = useMission();
  const [tab, setTab] = useMissionState<Tab>("tab", "talk");
  const [talkGroup, setTalkGroup] = useMissionState<GroupId>("talkGroup", "residents");
  const [chats, setChats] = useMissionState<Partial<Record<GroupId, ChatLine[]>>>("chats", {});
  const [reveals, setReveals] = useMissionState<Reveal[]>("reveals", []);
  /** probing question that earned a clue, per group (two-step reveals) */
  const [primers, setPrimers] = useMissionState<Partial<Record<GroupId, string>>>("primers", {});
  const [agreement, setAgreement] = useMissionState<Agreement>("agreement2", EMPTY_AGREEMENT);
  const [newsAck, setNewsAck] = useMissionState<boolean>("newsAck", false);
  const [defense, setDefense] = useMissionState<string>("defense", "");

  const [aiOn, setAiOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [stage, setStage] = useState<VoteStage>("defend");
  const [shownVotes, setShownVotes] = useState(0);
  const [reaction, setReaction] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const revealed = reveals.map((r) => r.group);

  // the shell header is sticky too: park the scoreboard right below it so it never hides underneath
  const [shellH, setShellH] = useState(0);
  useEffect(() => {
    const h = document.querySelector("header");
    if (!h) return;
    const upd = () => setShellH(h.getBoundingClientRect().height);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(h);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (api.isTest) return;
    let live = true;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    fetch("/api/maxim/talk", { signal: ctl.signal })
      .then((r) => r.json())
      .then((j: { enabled?: boolean }) => live && setAiOn(!!j.enabled))
      .catch(() => {})
      .finally(() => clearTimeout(t));
    return () => {
      live = false;
      ctl.abort();
    };
  }, [api.isTest]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  /* ── talk ── */
  const onAsk = async (g: GroupId, text: string) => {
    const already = revealed.includes(g);
    const history = chats[g] ?? [];
    if (g === "residents" && history.length === 0) setTimeout(() => api.interrupt(1), 800);
    setChats((prev) => ({ ...prev, [g]: [...(prev[g] ?? []), { from: "me", text }] }));
    const primer = primers[g];
    const det = ask(g, text, already, !!primer);
    if (det.primes && !primer) setPrimers((prev) => ({ ...prev, [g]: text }));
    let reply = det.text;
    let via: Reveal["via"] | null = det.reveals ? "words" : null;
    if (aiOn && !api.isTest) {
      setBusy(true);
      const ai = await aiTalk(g, text, history);
      setBusy(false);
      if (ai) {
        if (!already && !det.reveals && ai.uncovered) via = "ai";
        // keep the reply consistent with the reveal: if keywords unlocked it but the AI didn't, use the scripted line
        reply = det.reveals && !ai.uncovered && !already ? det.text : ai.reply;
      }
    }
    setChats((prev) => ({ ...prev, [g]: [...(prev[g] ?? []), { from: "them", text: reply }] }));
    if (via && !already) {
      setReveals((prev) => (prev.some((r) => r.group === g) ? prev : [...prev, { group: g, question: text, via: via!, ...(primer ? { primer } : {}) }]));
      setToast(`✦ Deal unlocked: ${DEALS[DEAL_OF[g]].icon} ${DEALS[DEAL_OF[g]].name}`);
    }
  };

  /* ── table ── */
  const setPolicy = (p: PolicyId, k: string | null) => {
    setProblems([]);
    const policies = { ...agreement.policies };
    if (k) policies[p] = k;
    else delete policies[p];
    setAgreement({ ...agreement, policies });
  };
  const addDeal = (d: DealId) => {
    setProblems([]);
    setAgreement((prev) => (prev.deals.includes(d) ? prev : { ...prev, deals: [...prev.deals, d] }));
  };
  const removeDeal = (d: DealId) => setAgreement((prev) => ({ ...prev, deals: prev.deals.filter((x) => x !== d) }));
  const onDrop = (p: Payload, target: string) => {
    if (p.kind === "deal" && target === "agreement") addDeal(p.id);
  };

  const ackNews = () => {
    setNewsAck(true);
    setNewsOpen(false);
    setTab("table");
    const legal = legalCheck(agreement, true);
    const v = evaluateAll(agreement);
    const yes = Object.values(v).filter((x) => x.accepts).length;
    setProblems([
      `⛈️ After the storm: €${legal.cost}k of €100k, ${yes}/4 groups say YES. Re-check your package, then put it to the vote again.`,
      ...legal.problems,
    ]);
    setToast("🏚️ Roof prices updated!");
    setTimeout(() => api.interrupt(0), 600);
  };

  const goVote = () => {
    if (POLICY_IDS.every((p) => !agreement.policies[p])) {
      setProblems(["An empty agreement? The council is not amused. Fund something first."]);
      setTab("table");
      return;
    }
    // the plot twist: the first time the motion is tabled, breaking news hits the roof
    if (!newsAck) {
      setNewsOpen(true);
      return;
    }
    setStage("defend");
    setResult(null);
    setReaction(null);
    setTab("vote");
  };

  /* ── vote ── */
  const evidenceRef = useRef<MaximEvidence | null>(null);
  evidenceRef.current = { agreement, newsAcknowledged: newsAck, reveals, defense } as MaximEvidence;

  const doSubmit = useCallback(() => {
    const r = api.submit(evidenceRef.current);
    if (!r.ok) {
      setResult(r.reason);
      setStage("done");
    }
  }, [api]);

  useEffect(() => {
    if (stage !== "voting") return;
    if (api.isTest) {
      setShownVotes(9);
      doSubmit();
      return;
    }
    if (shownVotes < 9) {
      const t = setTimeout(() => setShownVotes((n) => n + 1), 320);
      return () => clearTimeout(t);
    }
    const t = setTimeout(doSubmit, 900);
    return () => clearTimeout(t);
  }, [stage, shownVotes, api.isTest, doSubmit]);

  const callVote = () => {
    setReaction(reactTo(defense, objectionFor(agreement).kind));
    setResult(null);
    setShownVotes(0);
    setStage("voting");
  };
  const backToTable = () => {
    setStage("defend");
    setResult(null);
    setProblems(legalCheck(agreement, true).problems);
    setTab("table");
  };

  const verdicts = evaluateAll(agreement);
  const cost = totalCost(agreement, newsAck);
  const voteLocked = stage === "voting";

  return (
    <DndProvider onDrop={onDrop}>
      <div className="min-h-[calc(100dvh-48px)] flex flex-col text-[#f4ecd8]" style={{ background: "radial-gradient(ellipse at top, #2a6247, #1a3f2e 60%, #12291f)" }}>
        <div className="flex items-center gap-2 px-3 py-1.5 border-b-4 border-[#5b3a22] bg-[#2b2118]">
          <div className="w-8 h-8 shrink-0 rounded-full bg-[#d9a441] text-[#2b2118] grid place-items-center font-serif font-black border-2 border-[#8a6418] text-sm">IX</div>
          <div className="min-w-0">
            <div className="font-serif font-black text-[#f3dc8a] leading-tight truncate">The Council of Nine</div>
            <div className="text-[10px] text-white/60 truncate">Save Kino Zirka: ♿ every floor · 💰 ≤ €100k · 👍 3 of 4 groups</div>
          </div>
          {aiOn && <span className="ml-auto text-[11px] font-mono text-[#7CFC8A]/80 shrink-0">✦ live voices</span>}
          {/* "How to play" lives in the title bar — floating at the bottom it covered the Ask button on 360 px phones */}
          <span className={aiOn ? "shrink-0" : "ml-auto shrink-0"}>
            <Tutorial steps={TUTORIAL} title="Council of Nine · how to play" buttonClassName="!static !shadow-none !min-h-10 !min-w-10 !px-2 !py-1 !m-0" />
          </span>
        </div>

        <div className="flex bg-[#1b1510] border-b-2 border-[#5b3a22]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={voteLocked}
              data-testid={`tab-${t.id}`}
              onClick={() => (t.id === "vote" ? goVote() : setTab(t.id))}
              className={`flex-1 px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap border-b-4 -mb-0.5 ${tab === t.id ? "border-[#d9a441] text-[#f3dc8a] bg-[#2b2118]" : "border-transparent text-white/60 hover:text-white"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <Scoreboard
          top={shellH}
          verdicts={verdicts}
          cost={cost}
          newsAck={newsAck}
          accessOk={agreement.policies.access === "lift"}
          onPick={(g) => {
            if (voteLocked) return;
            setTalkGroup(g);
            setTab("talk");
          }}
        />

        <div className="flex-1 pb-6">
          {tab === "talk" && (
            <Talk group={talkGroup} setGroup={setTalkGroup} chats={chats} revealed={revealed} busy={busy} onAsk={onAsk} onNext={() => setTab("table")} />
          )}
          {tab === "table" && (
            <Table
              agreement={agreement}
              newsAck={newsAck}
              revealed={revealed}
              problems={problems}
              onSet={setPolicy}
              onRemoveDeal={removeDeal}
              onVote={goVote}
              onTalk={() => setTab("talk")}
            />
          )}
          {tab === "vote" && (
            <Vote
              agreement={agreement}
              defense={defense}
              setDefense={setDefense}
              stage={stage}
              shownVotes={shownVotes}
              reaction={reaction}
              result={result}
              onCall={callVote}
              onBack={backToTable}
            />
          )}
        </div>


        <AnimatePresence>
          {newsOpen && (
            <motion.div className="fixed inset-0 z-40 bg-black/70 grid place-items-center p-4" data-testid="news-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div
                initial={{ scale: 0.3, rotate: -25 }}
                animate={{ scale: 1, rotate: -2 }}
                transition={{ type: "spring", stiffness: 180, damping: 14 }}
                className="max-w-sm w-full rounded-lg bg-[#f4ecd8] text-[#2b2118] border-4 border-[#2b2118] shadow-2xl"
              >
                <div className="bg-[#2b2118] text-[#f4ecd8] px-3 py-1 font-mono text-[10px] tracking-widest flex justify-between">
                  <span>ZHOVTOBRUGGE GAZETTE</span>
                  <span>BREAKING</span>
                </div>
                <div className="p-4 space-y-2 text-center">
                  <div className="text-5xl">⛈️🏚️🐦</div>
                  <div className="font-serif font-black text-2xl leading-tight">STORM RIPS KINO ZIRKA ROOF</div>
                  <p className="text-sm">
                    Just as you table the motion… roof quotes jump: <b>patch €15k → €22k</b>, <b>full €30k → €40k</b>.
                  </p>
                  <p className="text-sm italic">Madame Olena: “A patch now? Full repair, or I chain myself to the projector.”</p>
                  <button type="button" data-testid="news-ack" onClick={ackNews} className="w-full mt-2 rounded-lg bg-[#e63946] text-white font-black py-3">
                    Noted. Back to the table.
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[90vw] rounded-full bg-[#d9a441] text-[#2b2118] font-bold text-sm px-4 py-2 shadow-2xl pointer-events-none text-center"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DndProvider>
  );
}
