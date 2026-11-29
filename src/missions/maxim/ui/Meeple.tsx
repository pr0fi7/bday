"use client";
import { motion } from "framer-motion";
import { BUDGET, GROUP_IDS, GROUPS, mood, THRESHOLD, type GroupId, type GroupVerdict } from "../model";

/** Classic board-game meeple silhouette, tinted with the group colour, emoji badge on the chest. */
export function Meeple({ group, size = 44, face }: { group: GroupId; size?: number; face?: string }) {
  const g = GROUPS[group];
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" width={size} height={size} className="drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]">
        <path
          d="M50 6c10 0 17 7 17 16 0 6-3 10-7 13 12 3 33 7 33 18 0 6-6 8-14 8-3 0-5 1-4 4l12 26c2 4 0 7-5 7H66c-4 0-6-2-8-5L50 77l-8 16c-2 3-4 5-8 5H18c-5 0-7-3-5-7l12-26c1-3-1-4-4-4-8 0-14-2-14-8 0-11 21-15 33-18-4-3-7-7-7-13 0-9 7-16 17-16z"
          fill={g.color}
          stroke="#2b2118"
          strokeWidth="4"
        />
      </svg>
      <span className="absolute left-1/2 -translate-x-1/2 leading-none" style={{ top: size * 0.42, fontSize: size * 0.3 }}>
        {face ?? g.icon}
      </span>
    </span>
  );
}

/** Sticky scoreboard: budget bar + 4 meeples with live approval meters. */
export function Scoreboard({
  verdicts,
  cost,
  accessOk,
  onPick,
  top = 0,
}: {
  top?: number;
  verdicts: Record<GroupId, GroupVerdict>;
  cost: number;
  newsAck: boolean;
  accessOk: boolean;
  onPick?: (g: GroupId) => void;
}) {
  const over = cost > BUDGET;
  const yes = GROUP_IDS.filter((g) => verdicts[g].accepts).length;
  return (
    <div className="sticky z-20 bg-[#16382a]/95 backdrop-blur border-b-2 border-[#5b3a22] px-2 sm:px-3 py-1.5" style={{ top }}>
      <div className="flex items-center gap-2 text-[13px] font-mono">
        <span className="text-[#d9a441]">💰</span>
        <div className="relative flex-1 h-3 rounded-full bg-black/40 overflow-hidden">
          <motion.div
            className={`absolute inset-y-0 left-0 ${over ? "bg-[#e63946]" : "bg-[#d9a441]"}`}
            animate={{ width: `${Math.min(100, (cost / BUDGET) * 100)}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 25 }}
          />
        </div>
        <span data-testid="budget-total" className={`whitespace-nowrap ${over ? "text-[#ff6b6b] font-bold" : "text-[#f4ecd8]"}`}>
          €{cost}k/€{BUDGET}k
        </span>
        <span className={`whitespace-nowrap px-1 rounded ${accessOk ? "bg-[#2e7d32] text-white" : "bg-[#e63946] text-white"}`} title="Accessibility (law §7)">
          ♿{accessOk ? "✓" : "✗"}
        </span>
        <span data-testid="accepting-count" className={`whitespace-nowrap px-1.5 rounded font-black ${yes >= 3 ? "bg-[#4caf50] text-black" : "bg-black/40 text-[#f4ecd8]"}`}>
          {yes}/4 YES<span className="hidden sm:inline font-normal opacity-70"> · need 3</span>
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-3 mt-1.5">
        {GROUP_IDS.map((g) => {
          const v = verdicts[g];
          return (
            <button
              key={g}
              type="button"
              onClick={() => onPick?.(g)}
              data-testid={`meter-${g}`}
              data-accepts={v.accepts ? "yes" : "no"}
              title={v.veto ?? `${GROUPS[g].short}: ${v.score}/100 (needs ${THRESHOLD})`}
              className="flex items-center gap-1 min-w-0 text-left"
            >
              <motion.span key={`${v.accepts}-${v.veto}`} initial={{ scale: 0.6, rotate: -15 }} animate={{ scale: 1, rotate: 0 }}>
                <Meeple group={g} size={30} face={v.veto ? "⛔" : mood(v.score, v.accepts)} />
              </motion.span>
              <span className="flex-1 min-w-0">
                <span className="flex justify-between text-[12px] leading-none text-[#f4ecd8]">
                  <span className="truncate hidden min-[480px]:inline">{GROUPS[g].short}</span>
                  <b className={v.accepts ? "text-[#7CFC8A]" : "text-[#ffb3b3]"}>{v.accepts ? "YES" : "NO"}</b>
                </span>
                <span className="relative block h-2 rounded-full bg-black/40 mt-1 overflow-hidden">
                  <motion.span
                    className="absolute inset-y-0 left-0 block"
                    style={{ background: GROUPS[g].color }}
                    animate={{ width: `${v.score}%` }}
                    transition={{ type: "spring", stiffness: 220, damping: 22 }}
                  />
                  <span className="absolute inset-y-0 w-0.5 bg-white/90" style={{ left: `${THRESHOLD}%` }} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
