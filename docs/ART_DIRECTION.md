# Art direction: "The State Archive of One Person"

The game is a dusty state archive and museum at night. A slightly pompous AI archivist catalogues the
Subject's life as museum exhibits. The look combines four things:

- **Classical art** for weight. Botticelli's *Birth of Venus* hangs in a gilt frame as "The Birth of the Subject".
- **Pixel-art exhibits** for warmth and jokes. Every friend has their own little objects.
- **Bureaucratic paper**: parchment dossiers, rubber stamps and ledger rules.
- **An amber CRT terminal** for the archivist's voice.

Avoid generic "AI" styling: purple or cyan gradients, glassmorphism, neon glows, rounded-2xl cards everywhere, and emoji used as icons.

## Palette (CSS vars in `src/app/globals.css`, Tailwind names in brackets)
| token | hex | use |
|---|---|---|
| `--ink` (`ink`) | #15110c | page background (warm near-black) |
| `--ink-2` / `--ink-3` | #1e1912 / #2a231a | surfaces / raised |
| `--paper` (`paper`) / `--paper-ink` | #efe5cf / #2a2117 | parchment documents + their text |
| `--fg` / `--fg-muted` / `--fg-faint` (`fg`, `muted`, `faint`) | #ece2cc / #b3a68d / #7c715e | text on ink |
| `--brass` (`brass`) | #d4a93a | primary action, highlights, italic title accents |
| `--stamp` (`stamp`) | #cf4a32 | rubber-stamp red: labels, errors, "corrupted" |
| `--verdigris` (`verdigris`) | #6fb3a0 | success / "recovered" |
| `--phosphor` (`phosphor`) | #f5b754 | CRT / archivist voice |
| `--lapis` (`lapis`) | #3b5ea8 | rare cool accent (Botticelli blue) |
Friend accents (`FRIENDS[id].accent`) are only for a friend's own thin top bars, borders and buttons.

## Type (bundled with @fontsource, works offline)
- **Fraunces** (`font-display`, also `font-serif`): titles and big numbers. Use `.display-title` for hero headings and *italic + brass* for the emotional half of a title ("Who made me *who I am?*").
- **IBM Plex Sans** (`font-sans`, default): body and UI text.
- **IBM Plex Mono** (`font-mono`): index labels, codes, buttons. Use `.label` for small uppercase tracked captions.
- **VT323** (`font-crt`): only the archivist's voice and terminal text (Typewriter, CRT panels). Use 17–21px; it runs small.
- **Silkscreen** (`font-pixel`): tiny pixel captions only.
Scale: hero 44–72px, h1 32–48px, h2 24–30px, body 15–16px, labels 10–11px.

## Components (globals.css, inside `@layer components` so Tailwind utilities override them)
- `.classified-card`: flat ink folder with a hairline border, 3px radius and a hard printed shadow. Use it instead of glass.
- `.paper`: parchment document with grain. Use it for dossiers, captions, hints and letters.
- `.crt`: amber terminal panel with scanlines.
- `.btn` with `.btn-primary` (brass), `.btn-ghost` or `.btn-stamp` (red): square corners, hard shadow, presses down.
- `.input`, `.label`, `.stamp` (worn rubber stamp, rotated), `.rule` (double ledger line), `.fragment-tile` (engraved letter), `.gilt-frame`.
- `bg-archive`: page background (ink, paper grain, faint lamp light).

## Pixel art (`src/components/pixel/`)
- `<Pixel sprite="valeria_dragon" scale={4} />` or `size={px}`. Crisp SVG. Decorative unless you pass `label`. Sprites with `frames` idle-animate; animation stops when the user prefers reduced motion.
- `<SpriteToy sprite quip />`: clickable, hops and shows a speech bubble. `<FriendScene id />`: a friend's exhibits on a plinth. `<Archivist />`: ARCHIVIST-9000, who comments when poked.
- `FRIEND_SPRITES[id]` gives `{ emblem, exhibits, quip }`. Sprite data lives in `sprites/*.ts` (palette + string rows, `BASE` shared palette, 1px `k` outline, light from top-left). `__tests__/sprites.test.ts` validates them.
- Missions may import sprites. Do not copy the library.

## Do / don't
- Do: one strong image per screen, generous spacing, serif headlines, stamps for status, paper for things people read.
- Do: small decorative toys (clickable sprites, archivist quips, easter eggs). They must never affect gameplay.
- Don't: gradients on text, glows, `rounded-xl` everywhere, cyan or magenta glitch effects, emoji as primary icons, pure white (#fff) text on pure black.

## Classical art
`public/media/art/birth-of-venus.webp` (1600px, ~400 KB) is from Sandro Botticelli,
*The Birth of Venus* (c. 1484–86, Uffizi). The source file is Wikimedia Commons
`File:Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg`, licence: **Public domain**
(the Commons metadata states "Copyrighted: False"). The image is captioned in the UI. Used by `<ExhibitPainting />` on the landing page (pending) and in the finale (restored).

## Secrets (decorative)
- Konami code, or typing `dragon` / `rawr`: Valeria's dragon flies across the screen. Typing `cake`: a cake parade.
- Clicking the redaction bar on the painting: the archivist complains. Tapping the finale cake 3 times blows out the candles.
- Every pixel sprite is clickable.
