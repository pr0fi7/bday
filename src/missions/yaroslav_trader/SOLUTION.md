# Yaroslav (Trader) — "Market Crash" — ORGANIZER ONLY

Real daily bars (Yahoo Finance, bundled in `src/data/historical-prices/2025-feb-may.json`, never altered).
Replay starts at the 2025-03-03 close with $10,000. Orders entered on day *t* act from the open of *t+1* (no look-ahead).
**Win = equity ≥ $12,500 (+25%) at any close. Bust = equity < $8,500 at any close.**
All numbers below were produced by `engine.ts` and are asserted in `__tests__/yaroslav_trader.test.ts`.

## Broker rules (pass 3: leverage + pro tools)
- **Leverage 1× / 2× / 3× / 5× per position, isolated margin.** You type the *margin* (your money); position = margin × leverage.
  Max **$4,000 margin per stock** (40% of the start); total margin + fee ≤ equity (buying power).
- **Maintenance margin = 50% of the position's margin.** Liquidation when a position has lost half its margin:
  liq price = entry ∓ 50%/L (5× → 10% adverse move, 3× → 16.7%, 2× → 25%, 1× → 50%). Shown in the ticket, the position
  table and as a pink LIQ line on the chart. Margin level per position = (margin + P&L) / margin; the tape pauses with a
  **MARGIN CALL** alert (once per run) under 70%, and on every liquidation.
