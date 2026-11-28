"use client";
import { useEffect, useState } from "react";
import { Pixel } from "@/components/pixel/Pixel";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import type { FriendId } from "@/lib/game-engine/types";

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
  fallbackSprite,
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
  /** pixel sprite name shown instead of the emoji in the fallback card */
  fallbackSprite?: string;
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
        className={`relative rounded-[3px] border border-[var(--line)] bg-[#100c08] flex flex-col items-center justify-center text-center p-4 ${className}`}
        data-testid="media-fallback"
      >
        <div className="absolute inset-0 crt-lines pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: accent, opacity: 0.8 }} />
        <div className="relative mb-2">
          {fallbackSprite ? <Pixel sprite={fallbackSprite} scale={4} /> : <span className="text-4xl">{fallbackEmoji}</span>}
        </div>
        {fallbackTitle && <div className="relative label" style={{ color: accent }}>{fallbackTitle}</div>}
        {fallbackText && <div className="relative mt-1 font-crt text-[19px] leading-tight text-phosphor/90 max-w-md">{fallbackText}</div>}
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

/**
 * Portrait in a small museum frame. A real photo at /media/avatars/{id}.png wins;
 * otherwise the friend's pixel emblem is shown (never a broken image).
 */
const avatarProbe = new Map<string, boolean>();

export function Avatar({ id, name, accent, emoji, size = 64 }: { id: string; name: string; accent: string; emoji: string; size?: number }) {
  const src = `/media/avatars/${id}.png`;
  // Probe the photo off-DOM first so a missing file never shows up as a broken <img>.
  const [ok, setOk] = useState<boolean>(() => avatarProbe.get(src) ?? false);
  useEffect(() => {
    if (avatarProbe.has(src)) {
      setOk(avatarProbe.get(src)!);
      return;
    }
    let alive = true;
    const img = new Image();
    img.onload = () => {
      avatarProbe.set(src, true);
      if (alive) setOk(true);
    };
    img.onerror = () => avatarProbe.set(src, false);
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  const failed = !ok;
  const frame = {
    width: size,
    height: size,
    border: `2px solid ${accent}`,
    boxShadow: "inset 0 0 0 2px #0f0c08, 3px 3px 0 rgba(0,0,0,.45)",
  };
  if (failed) {
    const emblem = FRIEND_SPRITES[id as FriendId]?.emblem;
    return (
      <div
        className="relative flex items-center justify-center shrink-0 rounded-[3px] overflow-hidden"
        style={{ ...frame, background: `color-mix(in srgb, ${accent} 16%, #120e09)` }}
        role="img"
        aria-label={name}
      >
        {emblem ? <Pixel sprite={emblem} size={Math.round(size * 0.8)} /> : <span style={{ fontSize: size * 0.4 }}>{emoji}</span>}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className="rounded-[3px] object-cover shrink-0"
      style={frame}
      onError={() => setOk(false)}
    />
  );
}
