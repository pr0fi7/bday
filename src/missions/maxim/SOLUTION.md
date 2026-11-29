# Maksym — The Council of Nine (ORGANIZER ONLY)

Design estimate ~5 min first-time (automation-verified, NOT human-tested). Three steps: **Talk → Deal → Vote**. Live meeple meters (top) show each group's approval
(white tick = 70 needed), the budget bar and the ♿ legal check. A "❔ How to play" tutorial (3 cards) opens on
first BEGIN (never under ?e2e=1). The Deal tab shows a one-line "what to do now" banner (`deal-next`); the banner turns green
and the vote button pulses for ANY valid package (♿ ✓, budget ok, ≥ 3/4 YES) — unused unlocked tokens don't block it.

Win (re-checked by `validate.ts`): post-news cost ≤ €100k, Step-free access = **Ramp + lift** (law §7),
no broken deal, the storm news acknowledged, every deal token used was unlocked by a recorded question,
and ≥ 3 of 4 groups at ≥ 70 without a veto.

## 1. Talk (free text) — positions vs interests
"What do you want?" only repeats the loud public position. A group opens up (→ free deal token) when the
player asks **why** / what they could live with about their position topic, or asks straight at the hidden need.
A bare **"Why?"** (or "what's the reason for your demand?") reveals at once — in that chat it means "why that
demand?". An open probe without a topic ("What bothers you most?", "What would make you happy?" — also the 2nd chip)
earns a **clue**; a genuine follow-up then reveals ("go on", "tell me more", "which nights?", anything about the clue's
topic, or a ≥3-word question). Meaningless filler after a clue ("ok", "asdf", "lol") does NOT reveal — the rep nudges
instead. (`primer` recorded in evidence; the validator re-runs the same logic.) After 2 questions without a reveal a
small coach line suggests a why-question. Chips only fill the input.
| Group | One-step examples | Hidden need → deal |
|---|---|---|
| 🏘️ Residents (Pani Halyna) | "Why no late screenings?", "Would weekends be ok?", "Do you work early?" | weeknights only → **Quiet weeknights** (clashes with "Every night") |
| 🎓 Students (Taras) | "Why 3 cheap nights?", "Would one cheap night be enough?", "Do you want to pick the films?" | a voice → **Students pick the late show** (needs Late screenings) |
| 🥐 Shops (Dirk) | "Why weekly?", "Would a monthly market work?", "What do the shops need?" | footfall → **Ticket-stub vouchers** |
| 🎞️ Cinema (Olena) | "Why a full repair?", "How do you survive the winter?", "What else besides the roof?" | steady income → **Stall pitch fees** (needs a Market) |
With `ANTHROPIC_API_KEY` set, stakeholders answer in character via `/api/maxim/talk` and Claude classifies
whether the question uncovered the need (recorded as `via:"ai"`); offline the keyword logic does it.

## 2. Deal
Tap options on 5 cards; drag (or tap → tap) deal tokens onto the agreement — they're free.
The **storm news** hits the first time the motion is tabled: roof patch €15k→€22k, full €30k→€40k, back to the
table with a "re-check" note. The trap it springs: buying everyone off with public demands
(lift, full, every night, 3/week, weekly) is exactly €100k and 3/4 YES before the storm → €110k after; you
need the deal tokens to rebuild a majority under budget. Cinema vetoes anything but a full repair.

## 3. Vote
One heckle from Councillor Bureaucrenko; type any one-liner (flavour only), then the 9 seats vote.
Failures get a scene: ramp only → grandma stuck at the balcony stairs, VOID; over budget → treasurer faints;
< 3 groups → tomatoes.

## Winning packages
- **4/4 compromise (€84k):** Ramp + lift · Full roof · Late Fri & Sat · 1 student night · Monthly market + all 4 deals.
- **Nightlife, residents oppose (€100k exactly):** Ramp + lift · Full roof · Every night · 3 student nights · Monthly market + Ticket-stub vouchers.
- **No roof, cinema opposes (€44k):** Ramp + lift · Fri & Sat · 1 night · Monthly + Quiet, Students pick, Vouchers.
- **Students oppose:** compromise without student nights + Quiet, Vouchers, Pitch fees.
- **Shops oppose:** compromise policies + Quiet, Students pick, Pitch fees.

## Common failures
- Ramp only → void under §7 even if everyone cheers.
- All the public demands: €100k before the storm, €110k after → over budget; swap a demand for a deal.
- Patched roof → cinema veto. No deals at all → never 3 groups.
