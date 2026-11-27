"use client";
import { useState } from "react";

/**
 * Renders an image or video if it exists; otherwise a designed fallback card. Never shows a broken image.
 */
export function MediaSlot({
  src,
  kind,
  poster,
  fallbackTitle,
  fallbackText,
  fallbackEmoji = "📼",
  className = "",
  autoPlay = false,
  loop = false,
  controls = true,
  muted = false,
  accent = "#7cf",
}: {
  src: string;
  kind: "image" | "video";
  poster?: string;
  fallbackTitle?: string;
  fallbackText?: string;
  fallbackEmoji?: string;
  className?: string;
  autoPlay?: boolean;
  loop?: boolean;
  controls?: boolean;
  muted?: boolean;
  accent?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg border border-white/15 bg-[#0d1117] flex flex-col items-center justify-center text-center p-4 ${className}`}
        style={{ boxShadow: `inset 0 0 40px ${accent}22` }}
        data-testid="media-fallback"
      >
        <div className="absolute inset-0 opacity-20 crt-lines pointer-events-none" />
        <div className="text-4xl mb-2 animate-pulse">{fallbackEmoji}</div>
        {fallbackTitle && <div className="font-mono text-xs uppercase tracking-widest" style={{ color: accent }}>{fallbackTitle}</div>}
        {fallbackText && <div className="mt-1 text-sm text-white/70 max-w-sm">{fallbackText}</div>}
      </div>
    );
  }
  if (kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={fallbackTitle ?? ""} className={className} onError={() => setFailed(true)} />;
  }
  return (
    <video
      src={src}
      poster={poster}
      className={className}
      autoPlay={autoPlay}
      loop={loop}
      controls={controls}
      muted={muted}
      playsInline
      onError={() => setFailed(true)}
    />
  );
}

export function Avatar({ id, name, accent, emoji, size = 64 }: { id: string; name: string; accent: string; emoji: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div
        className="rounded-full flex items-center justify-center font-bold shrink-0"
        style={{ width: size, height: size, background: `radial-gradient(circle at 30% 30%, ${accent}, #111)`, fontSize: size * 0.4 }}
        aria-label={name}
      >
        {emoji}
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/media/avatars/${id}.png`}
      alt={name}
      width={size}
      height={size}
      className="rounded-full object-cover shrink-0"
      style={{ width: size, height: size, border: `2px solid ${accent}` }}
      onError={() => setFailed(true)}
    />
  );
}
