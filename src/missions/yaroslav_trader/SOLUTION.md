# Yaro (the trader) — "Market Crash" — ORGANIZER ONLY

Real daily bars (Yahoo Finance, bundled in `src/data/historical-prices/2025-feb-may.json`, never altered).
Replay starts at the **2025-03-24 close** with **$10,000** (chart history from 2025-02-03 is visible).
Orders entered on day *t* act from the open of *t+1* (no look-ahead).

**Birthday rules (default): WIN = equity ≥ $11,000 (+10%) at any close. LOSE = equity < $8,000 at any close.**
**Hard mode** (optional toggle next to the goal line, default OFF, only switchable before the run's first order):
goal $12,500 (+25%), same $8,000 floor. The evidence carries `hard: true` and the validator re-checks that goal.
All numbers below were produced by `engine.ts` and are asserted in `__tests__/`.

## Broker rules
- Leverage 1× / 2× / 3× / 5× per position, isolated margin. You type the *margin*; position = margin × leverage,
  min position $100, max **$4,000 margin per stock**. Buying power: margin + fee of every open/queued order ≤ equity.
  The account panel shows exactly that rule as **Avail. margin** (and "Max position" = min(avail, $4k) × 5).
- Liquidation when a position has lost half its margin (5× → 10% adverse move, 3× → 16.7%, 2× → 25%, 1× → 50%),
  checked on the real daily high/low; an opening gap past a stop / liquidation fills at the open (worse).
  Stop before take-profit when both are inside one day's range. Fee 0.1% per fill, financing 6%/yr on the borrowed part.
- Limit orders (GTC), SL/TP brackets, drawing tools (trend line, horizontal level, Fibonacci — all by taps; drawing
  pauses the tape). Purely visual tools have no effect on the result.

## Live tape
- Auto-plays after the briefing (5 cards): one session every 1.2 s at 1× (2× / 4×, ❚❚, ⏭, +5, ↺).
  **You trade while paused**: while the tape plays or a session is still forming, the order button reads
  "❚❚ Pause the tape to trade" and pressing it pauses (and snaps to the real close). So every estimate / pre-check
  uses a visible close; fills of the forming session are hidden until it closes (no future-price leakage).
- Auto-pauses on: **04-02 (Liberation Day, after the close)** ≈ 8–10 s after the briefing at 1×, 04-03, 04-04,
  04-09, 05-12 headlines; liquidations; goal / bust / end of tape; once per run on a margin call or equity < $8,750.
  03-26 (car tariffs) is a quiet headline (no stop). 03-04 is background in the News tab.
- A reload mid-run resumes **paused** on the saved day (press ▶). A fresh run auto-plays.
- Memes: "cousin on Telegram" two sessions in (03-26); "vibes is not a risk model" on the 04-03 crash.
- e2e (`?e2e=1`): no auto-start, 40 ms/session without animation, no briefing, no memes.

## Main solution (≈ 1–2 minutes of play)
1. Let the tape run. It stops on **2025-04-02**: "After the close: US announces sweeping 'Liberation Day' tariffs".
2. Tap **AAPL** → **SELL / SHORT** → Market → **$4k** → **2×** → **Short AAPL $8,000 · 2×**.
3. Same for **TSLA**.
4. ▶ Resume (pauses again on the 04-03 crash headline — resume).

| close | equity | note |
|---|---|---|
| 2025-04-03 | ≈ $10,013 | shorts fill at the open: AAPL 205.54, TSLA 265.29 |
| 2025-04-04 | **$11,428** | **GOAL HIT** — tape stops |

5. **Submit track record** → reward screen.
Evidence: `{ mode: "trade", orders: [{placedDay: 41, symbol: "AAPL", action: "open", side: "short", notional: 8000, leverage: 2}, {…TSLA…}], claimDay: 43 }`.

## Balance (simulated with engine.ts, $4,000 margin per stock)
Same Liberation-Day read (short AAPL + TSLA placed 04-02):

| leverage | birthday rules ($11,000) | Hard mode ($12,500) |
|---|---|---|
| 1× | wins 04-08 ($11,291) | never (peak $11,291) |
| 2× | wins 04-04 ($11,428) | wins 04-08 ($12,575) |
| 3× | wins 04-04 ($12,140) | wins 04-07 ($12,818) |
| 5× | wins 04-04 ($13,564) | wins 04-04 ($13,564) |

Other reads that win (birthday rules): short AAPL+TSLA right at the start (03-24) at any leverage (the market slid into
April), buy the panic on 04-08 (long NVDA+TSLA → wins 04-09 on the tariff pause), long NVDA+TSLA placed 04-04.
Reads that lose: doing nothing (expires at $10,000), going long at the start or on 04-02 at 2–5× (bust 04-04 / 04-08;
5× has TSLA liquidated intraday 04-04), shorting after the crash on 04-04 at 2–5× (bust on the 04-09 squeeze).

**Not automatic** — every entry day × side × each of the 10 pairs, $4,000 margin each, held to the end (n = 880 per
leverage; includes many "obvious" post-crash entries):

| leverage | win | bust | expired | any liquidation |
|---|---|---|---|---|
| 1× | 33.0% | 10.3% | 56.7% | 0% |
| 2× | 44.8% | 23.6% | 31.6% | 4.7% |
| 3× | 49.3% | 28.3% | 22.4% | 7.6% |
| 5× | 51.9% | 37.0% | 11.0% | 20.9% |

Single-stock random entries win 13% (1×) … 47% (5×). The +10% birthday goal is deliberately forgiving (it's a party),
but you still need a direction and a moment: flat never wins, the wrong side busts, and the informed read (short into
the tariff announcement) wins at every leverage. Hard mode restores the original "leverage is required" balance.

## Risk Desk (fallback challenge, analytical)
Unlocks after **2** logged failed attempts (bust, expired, or a run abandoned with ↺ after ≥ 5 sessions), or once the
player has revealed **2 hints**, or immediately for the organizer (admin mode). Long-only book entered at the 04-02
close, ≥ $10,000 exposure, total loss ≤ $450 through 04-08. Lesson: a stop does NOT protect you from an overnight gap.

| name | size | stop | result |
|---|---|---|---|
| MSFT | $4,000 | 1% | gapped out 04-03 @ 374.79 → −$84.86 |
| GOOGL | $4,000 | 2% (anything 1–3.5%) | gapped out 04-03 @ 151.11 → −$158.89 |
| TSLA | $2,000 | 5% (anything 1–6%) | gapped out 04-03 @ 265.29 → −$127.44 |
| AAPL, NVDA | $0 | — | |

Total loss $371.20 ≤ $450 → **Run stress test** → **Submit risk plan**.
Note: the "2 hints" unlock is a UI gate (the validator accepts `unlock: {by: "hints"}`); the risk book itself is fully
re-simulated by the validator.

## GM skip
If all else fails, admin mode exposes the shell's **GM SKIP** button.
