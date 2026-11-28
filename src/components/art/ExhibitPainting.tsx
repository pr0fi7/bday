"use client";
import { useState } from "react";
import { motion } from "framer-motion";

/** Public-domain painting, bundled locally (see docs/ART_DIRECTION.md for source & licence). */
export const PAINTING = {
  src: "/media/art/birth-of-venus.webp",
  width: 1600,
  height: 1005,
  artist: "Sandro Botticelli",
  title: "The Birth of Venus",
  date: "c. 1484–1486",
  medium: "Tempera on canvas · Uffizi, Florence",
  credit: "Public domain, via Wikimedia Commons",
};

/**
 * The big classical picture: Botticelli in a gilt frame, catalogued by the archive.
 * "pending": the subject's eyes are redacted and a red stamp says the reconstruction is in progress.
 * "restored": the redaction is gone and the stamp says who actually did it.
 */
export function ExhibitPainting({ state = "pending", className = "" }: { state?: "pending" | "restored"; className?: string }) {
  const [tampered, setTampered] = useState(0);
  const pending = state === "pending";
  return (
    <figure className={`relative ${className}`} data-testid="exhibit-painting">
      <div className="gilt-frame">
        <div className="gilt-inner relative overflow-hidden" style={{ aspectRatio: `${PAINTING.width} / ${PAINTING.height}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PAINTING.src}
            alt={`${PAINTING.artist}, ${PAINTING.title}`}
            width={PAINTING.width}
            height={PAINTING.height}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ filter: pending ? "sepia(.18) saturate(.9) contrast(1.02)" : "none" }}
          />
          {/* varnish + vignette */}
          <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 40%, transparent 55%, rgba(20,12,4,.45))" }} />

          {pending && (
            <motion.button
              type="button"
              aria-label="Redacted: subject identity pending"
              onClick={() => setTampered((n) => n + 1)}
              title="REDACTED — identity pending"
              className="absolute bg-[#0b0907] shadow-[1px_1px_0_rgba(0,0,0,.4)] cursor-pointer"
              style={{ left: "50.3%", top: "13.3%", width: "5.4%", height: "2.3%", transformOrigin: "8% 50%" }}
              initial={{ rotate: -9 }}
              animate={tampered % 2 ? { rotate: 28, y: 8 } : { rotate: -9, y: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 14 }}
            />
          )}

          <div
            className={`stamp absolute right-[4%] bottom-[6%] bg-[#efe5cf]/0 text-[10px] sm:text-sm ${pending ? "text-[#b5321f]" : "text-[#1f6b55]"}`}
            style={{ transform: "rotate(-8deg)", background: "rgba(239,229,207,.55)" }}
          >
            {pending ? "Reconstruction in progress" : "Reconstructed · with help from 9 people"}
          </div>
          {pending && tampered > 0 && (
            <div className="absolute left-[4%] bottom-[6%] paper px-2 py-1 font-crt text-[13px] sm:text-[16px] leading-tight max-w-[46%]" role="status">
              {tampered > 2 ? "ARCHIVIST-9000: Tampering logged. Again." : "ARCHIVIST-9000: Please do not tamper with the redaction."}
            </div>
          )}
        </div>
      </div>
      <figcaption className="paper mt-5 sm:mt-6 sm:ml-auto sm:w-[78%] px-4 py-3 text-[13px] leading-snug">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#2a2117]/25 pb-1.5">
          <span className="font-display text-lg font-semibold italic leading-tight">
            {pending ? "The Birth of the Subject" : "The Subject, reconstructed"}
          </span>
          <span className="font-mono text-[10px] tracking-widest uppercase text-[#2a2117]/60 shrink-0">Inv. 29/11</span>
        </div>
        <p className="mt-1.5">
          {pending
            ? "Catalogued by ARCHIVIST-9000 as the earliest known portrait of the Subject. Accuracy: disputed. Identity: pending nine missing records."
            : "Identity confirmed. The archive now lists nine co-authors. The shell has been returned to the sea."}
        </p>
        <p className="mt-1.5 text-[11px] text-[#2a2117]/70">
          {PAINTING.artist}, <i>{PAINTING.title}</i>, {PAINTING.date}. {PAINTING.medium}. {PAINTING.credit}.
        </p>
      </figcaption>
    </figure>
  );
}
