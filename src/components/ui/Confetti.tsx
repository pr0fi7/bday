"use client";
import { motion } from "framer-motion";
import { useMemo } from "react";

const COLORS = ["#d4a93a", "#3b5ea8", "#cf4a32", "#6fb3a0", "#efe5cf", "#e07b39", "#e58fa0"];
export function Confetti({ count = 70 }: { count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        x: Math.random() * 100,
        d: 1.8 + Math.random() * 1.8,
        delay: Math.random() * 0.6,
        r: Math.random() * 720 - 360,
        c: COLORS[i % COLORS.length],
        w: 6 + Math.random() * 8,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <motion.div
          key={i}
          className="absolute top-0"
          style={{ left: `${b.x}%`, width: b.w, height: b.w * 0.5, background: b.c }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", rotate: b.r, opacity: [1, 1, 0] }}
          transition={{ duration: b.d, delay: b.delay, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}
