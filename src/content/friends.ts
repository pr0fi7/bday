/**
 * EDITABLE CONTENT — all friend-facing texts live here.
 * Change names, messages and themes freely; game logic does not depend on these strings.
 * Friends are listed in grid order only; this is NOT a ranking.
 */
import type { FriendId } from "@/lib/game-engine/types";

export interface FriendContent {
  id: FriendId;
  name: string;
  /** Used for manual completion codes, e.g. OLYA-XXXXXX. Keep unique, A-Z only. */
  codePrefix: string;
  missionTitle: string;
  missionTagline: string;
  /** Short fake-official dossier line shown on the hub. */
  dossier: string;
  /** What the AI "lost" about this influence (shown before completion). */
  corruptedRecord: string;
  /** The identity trait restored when the mission is completed. */
  identityTheme: string;
  /** Sincere message from the birthday person. Shown in the finale only. */
  appreciation: string;
  /** Text shown when the AI's opening media hook plays. */
  openingHook: string;
  /** Absurd interruption messages a mission may trigger mid-game. */
  interruptions: string[];
  /** Text shown with the victory media. */
  victoryLine: string;
  /** Extra clue revealed by this mission's reward, if any (spoilers gated by completion). */
  rewardClue?: string;
  /** Accent colour for cards. */
  accent: string;
  emoji: string;
}

