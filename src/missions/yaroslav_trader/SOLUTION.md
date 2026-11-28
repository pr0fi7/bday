# Yaroslav (Trader) — "Market Crash" — ORGANIZER ONLY

Real daily bars (Yahoo Finance, bundled in `src/data/historical-prices/2025-feb-may.json`).
Replay starts at the 2025-03-03 close with $10,000. Orders entered on day *t* fill at the open of *t+1*.
Win = equity ≥ $11,000 at any close. Bust = equity < $8,000 at any close.
All numbers below were produced by `engine.ts` (see `__tests__/yaroslav_trader.test.ts`).

## How the live tape works
- The replay **auto-plays**: one session every 1.2 s at 1× (2× / 4× buttons, ❚❚ pause, ⏭ single step, +5 jump, ↺ restart).
  Each session's candle "trades" from open to close (a cosmetic walk inside the real high/low, ending exactly on the real close).
- Orders can be placed at any time and queue for the **next session's open** (same engine and validator as before:
  an order placed while session *t* is on screen has `placedDay = t` and fills at the open of *t+1*).
- It **auto-pauses** with a flashing BREAKING strip on: 03-04 (Canada/Mexico tariffs), **04-02 (Liberation Day, after the close)**,
  04-03 (crash), 04-04 (China retaliates), 04-09 (90-day pause), 05-12 (Geneva deal); on goal / bust / end of tape;
  and once per run when equity closes below $8,750 (risk alert). ▶ Resume continues.
- Whole tape = 62 sessions ≈ 75 s at 1× plus pauses → a run takes ~2–4 minutes. ↺ restarts in one tap
  (after ≥ 5 sessions it logs a failed attempt).
- Honesty: the intraday wiggle (and the `LIVE hh:mm ET (sim)` clock, live equity/ticker values) is a labelled cosmetic
  animation; every fill, equity mark, goal/floor check and the validator use only the real daily OHLC. The ticket's share
  estimate uses the last real close.
- Ticket: $1k/$2k/$4k presets, and a one-tap **Close LONG/SHORT <sym>** button whenever you hold the selected name.
  On phones the ticket sits directly under the chart.
- e2e (`?e2e=1`): the tape does not auto-start and runs at 40 ms/session with no animation when ▶ is pressed.

## Main solution (≈ 1–2 minutes)
1. Let the tape run (resume after the 03-04 headline). It stops by itself on **2025-04-02**:
   "After the close: US announces sweeping 'Liberation Day' tariffs".
2. Select **AAPL** → **SELL / SHORT** → size **$4,000** → **Short AAPL $4,000**.
3. Select **TSLA** → **SELL / SHORT** → size **$4,000** → **Short TSLA $4,000**.
4. Press **▶ Resume** (the tape pauses again on the 04-03 and 04-04 crash headlines — resume each time).

| close | equity | note |
|---|---|---|
| 2025-04-03 | $10,007.73 | both shorts fill at the open: AAPL 205.54, TSLA 265.29 (fees $4 each) |
| 2025-04-04 | $10,715.86 | |
| 2025-04-07 | $10,943.11 | |
| 2025-04-08 | **$11,291.38** | **GOAL HIT** — tape stops |

5. Press **Submit track record** → reward screen.

Robustness: the same two shorts at $3,500 each win too ($11,129.95 on 04-08); $3,000 each is not enough.
Gross exposure is $8,000 ≤ equity, each name ≤ $4,000 cap, so no rejections.
Evidence submitted: `{ mode: "trade", orders: [{placedDay: 41, symbol: "AAPL", action: "open", side: "short", notional: 4000}, {placedDay: 41, symbol: "TSLA", ...}], claimDay: 45 }`.

Other reads that also win (all $4,000 × 2, verified with the engine):
- **Buy the panic** at the 04-03/04-04 pause and hold (e.g. long NVDA+TSLA placed 04-04 → won 04-09 on the tariff-pause rally;
  most long pairs placed 04-03 win in late April / May — takes longer).
- **Short the March slide** from the start (e.g. short AAPL+TSLA at 03-03 → won 03-18).
- Losing on purpose: shorting *after* the crash (placed 04-03 or later) — the 04-09 pause rally squeezes you toward the floor.

## Risk Desk (alternative challenge)
Unlocks after 3 logged failed attempts (bust, expired, or a run abandoned after ≥ 5 sessions — the
↺ restart button), or immediately for the organizer (admin mode).
Requirement: long-only book entered at the 04-02 close, ≥ $10,000 exposure, total loss ≤ $450 through 04-08.
The lesson: a stop does NOT protect you from an overnight gap — every name gapped down on 04-03.

Winning book (sizes via ±$250 steppers, stops via ±0.5%):

| name | size | stop | result |
|---|---|---|---|
| MSFT | $4,000 | 1% | gapped out 04-03 @ 374.79 → −$84.86 |
| GOOGL | $4,000 | 2% (anything 1–3.5%) | gapped out 04-03 @ 151.11 → −$158.89 |
| TSLA | $2,000 | 5% (anything 1–6%) | gapped out 04-03 @ 265.29 → −$127.44 |
| AAPL, NVDA | $0 | — | |

Total loss $371.20 ≤ $450 → **Run stress test** → **Submit risk plan**.
The default book ($2,000 × 5 at 10%) loses $971.87.

## GM skip
If all else fails, admin mode exposes the shell's **GM SKIP** button.
