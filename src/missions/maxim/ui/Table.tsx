"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  BUDGET,
  DEAL_IDS,
  DEALS,
  dealStatus,
  evaluateAll,
  GROUPS,
  POLICIES,
  POLICY_IDS,
  policyCost,
  totalCost,
  type Agreement,
  type DealId,
  type GroupId,
  type PolicyId,
} from "../model";
import { Draggable, DropZone, useDnd } from "./dnd";

/** One-line "what to do now" for the Deal tab, in the tutorial's vocabulary. */
export function nextStep(a: Agreement, newsAck: boolean, available: number, hidden: number): { text: string; ready: boolean } {
  const funded = POLICY_IDS.filter((p) => a.policies[p]).length;
  const cost = totalCost(a, newsAck);
  const yes = Object.values(evaluateAll(a)).filter((v) => v.accepts).length;
  if (funded === 0) return { text: "🎲 Tap one option per card to fund it (costs €) — watch the meters up top move.", ready: false };
  if (a.deals.some((d) => dealStatus(a, d) !== "ok")) return { text: "⚠ A deal token in the agreement doesn't fit your options — fix the option or ✕ the token.", ready: false };
  if (a.policies.access !== "lift") return { text: "♿ is still ✗ — the law wants every public floor step-free.", ready: false };
  if (cost > BUDGET) return { text: `💰 €${cost}k is over the €${BUDGET}k budget — swap a pricey option for a cheaper one or a free deal token.`, ready: false };
  if (yes < 3) {
    if (available > 0) return { text: `👍 Only ${yes}/4 YES — ✦ drag your free deal tokens (or tap token → tap agreement) into the draft agreement.`, ready: false };
    return {
      text: hidden > 0 ? `👍 Only ${yes}/4 YES. Tweak options, or 🗣 Talk to find more free deal tokens.` : `👍 Only ${yes}/4 YES. Tweak the options until 3 meters pass the white tick.`,
      ready: false,
    };
  }
  // A valid package is ready even if some unlocked token stays unused (e.g. a 3/4 coalition that leaves one out).
  return { text: `✅ ♿ ✓ · €${cost}k ✓ · ${yes}/4 YES — put it to the vote!${available > 0 && yes < 4 ? " (Unused tokens could add more YES.)" : ""}`, ready: true };
}

export function DealToken({ id, small = false }: { id: DealId; small?: boolean }) {
  const d = DEALS[id];
  const g = GROUPS[d.owner];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-2 bg-[#fffaf0] text-[#2b2118] font-bold ${small ? "text-[13px] px-2 py-0.5" : "text-[14px] px-2.5 py-1.5 min-h-[40px]"} shadow-[0_3px_0_rgba(0,0,0,0.35)]`}
      style={{ borderColor: g.color }}
    >
      <span>{d.icon}</span>
      {d.name}
    </span>
  );
}