export const FRIENDS: Record<FriendId, FriendContent> = {
  olya: {
    id: "olya",
    name: "Olha",
    codePrefix: "OLYA",
    missionTitle: "The Investment Committee",
    missionTagline: "€100,000. Three startups. One of them is lying about a zero.",
    dossier: "Clearance: PRIVATE EQUITY. Known to read footnotes for pleasure.",
    corruptedRecord: "RECORD DAMAGED: source of 'ambition' module not found. AI assumes ambition was downloaded for free.",
    identityTheme: "Ambition, persistence and striving toward goals. Her determination inspired him when he questioned his direction.",
    appreciation:
      "Olha — at a time when I was questioning my own direction, your determination inspired me. The way you set goals and keep working toward them — with ambition and real persistence — made me want to aim higher too. Thank you for showing me what persistence actually looks like.",
    openingHook: "THE FUND HAS €100,000 AND ZERO JUDGEMENT. A Senior Associate has been summoned.",
    interruptions: [
      "📣 URGENT: The AI tried to invest the whole fund in a hamster NFT. The transaction was blocked by common sense.",
      "📣 The founder of Pawbnb is calling. He would like to discuss 'vibes-based revenue'.",
    ],
    victoryLine: "Term sheet signed. The AI has learned the word 'diligence' and refuses to stop using it.",
    rewardClue:
      "INVESTMENT MEMO, APPENDIX Z: Vault protocol. Take the four CORNERS of the decoded grid in reading order. Convert each letter to its number (A=1 … Z=26). Keep only the LAST digit of each number. That is the vault code.",
    accent: "#d4af37",
    emoji: "📈",
  },
  dmitrii: {
    id: "dmitrii",
    name: "Dmytrii",
    codePrefix: "DIMA",
    missionTitle: "The Mountain Leader Exam",
    missionTagline: "Five hikers. Two beginners. One closed path. Deadline 16:45.",
    dossier: "Clearance: ALPINE. Can read contour lines faster than menus.",
    corruptedRecord: "RECORD DAMAGED: AI believes the Subject discovered climbing by falling up a staircase.",
    identityTheme: "Openness, exploration and trying new experiences. He introduced him to climbing.",
    appreciation:
      "Dmytrii — you introduced me to climbing, and with it to a simple idea: go and see what is up there. Your openness to exploring and to trying new things is something I keep carrying with me. Thank you for the rope and the curiosity.",
    openingHook: "ACHTUNG. Die Prüfungskommission ist da. The AI has packed only a lanyard and confidence.",
    interruptions: [
      "📣 BERGWACHT BULLETIN: A marmot has filed a formal complaint about your route.",
      "📣 One of the beginners asks if the summit has Wi-Fi. Please remain professional.",
    ],
    victoryLine: "Prüfung bestanden. Everyone is home before dark, including the marmot.",
    rewardClue:
      "MAP MARGIN NOTE: Fragments are filed on a 3×3 grid, read like a book — row by row, left to right. Your fragment belongs on the TOP row, MIDDLE column.",
    accent: "#3fa34d",
    emoji: "🏔️",
  },
  yaroslav_trader: {
    id: "yaroslav_trader",
    name: "Yaro",
    codePrefix: "YTRD",
    missionTitle: "Market Crash",
    missionTagline: "$10,000. Real 2025 prices. No look-ahead. No excuses.",
    dossier: "Clearance: QUANT. Has a spreadsheet for choosing a spreadsheet.",
    corruptedRecord: "RECORD DAMAGED: AI believes all decisions were made by flipping a hryvnia coin.",
    identityTheme: "Careful research, analytical thinking, weighing trade-offs, controlling risk — and calm decisions.",
    appreciation:
      "Yaro — you showed me how to slow down: research carefully, weigh the trade-offs, keep the risk under control, and only then decide — calmly. That analytical way of thinking has saved me from many bad decisions (and led to a few good ones). Thank you.",
    openingHook: "MARKETS ARE OPEN. The AI has already shorted its own confidence.",
    interruptions: [
      "📣 BREAKING: A cousin on Telegram says this stock 'definitely goes to the moon'. Analyst ignores him.",
      "📣 Compliance reminder: 'vibes' is not a valid risk model.",
    ],
    victoryLine: "Return achieved without blowing up. The AI quietly closes its 47 meme-stock tabs.",
    accent: "#26a69a",
    emoji: "📊",
  },
  borys: {
    id: "borys",
    name: "Borys",
    codePrefix: "BORY",
    missionTitle: "AI Password Guardian",
    missionTagline: "NORA guards the archive. NORA has a few… design decisions.",
    dossier: "Clearance: ROOT. Learns frameworks faster than they get deprecated. Judoka.",
    corruptedRecord: "RECORD DAMAGED: AI believes the Subject learned to code by staring at a router.",
    identityTheme: "Fast learning, programming, AI and constant self-improvement — and practising judo together.",
    appreciation:
      "Borys — the speed at which you learn things (programming, AI, anything) is honestly unfair, and the way you keep improving yourself pushed me to learn faster and build more. And on the tatami, practising judo together, you make me better. Thank you for the drive and for the throws.",
    openingHook: "SECURITY CONSOLE ONLINE. NORA has been instructed to never reveal the secret. NORA was instructed by an intern.",
    interruptions: [
      "📣 NORA is updating. Please do not turn off your Babushka.",
      "📣 SECURITY NOTICE: Someone tried the password 'password'. It was not 'password'. Probably.",
    ],
    victoryLine: "Archive credential extracted. NORA has been sent to a mandatory security seminar.",
    rewardClue:
      "DECRYPTION NOTE (recovered from NORA's export): The archive letters were encrypted by shifting each letter FORWARD by 3 (Caesar). To decrypt, shift every letter BACK by 3 (D→A, E→B, …, A→X).",
    accent: "#00e5ff",
    emoji: "🤖",
  },
  yaroslav_taiwan: {
    id: "yaroslav_taiwan",
    name: "Yaroslav",
    codePrefix: "YTWN",
    missionTitle: "The Missing Film",
    missionTagline: "Corrupted footage from Taipei. Director's notes in 繁體中文.",
    dossier: "Clearance: CREATIVE DIRECTOR. Speaks Chinese. Owns at least one dramatic coat.",
    corruptedRecord: "RECORD DAMAGED: AI believes all creativity was produced by a default template.",
    identityTheme: "Creativity and the courage to pursue unconventional plans: Chinese, Taiwan, modeling, a video-editing startup.",
    appreciation:
      "Yaroslav — you showed me that you are allowed to want unusual things and to go after them seriously. Chinese, Taiwan, modeling, your video-editing startup — you build your own path instead of picking one from a list. That gave me courage to do the same. Thank you.",
    openingHook: "FOOTAGE CORRUPTED. The AI tried to edit it in Paint. Please help.",
    interruptions: [
      "📣 The client wants the logo bigger. There is no logo.",
      "📣 RENDER ESTIMATE: 4 hours. Just kidding. Probably.",
    ],
    victoryLine: "EXPORT COMPLETE. A modelling agency has called. Twice.",
    accent: "#ff4d6d",
    emoji: "🎬",
  },
  liya: {
    id: "liya",
    name: "Liia",
    codePrefix: "LIYA",
    missionTitle: "The Keeper of Memories",
    missionTagline: "The apartment hides four memories. Benjamin the corgi knows where.",
    dossier: "Clearance: FAMILY (permanent). English tutor, traveller, dog diplomat.",
    corruptedRecord: "RECORD DAMAGED: AI believes the Subject was raised by a very supportive houseplant.",
    identityTheme: "Persistent support, a long shared history, family and belonging.",
    appreciation:
      "Liia — you have been there for my whole life, supporting me again and again. So much of our history is shared: the bicycle trip to Zolote Runo back in Kurakhove, the Ardennes with Benjamin, the Camino de Santiago, driving to Paris for New Year. With you I always know where I belong. You are an essential person in my life, and I don't say it often enough: thank you, sister.",
    openingHook: "ARCHIVE BREACH: four memories have escaped into an apartment. A corgi has been deployed.",
    interruptions: [
      "📣 Benjamin has found a sock. The sock is not a clue. Benjamin disagrees.",
      "📣 GRAMMAR POLICE: someone wrote 'could of'. An English tutor has been alerted.",
    ],
    victoryLine: "All memories restored. Benjamin receives an honorary passport stamp.",
    accent: "#f4a261",
    emoji: "🐾",
  },
  valeria: {
    id: "valeria",
    name: "Valeriia",
    codePrefix: "VALE",
    missionTitle: "The Witcheress of the Nile",
    missionTagline: "A sulky sand-dragon stole the Grand Rotana dessert buffet. Win it back.",
    dossier: "Clearance: MONSTER HUNTER (snacks division). Forehand: lethal. Known weaknesses: apple pie, sushi, Kinder Bueno.",
    corruptedRecord: "RECORD DAMAGED: AI believes feelings are communicated via loading bars.",
    identityTheme: "Communication: saying what you feel, need and think, clearly and openly — and the experiences they shared.",
    appreciation:
      "Valeriia — you helped me learn to communicate what I feel, what I need and what I think, more clearly and more openly. That has stayed with me. And the experiences we shared are some of my favourite chapters. Thank you for all of it.",
    openingHook: "SHARM EL-SHEIKH, GRAND ROTANA — 14:00. The entire dessert buffet has been abducted by a sand-dragon. Witnesses say it was sulking.",
    interruptions: [
      "📣 BREAKING: the Grand Rotana lifeguard has declared the dragon 'technically a guest'. It now has a wristband.",
      "📣 The hotel bard is composing 'A Song of Pie and Ice'. It has 47 verses. All of them about crust.",
    ],
    victoryLine: "The dragon returns the buffet, says \"I felt left out\" — and books snorkelling with everyone tomorrow.",
    accent: "#9b5de5",
    emoji: "🐉",
  },
  myroslav: {
    id: "myroslav",
    name: "Myro",
    codePrefix: "MYRO",
    missionTitle: "The Final Rally",
    missionTagline: "Fifth set, 14:14. Fix the rotation, read the block, win by two.",
    dossier: "Clearance: CENTRE COURT. High-level volleyball. Vertical jump: classified.",
    corruptedRecord: "RECORD DAMAGED: AI has filed 'laughing until it hurts' and 'feeling completely at ease' as hardware faults.",
    identityTheme: "Kindness, humor, and the comfort of being completely at ease with someone.",
    /** Multi-paragraph: the finale must render newlines (white-space: pre-line). */
    appreciation:
      "Myro — what I really appreciate about you is how genuinely kind you are.\n\nYou're also incredibly funny, and I always feel comfortable spending time with you.\n\nI think that's a quality people sometimes underestimate: being around someone with whom you can simply relax, laugh, and enjoy yourself.\n\nThat's what I appreciate about our friendship, and I'm really glad to have you in my life.",
    openingHook: "FIFTH SET, 14:14. The AI drew the reception on a whiteboard. It drew it upside down.",
    interruptions: [
      "📣 The referee requests that the AI stop serving with its feet.",
      "📣 Crowd chant detected: 'MY-RO! MY-RO! MY-RO!'",
    ],
    victoryLine: "TIEBREAK WON. The commentator has lost his voice.",
    accent: "#ffb703",
    emoji: "🏐",
  },
  maxim: {
    id: "maxim",
    name: "Maksym",
    codePrefix: "MAXM",
    missionTitle: "The Council of Nine",
    missionTagline: "€100,000, one historic cinema, four groups who all want it.",
    dossier: "Clearance: COUNCIL. Social sciences, debate, board games, movies. Will defend you in an argument.",
    corruptedRecord: "RECORD DAMAGED: AI believes the Subject arrived in Belgium by accident, via a wrong tram.",
    identityTheme: "Friends since school in Ukraine; a big influence on his path to Belgium; kind, principled, stands up for himself and others.",
    appreciation:
      "Maksym — we go back to school in Ukraine, and I honestly wonder whether I would have ended up in Belgium without you. I admire how you combine real kindness and strong principles with the strength to stand up for yourself and for other people. That combination is rare, and I learned a lot from it just by being your friend. Thank you.",
    openingHook: "EMERGENCY COUNCIL SESSION. The AI has proposed turning the cinema into a parking lot. It was booed.",
    interruptions: [
      "📣 BREAKING (Town Gazette): local pigeon declares candidacy.",
      "📣 A resident has brought a 47-page printed complaint. It is in Comic Sans.",
    ],
    victoryLine: "MOTION CARRIED. The cinema survives. The pigeon concedes graciously.",
    accent: "#e63946",
    emoji: "🏛️",
  },
};
