# WHO MADE ME WHO I AM? — The Identity Reconstruction Protocol

An interactive birthday mystery (29 Nov 2026): nine friends, nine mini-games, nine encrypted
memory fragments, one 3×3 cipher, one vault, one finale.

Next.js 15 · React 19 · TypeScript · Tailwind v4 · framer-motion · zustand · lightweight-charts ·
Vitest · Playwright. No paid service is required. No external AI API is required.

---

## 1. Run locally

```bash
npm install
npm run dev            # http://localhost:3000
```

Party mode on one laptop (recommended — faster and more robust than dev mode):

```bash
npm run build
npm run start -- -H 0.0.0.0 -p 3000
```

Phones on the same Wi-Fi then open `http://<laptop-ip>:3000/join` — the host screen shows the
exact URL and a QR code.

## 2. Routes

| Route | Who | What |
|---|---|---|
| `/` | everyone | Landing: choose host / join / organizer |
| `/host` | laptop on the TV | Cinematic intro, 9 portraits & statuses, fragment grid, decryption, vault, organizer controls |
| `/join` | each friend | Enter the 4-letter party code |
| `/play` | each friend | Mission picker + own progress + manual completion codes |
| `/mission/<id>` | each friend | The mini-game (ids: `olya dmitrii yaroslav_trader borys yaroslav_taiwan liya valeria myroslav maxim`) |
| `/finale` | host | Vault (code entry), reveal, group message, song with timed lyrics, appreciation cards |
| `/admin` | organizer (PIN `2911`, edit in `src/content/story.ts`) | Open any mission, force-complete, un-complete, reset, test finale, preview media, all hints |

Once organizer mode is unlocked in `/admin` (stored on that device), every mission header shows a red **GM SKIP** button.

## 3. Shared session — three levels of fallback

1. **Same server (default, no setup).** The host laptop runs `npm run start`; sessions live in the
   Node process memory. Everyone joins via the LAN URL.
2. **Supabase (optional, for Vercel / phones on mobile data).** Create a free project and run:
   ```sql
   create table wmm_sessions (
     code text primary key,
     state jsonb not null,
     updated_at timestamptz default now()
   );
   alter table wmm_sessions disable row level security;
   ```
   Then set env vars `SUPABASE_URL` and `SUPABASE_KEY` (service-role key — server side only, never
   `NEXT_PUBLIC_`). The badge on host/player screens shows `supabase` when active.
3. **No network at all.** Every finished mission shows a completion code such as `OLYA-7Q2K9C`.
   Read it out / type it into the host's "Manual code entry". Codes are verified, not trusted.

Single-device mode also works: play every mission on the host laptop itself.

## 4. Deploy to Vercel

1. Push the repo to GitHub, "Import project" on vercel.com (framework auto-detected, no build settings).
2. **Set `SUPABASE_URL` + `SUPABASE_KEY`** (see §3). Without them, Vercel's serverless instances do
   not share memory, so cross-device sync is unreliable — the manual codes still work.
3. Optional AI: set `ANTHROPIC_API_KEY` (see §4a).

## 4a. Optional AI (Claude)

Create `.env.local` in the project root (git-ignored):

```
ANTHROPIC_API_KEY=sk-ant-...
# optional: LLM_MODEL=claude-opus-5-5   LLM_TIMEOUT_MS=12000   LLM_DISABLED=1
```

Restart the server afterwards. When set, free-text conversations get natural, in-character replies and
understand naturally phrased messages (Valeriia's raven letter, Maksym's stakeholders, NORA's small talk).
All calls are server-side (`src/lib/llm/server.ts`); the key never reaches the browser. Without a key,
on timeout or on any error, every mission silently uses its deterministic offline logic. The model never
decides success; each mission's `validate.ts` checks the structured result against the game rules.
`/api/info` reports `"llm": true` when the key is active.

## 5. Media import

All media is optional; every slot has a designed fallback. Drop files at:

```
public/media/avatars/{friendId}.png          portrait on hub & finale
public/media/memes/{friendId}.mp4            meme interruption / reward
public/media/memes/{friendId}-poster.png     poster frame
public/media/memes/{friendId}-opening.mp4    optional mission opening hook
public/media/memes/{friendId}-victory.mp4    optional victory clip
public/media/song/finale.mp3                 finale song
public/media/song/finale.lrc                 timed lyrics ([mm:ss.xx] line)
public/media/finale/group.mp4                group appreciation video
public/media/finale/intro.mp4                optional host narrator intro
public/media/missions/liya/*                 Liia's memory photos/video (already present, see below)
```

Currently in the repo: `public/media/missions/liya/` (`ardennes-benjamin.jpg`, `camino-santiago.jpg`,
`camino-coast.mp4` + `camino-coast-poster.jpg`, `paris-street.jpg`, `paris-night.jpg`) and
`public/media/art/birth-of-venus.webp`. No avatars, memes, song or finale video are present yet; their
fallbacks are used. No file name contains a display name (`liya` is the internal id). No recorded audio
or video was changed during the name pass: if a clip says or shows an old spelling, it still does.
Check `camino-coast.mp4` once in `/admin` → Media.

Manifest: `src/content/media.ts`. Preview everything in `/admin` → Media.

## 6. Editing texts

- `src/content/friends.ts` — display names (source of truth), dossiers, identity themes, appreciation messages, interruptions, reward clues.
  All nine appreciation messages are written; Myro's has paragraph breaks (`\n\n`).
- `src/content/story.ts` — narrator lines, organizer PIN.
- `src/content/finale.ts` — reveal lines, group message, fallback captions (neutral lines shown only when `finale.lrc` is missing).
- `src/missions/liya/content.ts` — Liia's memories, letter and dog (Benjamin, a corgi). The four memories are real:
  the bicycle trip to Zolote Runo in Kurakhove (~2016), the Ardennes with Benjamin (Oct 2024), the Camino de Santiago
  (summer 2025) and Paris by car for New Year 2025–2026. There is no photo for the Kurakhove trip (illustrated fallback).

### Display names

Internal ids, completion-code prefixes and cipher data never change. Only the visible names do:

| id | shown as | code prefix |
|---|---|---|
| `olya` | Olha | `OLYA-` |
| `dmitrii` | Dmytrii | `DIMA-` |
| `yaroslav_trader` | Yaro (the trader) | `YTRD-` |
| `borys` | Borys | `BORY-` |
| `yaroslav_taiwan` | Yaroslav (Taiwan / Chinese / film) | `YTWN-` |
| `liya` | Liia | `LIYA-` |
| `valeria` | Valeriia | `VALE-` |
| `myroslav` | Myro | `MYRO-` |
| `maxim` | Maksym | `MAXM-` |

## 7. Tests

```bash
npm run typecheck
npm test                                   # vitest: engine, cipher, all 9 validators
npx playwright install chromium            # once
npx playwright test                        # starts its own dev server on :3999
npx playwright test tests/e2e/full-run.spec.ts   # host + player, all 9 missions -> vault 5108 -> finale
```

## 8. Organizer material

- `docs/ORGANIZER_GUIDE.md` — the full walkthrough, cipher, vault, and links to each mission's solution.
- `src/missions/<id>/SOLUTION.md` — exact winning actions per mission. **Do not show players.**
- `docs/PARTY_CHECKLIST.md` — what to check the day before and one hour before.
- `GAME_CONTRACT.md` / `AGENTS.md` — architecture contract for developers.
