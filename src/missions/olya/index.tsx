"use client";
import { useEffect, useRef, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { COMPANIES, COMPANY, MANDATE, TOKEN, tokenLabel, type CompanyId, type RawKind } from "./data";
import { computeCalc, judgeObjection, passesMandate, recordTarget, type AllSlots, type Objection, type TermSheet as Term } from "./rules";
import type { OlyaEvidence } from "./validate";
import { DndProvider } from "./ui/dnd";
import { CompanyRoom } from "./ui/CompanyRoom";
import { TermSheet } from "./ui/TermSheet";
import { Reaction, type ReactionState } from "./ui/Reaction";
import { Tutorial, type TutorialStep } from "@/components/game/Tutorial";
import { useShellHeader } from "./useShellHeader";

const TUTORIAL: TutorialStep[] = [
  {
    icon: "🎯",
    title: "Your objective",
    body: "You sit on the Investment Committee with €100k. Three startups pitch; two of their pitch slides contain a lie. Catch both lies, then invest in the one honest startup.",
  },
  {
    icon: "🧰",
    title: "Your tools",
    body: (
      <>
        One tab per startup. Gold dashed numbers = <b>SLIDE claims</b> (marketing). White cards = <b>RAW DATA</b> (the truth). The{" "}
        <b>calculator</b> turns raw numbers into ARR and runway.
      </>
    ),
  },
  {
    icon: "▶",
    title: "How to play",
    body: (
      <>
        Tap a white raw number → it jumps into the calculator. To call out a lie: tap the gold slide claim, then tap the raw number (or your result)
        that proves it wrong → <b>OBJECTION!</b> Dragging works too.
      </>
    ),
  },
  {
    icon: "🏆",
    title: "How you win",
    body: "Both lies BUSTED and the honest startup's calculator filled in (both rows ✓). Then ✍ Term sheet: pick it, write a €100k cheque at a valuation the founders still sign that gets the fund ≥ 10%, sign, stamp.",
  },
  {
    icon: "💡",
    title: "Tip",
    body: "ARR = customers × price × 12. Runway = cash ÷ monthly burn. Objecting to a true claim only costs 🎩 credibility (and pride).",
  },
];

type Tab = CompanyId | "terms";

const SLOT_WANTS: Record<RawKind, string> = { customers: "the customer count", price: "the monthly price", cash: "cash in the bank", burn: "the monthly burn" };

const DEFAULT_TERM: Term = { company: "", cheque: 50_000, preMoney: 1_500_000, signature: "" };

type Kind = "slot" | "res" | "raw" | "claim" | null;
const kindOf = (id: string): Kind => (id.startsWith("slot:") ? "slot" : id.startsWith("res:") ? "res" : (TOKEN[id]?.type ?? null));
const companyOf = (id: string): CompanyId | undefined =>
  id.startsWith("slot:") || id.startsWith("res:") ? (id.split(":")[1] as CompanyId) : TOKEN[id]?.company;

export default function Mission() {
  const api = useMission();
  const [slots, setSlots] = useMissionState<AllSlots>("slots", {});
  const [objections, setObjections] = useMissionState<Objection[]>("objections", []);
  const [term, setTerm] = useMissionState<Term>("term2", DEFAULT_TERM);
  const [tab, setTab] = useMissionState<Tab>("tab", "pawbnb");
  const [cred, setCred] = useMissionState<number>("cred", 100);
  const [flags, setFlags] = useMissionState<{ paw?: boolean; terms?: boolean }>("flags2", {});
  const [attempts, setAttempts] = useMissionState<number>("attempts", 0);
  const [held, setHeld] = useState<string | null>(null);
  const [reaction, setReaction] = useState<ReactionState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const n = useRef(0);
  const headerH = useShellHeader();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => setReaction(null), api.isTest ? 400 : 2600);
    return () => clearTimeout(t);
  }, [reaction, api.isTest]);

  const ding = (amount: number) => setCred((c) => Math.max(0, c - amount));

  const fill = (slotId: string, tokenId: string) => {
    const [, c, k] = slotId.split(":") as [string, CompanyId, RawKind];
    const kind = kindOf(tokenId);
    if (kind === "claim") {
      ding(5);
      setToast("🙅 Deck numbers aren't verification (mandate §1). Biscuit is offended.");
      return;
    }
    if (kind === "res") return setToast("That's already a result — feed the calculator RAW numbers.");
    if (kind !== "raw") return;
    if (companyOf(tokenId) !== c) return setToast("Wrong company's number.");
    const tk = TOKEN[tokenId];
    if (tk.type === "raw" && tk.kind !== k) return setToast(`That's ${tk.kind === "customers" ? "a customer count" : tk.kind}, this slot wants ${SLOT_WANTS[k]}.`);
    setSlots((prev) => ({ ...prev, [c]: { ...(prev[c] ?? {}), [k]: tokenId } }));
    setToast(`${tokenLabel(TOKEN[tokenId])} → ${k}`);
  };

  const object = (claim: string, target: string) => {
    const v = judgeObjection(claim, target, slots);
    const c = TOKEN[claim].company;
    n.current += 1;
    if (v.sustained) {
      // filed against the RAW number behind a result chip, so clearing the calculator later can't void it
      const rec = recordTarget(claim, target);
      setObjections((prev) => (prev.some((o) => o.claim === claim) ? prev : [...prev, { claim, target: rec }]));
      setReaction({ kind: "objection", who: `${COMPANY[c].emoji} ${COMPANY[c].founder}`, line: v.line, n: n.current });
      if (c === "pawbnb" && !flags.paw) {
        setFlags((f) => ({ ...f, paw: true }));
        setTimeout(() => api.interrupt(1), 3000);
      }
    } else {
      ding(10);
      setReaction({ kind: "overruled", who: "⚖ The Investment Committee", line: v.line, n: n.current });
    }
  };

  const combine = (a: string, b: string) => {
    const ka = kindOf(a);
    const kb = kindOf(b);
    if (ka === "slot" && kb === "slot") return setHeld(b);
    if (ka === "slot") return fill(a, b);
    if (kb === "slot") return fill(b, a);
    if (ka === "claim" && kb === "claim") return setToast("Comparing a slide with a slide is how the hamster NFT happened.");
    if (ka === "claim") return object(a, b);
    if (kb === "claim") return object(b, a);
    setToast("Those two agree. Drag a SLIDE claim onto the raw number that busts it — or a raw number into the calculator.");
  };

  const accepts = (src: string, target: string) => {
    const ks = kindOf(src);
    const kt = kindOf(target);
    if (companyOf(src) !== companyOf(target)) return false;
    if (ks === "raw") return kt === "claim" || (kt === "slot" && target.split(":")[2] === (TOKEN[src] as { kind?: string }).kind);
    if (ks === "slot") return kt === "raw" && src.split(":")[2] === (TOKEN[target] as { kind?: string }).kind;
    if (ks === "claim") return kt === "raw" || kt === "res";
    if (ks === "res") return kt === "claim";
    return false;
  };

  /** with nothing held, tapping a raw number sends it straight into its calculator slot */
  const tapIdle = (id: string) => {
    const t = TOKEN[id];
    if (!t || t.type !== "raw") return false;
    if (slots[t.company]?.[t.kind] === id) return false; // already there → pick it up (e.g. to object with it)
    fill(`slot:${t.company}:${t.kind}`, id);
    return true;
  };

  // Older saves filed objections against result chips; move them onto the raw number (see recordTarget).
  useEffect(() => {
    if (objections.some((o) => o.target.startsWith("res:"))) setObjections((prev) => prev.map((o) => ({ ...o, target: recordTarget(o.claim, o.target) })));
  }, [objections, setObjections]);

  const pick = (c: CompanyId) => {
    setTerm({ ...term, company: c });
    if (!flags.terms) {
      setFlags((f) => ({ ...f, terms: true }));
      api.interrupt(0);
    }
  };

  const submit = () => {
    const ev: OlyaEvidence = { slots, objections, term };
    const r = api.submit(ev);
    setAttempts(attempts + 1);
    setResult(r.ok ? null : r.reason);
    if (!r.ok) ding(5);
  };

  const caught = new Set(objections.map((o) => o.claim)).size;

  const status = (c: CompanyId) => {
    const p = passesMandate(computeCalc(c, slots[c]));
    if (p.arr == null || p.runway == null) return null;
    return p.ok;
  };

  const failing = (c: CompanyId) => {
    const p = passesMandate(computeCalc(c, slots[c]));
    return p.arr === false || p.runway === false;
  };

  return (
    <DndProvider held={held} setHeld={setHeld} onCombine={combine} accepts={accepts} onTapIdle={tapIdle}>
      <div className="min-h-[calc(100dvh-48px)] lg:h-[calc(100dvh-48px)] flex flex-col bg-[#0a1628] text-[#eef2f8]">
        {/* Fund ribbon */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 border-b border-[#d4af37]/30 bg-gradient-to-r from-[#0a1628] via-[#13284d] to-[#0a1628]">
          <div className="w-8 h-8 rounded-sm border border-[#d4af37] grid place-items-center font-serif font-black text-[#d4af37]">P</div>
          <div className="min-w-0">
            <div className="font-serif font-bold text-[#f3dc8a] leading-tight">Persistence Partners · €100k fund</div>
            <div className="font-mono text-[10px] text-white/50 tracking-wider">MANDATE: one startup · real numbers only</div>
          </div>
          <div className="ml-auto flex flex-wrap gap-1.5 font-mono text-[10px] sm:text-[11px]">
            <Pill>ARR ≥ €{MANDATE.minArr / 1000}k</Pill>
            <Pill>runway ≥ {MANDATE.minRunway} mo</Pill>
            <Pill>€100k → ≥ 10%</Pill>
            <span className="rounded-full border border-white/15 px-2 py-0.5 text-white/70" title="IC credibility" data-testid="credibility">
              🎩 <span className="hidden sm:inline">cred </span>{cred}%
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#d4af37]/20 bg-[#081224]">
          {[...COMPANIES.map((c) => ({ id: c.id as Tab, icon: c.emoji, name: c.name })), { id: "terms" as Tab, icon: "✍", name: "Term sheet" }].map((t) => {
            const s = t.id === "terms" ? undefined : status(t.id as CompanyId);
            const objected = t.id !== "terms" && objections.some((o) => TOKEN[o.claim]?.company === t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setHeld(null);
                }}
                data-testid={`tab-${t.id}`}
                className={`flex-1 min-h-[44px] px-1 sm:px-3 py-2 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 ${
                  tab === t.id ? "border-[#d4af37] text-[#f3dc8a] bg-white/5" : "border-transparent text-white/60 hover:text-white"
                }`}
              >
                <span className="text-base sm:text-sm">{t.icon}</span> <span className="hidden sm:inline">{t.name}</span>
                {s === true && <span className="ml-1 text-emerald-300">✓</span>}
                {s === false && <span className="ml-1 text-red-300">✗</span>}
                {objected && <span className="ml-0.5">⚡</span>}
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 lg:overflow-y-auto relative">
          <div className="px-3 sm:px-4 pt-3 max-w-6xl mx-auto" data-testid="objective">
            <div className="flex items-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 px-3 py-2">
              <div className="flex-1 min-w-0 text-[12px] sm:text-sm leading-snug">
                {tab === "terms" ? (
                  caught < 2 ? (
                    <>
                      <b className="text-[#f3dc8a]">Not yet.</b> {2 - caught} lying slide{caught === 1 ? "" : "s"} still uncaught — go back and yell OBJECTION first.
                    </>
                  ) : (
                    <>
                      <b className="text-[#f3dc8a]">Step 2/2 · Close the deal.</b> Pick the honest startup, slide the valuation until the founders sign <i>and</i> the pie hits 10%, sign.
                    </>
                  )
                ) : (
caught === 2 ? (
                  <>
                    <b className="text-emerald-300">Both lies caught.</b> Make sure the honest startup&apos;s calculator is filled, then open <b>✍ Term sheet</b>.
                  </>
                ) : objections.some((o) => TOKEN[o.claim]?.company === tab) ? (
                  <>
                    <b className="text-emerald-300">Busted ⚡</b> This startup lied. {2 - caught} more lie{caught === 1 ? "" : "s"} hiding in the other tabs.
                  </>
                ) : failing(tab) ? (
                  <>
                    <b className="text-[#f3dc8a]">Your maths says ✗.</b> Does a gold slide claim say otherwise? Tap it, then tap your result → OBJECTION.
                  </>
                ) : (
                  <>
                    <b className="text-[#f3dc8a]">Step 1/2 · Catch 2 lies.</b> Two of the six gold slide claims contradict the white RAW DATA. Catch both, then
                    invest €100k in the honest startup.
                  </>
                )
                )}
              </div>
              <div className="shrink-0 text-center font-mono leading-none" data-testid="lies-caught">
                <div className={`text-lg font-black ${caught === 2 ? "text-emerald-300" : "text-[#f3dc8a]"}`}>{caught}/2</div>
                <div className="text-[9px] text-white/50">lies caught</div>
              </div>
            </div>
            {tab !== "terms" && (
              <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] sm:text-xs text-white/65 leading-snug">
                <span>
                  <b className="text-[#f3dc8a]">🧮 Check:</b> tap a white <b>RAW</b> number → it jumps into the calculator.
                </span>
                <span>
                  <b className="text-[#f3dc8a]">⚡ Object:</b> tap a gold <b>slide</b> claim, then the raw number / result that proves it wrong.
                </span>
              </div>
            )}
          </div>
          {tab === "terms" ? (
            <TermSheet slots={slots} objections={objections} term={term} setTerm={setTerm} onPick={pick} onSubmit={submit} result={result} attempts={attempts} />
          ) : (
            <CompanyRoom
              stickyTop={headerH}
              company={COMPANY[tab]}
              slots={slots[tab] ?? {}}
              objections={objections}
              onClear={(k) => setSlots((prev) => ({ ...prev, [tab]: { ...(prev[tab] ?? {}), [k]: undefined } }))}
            />
          )}
          <div className="h-16" />
        </div>

        {held && (
          <div
            className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[94vw] flex items-center gap-2 rounded-full bg-[#d4af37] text-[#0a1628] text-xs sm:text-sm font-bold pl-4 pr-1 py-1 shadow-2xl pointer-events-none"
            data-testid="held-bar"
          >
            <span className="truncate">
              ✋ {held.startsWith("slot:") ? `${held.split(":")[2]} slot` : held.startsWith("res:") ? "your result" : tokenLabel(TOKEN[held])}
              <span className="font-normal"> — now tap where it goes</span>
            </span>
            <button type="button" className="pointer-events-auto w-9 h-9 rounded-full bg-[#0a1628] text-[#f3dc8a]" onClick={() => setHeld(null)} aria-label="drop">
              ✕
            </button>
          </div>
        )}
        {toast && !held && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] rounded-2xl bg-[#f7f3e8] text-[#0a1628] font-bold text-xs sm:text-sm px-4 py-2 shadow-2xl pointer-events-none text-center">
            {toast}
          </div>
        )}
        <Reaction r={reaction} />
        <Tutorial steps={TUTORIAL} title="Investment Committee · how to play" />
      </div>
    </DndProvider>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-[#d4af37]/40 text-[#f3dc8a] px-2 py-0.5 whitespace-nowrap">{children}</span>;
}
