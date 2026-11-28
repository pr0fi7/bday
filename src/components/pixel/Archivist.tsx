"use client";
import { useEffect, useState } from "react";
import { Pixel } from "./Pixel";
import { sfx } from "@/lib/sfx";

export const ARCHIVIST_QUIPS = [
  "Please do not touch the exhibits. (You may touch the snacks.)",
  "Fun fact: 83% of this archive is feelings. The rest is a suspicious Excel file.",
  "I have catalogued 4 terabytes of photos. In 61% of them, someone is eating.",
  "Exhibit hall closes at midnight. Or when the cake runs out. Whichever is first.",
  "My stamp is load-bearing. Please respect the stamp.",
  "I was told this is a birthday. I have filed it under 'Mandatory Joy'.",
  "Rumour has it a dragon lives in this archive. Try typing its name.",
  "Your visit has been logged, stamped and lightly laminated.",
];

/** ARCHIVIST-9000: a pixel monitor that says something when poked. Decorative. */
export function Archivist({ scale = 3, quips = ARCHIVIST_QUIPS, className = "", side = "right" }: { scale?: number; quips?: string[]; className?: string; side?: "right" | "left" }) {
  const [i, setI] = useState(-1);
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    if (i < 0) return;
    setTalking(true);
    const a = setTimeout(() => setTalking(false), 1400);
    const b = setTimeout(() => setI(-1), 6500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [i]);
  return (
    <div className={`relative inline-flex items-end gap-2 ${side === "left" ? "flex-row-reverse" : ""} ${className}`}>
      <button
        type="button"
        onClick={() => {
          setI((x) => (x + 1) % quips.length);
          sfx("type");
        }}
        className="shrink-0 cursor-pointer transition hover:-translate-y-0.5"
        aria-label="ARCHIVIST-9000 — poke for commentary"
        data-testid="archivist"
      >
        <Pixel sprite={talking ? "archivist_talk" : "archivist"} scale={scale} />
      </button>
      {i >= 0 && (
        <div className="crt max-w-[240px] px-3 py-2 font-crt text-[17px] leading-tight" role="status">
          {quips[i]}
        </div>
      )}
    </div>
  );
}
