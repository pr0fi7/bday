"use client";
import { CLAIMS, MANDATE, TOKEN, fmtEUR, fmtK, fmtMonths, resultId, tokenLabel, type Company, type RawKind } from "../data";
import { computeCalc, passesMandate, type Objection, type Slots } from "../rules";
import { Chip, useDnd } from "./dnd";

const raw = (c: Company, k: RawKind) => `${c.id[0]}-${k}`;

export function CompanyRoom({
  company,
  slots,
  objections,
  onClear,
  stickyTop = 0,
}: {
  stickyTop?: number;
  company: Company;
  slots: Slots;
  objections: Objection[];
  onClear: (k: RawKind) => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3 sm:p-4 max-w-6xl mx-auto w-full">
      {/* phones: the calculator sticks under the shell header while the raw cards scroll beneath it */}
      <div className="sticky z-20 lg:static lg:col-start-1 lg:row-start-2" style={{ top: stickyTop }}>
        <Calculator company={company} slots={slots} onClear={onClear} />
      </div>
      <div className="lg:col-start-1 lg:row-start-1">
        <Slide company={company} objections={objections} />
      </div>
      <div className="lg:col-start-2 lg:row-start-1 lg:row-span-3 space-y-3">
        <Billing company={company} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
          <BankChart company={company} />
          <BurnChart company={company} />
        </div>
        <div className="rotate-[-1deg] rounded bg-[#fff59d] text-[#3b3200] p-3 shadow-lg text-sm font-[cursive] max-w-sm">
          “{company.note.text}”<div className="text-[11px] opacity-70 mt-1 font-sans">— {company.note.by}</div>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── pitch slide ─────────────────────────
function Slide({ company, objections }: { company: Company; objections: Objection[] }) {
  const claims = CLAIMS.filter((c) => c.company === company.id);
  return (
    <div className="relative rounded-xl border border-[#d4af37]/40 bg-gradient-to-br from-[#1d3a6e] via-[#13284d] to-[#2a1550] p-4 sm:p-6 shadow-2xl overflow-hidden">
      <div className="absolute -right-6 -top-6 text-[110px] opacity-15 select-none" aria-hidden>
        {company.emoji}
      </div>
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-[#d4af37]/80">
        <span>
          PITCH DECK<span className="hidden sm:inline"> · SLIDE 3 · TRACTION</span>
        </span>
        <span className="whitespace-nowrap rounded bg-[#d4af37]/20 text-[#f3dc8a] px-1.5 py-0.5 tracking-normal">SLIDE CLAIMS · may lie</span>
      </div>
      <div className="mt-1 font-black text-xl text-white">
        {company.emoji} {company.name} <span className="text-sm font-normal text-white/60">— {company.tagline}</span>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {claims.map((c) => {
          const busted = objections.some((o) => o.claim === c.id);
          return (
            <div key={c.id} className="relative">
              <Chip
                id={c.id}
                label={c.text}
                className={`w-full text-left rounded-lg border-2 border-dashed px-3 py-2 font-black text-2xl sm:text-3xl tracking-tight ${
                  busted ? "border-red-400/60 text-white/40 line-through" : "border-[#d4af37]/60 text-[#f3dc8a] hover:bg-white/5"
                }`}
              />
              {busted && (
                <span data-testid={`busted-${c.id}`} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 -rotate-12 border-4 border-red-500 text-red-400 font-black text-sm px-2 py-0.5 tracking-widest bg-[#13284d]/80">
                  BUSTED
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 text-[11px] text-white/55 leading-snug">{company.slideFoot}</div>
    </div>
  );
}

// ───────────────────────── raw data ─────────────────────────
function Card({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-[#f6f7f2] text-[#13202f] p-3 shadow-xl">
      <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#13202f]/60 uppercase">
        <span>{icon}</span>
        <span className="truncate">{title}</span>
        <span className="ml-auto rounded bg-emerald-600/15 text-emerald-800 px-1.5 py-0.5 tracking-normal">RAW DATA</span>
      </div>
      {children}
    </div>
  );
}

const rawChip = "min-h-[44px] rounded-md bg-[#0a1628] text-[#f3dc8a] font-mono font-black px-2 py-1 hover:bg-[#13284d]";

function Billing({ company }: { company: Company }) {
  const cu = TOKEN[raw(company, "customers")];
  const pr = TOKEN[raw(company, "price")];
  const dots = Math.min(30, Math.round(cu.value / 10));
  return (
    <Card title={company.billingTitle} icon="💳">
      <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-black/50">paying customers</div>
          <Chip id={cu.id} label={tokenLabel(cu)} className={`${rawChip} text-3xl`}>
            {cu.value}
          </Chip>
        </div>
        <div className="text-2xl font-black text-black/30 pb-1">×</div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-black/50">price each</div>
          <Chip id={pr.id} label={tokenLabel(pr)} className={`${rawChip} text-3xl`}>
            €{pr.value}
            <span className="text-sm font-bold">/mo</span>
          </Chip>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-0.5" aria-hidden>
        {Array.from({ length: dots }).map((_, i) => (
          <span key={i} className="text-[11px] leading-none">
            {company.emoji}
          </span>
        ))}
        <span className="text-[10px] text-black/40 ml-1 self-center">(1 icon ≈ 10 customers)</span>
      </div>
      <div className="mt-1 text-[11px] text-black/55">{company.billingExtra}</div>
    </Card>
  );
}

function BankChart({ company }: { company: Company }) {
  const cash = TOKEN[raw(company, "cash")];
  const pts = company.balance;
  const max = 480_000;
  const W = 260;
  const H = 96;
  const x = (i: number) => 18 + (i * (W - 36)) / 3;
  const y = (v: number) => H - 14 - (v / max) * (H - 24);
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  return (
    <Card title="Bank of Optimism · balance" icon="🏦">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-1" role="img" aria-label={`Bank balance falling to ${fmtEUR(cash.value)}`}>
        <line x1={10} x2={W - 4} y1={H - 14} y2={H - 14} stroke="#13202f" strokeOpacity={0.2} />
        <path d={`${line} L${x(3)},${H - 14} L${x(0)},${H - 14} Z`} fill="#1b5e3b" fillOpacity={0.15} />
        <path d={line} fill="none" stroke="#1b5e3b" strokeWidth={2.5} />
        {pts.map((v, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(v)} r={i === 3 ? 4.5 : 3} fill={i === 3 ? "#d4af37" : "#1b5e3b"} />
            <text x={x(i)} y={y(v) - 7} fontSize={8} textAnchor="middle" fill="#13202f" fillOpacity={0.6}>
              {fmtK(v)}
            </text>
            <text x={x(i)} y={H - 3} fontSize={8} textAnchor="middle" fill="#13202f" fillOpacity={0.5}>
              {["Jul", "Aug", "Sep", "Oct"][i]}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-black/50">cash today</span>
        <Chip id={cash.id} label={tokenLabel(cash)} className={`${rawChip} text-lg`} />
      </div>
    </Card>
  );
}

function BurnChart({ company }: { company: Company }) {
  const burn = TOKEN[raw(company, "burn")];
  const bars = company.burnBars;
  const max = 40_000;
  const W = 260;
  const H = 96;
  const bw = 46;
  const x = (i: number) => 30 + i * 78;
  const h = (v: number) => (v / max) * (H - 26);
  const avgY = H - 14 - h(burn.value);
  return (
    <Card title="Monthly net burn" icon="🔥">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-1" role="img" aria-label={`Average net burn ${fmtEUR(burn.value)} per month`}>
        <line x1={10} x2={W - 4} y1={H - 14} y2={H - 14} stroke="#13202f" strokeOpacity={0.2} />
        {bars.map((v, i) => (
          <g key={i}>
            <rect x={x(i)} y={H - 14 - h(v)} width={bw} height={h(v)} rx={3} fill="#c2410c" fillOpacity={0.75} />
            <text x={x(i) + bw / 2} y={H - 17 - h(v)} fontSize={8} textAnchor="middle" fill="#13202f" fillOpacity={0.6}>
              {fmtK(v)}
            </text>
            <text x={x(i) + bw / 2} y={H - 3} fontSize={8} textAnchor="middle" fill="#13202f" fillOpacity={0.5}>
              {["Aug", "Sep", "Oct"][i]}
            </text>
          </g>
        ))}
        <line x1={20} x2={W - 8} y1={avgY} y2={avgY} stroke="#13202f" strokeDasharray="4 3" strokeWidth={1.2} />
      </svg>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-black/50">- - avg / month</span>
        <Chip id={burn.id} label={tokenLabel(burn)} className={`${rawChip} text-lg`} />
      </div>
    </Card>
  );
}

// ───────────────────────── calculator ─────────────────────────
function Slot({ company, k, slots, onClear, placeholder }: { company: Company; k: RawKind; slots: Slots; onClear: (k: RawKind) => void; placeholder: string }) {
  const d = useDnd();
  const id = `slot:${company.id}:${k}`;
  const t = slots[k] ? TOKEN[slots[k]!] : null;
  const isHeld = d.held === id;
  const glow = d.accepts(id);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        data-drop={id}
        data-testid={`slot-${company.id}-${k}`}
        onClick={() => d.tap(id)}
        className={`min-w-[70px] sm:min-w-[84px] min-h-[44px] rounded-md px-1.5 py-1 font-mono text-xs sm:text-sm font-bold text-center transition ${
          t ? "bg-[#0a1628] text-[#f3dc8a] border border-[#d4af37]/60" : "border-2 border-dashed border-white/30 text-white/40"
        } ${isHeld ? "ring-4 ring-[#d4af37]" : glow ? "ring-2 ring-[#d4af37] bg-[#d4af37]/15" : ""}`}
      >
        {t ? tokenLabel(t).replace(" customers", "") : placeholder}
      </button>
      {t && (
        <button
          type="button"
          aria-label={`clear ${k}`}
          onClick={() => onClear(k)}
          className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-white/85 text-[#0a1628] text-[11px] font-black leading-none shadow"
        >
          ✕
        </button>
      )}
    </span>
  );
}

function Pass({ v, ok, bad }: { v: boolean | null; ok: string; bad: string }) {
  if (v == null) return null;
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-black ${v ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}`}>
      {v ? `✓ ${ok}` : `✗ ${bad}`}
    </span>
  );
}

function Calculator({ company, slots, onClear }: { company: Company; slots: Slots; onClear: (k: RawKind) => void }) {
  const calc = computeCalc(company.id, slots);
  const pass = passesMandate(calc);
  const op = "text-white/50 font-black";
  return (
    <div className="rounded-xl border border-[#d4af37]/50 bg-[#081224]/95 backdrop-blur p-2.5 sm:p-3 shadow-2xl" data-testid={`calc-${company.id}`}>
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-[#d4af37]/80">
        <span>▦ DUE-DILIGENCE CALC · {company.name.toUpperCase()}</span>
        {pass.ok ? (
          <span className="text-emerald-300 font-black tracking-normal">INVESTABLE ✓</span>
        ) : pass.arr === false || pass.runway === false ? (
          <span className="text-red-300 font-black tracking-normal">MANDATE ✗</span>
        ) : null}
      </div>
      <div className="mt-2 space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-[4.2rem] whitespace-nowrap font-black text-[#e9d9a6] text-xs">ARR =</span>
          <Slot company={company} k="customers" slots={slots} onClear={onClear} placeholder="customers" />
          <span className={op}>×</span>
          <Slot company={company} k="price" slots={slots} onClear={onClear} placeholder="€/mo" />
          <span className={op}>× 12 =</span>
          {calc.arr != null ? (
            <Chip
              id={resultId(company.id, "arr")}
              label={fmtEUR(calc.arr)}
              testId={`res-${company.id}-arr`}
              className="min-h-[44px] rounded-md bg-[#d4af37] text-[#0a1628] font-mono font-black px-2 py-1"
            />
          ) : (
            <span className="text-white/30 font-mono">?</span>
          )}
          <Pass v={pass.arr} ok={`≥ ${fmtK(MANDATE.minArr)}`} bad={`< ${fmtK(MANDATE.minArr)}`} />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-[4.2rem] whitespace-nowrap font-black text-[#e9d9a6] text-xs">Runway =</span>
          <Slot company={company} k="cash" slots={slots} onClear={onClear} placeholder="cash" />
          <span className={op}>÷</span>
          <Slot company={company} k="burn" slots={slots} onClear={onClear} placeholder="burn/mo" />
          <span className={op}>=</span>
          {calc.runway != null ? (
            <Chip
              id={resultId(company.id, "runway")}
              label={fmtMonths(calc.runway)}
              testId={`res-${company.id}-runway`}
              className="min-h-[44px] rounded-md bg-[#d4af37] text-[#0a1628] font-mono font-black px-2 py-1"
            />
          ) : (
            <span className="text-white/30 font-mono">?</span>
          )}
          <Pass v={pass.runway} ok={`≥ ${MANDATE.minRunway} mo`} bad={`< ${MANDATE.minRunway} mo`} />
        </div>
      </div>
    </div>
  );
}
