/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  LIYA — THE KEEPER OF MEMORIES · EDITABLE CONTENT FILE (ORGANIZER)       ║
 * ╠══════════════════════════════════════════════════════════════════════════╣
 * ║  Everything below marked "[ORGANIZER: replace]" is DEMO data.            ║
 * ║  Replace it with real shared memories. The puzzle logic adapts:          ║
 * ║   • the correct photo order is derived from `date` (oldest → newest)     ║
 * ║   • the map targets are derived from `lat` / `lon`                       ║
 * ║   • the map area grows automatically to include every destination        ║
 * ║  Rules: keep exactly FOUR memories; `id` must stay unique & simple.      ║
 * ║  `date` format: "YYYY-MM-DD HH:MM" (time optional).                      ║
 * ║  Photos are optional: drop files at public/media/missions/liya/photo-N.jpg║
 * ║  If a photo is missing, an illustrated polaroid is drawn instead.        ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

export interface Memory {
  /** stable id, letters/digits only */
  id: string;
  /** Destination as printed once the postcard is pinned. */
  city: string;
  country: string;
  /** Decimal degrees. North/East positive, South/West negative. */
  lat: number;
  lon: number;
  /** "YYYY-MM-DD HH:MM" — drives the timeline order. */
  date: string;
  /** Short title on the polaroid. */
  title: string;
  /** The handwritten message on the back of the postcard. */
  message: string;
  /** Landmark description clue printed on the postcard (do NOT name the city). */
  landmarkClue: string;
  /** Short riddle clue on the postcard. */
  riddle: string;
  /** What is printed on the ticket stub that came with the photo (free text). */
  ticketKind: string;
  /** Emoji drawn on the illustrated fallback polaroid + postcard front. */
  emoji: string;
  /** Postcard / stamp colour. */
  color: string;
  /** Optional photo; missing file => illustrated fallback. */
  photo: string;
}

export const DOG_NAME = "Biscuit"; // [ORGANIZER: replace] — the real dog's name, if there is one

export const IS_DEMO_CONTENT = true; // [ORGANIZER: set to false once real memories are in]

export const MEMORIES: Memory[] = [
  {
    id: "m1",
    city: "Lisbon", // [ORGANIZER: replace] DEMO destination
    country: "Portugal",
    lat: 38.72,
    lon: -9.14,
    date: "2019-07-14 18:32", // [ORGANIZER: replace]
    title: "[DEMO] Yellow tram, wrong stop", // [ORGANIZER: replace]
    message:
      "[ORGANIZER: replace with a real memory] DEMO: We took the tram up the hill, got off at the wrong stop and found the best view in the city anyway. You said that is how all good trips work.",
    landmarkClue: "A yellow tram rattles up impossible hills; a stone tower stands guard where the river meets the ocean.",
    riddle: "Seven hills, one custard tart per hill. Minimum.",
    ticketKind: "TRAM 28 · single ride",
    emoji: "🚋",
    color: "#e0a526",
    photo: "/media/missions/liya/photo-1.jpg",
  },
  {
    id: "m2",
    city: "Kraków", // [ORGANIZER: replace] DEMO destination
    country: "Poland",
    lat: 50.06,
    lon: 19.94,
    date: "2017-12-22 16:05", // [ORGANIZER: replace]
    title: "[DEMO] The trumpet that stops mid-note", // [ORGANIZER: replace]
    message:
      "[ORGANIZER: replace with a real memory] DEMO: Hot chocolate, a Christmas market, and a trumpet call from a church tower that stops halfway through every hour. We waited three times to be sure.",
    landmarkClue: "Every hour a trumpeter plays from a church tower above a huge market square — and stops in the middle of the tune.",
    riddle: "A dragon lives under the castle hill. Allegedly.",
    ticketKind: "MUSEUM · adult + 1 very patient sibling",
    emoji: "🎺",
    color: "#c8553d",
    photo: "/media/missions/liya/photo-2.jpg",
  },
  {
    id: "m3",
    city: "Edinburgh", // [ORGANIZER: replace] DEMO destination
    country: "Scotland, UK",
    lat: 55.95,
    lon: -3.19,
    date: "2021-08-09 21:10", // [ORGANIZER: replace]
    title: "[DEMO] Bagpipes at 9 pm", // [ORGANIZER: replace]
    message:
      "[ORGANIZER: replace with a real memory] DEMO: A castle on top of an old volcano, a thousand festival flyers and rain that could not decide what it wanted. You still found the one café that was open.",
    landmarkClue: "A castle sits on an extinct volcano; in August the whole city turns into a festival stage.",
    riddle: "Bring an umbrella. Then bring a second umbrella.",
    ticketKind: "FESTIVAL FRINGE · 1 admit",
    emoji: "🏰",
    color: "#2a7f7f",
    photo: "/media/missions/liya/photo-3.jpg",
  },
  {
    id: "m4",
    city: "Barcelona", // [ORGANIZER: replace] DEMO destination
    country: "Spain",
    lat: 41.39,
    lon: 2.17,
    date: "2023-04-02 11:47", // [ORGANIZER: replace]
    title: "[DEMO] The church that is still being built", // [ORGANIZER: replace]
    message:
      "[ORGANIZER: replace with a real memory] DEMO: We stared at a basilica that has been under construction since 1882 and agreed it is fine to take your time with big things.",
    landmarkClue: "A basilica that has been under construction since 1882; mosaic lizards and a beach in the same afternoon.",
    riddle: "Tapas for dinner at 10 pm is considered early.",
    ticketKind: "BASILICA · timed entry",
    emoji: "⛪",
    color: "#7b4fa0",
    photo: "/media/missions/liya/photo-4.jpg",
  },
];

/** The final hidden letter (shown after the timeline is reconstructed). */
export const FINAL_LETTER = {
  greeting: "Dear brother,", // [ORGANIZER: replace]
  paragraphs: [
    // [ORGANIZER: replace] — placeholder written from the organizer's note:
    // "She has been with him throughout his life, supporting him, helping him and remaining an essential person in his life."
    "If you are reading this, you found every postcard, pinned every place and put our story back in the right order. I am not surprised — I have watched you figure things out your whole life.",
    "I have been there for all of it: the small days and the big ones, the trips and the mistakes, the moments you needed help and the moments you only needed someone to sit next to you. That is not going to change.",
    "Wherever you go next, you can always send me a postcard. I will always write back.",
  ],
  signoff: "With love, always —", // [ORGANIZER: replace]
  signature: "Liya", // [ORGANIZER: replace]
  postscript: `P.S. ${DOG_NAME} helped. ${DOG_NAME} wants it on record that ${DOG_NAME} helped.`, // [ORGANIZER: replace]
};
