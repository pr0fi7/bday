/**
 * ✏️ EDITABLE (organizer): the warm card shown between stage II (pie) and stage III (raven letter).
 * This is the sincere 10% of the mission — written from the birthday person's point of view.
 * `sincere` = the personal part; `bridge` = how it connects to the letter game; `recipe` = the
 * three-part letter shape (keep it in sync with stage III's goal line, which reads RAVEN_GOAL below).
 */
export const BRIDGE = {
  title: "Before the last contract…",
  sincere: [
    "Valeriia, I really value your emotional intelligence — it's rare, and it's really valuable.",
    "You taught me that saying what you feel — clearly, kindly — fixes more than any sword. It changed how I talk to the people I love.",
  ],
  signature: "— the birthday boy",
  bridge: [
    "Which is exactly why this last monster needs you, not your racket. The dragon isn't evil — it's hurt: nobody ever invited it to the buffet.",
    "Swords won't work. Snacks won't work. A clear letter will.",
  ],
  /** extra line shown only if the player actually tried the snack pouch */
  triedSnacks: "(Yes, we saw the snack attempts 🍫. Noted. Ineffective.)",
  recipe: ["❤️ Name the feeling", "🏺 Say why", "🌙 Say what you'd like", "🕊️ No blame"],
  button: "Write to the dragon ✒️",
};

/** Stage III goal line on screen — same recipe as the card above. */
export const RAVEN_GOAL = "It's hurt, not evil. Write it a letter: name your feeling, say why, say what you'd like — no blame.";
