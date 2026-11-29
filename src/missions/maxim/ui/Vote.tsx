"use client";
import { AnimatePresence, motion } from "framer-motion";
import { councilVotes, GROUPS, outcome, type Agreement, type GroupId } from "../model";
import { CHAIR, objectionFor } from "../dialogue";
import { Meeple } from "./Meeple";

export type VoteStage = "defend" | "voting" | "done";

function failureScene(a: Agreement): { icon: string; title: string; text: string } | null {
  const o = outcome(a);
  if (a.policies.access === "ramp")
    return {
      icon: "👵",
      title: "VOID — §7",
      text: "Pani Halyna's mother (91) rolls proudly up the shiny new ramp… straight to the foot of the balcony stairs. The building inspector stamps your motion VOID.",
    };
  if (!a.policies.access)
    return { icon: "👷", title: "VOID — §7", text: "The building inspector looks for the ramp. There is no ramp. He stamps VOID and leaves via the stairs, pointedly." };
  if (o.legal.cost > o.legal.budget)
    return { icon: "🧮", title: "BANKRUPT", text: `The treasurer adds it up — €${o.legal.cost}k — and faints onto the abacus.` };
  if (!o.legal.valid) return { icon: "📎", title: "CONTRADICTION", text: "The clerk finds a deal that contradicts the agreement and laughs for a full minute." };
  if (o.accepting.length < 3) {
    const out = (Object.keys(o.verdicts) as GroupId[]).filter((g) => !o.verdicts[g].accepts).map((g) => GROUPS[g].short);
    return { icon: "🍅", title: "MOTION FAILS", text: `${out.join(" & ")} storm out throwing tomatoes. Only ${o.accepting.length}/4 groups said yes.` };
  }
  return null;
}

export function Vote({
  agreement,
  defense,
  setDefense,
  stage,
  shownVotes,
  reaction,
  result,
  onCall,
  onBack,
}: {
  agreement: Agreement;
  defense: string;
  setDefense: (s: string) => void;
  stage: VoteStage;
  shownVotes: number;
  reaction: string | null;
  result: string | null;
  onCall: () => void;
  onBack: () => void;
}) {
  const obj = objectionFor(agreement);
  const seats = councilVotes(agreement);
  const yes = seats.slice(0, shownVotes).filter((s) => s.yes).length;
  const scene = stage === "done" ? failureScene(agreement) : null;

  return (
    <div className="p-3 max-w-2xl mx-auto space-y-3">
      {/* the one "defend your proposal" beat */}
      <div className="rounded-xl bg-[#f4ecd8] text-[#2b2118] border-4 border-[#5b3a22] p-3 space-y-2">
        <div className="flex gap-2 items-start">
          <span className="text-3xl">🧓</span>
          <div className="text-sm">
            <div className="text-[13px] font-mono opacity-70">{obj.speaker} rises:</div>
            <div className="font-serif font-bold text-[16px] leading-snug">“{obj.text}”</div>
          </div>
        </div>
        {stage === "defend" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onCall();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              data-testid="defense-input"
              value={defense}
              maxLength={200}
              onChange={(e) => setDefense(e.target.value)}
              placeholder={`One line, Councillor ${CHAIR}…`}
              className="flex-1 min-w-0 min-h-[44px] rounded-lg border-2 border-[#5b3a22]/40 bg-white px-3 py-2 text-base outline-none focus:border-[#5b3a22]"
            />
            <button data-testid="call-vote" type="submit" className="min-h-[48px] rounded-lg bg-[#e63946] text-white font-black px-4 py-2 shadow-[0_3px_0_#7a1c24]">
              🗳 Answer & call the vote
            </button>
          </form>
        ) : (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-sm">
            {defense.trim() && <div className="italic mb-1">{CHAIR}: “{defense.trim()}”</div>}
            <div className="font-bold">{reaction}</div>
          </motion.div>
        )}
      </div>

      {stage !== "defend" && (
        <div className="rounded-xl bg-[#2b2118] border-4 border-[#5b3a22] p-3">
          <div className="text-center font-serif font-black text-[#f3dc8a]">THE COUNCIL OF NINE VOTES</div>
          <div className="grid grid-cols-9 gap-1 mt-3" data-testid="council-seats">
            {seats.map((s, i) => {
              const shown = i < shownVotes;
              return (
                <div key={s.seat} className="flex flex-col items-center">
                  {s.group === "chair" ? (
                    <span className="text-2xl">🏛️</span>
                  ) : (
                    <Meeple group={s.group} size={30} face={shown ? (s.yes ? "👍" : "👎") : "…"} />
                  )}
                  <AnimatePresence>
                    {shown && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className={`mt-1 text-[10px] font-black px-0.5 rounded ${s.yes ? "bg-[#4caf50] text-black" : "bg-[#e63946] text-white"}`}
                      >
                        {s.yes ? "AYE" : "NAY"}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <div className="text-center font-mono text-lg font-bold text-[#f4ecd8] mt-2" data-testid="vote-tally">
            {yes} AYE · {shownVotes - yes} NAY
          </div>
        </div>
      )}

      <AnimatePresence>
        {stage === "done" && (scene || result) && (
          <motion.div
            initial={{ scale: 1.6, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: -2 }}
            className="relative rounded-xl bg-[#fffaf0] text-[#2b2118] border-4 border-[#c0392b] p-4 text-center"
            data-testid="vote-result"
          >
            {scene && (
              <>
                <div className="text-5xl">{scene.icon}</div>
                <div className="font-black text-2xl sm:text-3xl whitespace-nowrap text-[#c0392b] tracking-widest border-4 border-[#c0392b] inline-block px-3 my-2 rotate-[-4deg]">{scene.title}</div>
                <p className="text-sm">{scene.text}</p>
              </>
            )}
            {result && <p className="text-[13px] mt-2 opacity-80">{result}</p>}
            <button type="button" data-testid="back-to-table" onClick={onBack} className="mt-3 rounded-lg bg-[#d9a441] text-[#2b2118] font-bold px-4 py-2">
              ↩ Back to the table
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
