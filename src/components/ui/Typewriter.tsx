"use client";
import { useEffect, useState } from "react";
import { sfx } from "@/lib/sfx";

/** Plays lines one by one with a typewriter effect. Click to skip ahead. */
export function Typewriter({ lines, speed = 22, onDone, className = "" }: { lines: string[]; speed?: number; onDone?: () => void; className?: string }) {
  const [li, setLi] = useState(0);
  const [ci, setCi] = useState(0);
  const done = li >= lines.length;
  useEffect(() => {
    if (done) {
      onDone?.();
      return;
    }
    const line = lines[li];
    if (ci < line.length) {
      const t = setTimeout(() => {
        setCi((c) => c + 1);
        if (ci % 3 === 0) sfx("type");
      }, speed);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setLi((l) => l + 1);
      setCi(0);
    }, 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [li, ci, done]);
  return (
    <div
      className={`font-mono cursor-pointer select-none ${className}`}
      onClick={() => {
        if (done) return;
        if (ci < lines[li].length) setCi(lines[li].length);
        else {
          setLi((l) => l + 1);
          setCi(0);
        }
      }}
    >
      {lines.slice(0, li).map((l, i) => (
        <p key={i} className="mb-2 opacity-70">{l}</p>
      ))}
      {!done && (
        <p className="mb-2">
          {lines[li].slice(0, ci)}
          <span className="animate-pulse">█</span>
        </p>
      )}
    </div>
  );
}
