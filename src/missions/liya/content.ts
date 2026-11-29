/**
 * LIIA — THE KEEPER OF MEMORIES · CONTENT (real memories supplied by the organizer).
 *
 * Rules for edits: keep exactly FOUR memories, unique simple ids. Never invent facts:
 *  • `when` is the label players see; `sortKey` only orders the timeline (approximate is fine).
 *  • `lat`/`lon` are APPROXIMATE map markers (a region / a route's destination), not exact spots.
 *  • `photo: null` => an illustrated postcard is drawn instead (no unrelated stock photo).
 */

export interface MemoryMedia {
  kind: "image" | "video";
  src: string;
  poster?: string;
  alt: string;
  /** short caption shown under the media (no invented facts) */
  caption: string;
  /** optional CSS filter (e.g. lift a very dark night photo) */
  tone?: string;
}

export interface Memory {
  /** stable id, letters/digits only */
  id: string;
  title: string;
  /** place name shown once pinned */
  place: string;
  /** short map label (≤ 12 chars) */
  mapLabel: string;
  country: string;
  /** what the marker stands for, e.g. "approx. — the Kurakhove area" */
  markerNote: string;
  /** approximate marker position */
  lat: number;
  lon: number;
  /** visible date label */
  when: string;
  /** explicit chronological sort key (decimal year, approximate) */
  sortKey: number;
  /** the clue on the photo's ticket/label in the timeline (year/season — deducible) */
  ticket: string;
  /** the handwritten message on the back of the postcard (verbatim from the organizer) */
  message: string;
  emoji: string;
  color: string;
  /** main photo, or null for the illustrated postcard */
  photo: MemoryMedia | null;
  /** CSS object-position for the main photo */
  focus?: string;
  extras: MemoryMedia[];
}

export const DOG_NAME = "Benjamin";
export const DOG_KIND = "corgi";
export const SISTER = "Liia";

const M = "/media/missions/liya";

export const MEMORIES: Memory[] = [
  {
    id: "m1",
    title: "Our Little Bicycle Expedition",
    place: "Zolote Runo, Kurakhove",
    mapLabel: "Kurakhove",
    country: "Ukraine",
    markerNote: "approx. — the Kurakhove area, eastern Ukraine",
    lat: 47.98,
    lon: 37.28,
    when: "approx. 2016",
    sortKey: 2016,
    ticket: "🚲 Bicycle trip · about ten years ago (≈ 2016)",
    message:
      "Remember our bicycle trip to Zolote Runo in Kurakhove? It was one of those moments from our life in Ukraine that I still remember years later. Just the two of us, a bicycle trip, and a memory that stayed with me.",
    emoji: "🚲",
    color: "#d9a21b",
    photo: null,
    extras: [],
  },
  {
    id: "m2",
    title: "Paris by Car",
    place: "Paris",
    mapLabel: "Paris",
    country: "France",
    markerNote: "Paris",
    lat: 48.86,
    lon: 2.35,
    when: "New Year 2025–2026",
    sortKey: 2025.99,
    ticket: "🚗 Road trip · New Year's Eve 2025 → 2026",
    message:
      "Another year, another adventure together. This time, a road trip to Paris. I love that, even after all the changes in our lives, we're still making new memories together.",
    emoji: "🗼",
    color: "#2f4f8f",
    photo: {
      kind: "image",
      src: `${M}/paris-night.jpg`,
      alt: "A Paris street at night: a line of cars with red tail lights and the lit-up Eiffel Tower at the end of the road.",
      caption: "Paris at night, the Eiffel Tower lit up at the end of the street.",
      tone: "brightness(1.6) contrast(1.05)",
    },
    focus: "50% 55%",
    extras: [
      {
        kind: "image",
        src: `${M}/paris-street.jpg`,
        alt: "A Paris street with festive lights in the trees and Haussmann-style buildings.",
        caption: "Festive lights in the trees on a Paris street.",
      },
    ],
  },
  {
    id: "m3",
    title: "The Camino",
    place: "Santiago de Compostela",
    mapLabel: "Santiago",
    country: "Spain",
    markerNote: "Santiago de Compostela — where the Camino ends (the route itself is longer)",
    lat: 42.88,
    lon: -8.54,
    when: "Summer 2025",
    sortKey: 2025.5,
    ticket: "🐚 Camino de Santiago · summer 2025",
    message:
      "Our Camino de Santiago trip is another chapter of our shared story. From the bicycle adventures back in Ukraine to the Camino in Spain, we've had quite a journey together.",
    emoji: "🐚",
    color: "#2a7f7f",
    photo: {
      kind: "image",
      src: `${M}/camino-santiago.jpg`,
      alt: "The Cathedral of Santiago de Compostela with pilgrims in the square in front of it.",
      caption: "The cathedral in Santiago de Compostela, with pilgrims.",
    },
    focus: "50% 35%",
    extras: [
      {
        kind: "video",
        src: `${M}/camino-coast.mp4`,
        poster: `${M}/camino-coast-poster.jpg`,
        alt: "A pilgrim with a scallop shell on her backpack looking out at the Atlantic coast.",
        caption: "On the Camino: a scallop shell on the backpack, the Atlantic ahead.",
      },
    ],
  },
  {
    id: "m4",
    title: "Three Travelers, Four Paws",
    place: "The Ardennes",
    mapLabel: "Ardennes",
    country: "Belgium",
    markerNote: "approx. — the Ardennes region, Belgium",
    lat: 50.25,
    lon: 5.6,
    when: "October 2024",
    sortKey: 2024.8,
    ticket: "🐾 With Benjamin · October 2024",
    message:
      "Our trip to the Ardennes with Benjamin, our corgi. A memory that belongs to all three of us. And, knowing Benjamin, he would probably insist that the entire trip was organized for him.",
    emoji: "🐕",
    color: "#b5532f",
    photo: {
      kind: "image",
      src: `${M}/ardennes-benjamin.jpg`,
      alt: "A smiling traveller on a train holding Benjamin the corgi, a mint-green suitcase beside her.",
      caption: "Benjamin, travelling in style — suitcase packed.",
    },
    focus: "40% 38%",
    extras: [],
  },
];

/** The letter in the old suitcase — FROM him TO Liia (verbatim, paragraphs kept). */
export const FINAL_LETTER = {
  greeting: "Dear Liia,",
  paragraphs: [
    "We've been through so much together.",
    "From riding our bikes to Zolote Runo in Kurakhove all those years ago, to the Ardennes with Benjamin, the Camino in Spain, and our New Year's trip to Paris.",
    "And those are just four memories out of so many.",
    "When I think about who made me the person I am, you're probably the biggest part of the answer.",
    "You've always been there for me. You've helped me, supported me, and stayed beside me through so many different stages of my life.",
    "I don't think I tell you often enough how much that means to me.",
    "I'm incredibly grateful that you're my sister, and I hope we'll have many more adventures together.",
    "Thank you for everything. I love you. ❤️",
  ],
};
