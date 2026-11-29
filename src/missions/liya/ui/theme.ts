export const INK = "#3b2a1a";
export const PAPER = "#f6eedb";
export const TERRACOTTA = "#c8553d";
export const TEAL = "#2a7f7f";
export const MUSTARD = "#e0a526";
/** Fraunces (bundled locally) — readable on every phone; used italic for the "handwritten" bits. */
export const HAND = "var(--ff-display), Georgia, serif";
export const SERIF = "var(--ff-display), Georgia, 'Times New Roman', serif";
export const TYPE = "var(--ff-label), 'Courier New', Courier, monospace";

export const paperBg = {
  backgroundColor: "#efe4cc",
  backgroundImage:
    "radial-gradient(circle at 20% 10%, rgba(255,255,255,.55), transparent 40%), radial-gradient(circle at 85% 80%, rgba(160,110,60,.12), transparent 45%), repeating-linear-gradient(45deg, rgba(120,80,40,.025) 0 2px, transparent 2px 6px)",
} as const;
