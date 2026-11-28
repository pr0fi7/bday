"use client";
import type { FriendId } from "@/lib/game-engine/types";
import { FRIEND_SPRITES } from "./friendSprites";
import { SpriteToy } from "./SpriteToy";
import { exhibitSize } from "./Pixel";

/**
 * A little museum plinth with the friend's pixel exhibits: emblem in the middle, the rest around it.
 * Every sprite is clickable (hops + quip). Purely decorative.
 */
export function FriendScene({ id, base = 52, max = 3, className = "", accent }: { id: FriendId; base?: number; max?: number; className?: string; accent?: string }) {
  const f = FRIEND_SPRITES[id];
  const others = f.exhibits.slice(0, Math.max(0, max - 1));
  const left = others.filter((_, i) => i % 2 === 0);
  const right = others.filter((_, i) => i % 2 === 1);
  const small = Math.round(base * 0.72);
  return (
    <div className={`relative inline-flex flex-col items-center ${className}`} data-testid="friend-scene">
      <div className="flex items-end justify-center gap-2 sm:gap-3 px-3">
        {left.map((s) => (
          <SpriteToy key={s} sprite={s} size={exhibitSize(s, small)} quip={f.quip} />
        ))}
        <SpriteToy sprite={f.emblem} size={exhibitSize(f.emblem, base)} quip={f.quip} />
        {right.map((s) => (
          <SpriteToy key={s} sprite={s} size={exhibitSize(s, small)} quip={f.quip} />
        ))}
      </div>
      <div className="w-full h-[6px] mt-1 bg-[#4a3520] border-t-2 border-[#6b4d2c] shadow-[0_4px_0_#0b0805]" style={accent ? { borderTopColor: accent } : undefined} />
      <div className="w-[86%] h-[10px] bg-[#2a1f14] shadow-[0_3px_0_#0b0805]" />
    </div>
  );
}