- Stops, take-profits and liquidations are evaluated on the **real daily high/low**. If the **open gaps past** the stop /
  liquidation price, the exit fills **at the open** (worse — honest gap risk, you can lose more than the buffer).
  A take-profit gapped through fills at the (better) open. If stop and take-profit are both inside one day's range, the
  **stop counts first** (conservative: daily bars can't tell the order).
- **Limit entries (GTC):** fill at the open if the open is at/better than the limit, else at the limit if the day's range
  touches it. A position opened by an intraday limit fill can be stopped/liquidated that day but cannot take profit that day.
  Working limits can be cancelled (cancel acts from the next open).
- **Brackets:** SL / TP chips (in % from the fill price) on the ticket; the held position's SL/TP prices can be edited
  (takes effect from the next open). The ticket warns when the SL is beyond the liquidation price.
- Fee 0.1% per fill. Financing 6%/yr on the borrowed part (position − margin), charged each close (3× $12k ≈ $1.90/day).
- Watchlist (last, ±%, 20-day sparkline), position table (size, margin, avg → last, P&L & ROE, liq, SL/TP, margin level),
  account panel (balance, used/free margin, buying power, margin level, financing, margin-usage bar).
- **Drawing tools** (left of the chart): trend line (2 taps), horizontal line (1 tap), Fibonacci retracement
  (2 taps: first = 100%, second = 0; levels 0/23.6/38.2/50/61.8/78.6/100 with prices), tap a drawing to select → ⌫ deletes,
  CLR clears the symbol; Esc cancels. Picking a tool pauses the tape. Drawings persist per symbol (mission state).
  Purely visual — no effect on the result.

## How the live tape works
- Auto-plays (after the first-open briefing cards are dismissed): one session every 1.2 s at 1× (2× / 4×, ❚❚, ⏭, +5, ↺).
  The intraday wiggle and `LIVE hh:mm ET (sim)` clock are a labelled cosmetic animation; every fill, stop, liquidation,
  equity mark and the validator use only the real daily OHLC.
- Auto-pauses on: 03-04, **04-02 (Liberation Day, after the close)**, 04-03, 04-04, 04-09, 05-12 headlines; liquidations;
  goal / bust / end of tape; once per run on a margin call or when equity closes under $9,250.
- e2e (`?e2e=1`): tape does not auto-start; 40 ms/session with no animation when ▶ is pressed; no briefing popup.

## Main solution (≈ 1–2 minutes)
1. Let the tape run (resume after the 03-04 headline). It stops on **2025-04-02**: "After the close: US announces sweeping
   'Liberation Day' tariffs".
2. Select **AAPL** → **SELL / SHORT** → Market → margin **$4,000** → **3×** → **Short AAPL $12,000 · 3×**.
3. Same for **TSLA**.
4. ▶ Resume (pauses again on the 04-03 and 04-04 headlines — resume each time).

| close | equity | note |
|---|---|---|
| 2025-04-03 | $10,019.38 | shorts fill at the open: AAPL 205.54 (liq 239.80), TSLA 265.29 (liq 309.50), fees $12 each |
| 2025-04-04 | $12,139.97 | |
| 2025-04-07 | **$12,817.90** | **GOAL HIT** — tape stops |

5. **Submit track record** → reward screen.
Evidence: `{ mode: "trade", orders: [{placedDay: 41, symbol: "AAPL", action: "open", side: "short", notional: 12000, leverage: 3}, {…TSLA…}], claimDay: 44 }`.

## Balance (why leverage is a decision, not a cheat code)
Same Liberation-Day read (short AAPL + TSLA, $4,000 margin each):

| leverage | result |
|---|---|
| 1× | never reaches +25% (peaks $11,291 on 04-08) — **leverage is required** |
| 2× | wins 04-08 ($12,575) |
| 3× | wins 04-07 ($12,818) |
| 5× | wins 04-04 ($13,564) |
| 3× with $3,000–3,500 margin | wins 04-08; at 2× those sizes don't make it before the 04-09 squeeze |

Other reads that win: **buy the panic** on 04-08 (long NVDA+TSLA 2×–5× → won 04-09 on the tariff pause), long NVDA+TSLA
placed 04-04 at 2×–5× (won 04-07/04-09), **short the March slide** from 03-03 at 2×–5×.
Too much leverage on a sound-ish idea punishes: long NVDA+TSLA placed 04-07 (catching the knife) at 3×/5× busts on 04-08.

**Wrong side, max leverage:** long AAPL+TSLA on 04-02 at 5× → TSLA liquidated intraday 04-04 at 238.76, account busts that
close ($6,261). 2× / 3× longs bust on 04-07 / 04-04. Shorting *after* the crash (04-04) at 5× is liquidated and busts 04-07.

**Not a coin flip** — every day × side × pair, $4,000 margin each, held (n = 1,180 per leverage):

| leverage | win | bust | expired | any liquidation |
|---|---|---|---|---|
| 1× | 5.7% | 21.0% | 73.3% | 0% |
| 2× | 21.3% | 48.1% | 30.7% | 1.5% |
| 3× | 30.1% | 48.2% | 21.7% | 6.1% |
| 5× | 31.4% | 54.6% | 14.1% | 21.4% |

Random gambling wins about 1 in 3 at best and busts more often than it wins at every leverage ≥ 2×; the informed read
(short into the tariff announcement, or buy the 04-08/04-09 panic) wins at any sensible leverage.

## Risk Desk (alternative challenge) — unchanged
Unlocks after 3 logged failed attempts (bust, expired, or a run abandoned after ≥ 5 sessions — the ↺ button), or
immediately for the organizer (admin mode). Long-only book entered at the 04-02 close, ≥ $10,000 exposure, total loss ≤ $450
through 04-08. Lesson: a stop does NOT protect you from an overnight gap.

| name | size | stop | result |
|---|---|---|---|
| MSFT | $4,000 | 1% | gapped out 04-03 @ 374.79 → −$84.86 |
| GOOGL | $4,000 | 2% (anything 1–3.5%) | gapped out 04-03 @ 151.11 → −$158.89 |
| TSLA | $2,000 | 5% (anything 1–6%) | gapped out 04-03 @ 265.29 → −$127.44 |
| AAPL, NVDA | $0 | — | |

Total loss $371.20 ≤ $450 → **Run stress test** → **Submit risk plan**.

## GM skip
If all else fails, admin mode exposes the shell's **GM SKIP** button.
