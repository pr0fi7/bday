"use client";
import { useRef, useState } from "react";
import { COMPANIES, COMPANY, MANDATE, NEGOTIATION, TOKEN, fmtEUR, type CompanyId } from "../data";
import { SIGNATURE_MIN, computeCalc, founderReply, passesMandate, signedLen, termMath, type AllSlots, type Objection, type TermSheet as Term } from "../rules";

export const CHEQUE = { min: 10_000, max: 150_000, step: 10_000 };
export const PRE = { min: 500_000, max: 3_000_000, step: 100_000 };

export function TermSheet({
  slots,
  objections,
  term,
  setTerm,
  onPick,
  onSubmit,
  result,
  attempts,
}: {
  slots: AllSlots;
  objections: Objection[];
  term: Term;
  setTerm: (t: Term) => void;
  onPick: (c: CompanyId) => void;
  onSubmit: () => void;
  result: string | null;
  attempts: number;
}) {
  const m = termMath(term.cheque, term.preMoney);
  const reply = founderReply(term.company, term.preMoney);
  const own = m ? m.ownership : 0;
  const clamp = (v: number, r: { min: number; max: number }) => Math.max(r.min, Math.min(r.max, v));
  const set = (patch: Partial<Term>) => setTerm({ ...term, ...patch });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 p-3 sm:p-4 max-w-6xl mx-auto w-full">
      <div className="space-y-4">
        <div>
          <div className="font-mono text-[10px] tracking-[0.25em] text-[#d4af37]/80 mb-2">① PICK THE ONE COMPANY</div>
          <div className="grid gap-2">
            {COMPANIES.map((c) => {
              const p = passesMandate(computeCalc(c.id, slots[c.id]));
              const objected = objections.some((o) => TOKEN[o.claim]?.company === c.id);
              const sel = term.company === c.id;
              const status = objected
                ? "slide busted"
                : p.arr == null || p.runway == null
                  ? "not verified yet" : p.ok ? "passes your calc" : `fails: ${[p.arr ? "" : "ARR", p.runway ? "" : "runway"].filter(Boolean).join(" + ")}`;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`pick-${c.id}`}
                  onClick={() => onPick(c.id)}
                  className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition ${
                    sel ? "border-[#d4af37] bg-[#d4af37]/15 scale-[1.01]" : "border-white/10 bg-[#0f2140] hover:border-white/30"
                  }`}
                >
                  <span className="text-3xl">{c.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-black">{c.name}</span>
                    <span className={`block text-[11px] font-mono ${objected ? "text-red-300" : p.ok ? "text-emerald-300" : p.arr == null || p.runway == null ? "text-white/40" : "text-red-300"}`}>{status}</span>
                  </span>
                  {objected && <span className="-rotate-12 border-2 border-red-500 text-red-400 text-[10px] font-black px-1">OBJECTION</span>}
                  {sel && <span className="text-[#d4af37] font-black">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-[#081224] border border-white/10 p-3">
          <div className="font-mono text-[10px] tracking-[0.25em] text-[#d4af37]/80 mb-2">💬 #negotiation · pre-money</div>
          <div className="space-y-1.5">
            {NEGOTIATION.map((n, i) => (
              <div key={i} className={`flex ${n.side === "us" ? "justify-end" : ""}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs ${
                    n.side === "us" ? "bg-[#1d3a6e] italic" : "bg-white/10"
                  }`}
                >
                  <span className="block text-[9px] opacity-60 font-mono">{n.who}</span>
                  {n.text}
                </div>
              </div>
            ))}
            <div className="flex">
              <div
                data-testid="founder-reply"
                data-signs={reply.signs ? "yes" : "no"}
                className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs font-bold transition-colors ${reply.signs ? "bg-[#d4af37] text-[#0a1628]" : "bg-red-700 text-white"}`}
              >
                <span className="block text-[9px] opacity-60 font-mono">{reply.who} · live, reacting to your slider</span>
                {reply.text}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#f7f3e8] text-[#1b2333] p-4 sm:p-5 shadow-2xl" data-testid="term-sheet">
        <div className="text-center">
          <div className="font-mono text-[10px] tracking-[0.3em] text-[#8a6d12]">NON-BINDING · SUBJECT TO IC</div>
          <div className="font-serif text-2xl font-black">TERM SHEET</div>
          <div className="text-sm">
            Persistence Partners Fund I → <b data-testid="term-company">{term.company ? COMPANY[term.company].name : "_______"}</b>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-4 items-center">
          <div className="space-y-4">
            <Dial
              label="② Cheque"
              id="cheque"
              value={term.cheque}
              range={CHEQUE}
              warn={term.cheque > MANDATE.fund ? "more than the fund has!" : null}
              onChange={(v) => set({ cheque: clamp(v, CHEQUE) })}
            />
            <Dial label="③ Pre-money valuation" id="pre" value={term.preMoney} range={PRE} warn={null} onChange={(v) => set({ preMoney: clamp(v, PRE) })} />
            <div
              className={`-mt-2 rounded-lg px-2 py-1 text-[11px] font-bold ${reply.signs ? "bg-[#d4af37]/25 text-[#5c4708]" : "bg-red-700/15 text-red-800"}`}
              data-testid="founder-reply-inline"
            >
              {term.company ? COMPANY[term.company].emoji : "Founders:"} {reply.text}
              {reply.signs && own + 1e-9 < MANDATE.minOwnership && (
                <span className="block font-normal" data-testid="ownership-warning">
                  …but the fund would own only {(own * 100).toFixed(1)}% — the mandate needs ≥ 10%.
                </span>
              )}
            </div>
          </div>
          <Pie own={own} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 text-xs font-mono">
          <span className="opacity-60">post-money = pre + cheque</span>
          <span className="text-right" data-testid="term-post">
            {m ? fmtEUR(m.post) : "—"}
          </span>
          <span className="opacity-60">fund cash left</span>
          <span className={`text-right ${term.cheque > MANDATE.fund ? "text-red-700 font-black" : ""}`}>{fmtEUR(MANDATE.fund - term.cheque)}</span>
        </div>

        <Signature sig={term.signature} setSig={(d) => set({ signature: d })} signed={signedLen(term.signature) >= SIGNATURE_MIN} />

        <button
          type="button"
          onClick={onSubmit}
          data-testid="submit-ic"
          className="mt-4 w-full rounded-xl py-3 font-black text-lg text-[#f7f3e8] bg-gradient-to-r from-[#7f1d1d] to-[#b91c1c] shadow-lg active:scale-95 transition"
        >
          🔨 STAMP &amp; SEND TO THE IC
        </button>
        {result && (
          <div className="mt-3 relative rounded-lg border-2 border-red-700/50 bg-white/60 p-3 pr-20 font-serif text-sm" data-testid="ic-result">
            <div className="absolute right-2 top-2 -rotate-12 border-2 border-red-700 text-red-700 font-mono text-[10px] font-black px-1.5 py-0.5">RETURNED</div>
            <div className="font-mono text-[10px] tracking-widest text-red-800">IC MINUTES · ATTEMPT #{attempts}</div>
            <p className="mt-1">{result}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Dial({
  label,
  id,
  value,
  range,
  warn,
  onChange,
}: {
  label: string;
  id: string;
  value: number;
  range: { min: number; max: number; step: number };
  warn: string | null;
  onChange: (v: number) => void;
}) {
  const btn = "w-11 h-11 shrink-0 rounded-full bg-[#1b2333] text-[#f3dc8a] font-black text-lg active:scale-90 transition";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider opacity-70">{label}</span>
        <span className={`font-mono font-black text-lg ${warn ? "text-red-700" : ""}`} data-testid={`${id}-value`}>
          {fmtEUR(value)}
        </span>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2 mt-1">
        <button type="button" className={btn} onClick={() => onChange(value - range.step)} data-testid={`${id}-minus`} aria-label={`${label} down`}>
          −
        </button>
        <input
          type="range"
          min={range.min}
          max={range.max}
          step={range.step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 min-w-0 accent-[#b8860b]"
          data-testid={`${id}-slider`}
          aria-label={label}
        />
        <button type="button" className={btn} onClick={() => onChange(value + range.step)} data-testid={`${id}-plus`} aria-label={`${label} up`}>
          +
        </button>
      </div>
      {warn && <div className="text-[11px] text-red-700 font-bold mt-0.5">⚠ {warn}</div>}
    </div>
  );
}

function Pie({ own }: { own: number }) {
  const r = 34;
  const C = 2 * Math.PI * r;
  const ok = own + 1e-9 >= MANDATE.minOwnership;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 90 90" className="w-20 h-20 sm:w-28 sm:h-28 -rotate-90" role="img" aria-label={`Fund ownership ${(own * 100).toFixed(1)}%`}>
        <circle cx={45} cy={45} r={r} fill="none" stroke="#1b2333" strokeOpacity={0.15} strokeWidth={16} />
        <circle
          cx={45}
          cy={45}
          r={r}
          fill="none"
          stroke={ok ? "#b8860b" : "#b91c1c"}
          strokeWidth={16}
          strokeDasharray={`${own * C} ${C}`}
          style={{ transition: "stroke-dasharray .3s" }}
        />
        {/* 10% tick */}
        <line x1={45 + r - 10} x2={45 + r + 10} y1={45} y2={45} stroke="#1b2333" strokeWidth={1.5} transform={`rotate(${0.1 * 360} 45 45)`} />
      </svg>
      <div className={`-mt-1 font-mono font-black text-xl ${ok ? "" : "text-red-700"}`} data-testid="ownership">
        {(own * 100).toFixed(1)}%
      </div>
      <div className="text-[10px] uppercase tracking-wider opacity-60">fund owns</div>
    </div>
  );
}

function Signature({ sig, setSig, signed }: { sig: string; setSig: (s: string) => void; signed: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawing, setDrawing] = useState<{ d: string; len: number; last: [number, number] } | null>(null);
  const pt = (e: React.PointerEvent): [number, number] => {
    const b = ref.current!.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * 300, ((e.clientY - b.top) / b.height) * 80];
  };
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-bold uppercase tracking-wider opacity-70">④ Sign here</span>
        {sig && (
          <button type="button" className="text-[11px] underline opacity-60" onClick={() => setSig("")} data-testid="signature-clear">
            clear
          </button>
        )}
      </div>
      <svg
        ref={ref}
        viewBox="0 0 300 80"
        data-testid="signature-pad"
        className={`mt-1 w-full h-20 rounded-lg border-2 border-dashed bg-white/70 cursor-crosshair ${signed ? "border-emerald-600/60" : "border-[#1b2333]/30"}`}
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const p = pt(e);
          setDrawing({ d: `${sig} M${p[0].toFixed(1)},${p[1].toFixed(1)}`, len: 0, last: p });
        }}
        onPointerMove={(e) => {
          if (!drawing) return;
          const p = pt(e);
          const dl = Math.hypot(p[0] - drawing.last[0], p[1] - drawing.last[1]);
          if (dl < 1.5) return;
          setDrawing({ d: `${drawing.d} L${p[0].toFixed(1)},${p[1].toFixed(1)}`, len: drawing.len + dl, last: p });
        }}
        onPointerUp={() => {
          if (!drawing) return;
          setSig(drawing.d.trim());
          setDrawing(null);
        }}
        onPointerCancel={() => setDrawing(null)}
      >
        <line x1={14} x2={286} y1={64} y2={64} stroke="#1b2333" strokeOpacity={0.25} />
        <text x={16} y={60} fontSize={14} fill="#1b2333" fillOpacity={0.35}>
          ✕
        </text>
        <path d={drawing ? drawing.d : sig || "M0,0"} fill="none" stroke="#1d3a8a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="text-[10px] opacity-60 mt-0.5">
        {signed ? "✓ Signed. Witness: the AI, who promises to stop saying “vibes”." : "Scribble with your finger or mouse — with conviction."}
      </div>
    </div>
  );
}
