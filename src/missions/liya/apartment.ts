/** Fictional apartment floor plan (Benjamin the corgi lives here) (SVG units, viewBox 0 0 400 300). Pure data. */
import { DOG_NAME } from "./content";

export interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  /** where the dog sits when this room is the target */
  dog: { x: number; y: number };
}

export interface Spot {
  id: string;
  room: string;
  label: string;
  icon: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** envelope sector id (puzzles.ts ENVELOPES) hidden here */
  envelope?: string;
  /** a postcard (memory id) hidden here — found by the hunt itself */
  postcard?: string;
  /** the final letter lives here */
  final?: boolean;
  /** what you find if there's nothing useful */
  decoy?: string;
  /** what the dog smells when this is the next target */
  smell?: string;
  /** the object you pick up here during the Чёрный ящик question */
  item: string;
}

export const VIEW = { w: 400, h: 300 };

export const ROOMS: Room[] = [
  { id: "bedroom", name: "Bedroom", x: 6, y: 6, w: 134, h: 140, fill: "#efd9c9", dog: { x: 112, y: 92 } },
  { id: "living", name: "Living room", x: 140, y: 6, w: 160, h: 140, fill: "#f3e3c3", dog: { x: 205, y: 70 } },
  { id: "balcony", name: "Balcony", x: 300, y: 6, w: 94, h: 140, fill: "#dfe8d4", dog: { x: 328, y: 70 } },
  { id: "hallway", name: "Hallway", x: 6, y: 146, w: 174, h: 148, fill: "#e9dcc7", dog: { x: 110, y: 172 } },
  { id: "kitchen", name: "Kitchen", x: 180, y: 146, w: 214, h: 148, fill: "#e3ebe6", dog: { x: 356, y: 252 } },
];

export const SPOTS: Spot[] = [
  // living room
  { id: "bookshelf", item: "a dictionary nobody returned", room: "living", label: "Bookshelf", icon: "📚", x: 148, y: 12, w: 92, h: 32, envelope: "env1",
    smell: "old paper, dust jackets and a dictionary nobody returned" },
  { id: "sofa", item: "a 2014 bus ticket", room: "living", label: "Sofa cushions", icon: "🛋️", x: 160, y: 104, w: 100, h: 32,
    decoy: "Three coins, a hair tie and a 2014 bus ticket. Not a memory — just archaeology." },
  { id: "tv", item: "a remote with no batteries", room: "living", label: "TV stand", icon: "📺", x: 246, y: 50, w: 46, h: 30,
    decoy: "A remote with no batteries. A classic of the genre." },
  // kitchen
  { id: "drawer", item: "a teaspoon", room: "kitchen", label: "Cutlery drawer", icon: "🍴", x: 196, y: 154, w: 70, h: 26,
    decoy: "Forks, spoons and one teaspoon that clearly came home from a café abroad." },
  { id: "dogfood", item: "a tin of dog food", room: "kitchen", label: "Dog-food cupboard", icon: "🥫", x: 274, y: 154, w: 70, h: 26,
    decoy: `${DOG_NAME} stares at you with enormous hope. It is just dog food. ${DOG_NAME} disagrees.` },
  { id: "fridge", item: "a fridge magnet", room: "kitchen", label: "Fridge magnets", icon: "🧲", x: 352, y: 154, w: 36, h: 56,
    decoy: "Magnets from places you haven't been yet. Noted for future trips." },
  { id: "table", item: "a cup of cold tea", room: "kitchen", label: "Kitchen table", icon: "🍵", x: 226, y: 214, w: 96, h: 52,
    decoy: "Half a cup of cold tea and a marked essay: ‘Very good, but watch your apostrophes.’" },
  // hallway
  { id: "rug", item: "a muddy tennis ball", room: "hallway", label: "Under the rug", icon: "🧶", x: 52, y: 196, w: 92, h: 40,
    decoy: `A muddy tennis ball. ${DOG_NAME} would like it back immediately.` },
  { id: "coats", item: "one of seven scarves", room: "hallway", label: "Coat rack", icon: "🧥", x: 14, y: 154, w: 52, h: 26,
    decoy: "Seven scarves for one neck. A tutor's travel kit, clearly." },
  { id: "shoes", item: "a lonely sock", room: "hallway", label: "Shoe cabinet", icon: "👟", x: 112, y: 246, w: 60, h: 42,
    decoy: `Walking shoes and a single sock. ${DOG_NAME} has strong feelings about this sock.`,
    smell: "walking shoes… and one very interesting sock" },
  // balcony
  { id: "dogbed", item: "a chewed squeaky toy", room: "balcony", label: "Dog bed", icon: "🐶", x: 310, y: 86, w: 76, h: 50, postcard: "m4",
    smell: "…itself. Obviously. But also a postcard, under the blanket" },
  { id: "plant", item: "a very supportive houseplant", room: "balcony", label: "Plant pot", icon: "🪴", x: 308, y: 14, w: 36, h: 36,
    decoy: "A very supportive houseplant. It did NOT raise the Subject, despite what the AI believes." },
  { id: "chair", item: "sunglasses", room: "balcony", label: "Deck chair", icon: "🪑", x: 350, y: 14, w: 38, h: 54,
    decoy: "Sunglasses and a paperback with a postcard as a bookmark — blank. Teasing." },
  // bedroom
  { id: "suitcase", item: "a bundle of luggage tags", room: "bedroom", label: "Old suitcase", icon: "🧳", x: 14, y: 100, w: 76, h: 40, final: true,
    smell: "luggage tags, airport air and something written by hand" },
  { id: "bed", item: "a lost earring", room: "bedroom", label: "Under the bed", icon: "🛏️", x: 14, y: 14, w: 72, h: 78,
    decoy: "Dust, a lost earring and a vocabulary flash card: ‘SERENDIPITY’." },
  { id: "bedside", item: "a tube of hand cream", room: "bedroom", label: "Bedside drawer", icon: "🗄️", x: 92, y: 14, w: 42, h: 34,
    decoy: "Hand cream, a passport-sized photo and an alarm set for 05:40. Airport energy." },
];

export const ENTRANCE = { x: 90, y: 292 };

export const spotById = (id: string) => SPOTS.find((s) => s.id === id);
export const roomById = (id: string) => ROOMS.find((r) => r.id === id)!;
export const envelopeSpot = (envelopeId: string) => SPOTS.find((s) => s.envelope === envelopeId)!;
export const POSTCARD_SPOTS = SPOTS.filter((s) => s.postcard);
/** Spots Benjamin leads to during the hunt, in order. */
export const HUNT_SPOTS = SPOTS.filter((s) => s.envelope || s.postcard);
export const FINAL_SPOT = SPOTS.find((s) => s.final)!;

export function roomCenter(roomId: string) {
  const r = roomById(roomId);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Paw print positions along a straight line, alternating left/right. */
export function pawTrail(from: { x: number; y: number }, to: { x: number; y: number }, step = 13) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  const n = Math.max(1, Math.floor(len / step));
  const ux = dx / len, uy = dy / len;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) * step;
    const side = i % 2 === 0 ? 1 : -1;
    return { x: from.x + ux * t - uy * 3.5 * side, y: from.y + uy * t + ux * 3.5 * side, angle };
  });
}