function PolicyCard({ id, agreement, newsAck, onSet }: { id: PolicyId; agreement: Agreement; newsAck: boolean; onSet: (p: PolicyId, k: string | null) => void }) {
  const p = POLICIES[id];
  const chosen = agreement.policies[id];
  return (
    <div
      className={`relative rounded-xl border-2 ${chosen ? "border-[#d9a441]" : "border-[#5b3a22]"} bg-[#f4ecd8] text-[#2b2118] p-2 shadow-[0_4px_0_#5b3a22]`}
      data-testid={`policy-${id}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-xl">{p.icon}</span>
        <div className="font-serif font-black leading-tight text-sm">{p.name}</div>
        {id === "access" && <span className="ml-auto text-[11px] font-mono font-black bg-[#c0392b] text-white px-1 rounded rotate-3">LAW §7</span>}
      </div>
      <p className="text-[13px] leading-snug opacity-75 my-1">{p.blurb}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {p.options.map((o) => {
          const on = chosen === o.key;
          const c = policyCost(id, o.key, newsAck);
          const changed = newsAck && o.costAfterNews !== undefined && o.costAfterNews !== o.cost;
          return (
            <motion.button
              key={o.key}
              type="button"
              whileTap={{ scale: 0.92 }}
              data-testid={`slot-${id}-${o.key}`}
              aria-pressed={on}
              onClick={() => onSet(id, on ? null : o.key)}
              className={`rounded-lg border-2 px-1 py-1.5 min-h-[56px] flex flex-col items-center justify-center ${on ? "bg-[#d9a441] border-[#8a6418] shadow-[inset_0_2px_0_rgba(0,0,0,0.2)]" : "border-dashed border-[#5b3a22]/40 bg-white/50 hover:bg-white"}`}
            >
              <span className="text-[13px] font-bold leading-tight">
                {o.icon} {o.label}
              </span>
              <span className="text-[13px] font-mono flex items-center gap-1">
                {changed && <s className="opacity-50">€{o.cost}k</s>}
                <span className={changed ? "text-[#c0392b] font-bold" : ""}>€{c}k</span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function Table({
  agreement,
  newsAck,
  revealed,
  problems,
  onSet,
  onRemoveDeal,
  onVote,
  onTalk,
}: {
  agreement: Agreement;
  newsAck: boolean;
  revealed: GroupId[];
  problems: string[];
  onSet: (p: PolicyId, k: string | null) => void;
  onRemoveDeal: (d: DealId) => void;
  onVote: () => void;
  onTalk: () => void;
}) {
  const dnd = useDnd();
  const problemsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problems.length) problemsRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [problems]);
  const available = DEAL_IDS.filter((d) => revealed.includes(DEALS[d].owner) && !agreement.deals.includes(d));
  const hidden = DEAL_IDS.filter((d) => !revealed.includes(DEALS[d].owner));
  const next = nextStep(agreement, newsAck, available.length, hidden.length);
  return (
    <div className="p-3 max-w-4xl mx-auto space-y-3">
      <p
        data-testid="deal-next"
        data-ready={next.ready ? "yes" : "no"}
        className={`text-[15px] text-center rounded-lg px-3 py-1.5 ${next.ready ? "bg-[#4caf50]/25 text-[#c8f7c5] font-bold" : "text-[#f4ecd8]/90"}`}
      >
        {next.text}
      </p>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-3">
        {POLICY_IDS.map((id) => (
          <PolicyCard key={id} id={id} agreement={agreement} newsAck={newsAck} onSet={onSet} />
        ))}
        {/* Deal tray lives in the grid's 6th cell on wide screens */}
        <div className="rounded-xl bg-[#16382a] border-2 border-[#5b3a22] p-2">
          <div className="text-[13px] font-mono text-[#d9a441] mb-1.5">DEAL TOKENS · free · drag (or tap → tap) onto the agreement</div>
          <div className="flex flex-wrap gap-1.5">
            {available.map((d) => (
              <Draggable key={d} payload={{ kind: "deal", id: d }} ghost={<DealToken id={d} />} testId={`deal-${d}`} className="rounded-full" armedClassName="ring-4 ring-[#ffd54a] rounded-full">
                <DealToken id={d} />
              </Draggable>
            ))}
            {hidden.map((d) => (
              <button
                key={d}
                type="button"
                onClick={onTalk}
                className="text-[13px] min-h-[36px] rounded-full border-2 border-dashed border-[#f4ecd8]/30 text-[#f4ecd8]/60 px-2.5 py-1"
                title="Talk to this group to discover their deal"
              >
                {GROUPS[DEALS[d].owner].icon} ???
              </button>
            ))}
            {available.length === 0 && hidden.length === 0 && <span className="text-[13px] text-[#f4ecd8]/60 italic">All deals on the table.</span>}
          </div>
        </div>
      </div>

      <DropZone
        target="agreement"
        testId="agreement-drop"
        label="Agreement — drop deal tokens here"
        accepts={(p) => p.kind === "deal"}
        className="block rounded-xl bg-[#fffaf0] text-[#2b2118] border-2 border-[#5b3a22] p-3 shadow-lg"
        readyClassName="ring-4 ring-[#ffd54a]"
      >
        <div className="font-serif font-black text-center border-b border-[#2b2118]/30 pb-1">📜 DRAFT AGREEMENT</div>
        <div className="flex flex-wrap gap-1 mt-2 text-[13px]" data-testid="agreement-lines">
          {POLICY_IDS.filter((p) => agreement.policies[p]).map((p) => (
            <span key={p} className="rounded bg-[#2b2118]/10 px-1.5 py-0.5">
              {POLICIES[p].icon} {POLICIES[p].options.find((o) => o.key === agreement.policies[p])?.label}
            </span>
          ))}
          {POLICY_IDS.every((p) => !agreement.policies[p]) && <span className="italic opacity-60">Tap options above to fund them.</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 min-h-7">
          {agreement.deals.map((d) => {
            const s = dealStatus(agreement, d);
            return (
              <motion.span key={d} initial={{ scale: 0.5, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} className="inline-flex items-center gap-0.5">
                <DealToken id={d} small />
                {s !== "ok" && (
                  <span className="text-[12px] text-[#c0392b] font-bold" title={s === "missing" ? `needs ${DEALS[d].requires}` : "contradiction"}>
                    ⚠ {s === "missing" ? `needs ${POLICIES[DEALS[d].requires!].name.toLowerCase()}` : "clash!"}
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${DEALS[d].name}`}
                  data-testid={`remove-deal-${d}`}
                  onClick={(e) => {
                    // while a token is "picked up", a tap anywhere on the agreement places it (never removes one)
                    if (dnd.armed) return;
                    e.stopPropagation();
                    onRemoveDeal(d);
                  }}
                  className="text-sm min-w-[32px] min-h-[32px] px-1 opacity-70 hover:opacity-100"
                >
                  ✕
                </button>
              </motion.span>
            );
          })}
          {agreement.deals.length === 0 && <span className="text-[13px] italic opacity-60">Deals cost €0. Drop (or tap token → tap here).</span>}
        </div>
      </DropZone>

      {problems.length > 0 && (
        <div ref={problemsRef} className="rounded-lg bg-[#e63946]/15 border border-[#e63946] text-[#ffd0d0] text-[13px] p-2 space-y-1" data-testid="motion-problems">
          {problems.map((p, i) => (
            <div key={i}>• {p}</div>
          ))}
        </div>
      )}
      <button
        type="button"
        data-testid="table-motion"
        onClick={onVote}
        className={`w-full rounded-lg bg-[#e63946] text-white font-black py-3 shadow-[0_4px_0_#7a1c24] active:translate-y-0.5 ${next.ready ? "ring-4 ring-[#ffd54a] animate-pulse" : ""}`}
      >
        🔨 Put it to the vote
      </button>
    </div>
  );
}
