"use client";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { FRIENDS } from "@/content/friends";
import { useGame } from "@/lib/persistence/store";
import { usePlacedFragments } from "@/lib/persistence/placement";
import { sfx } from "@/lib/sfx";

/**
 * 3×3 archive board. Recovered fragments arrive in a tray; players place each on the cell
 * named in its mission reward. Wrong cells are rejected. Click/tap tile, then click/tap cell (or drag).
 */
export function FragmentBoard({ big = false }: { big?: boolean }) {
  const completed = useGame((s) => s.completed);
  const [placed, setPlaced] = usePlacedFragments();
  const [selected, setSelected] = useState<FriendId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tray = useMemo(() => FRIEND_IDS.filter((id) => completed[id] && !placed.includes(id)), [completed, placed]);
  const cellOwner = (r: number, c: number) =>
    placed.find((id) => completed[id]?.grid.row === r && completed[id]?.grid.col === c) ?? null;

  const tryPlace = (id: FriendId, r: number, c: number) => {
    const g = completed[id]?.grid;
    if (!g) return;
    if (g.row === r && g.col === c) {
      setPlaced([...placed, id]);
      setSelected(null);
      setError(null);
      sfx("fragment");
    } else {
      setError(`ARCHIVE REJECTS ${FRIENDS[id].name.toUpperCase()}'S FRAGMENT AT ROW ${r}, COL ${c}. Check the grid position in the mission reward.`);
      sfx("error");
    }
  };

  const size = big ? "w-20 h-20 sm:w-24 sm:h-24 text-5xl" : "w-16 h-16 text-4xl";

  return (
    <div data-testid="fragment-board">
      <div className="grid grid-cols-[auto_repeat(3,auto)] gap-2 justify-center items-center">
        <div />
        {[1, 2, 3].map((c) => (
          <div key={c} className="text-center font-mono text-[10px] tracking-[0.15em] text-faint">COL {c}</div>
        ))}
        {[1, 2, 3].map((r) => (
          <FragmentRow key={r} r={r} size={size} cellOwner={cellOwner} selected={selected} onCell={(c) => selected && tryPlace(selected, r, c)} onDropTile={(id, c) => tryPlace(id, r, c)} />
        ))}
      </div>
      <div className="mt-4">
        <div className="label !text-[10px] text-center">
          {tray.length ? "RECOVERED FRAGMENTS — select one, then click its cell" : placed.length === 9 ? "ALL FRAGMENTS FILED" : "Waiting for fragments…"}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 justify-center">
          {tray.map((id) => (
            <button
              key={id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
              onClick={() => setSelected(selected === id ? null : id)}
              className={`rounded-[3px] border-2 bg-[#120e09] px-3 py-2 flex items-center gap-2 transition shadow-[3px_3px_0_rgba(0,0,0,.45)] ${selected === id ? "-translate-y-1 bg-ink-3" : ""}`}
              style={{ borderColor: FRIENDS[id].accent }}
              data-testid={`tray-${id}`}
            >
              <span className="font-display font-bold text-2xl" style={{ color: FRIENDS[id].accent }}>{completed[id]!.fragment}</span>
              <span className="text-xs text-muted">{FRIENDS[id].name}</span>
            </button>
          ))}
        </div>
        {error && <p className="mt-2 text-center text-stamp font-mono text-xs">{error}</p>}
      </div>
    </div>
  );
}

function FragmentRow({
  r,
  size,
  cellOwner,
  selected,
  onCell,
  onDropTile,
}: {
  r: number;
  size: string;
  cellOwner: (r: number, c: number) => FriendId | null;
  selected: FriendId | null;
  onCell: (c: number) => void;
  onDropTile: (id: FriendId, c: number) => void;
}) {
  const completed = useGame((s) => s.completed);
  return (
    <>
      <div className="font-mono text-[10px] tracking-[0.15em] text-faint pr-1">ROW {r}</div>
      {[1, 2, 3].map((c) => {
        const owner = cellOwner(r, c);
        return (
          <button
            key={c}
            onClick={() => onCell(c)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain") as FriendId;
              if (id) onDropTile(id, c);
            }}
            className={`${size} rounded-[3px] border-2 flex items-center justify-center font-display font-bold bg-[#100c08] ${owner ? "shadow-[inset_0_0_0_3px_#100c08,inset_0_0_0_4px_currentColor]" : selected ? "border-dashed border-brass/60 animate-pulse" : "border-[var(--line)]"}`}
            style={owner ? { borderColor: FRIENDS[owner].accent, color: FRIENDS[owner].accent } : {}}
            data-testid={`cell-${r}-${c}`}
          >
            {owner ? (
              <motion.span initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                {completed[owner]!.fragment}
              </motion.span>
            ) : (
              <span className="text-faint/40 text-xl font-display italic">?</span>
            )}
          </button>
        );
      })}
    </>
  );
}
