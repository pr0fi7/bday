"use client";
import { useEffect, useRef, useState } from "react";
import { Pixel } from "./Pixel";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const WORDS: Record<string, "dragon" | "cake"> = { dragon: "dragon", rawr: "dragon", cake: "cake" };

/**
 * Purely decorative secrets (no gameplay impact):
 * - Konami code, or typing "dragon"/"rawr" anywhere (not in a text field): Valeriia's dragon flies across the screen.
 * - typing "cake": a parade of cakes.
 */
export function EasterEggs() {
  const [show, setShow] = useState<null | "dragon" | "cake">(null);
  const keys = useRef<string[]>([]);
  const typed = useRef("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      keys.current = [...keys.current, e.key].slice(-KONAMI.length);
      if (keys.current.join(",") === KONAMI.join(",")) setShow("dragon");
      if (e.key.length === 1) {
        typed.current = (typed.current + e.key.toLowerCase()).slice(-12);
        for (const w of Object.keys(WORDS)) if (typed.current.endsWith(w)) setShow(WORDS[w]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setShow(null), 6200);
    return () => clearTimeout(t);
  }, [show]);

  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-1/3 z-[70] h-40 overflow-hidden" aria-hidden>
      <div className="absolute left-0 top-4" style={{ animation: "drift 6s linear forwards" }}>
        {show === "dragon" ? (
          <div className="flex items-start gap-2" style={{ animation: "bob 0.8s ease-in-out infinite" }}>
            <Pixel sprite="valeria_dragon" scale={5} />
            <span className="mt-2 rounded-sm bg-paper px-2 py-1 font-pixel text-xs text-paper-ink shadow-[3px_3px_0_#000]">rawr (affectionately)</span>
          </div>
        ) : (
          <div className="flex gap-6">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} style={{ animation: `bob 0.7s ${i * 0.1}s ease-in-out infinite` }}>
                <Pixel sprite="cake" scale={4} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
