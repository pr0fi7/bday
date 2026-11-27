import { FRIEND_IDS, type FriendId, type GridPosition } from "./types";

/** ORGANIZER-ONLY: which friend holds which fragment. Revealed to players only via mission rewards. */
export const FRAGMENTS: Record<FriendId, { fragment: string; grid: GridPosition }> = {
  yaroslav_taiwan: { fragment: "B", grid: { row: 1, col: 1 } },
  dmitrii: { fragment: "R", grid: { row: 1, col: 2 } },
  maxim: { fragment: "X", grid: { row: 1, col: 3 } },
  borys: { fragment: "P", grid: { row: 2, col: 1 } },
  olya: { fragment: "D", grid: { row: 2, col: 2 } },
  yaroslav_trader: { fragment: "W", grid: { row: 2, col: 3 } },
  valeria: { fragment: "W", grid: { row: 3, col: 1 } },
  myroslav: { fragment: "H", grid: { row: 3, col: 2 } },
  liya: { fragment: "U", grid: { row: 3, col: 3 } },
};

export function caesarShift(text: string, shift: number): string {
  return text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((((ch.charCodeAt(0) - base + shift) % 26) + 26) % 26) + base);
  });
}

/** Grid in reading order (row 1 col 1 .. row 3 col 3). */
export function gridInReadingOrder(): FriendId[] {
  return [...FRIEND_IDS].sort((a, b) => {
    const ga = FRAGMENTS[a].grid, gb = FRAGMENTS[b].grid;
    return ga.row - gb.row || ga.col - gb.col;
  });
}

export function encryptedMessage(): string {
  return gridInReadingOrder().map((id) => FRAGMENTS[id].fragment).join("");
}

export function decodedMessage(): string {
  return caesarShift(encryptedMessage(), -3);
}

/** Corners in reading order of the decoded grid -> A=1..Z=26 -> last digit. */
export function vaultCodeFromDecoded(decoded: string): string {
  const corners = [decoded[0], decoded[2], decoded[6], decoded[8]];
  return corners.map((c) => String((c.toUpperCase().charCodeAt(0) - 64) % 10)).join("");
}

export function vaultCode(): string {
  return vaultCodeFromDecoded(decodedMessage());
}

export function normalizeMessage(s: string) {
  return s.toUpperCase().replace(/[^A-Z]/g, "");
}
