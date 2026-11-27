/** Centralised media manifest. Drop files into /public/media/... with these names; absent files fall back gracefully. */
import type { FriendId } from "@/lib/game-engine/types";

export const media = {
  avatar: (id: FriendId) => `/media/avatars/${id}.png`,
  meme: (id: FriendId) => `/media/memes/${id}.mp4`,
  memePoster: (id: FriendId) => `/media/memes/${id}-poster.png`,
  /** optional per-mission opening/victory clips */
  opening: (id: FriendId) => `/media/memes/${id}-opening.mp4`,
  victory: (id: FriendId) => `/media/memes/${id}-victory.mp4`,
  song: "/media/song/finale.mp3",
  lyrics: "/media/song/finale.lrc",
  groupVideo: "/media/finale/group.mp4",
  narratorIntro: "/media/finale/intro.mp4",
};
