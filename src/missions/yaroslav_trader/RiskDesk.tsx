"use client";
import { useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { BARS, DATES, MAX_PER_ASSET, SYMBOLS, type Sym } from "./data";
import {
  RD_DEFAULT_BOOK,
  RD_END_DAY,
  RD_ENTRY_DAY,
  RD_MAX_LOSS,
  RD_MIN_EXPOSURE,
  RD_SIZE_STEP,
  RD_STOP_MAX,
  RD_STOP_MIN,
  evaluateRisk,
  type RiskLine,
  type RiskResult,
} from "./riskdesk";
import type { RiskEvidence } from "./validate";
import { TV } from "./Chart";
import { money, pct } from "./format";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function RiskDesk({ unlock, onClose }: { unlock: RiskEvidence["unlock"]; onClose: () => void }) {
  const api = useMission();
  const [book, setBook] = useMissionState<RiskLine[]>("rdBook", RD_DEFAULT_BOOK);
  const [result, setResult] = useState<RiskResult | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const setLine = (s: Sym, patch: Partial<RiskLine>) => {
    setResult(null);
    setMsg(null);
    setBook((b) => b.map((l) => (l.symbol === s ? { ...l, ...patch } : l)));
  };
  const exposure = book.reduce((a, l) => a + l.size, 0);
  const days = Array.from({ length: RD_END_DAY - RD_ENTRY_DAY }, (_, i) => RD_ENTRY_DAY + 1 + i);

  return (
    <div className="rounded-lg border p-3 sm:p-4" style={{ background: TV.panel, borderColor: TV.amber }} data-testid="risk-desk">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono text-[11px] tracking-widest" style={{ color: TV.amber }}>
            RISK DESK · ALTERNATIVE CHALLENGE · APPROVED BY THE ORGANIZER
          </div>
          <h2 className="text-lg font-bold mt-1">Liberation Day stress test</h2>
        </div>
        <button className="text-xs px-2 py-1 rounded border" style={{ borderColor: TV.border }} onClick={onClose} data-testid="rd-close">
          back to terminal
        </button>
      </div>
      <p className="text-sm mt-2" style={{ color: TV.text }}>
        It is <b>2025-04-02, after the close</b>. Your long-only book enters at that close and must carry at least{" "}
        <b>{money(RD_MIN_EXPOSURE, 0)}</b> of exposure through the <b>2025-04-08 close</b>. Size each name (max {money(MAX_PER_ASSET, 0)}, step $
        {RD_SIZE_STEP}) and set a stop-loss. Stops run on the real OHLC: <b>if a session opens below your stop, you are filled at the open</b> (gap
        risk); otherwise a touch of the low fills at the stop. Fees 0.1% in and out. Keep the total loss ≤ <b>{money(RD_MAX_LOSS, 0)}</b>.
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs font-mono tabular-nums">
          <thead style={{ color: TV.dim }}>
            <tr>
              <th className="text-left py-1 pr-2">Real data</th>
              <th className="text-right pr-2">{DATES[RD_ENTRY_DAY].slice(5)} C</th>
              {days.map((d) => (
                <th key={d} className="text-right pr-2">
                  {DATES[d].slice(5)} O / L
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SYMBOLS.map((s) => {
              const e = BARS[s][RD_ENTRY_DAY].close;
              return (
                <tr key={s} className="border-t" style={{ borderColor: TV.border }}>
                  <td className="py-1 pr-2 font-bold">{s}</td>
                  <td className="text-right pr-2">{e.toFixed(2)}</td>
                  {days.map((d) => {
                    const b = BARS[s][d];
                    return (
                      <td key={d} className="text-right pr-2 whitespace-nowrap">
                        <span style={{ color: b.open < e ? TV.down : TV.up }}>{pct(b.open / e - 1)}</span>
                        <span style={{ color: TV.dim }}> / </span>
                        <span style={{ color: b.low < e ? TV.down : TV.up }}>{pct(b.low / e - 1)}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="text-[10px] mt-1" style={{ color: TV.dim }}>
          Open and low of each session vs the 04-02 entry close. Source: bundled Yahoo Finance daily bars.
        </div>
      </div>

      <div className="mt-3 grid gap-2">
        {book.map((l) => (
          <div key={l.symbol} className="grid grid-cols-[52px_1fr_1fr] gap-2 items-center text-sm" data-testid={`rd-row-${l.symbol}`}>
            <b className="font-mono">{l.symbol}</b>
            <Stepper
              label="size"
              value={money(l.size, 0)}
              testid={`rd-size-${l.symbol}`}
              onDec={() => setLine(l.symbol, { size: clamp(l.size - RD_SIZE_STEP, 0, MAX_PER_ASSET) })}
              onInc={() => setLine(l.symbol, { size: clamp(l.size + RD_SIZE_STEP, 0, MAX_PER_ASSET) })}
            />
            <Stepper
              label="stop"
              value={`-${l.stopPct.toFixed(1)}%`}
              testid={`rd-stop-${l.symbol}`}
              onDec={() => setLine(l.symbol, { stopPct: clamp(l.stopPct - 0.5, RD_STOP_MIN, RD_STOP_MAX) })}
              onInc={() => setLine(l.symbol, { stopPct: clamp(l.stopPct + 0.5, RD_STOP_MIN, RD_STOP_MAX) })}
            />
          </div>
        ))}
        <div className="text-xs font-mono" style={{ color: exposure >= RD_MIN_EXPOSURE ? TV.up : TV.down }}>
          Exposure {money(exposure, 0)} / required {money(RD_MIN_EXPOSURE, 0)}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="px-4 py-2 rounded font-bold text-white"
          style={{ background: TV.blue }}
          onClick={() => setResult(evaluateRisk(book))}
          data-testid="rd-run"
        >
          Run stress test
        </button>
        <button
          className="px-4 py-2 rounded font-bold text-black disabled:opacity-40"
          style={{ background: TV.up }}
          disabled={!result?.ok}
          onClick={() => {
            const r = api.submit({ mode: "riskdesk", book, unlock } satisfies RiskEvidence);
            if (!r.ok) setMsg(r.reason);
          }}
          data-testid="rd-submit"
        >
          Submit risk plan
        </button>
      </div>

      {result && (
        <div className="mt-3 text-xs font-mono" data-testid="rd-result">
          {result.lines.map((r) => (
            <div key={r.symbol} className="flex justify-between gap-2 border-t py-1" style={{ borderColor: TV.border }}>
              <span>
                {r.symbol} {money(r.size, 0)} stop {r.stopPrice.toFixed(2)}
              </span>
              <span style={{ color: TV.dim }}>
                {r.size === 0 ? "—" : r.exitKind === "close" ? "held to 04-08 close" : `${r.exitKind === "gap" ? "GAPPED through" : "stopped"} ${r.exitDate.slice(5)} @ ${r.exitPrice.toFixed(2)}`}
              </span>
              <span style={{ color: r.pnl >= 0 ? TV.up : TV.down }}>{money(r.pnl)}</span>
            </div>
          ))}
          <div className="mt-1 font-bold" style={{ color: result.ok ? TV.up : TV.down }}>
            Total P&L {money(result.pnl)} · loss {money(result.loss)} / limit {money(RD_MAX_LOSS, 0)} —{" "}
            {result.ok ? "WITHIN LIMITS" : result.problems.join("; ")}
          </div>
        </div>
      )}
      {msg && <div className="mt-2 text-sm" style={{ color: TV.down }}>{msg}</div>}
    </div>
  );
}

function Stepper({ label, value, onDec, onInc, testid }: { label: string; value: string; onDec: () => void; onInc: () => void; testid: string }) {
  return (
    <div className="flex items-center gap-1 rounded border px-1" style={{ borderColor: TV.border, background: TV.bg }}>
      <button className="w-8 h-8 text-lg" onClick={onDec} aria-label={`decrease ${label}`} data-testid={`${testid}-dec`}>
        −
      </button>
      <span className="flex-1 text-center font-mono tabular-nums text-xs" data-testid={testid}>
        <span style={{ color: TV.dim }}>{label} </span>
        {value}
      </span>
      <button className="w-8 h-8 text-lg" onClick={onInc} aria-label={`increase ${label}`} data-testid={`${testid}-inc`}>
        +
      </button>
    </div>
  );
}
