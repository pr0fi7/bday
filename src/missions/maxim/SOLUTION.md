# Maxim — The Council of Nine (ORGANIZER ONLY)

~5–7 min. Three steps: **Talk → Deal → Vote**. Live meeple meters (top) show each group's approval
(white tick = 70 needed), the budget bar and the ♿ legal check.

Win (re-checked by `validate.ts`): post-news cost ≤ €100k, Step-free access = **Ramp + lift** (law §7),
no broken deal, the storm news acknowledged, every deal token used was unlocked by a recorded question,
and ≥ 3 of 4 groups at ≥ 70 without a veto.

## 1. Talk (free text)
Each group shouts a public demand; asking what they *really* need (or touching their topic) unlocks a free deal token:
| Group | Example question | Hidden need → deal |
|---|---|---|
| 🏘️ Residents (Pani Halyna) | "What's the real problem with the late nights?" (noise/hours/why/honestly…) | weeknights only → **Quiet weeknights** (clashes with "Every night") |
| 🎓 Students (Taras) | "What do you actually want?" (films/say/tickets…) | a voice → **Students pick the late show** (needs Late screenings) |
| 🥐 Shops (Dirk) | "Does the market really need to be weekly?" (market/shops/honestly…) | footfall → **Ticket-stub vouchers** |
| 🎞️ Cinema (Olena) | "How do you pay the bills in winter?" (money/income/rent…) | steady income → **Stall pitch fees** (needs a Market) |
With `ANTHROPIC_API_KEY` set, stakeholders answer in character via `/api/maxim/talk` and Claude classifies
whether the question uncovered the need (recorded as `via:"ai"`); offline the keyword logic does it.

## 2. Deal
Tap options on 5 cards. After the 3rd card the **storm news** hits: roof patch €22k / full €40k, and the
cinema vetoes anything but a full repair. Drag (or tap → tap) deal tokens onto the agreement — they're free.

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
