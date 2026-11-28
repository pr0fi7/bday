"use client";
import { useEffect, useState } from "react";
import { Pixel } from "./Pixel";
import { sfx } from "@/lib/sfx";

/**
 * A clickable exhibit: hops and shows a little speech bubble. Purely decorative.
 * Renders a <span role="button"> so it can live inside links/buttons without nesting interactive elements.
 */
export function SpriteToy({
  sprite,
  scale = 3,
  size,
  quip,
  flip,
  className = "",
  bubbleSide = "top",
}: {
  sprite: string;
  scale?: number;
  size?: number;
  quip?: string;
  flip?: boolean;
  className?: string;
  bubbleSide?: "top" | "bottom";
}) {
  const [n, setN] = useState(0);
  const [say, setSay] = useState(false);
  useEffect(() => {
    if (!say) return;
    const t = setTimeout(() => setSay(false), 2600);
    return () => clearTimeout(t);
  }, [say, n]);
  const poke = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setN((x) => x + 1);
    if (quip) setSay(true);
    sfx("click");
  };
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={quip ? `Exhibit: ${quip}` : "Exhibit"}
      onClick={poke}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && poke(e)}
      className={`relative inline-block cursor-pointer select-none align-bottom ${className}`}
    >
      <span key={n} className={`inline-block ${n ? "hop" : ""}`}>
        <Pixel sprite={sprite} scale={scale} size={size} flip={flip} />
      </span>
      {say && quip && (
        <span
          className={`absolute left-1/2 z-20 w-max max-w-[220px] -translate-x-1/2 rounded-sm bg-paper px-2 py-1 text-left font-sans text-[12px] leading-snug text-paper-ink shadow-[3px_3px_0_#000] ${
            bubbleSide === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          {quip}
        </span>
      )}
    </span>
  );
}
