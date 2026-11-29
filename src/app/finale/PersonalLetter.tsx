"use client";
import type { FriendId } from "@/lib/game-engine/types";
import { FRIENDS } from "@/content/friends";
import { Avatar } from "@/components/media/MediaSlot";

/** True when the organizer has not written this message yet — never show such text to guests. */
export function isPlaceholder(text: string | undefined) {
  return !text || !text.trim() || /\[ORGANIZER/i.test(text);
}

/** One friend's personal appreciation letter. Newlines / paragraphs are preserved. */
export function PersonalLetter({ id }: { id: FriendId }) {
  const f = FRIENDS[id];
  return (
    <div className="paper p-5 sm:p-6" style={{ borderTop: `4px solid ${f.accent}` }} data-testid="personal-letter">
      <div className="flex items-center gap-3">
        <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={52} />
        <div>
          <div className="font-mono text-[11px] tracking-[0.2em] uppercase text-paper-ink/60">Personal file · for</div>
          <div className="font-display font-semibold text-2xl leading-tight">{f.name}</div>
        </div>
      </div>
      <p className="mt-4 font-display text-[17px] leading-relaxed whitespace-pre-line">
        {isPlaceholder(f.appreciation) ? "(This message will be delivered in person.)" : f.appreciation}
      </p>
    </div>
  );
}
