## 3. Market Crash — Yaroslav (Trader) (`yaroslav_trader`)

**Who this is for.** Yaroslav is the analytical, evidence-driven friend. Identity theme (`src/content/friends.ts`): "Calm analytical thinking, gathering evidence and calculating trade-offs." Dossier: "Clearance: QUANT. Has a spreadsheet for choosing a spreadsheet." The mission is a leveraged trading replay on real 2025 prices. Random play tends to lose. A player who knows (or works out from the headlines) what happened to US markets in early April 2025, and sizes leverage sensibly, wins.

**Concept in one paragraph.** The screen imitates a dark TradingView-style broker terminal. It has:
- a watchlist of 5 US mega-caps (AAPL, MSFT, NVDA, TSLA, GOOGL),
- a candlestick chart with volume, fill markers and price lines,
- a drawing toolbar,
- an order ticket with leverage, limit orders and SL/TP brackets,
- an account panel and positions/orders/history/news tabs.

The player starts with $10,000 at the 2025-03-03 close. Real daily bars "play live", one session every 1.2 s. Real headlines pause the tape. Win: equity ≥ $12,500 (+25%) at any close. Bust: equity < $8,500 at any close. Orders always fill at the next session's open, so there is no look-ahead. The tone is dry and professional with a few jokes (meme interruptions, a "risk manager's verdict"). An alternative "Risk Desk" puzzle unlocks after 3 failed attempts.

Shell texts:
- Title: "Market Crash".
- Tagline: "$10,000. Real 2025 prices. No look-ahead. No excuses."
- Opening hook: "MARKETS ARE OPEN. The AI has already shorted its own confidence."
- Corrupted record: "RECORD DAMAGED: AI believes all decisions were made by flipping a hryvnia coin."

**Target time / difficulty.**
- **Expert** (remembers the April 2025 tariff crash and is comfortable with leverage): about 2–4 minutes. The tape reaches 2025-04-02 in about 30 s, then the player places two orders and resumes. The goal is hit at the 04-07 close.
- **Non-expert with a helper**: about 8–15 minutes, often over several attempts. The full tape is about 75 s at 1×.

The "aha" has two parts:
1. Reading the 04-02 headline "After the close: US announces sweeping 'Liberation Day' reciprocal tariffs", the player should go **short** before the next open.
2. 1× is not enough. 2–3× leverage wins, and 5× is fragile.

### Player flow, step by step

**0. Briefing.** On first BEGIN (not under `?e2e=1`) a 4-card modal opens, titled "Trading desk briefing". It has Back / Skip / Next buttons, and "Let's go" on the last card. A "? How to play" button reopens it. The tape **auto-starts only after this briefing has been dismissed**. Cards, verbatim:
1. 📈 **Real 2025 tape** — "Real daily prices, replayed live. Turn $10,000 into $12,500 at any close. Under $8,500 = desk shut down."
2. ⚖️ **Leverage** — "Up to 5× per position, max $4,000 margin per stock. Lose half your margin and the broker liquidates you — at the open if the price gaps through."
3. 🎯 **Pro tools** — "Limit orders, stop-loss / take-profit brackets, and drawing tools (trend line, level, Fibonacci) on the chart. Drawing pauses the tape."
4. ⏸ **Read the news** — "The tape pauses on big headlines. Orders always fill at the NEXT open — no peeking."

**1. Terminal layout.**

**Sticky top bar:**
- `ATTEMPT n`.
- The replay date.
- A clock: while a session animates, `LIVE hh:mm ET (sim)`; otherwise `closed · k/62`, or `tape stopped` when the run is over.
- An equity chip: `$X / goal $12,500`.
- Controls:
  - ▶ / ❚❚ play or pause;
  - speed 1× / 2× / 4×;
  - ⏭ steps one session and pauses;
  - **+5** jumps 5 sessions, stopping at news or at the end of the run;
  - ↺ restarts the replay. Its tooltip reads "Restart — counts as a failed attempt" once at least 5 sessions have been played, otherwise "Restart the replay". ↺ is disabled after a win.

**Goal line**, shown until the first order is placed: "**GOAL** turn $10,000 into **$12,500** at any close · under **$8,500** = bust. 1× alone can't get there — pick your leverage, and your moment. ❚❚ to think."

**Breaking banner**, shown when the tape auto-pauses. Its label is BREAKING / RISK / MARGIN / GOAL / HALT, followed by the text (see "Auto-pause") and a **▶ Resume** button.

**Watchlist** (5 tickers). Each row shows:
- the symbol,
- an L/S badge with the leverage (e.g. `S3×`) when a position is held,
- a 20-session sparkline,
- the last price and the % change versus the previous close.

**Fresh-fills strip** for the current session, e.g. `⚡ 2025-04-02: After the close: …` and `2025-04-03 FILLED SHORT AAPL $12,000 3× · 58.383 sh @ 205.54 · fee $12.00`.

**Chart** (lightweight-charts v4, history from 2025-02-03):
- Header: "AAPL Apple Inc. · 1D · NASDAQ" with O/H/L/C, % change and volume.
- Honesty line (verbatim): "daily OHLC real (Yahoo Finance) · intraday wiggle is a simulated animation — fills, stops & liquidations use the real bars". During an animation it is prefixed with "forming ·".
- Markers: ▲ "LONG 3×" and ▼ "SHORT 3×" for entries; circles "CLOSE", "STOP", "TP" and pink "LIQ" for exits.
- Price lines:
  - entry: dashed, titled "SHORT 3×";
  - pink "LIQ" line;
  - "SL" and "TP" lines;
  - "BUY LMT" / "SELL LMT" lines for working limit orders.

**Drawing toolbar** (left of the chart):
- ↖ "Select / pan"
- ╱ "Trend line (2 clicks)"
- — "Horizontal line (1 click)"
- "Fib" "Fibonacci retracement (2 clicks: swing start, swing end)"
- ⌫ "Delete selected drawing"
- CLR "Remove all drawings on this symbol"

While a tool is active, a hint shows "tap the first point" / "tap the second point" / "tap swing start (100%)" / "tap a price level", followed by "· Esc cancels".

**Bottom tabs:** Positions (n), Orders (n), History (n), News (n). Empty states:
- Positions: "Flat. No open positions."
- Orders: "No working orders. Market orders fill at the next open; limit orders work until filled or cancelled."
- History: "No executions yet."
- News: "Quiet tape so far."

**Side panel.**
- **Account:**
  - "EQUITY @ CLOSE", or "EQUITY · LIVE (sim path)" while animating.
  - "goal $12,500 · floor $8,500".
  - An equity sparkline with goal and floor lines.
  - "MARGIN USED n% of equity" with a bar.
  - Stats: Balance, Unrealized, Used margin, Free margin, Buying power, Margin lvl, Gross exp., Realized, Fees, Financing, Max DD, Liquidations.
- **Order ticket**, shown while the run is running. See below.
- **Rules box**, verbatim: "Isolated margin: margin = position ÷ leverage, max $4,000 per stock, total margin ≤ equity. Liquidation when a position loses 50% of its margin (maintenance 50%) — checked against the real daily high/low; if the open gaps past your stop or liquidation price you are filled at the open (worse). If stop and take-profit are both inside one day's range, the stop counts first. Financing 6%/yr on the borrowed part, fee 0.1% per fill. ↺ restarts (logs a failed attempt)."
- **Risk Desk gate**: either "Failed attempts logged: n/3. After 3 the organizer-approved Risk Desk alternative unlocks." or the button "Open the Risk Desk challenge".
- **Data footer**: "Data (daily bars, never altered): {source string} The live intraday wiggle is a cosmetic animation inside each real bar."

**2. Order ticket** ("Order ticket · AAPL", subtitle "fills at next open" or "GTC limit", prefixed "market live ·" while playing).

Controls:
- Side: **BUY / LONG** or **SELL / SHORT**. Default: long.
- Type: **Market** (default) or **Limit**. Limit shows a price field pre-filled with the last close.
- **Margin** field: "Margin (your money, $100–$4,000 per stock)". Default "2000". Presets $1k / $2k / $4k.
- **Leverage**: 1× (default), 2×, 3×, 5×. 3× and 5× are styled as "hot".
- **Stop-loss**: off (default), 3%, 5%, 8%. **Take-profit**: off (default), 5%, 10%, 20%. Both are percentages from the fill price.

Estimates block:
- "position $12,000 ≈ 53.60 sh @ 223.89 · fee ≈ $12.00"
- "liq ≈ 261.21 (+16.7%) · financing ≈ $1.90/day"
- "SL …", with the warning "**(beyond liq — never reached!)**" when the stop is past the liquidation price
- "TP …"

Estimates use the last real close, or the limit price for limit orders.

The button reads like "Short AAPL $12,000 · 3×" (with "@ 123.45 LMT" for limits). Placing an order queues it and shows "Queued SHORT AAPL $12,000 @ 3× — fills at the next open." (limit: "limit X, works until filled or cancelled"). The view switches to the Orders tab.

When a position in the selected symbol is held, the ticket also shows:
- a close button, "Close SHORT AAPL (+$123.45)". While a close is pending it reads "Closing AAPL at next open…".
- an SL / TP price editor with a **set** button: "Brackets for AAPL updated from the next open."

Pre-trade errors appear in the ticket and disable the button:
- "enter the margin you commit (USD)"
- "enter a limit price"
- "margin above per-asset cap $4000"
- "notional below minimum $100"
- "cap: $4,000 margin per asset ($X left)"
- "you hold a long AAPL position — close it first"
- "opposite order already working"
- "close pending for this symbol — wait for it to fill"
- "a buy limit must be below the last price X — use a market order" (sell: "above")
- "insufficient buying power: margin would exceed equity"
- "replay finished"
- For bracket edits: "stop must be below/above the last price X", "take-profit must be above/below …", "brackets must be prices (leave empty to remove)", "no open position in AAPL".

**Orders tab.** Today's queued orders: "SHORT AAPL $12,000 · 3× · @ next open", "CLOSE …", "SL/TP …", each with **cancel**, which removes them outright. Working GTC limits: "SELL LMT AAPL 230.00 · $4,000 · 1× · GTC", with **cancel**, which sends a cancel effective from the next open.

**Positions tab.** Columns: Symbol, Side + leverage, Size (current notional), Margin, Avg → Last, P&L (ROE % of margin), Liq. (pink), SL / TP, M.lvl, and a close button. M.lvl is coloured red below 70% and amber below 85%.

**History tab.** Every fill line, e.g.:
- "{date} LIQUIDATED {SYM} · {shares} sh @ {price} · fee ${fee} · realized {±$P&L}", with " · GAPPED through the level, filled at the open" appended for gap exits
- "REJECTED …: reason"
- "CANCELLED …", "SL/TP SET …"

**3. Live tape and auto-pause.** At 1× one session advances every 1.2 s (2×: 0.6 s, 4×: 0.3 s). Each session animates a cosmetic intraday path inside the real bar: open → low/high → high/low → close, with a small clamped wiggle. The fake clock runs 09:30 → 16:00 ET. The tape **auto-pauses** on:
- **News days** (banner "BREAKING"; headlines appear only once the replay reaches their date):
  - 2025-03-04 "US tariffs on Canada & Mexico take effect."
  - **2025-04-02** "After the close: US announces sweeping "Liberation Day" reciprocal tariffs."
  - 2025-04-03 "Worst day since 2020: Nasdaq −6%, S&P 500 −4.8% as tariff shock hits."
  - 2025-04-04 "China retaliates with 34% tariffs on all US goods. Nasdaq −5.8% more."
  - 2025-04-09 "Midday: US announces a 90-day pause on most reciprocal tariffs."
  - 2025-05-12 "US and China agree to cut tariffs for 90 days (Geneva talks)."
- **Liquidations** (banner "MARGIN"): "LIQUIDATED: {SYM} @ {price}. " (with " (gapped through at the open)" after the price for gap exits)
- **Once per run, risk alert** (banner "RISK"):
  - "MARGIN CALL: {SYM} margin level {n}% (liquidation at 50%)." when any position's margin level closes under 70%;
  - otherwise "Risk alert: equity is only $N above the floor." when equity closes under $9,250.
- **Goal** (banner "GOAL"): "Goal hit — equity closed above $12,500."
- **Bust** (banner "HALT"): "Equity closed under the $8,500 floor. Desk shut down."
- **End of tape** (banner "HALT"): "End of the tape — the replay is over."

Selecting a drawing tool also pauses the tape.

**4. End states.**
- **Won**: "GOAL HIT on 2025-04-07 — $12,817.90". Text: "The archive will replay every order against the real tape before accepting it." Button **Submit track record**. On rejection, the validator reason is shown in red below.
- **Bust / expired**: "STOPPED OUT — equity under $8,500 on DATE" or "Replay ended at $X — goal not reached". Then: "{n liquidations — leverage cuts both ways.} Risk manager's verdict: reset, reflect, retry. Every failed attempt is logged." Button **Start attempt n+1**.

**Meme interruption.** One meme fires the first time the replay reveals 2025-04-03 (the crash day): "📣 Compliance reminder: 'vibes' is not a valid risk model." The other configured line ("📣 BREAKING: A cousin on Telegram says this stock 'definitely goes to the moon'. Analyst ignores him.") is never triggered by the code.

**5. Risk Desk (alternative challenge).** A full overlay titled "RISK DESK · ALTERNATIVE CHALLENGE · APPROVED BY THE ORGANIZER", with a "back to terminal" button.

Text, verbatim: "It is **2025-04-02, after the close**. Your long-only book enters at that close and must carry at least **$10,000** of exposure through the **2025-04-08 close**. Size each name (max $4,000, step $250) and set a stop-loss. Stops run on the real OHLC: **if a session opens below your stop, you are filled at the open** (gap risk); otherwise a touch of the low fills at the stop. Fees 0.1% in and out. Keep the total loss ≤ **$450**."

A table shows, for each symbol and for sessions 04-03, 04-04, 04-07 and 04-08, the open % and low % relative to the 04-02 close. Caption: "Open and low of each session vs the 04-02 entry close. Source: bundled Yahoo Finance daily bars." The table shows the future price data on purpose, so the Risk Desk is a calculation puzzle rather than a prediction.

Each symbol has steppers for size ($0–$4,000, step $250, default $2,000) and stop (1–25%, step 0.5, default 10%), plus "Exposure $X / required $10,000".
- **Run stress test** shows per-line results ("GAPPED through 04-03 @ 374.79" / "stopped …" / "held to 04-08 close", with P&L) and a total: "Total P&L … · loss … / limit $450 — WITHIN LIMITS", or the problem list.
- **Submit risk plan** is enabled only after a passing stress test.

### Rules, data and formulas

**Data source.** `src/data/historical-prices/2025-feb-may.json`. Source string, verbatim: "Yahoo Finance chart API (query1.finance.yahoo.com/v8/finance/chart), daily interval, unadjusted-for-dividends OHLC as returned (split-adjusted). Retrieved 2026-11-27. Period 2025-02-03 .. 2025-05-30."
- 82 sessions, 5 symbols.
- The replay starts at index 19 (the 2025-03-03 close). There are 62 playable sessions through 2025-05-30.
- The bars are never modified. The intraday animation is display-only.

Key real bars (O / H / L / C):

| Date | AAPL | TSLA | NVDA |
|---|---|---|---|
| 04-02 | 221.32 / 225.19 / 221.02 / 223.89 | 254.60 / 284.99 / 251.27 / 282.76 | 107.29 / 111.98 / 106.79 / 110.42 |
| 04-03 | 205.54 / 207.49 / 201.25 / 203.19 | 265.29 / 276.30 / 261.51 / 267.28 | 103.51 / 105.63 / 101.60 / 101.80 |
| 04-04 | 193.89 / 199.88 / 187.34 / 188.38 | 255.38 / 261.00 / 236.00 / 239.43 | 98.91 / 100.13 / 92.11 / 94.31 |
| 04-07 | 177.20 / 194.15 / 174.62 / 181.46 | 223.78 / 252.00 / 214.25 / 233.29 | 87.46 / 101.75 / 86.62 / 97.64 |
| 04-08 | 186.70 / 190.34 / 169.21 / 172.42 | 245.00 / 250.44 / 217.80 / 221.86 | 103.81 / 105.85 / 94.46 / 96.30 |
| 04-09 | 171.95 / 200.61 / 171.89 / 198.85 | 224.69 / 274.69 / 223.88 / 272.20 | 98.89 / 115.10 / 97.53 / 114.33 |

**Account constants.** Start $10,000. Goal ≥ $12,500 at any close. Floor < $8,500 at any close means bust. The floor warning is at $9,250.

**Timing (no look-ahead).** An order entered while day *t* is displayed acts from session *t+1*. Session order inside the engine:
1. Cancels and bracket edits entered on *t−1* take effect.
2. Opening-gap check for held positions.
3. Close orders fill at the open.
4. Market entries fill at the open. Working limits fill at the open if the open is at or better than the limit.
5. Intraday checks on the real high/low: the adverse level (stop or liquidation, whichever is closer) first, then take-profit. After that, untouched limits whose price is inside the range fill at the limit.
6. Financing is charged, equity is marked to the close, and the goal and floor are checked.

**Leverage / margin (isolated).**
- Leverage ∈ {1, 2, 3, 5}.
- The player types the **margin**. Position (notional) = margin × leverage.
- Minimum notional $100.
- **Per-asset cap**: total margin per symbol ≤ $4,000 (40% of start), adds included.
- **Buying power rule** (engine): used margin + new margin + fee ≤ equity marked at that open.
- One side per symbol. To flip, close first.

**Liquidation.**
- Maintenance = 50% of margin.
- Liquidation price = avg ∓ 0.5 × margin / shares = avg × (1 ∓ 0.5/L). The adverse move is 50% at 1×, 25% at 2×, 16.7% at 3× and 10% at 5×.
- Margin level per position = (margin + unrealized P&L) / margin. Liquidation is at 50%, and the margin-call pause is below 70%.

**Exits.**
- If the open is already past the stop or liquidation price, the exit fills **at the open** (worse). A take-profit gapped through fills at the (better) open.
- If both the stop and the take-profit are inside one day's range, the stop wins.
- A position opened by an intraday limit fill can be stopped or liquidated that day but cannot take profit that day.

**Costs.**
- Fee: 0.1% of notional per fill (entries, exits, stops, liquidations).
- Financing: 6%/yr ÷ 252 per session on (entry notional − margin), charged at each close. Example: 3×, $12k position → $8k borrowed → $1.905/day.

**Equity** = cash + Σ unrealized P&L. Margin is reserved, not spent. Fees and financing reduce cash.

**Account panel display formulas.** These differ from the engine rules; see Known limitations.
- Free margin = equity − used margin.
- "Buying power" = max(0, free margin) × 5.
- Account "Margin lvl" = equity ÷ used margin.

**Drawing tools** (visual only, no effect on results):
- Trend line: 2 taps. Horizontal line: 1 tap, labelled with its price. Fibonacci: first tap = 100%, second tap = 0. Levels 0 / 23.6% / 38.2% / 50% / 61.8% / 78.6% / 1, each labelled with its price; price(r) = b + (a − b) × r.
- Tap a drawing to select it. ⌫ or the Delete/Backspace key removes it. CLR clears the symbol. Esc cancels the active tool.
- The tool returns to cursor after a drawing is completed.
- Drawings are stored per symbol in mission state.

**Reference winning run** (short AAPL + TSLA, $4,000 margin each, 3×, placed 04-02):

| Close | Equity | Note |
|---|---|---|
| 2025-04-03 | $10,019.38 | fills at the open: AAPL 205.54 (liq 239.80), TSLA 265.29 (liq 309.50); fees $12 each |
| 2025-04-04 | $12,139.97 | |
| 2025-04-07 | **$12,817.90** | goal, tape stops (financing so far $11.43) |

**Balance simulation** (from SOLUTION.md; all re-run and confirmed against `engine.ts` for this document). Same short AAPL + TSLA read on 04-02 with $4,000 margin each:

| Leverage | Result |
|---|---|
| 1× | never wins (peak $11,291 on 04-08; the tape expires at $8,859.40) |
| 2× | wins 04-08 ($12,575.13) |
| 3× | wins 04-07 ($12,817.90) |
| 5× | wins 04-04 ($13,564.07) |
| 3× with $3,000 / $3,500 margin | wins 04-08 ($12,894 / $13,377) |
| 2× with $3,000 / $3,500 margin | no win; busts 05-13 / 05-12 |

Other winning reads:
- Long NVDA + TSLA placed 04-08 ("buy the panic") at 2×, 3× or 5× wins 04-09.
- Long NVDA + TSLA placed 04-04 wins 04-09 at 2× or 3×, and 04-07 at 5×.
- Short AAPL + TSLA from 03-03 wins 04-04 at 2×, and 03-10 at 3× or 5×.

Losing reads:
- Long NVDA + TSLA placed 04-07 wins only at 2× (on 05-09) and busts 04-08 at 3× or 5×.
- Long AAPL + TSLA placed 04-02: 2× busts 04-07; 3× busts 04-04; 5× has TSLA liquidated intraday 04-04 at 238.76 (= 265.29 × 0.9) and busts that close at $6,260.82.
- Short AAPL + TSLA placed after the crash (04-04) at 5× is liquidated and busts 04-07.

**Random-play distribution.** Every entry day (03-03 to four sessions before the end) × side × each of the 10 symbol pairs, $4,000 margin each, held to the end: n = 1,180 per leverage. Re-computed for this document:

| Leverage | Win | Bust | Expired | Any liquidation |
|---|---|---|---|---|
| 1× | 5.7% | 21.0% | 73.3% | 0% |
| 2× | 21.3% | 48.1% | 30.7% | 1.5% |
| 3× | 30.1% | 48.2% | 21.7% | 6.1% |
| 5× | 31.4% | 54.6% | 14.1% | 21.4% |

**Risk Desk model.**
- Entry at the 04-02 close for each name. Stop = entry × (1 − stop%).
- For 04-03 through 04-08: if open ≤ stop, the exit is at the open ("gap"); else if low ≤ stop, the exit is at the stop; else the position is marked at the 04-08 close.
- P&L = exit notional − size − 0.1% × size − 0.1% × exit notional.
- Requirements: total size ≥ $10,000, each size $0–$4,000 in multiples of $250, stop 1–25% in 0.5 steps, no duplicate symbols, total loss ≤ $450.
- The default book ($2,000 × 5 at 10%) loses $971.87 and fails.

Per-$1,000 loss of the best stop choices (re-computed):
- MSFT: −2.1% with a 1–1.5% stop (gap 04-03).
- GOOGL: −4.0% with 1–3.5%.
- TSLA: −6.4% with 1–6%.
- NVDA: −6.5% with 1–6%.
- AAPL: −8.4% with 1–8%.

### Win condition and validation

**Trade mode.** Evidence: `{ mode: "trade", orders: OrderInput[], claimDay }`. The UI sends the orders placed before the end day, with claimDay = the session where the goal was hit. `validate.ts` re-simulates from scratch with `engine.ts`. Rejection reasons:
- "no evidence" / "unknown evidence mode"
- "orders must be an array"
- "invalid claimDay" (must be after the start and ≤ the last day)
- "malformed order log — order #n: {shape error}". Shape errors include: placedDay outside the window, unknown symbol, bad side, leverage not 1/2/3/5, notional < $100, margin > $4,000, bad limit price, SL/TP % not in (0, 100), cancel not referencing an earlier limit of the same symbol, non-positive bracket prices.
- "order log contains orders placed after the claimed session"
- "illegal leverage L" / "per-asset margin cap violated in SYM" (independent re-check over the fills)
- "SYM should have been liquidated" (a position survived a close beyond its liquidation price)
- "equity fell below the floor on DATE"
- "replayed equity on DATE is $X, goal is $12,500" (also returned if the goal was reached on a different day than claimed)

Success: the replay status is "won" and its end day equals claimDay.

**Risk Desk mode.** Evidence: `{ mode: "riskdesk", book, unlock }`.
- `unlock` must be `{by: "organizer"}` (admin mode) or `{by: "attempts", failedRuns}` with at least 3 runs. Each run is re-simulated and must not be "won". A "running" (abandoned) run must have played at least 5 sessions.
- Reasons:
  - "Risk Desk is locked"
  - "Risk Desk needs 3 verified failed attempts"
  - "unlock evidence rejected: {failed run is not an object | failed run malformed | failed run has a malformed order log | that run actually reached the goal | abandoned runs must play at least 5 sessions}"
  - "Risk Desk: {first problem}". Problems: line errors such as "SYM: size must be 0..4000", "…multiple of $250", "…stop must be 1..25%", "…stop step is 0.5%", "SYM listed twice", "exposure $X < required $10,000", "loss $X > limit $450".

**Failed-attempt logging (UI).** The ↺ button or "Start attempt n+1" logs the current run as a failed run if it is busted or expired, or if it is still running with at least 5 sessions played. ↺ before 5 sessions just restarts without logging. Failed runs live in mission state, so the shell's Restart clears them.

### Hints (verbatim)
1. "These are REAL 2025 prices and the tape runs live. Hit ❚❚ whenever you want to think. What actually happened to US markets in spring 2025?"
2. "+25% won't come from 1× — you need leverage AND the right side. The tape stops on 2 April: the tariff news lands AFTER the close and orders fill at the NEXT open. Keep leverage at 2–3×: at 5× a 10% move against you liquidates the position."
3. "When the tape pauses on 2025-04-02: SHORT AAPL and SHORT TSLA, $4,000 margin each at 3× (market orders), then ▶ Resume through the crash headlines. The goal is hit at the 04-07 close (≈ $12,818)."

### Exact winning walkthrough
1. BEGIN MISSION. Dismiss the 4-card briefing. The tape starts automatically.
2. The tape pauses on 2025-03-04 (Canada/Mexico tariffs). Press **▶ Resume**.
3. The tape pauses on **2025-04-02** with BREAKING "After the close: US announces sweeping "Liberation Day" reciprocal tariffs."
4. Click **AAPL** in the watchlist. Choose **SELL / SHORT**, **Market**, margin **4000** (or the $4k preset), leverage **3×**. Press "Short AAPL $12,000 · 3×".
5. Click **TSLA** and repeat: "Short TSLA $12,000 · 3×". The Orders tab now shows 2 queued orders.
6. Press **▶ Resume**:
   - 04-03: the shorts fill at 205.54 / 265.29 and the tape pauses on the crash headline. The meme interruption fires.
   - **▶ Resume**: 04-04 pauses on the China-retaliation headline at equity $12,139.97.
   - **▶ Resume**: the 04-07 close gives $12,817.90, "GOAL HIT", and the tape stops.
7. Press **Submit track record**. The reward screen appears.

Evidence produced: `{ mode: "trade", orders: [{placedDay: 41, symbol: "AAPL", action: "open", side: "short", notional: 12000, leverage: 3}, {placedDay: 41, symbol: "TSLA", …}], claimDay: 44 }`.

The Playwright solver (`tests/e2e/solvers/yaroslav_trader.ts`) does exactly this. In e2e mode the tape does not auto-start and runs at 40 ms per session without animation. Before ordering, the solver also draws one horizontal line and one Fibonacci retracement as a smoke test.

**Risk Desk walkthrough** (after 3 logged failures or in admin mode):
1. Open the Risk Desk.
2. Set MSFT $4,000 with a 1% stop, GOOGL $4,000 with a 2% stop, TSLA $2,000 with a 5% stop, AAPL $0, NVDA $0. Exposure is $10,000.
3. **Run stress test**. All three positions gap out on 04-03: MSFT −$84.86, GOOGL −$158.89, TSLA −$127.44. Total loss $371.20, "WITHIN LIMITS".
4. **Submit risk plan**.

### Other valid solutions / common wrong paths
- **Valid alternatives.**
  - The same shorts at 2× (wins 04-08) or 5× (wins 04-04).
  - 3× with $3,000–$3,500 margin.
  - Buy the panic on 04-08: long NVDA + TSLA at 2–5×, wins 04-09 on the tariff-pause rally.
  - Long NVDA + TSLA on 04-04.
  - Short the March slide from 03-03 at 2–5×.
  - Any mix of limit orders and brackets, as long as the replay reaches $12,500 at some close.
- **Common wrong paths.**
  - Staying at 1×: the account can never reach +25% on these reads.
  - Going long after the 04-02 headline (wrong side): busts; at 5× TSLA is liquidated intraday 04-04.
  - Shorting after the crash (04-04) at 5×: a position is liquidated in the 04-07 rebound and the account busts at the 04-07 close.
  - Buying the dip on 04-07 at 3× or 5× ("catching the knife"): busts 04-08.
  - A stop beyond the liquidation price: the ticket warns "never reached".
  - Expecting a stop to protect from an overnight gap: it fills at the open.
  - Exceeding $4,000 margin per stock: refused in the ticket.

### Optional AI (Claude) behaviour, if any
None. There is no `/api/yaroslav_trader` route. All outcomes are deterministic replays of bundled data.

### Side gags / decorative extras
- A cosmetic "LIVE hh:mm ET (sim)" intraday animation with a forming candle, explicitly labelled as simulated.
- The meme interruption on the crash day.
- The "Risk manager's verdict: reset, reflect, retry" text.
- The `ATTEMPT n` counter.
- Drawing tools: a functional TradingView imitation with no gameplay effect.
- An equity sparkline with goal and floor lines.
- Victory line (shell): "Return achieved without blowing up. The AI quietly closes its 47 meme-stock tabs."
- The friend entry has no `rewardClue`. The shell shows its default reward text.

### Known limitations, placeholders, open questions for the reviewer
- **Outcome depends on knowing history.** The intended solution relies on the player remembering (or inferring from one headline) that markets crashed after 2 April 2025. The headlines are shown only once their date is reached. The 04-02 headline arrives "after the close" exactly when orders can still be placed for the 04-03 open. This is deliberate, but it means the "aha" is largely recall of a real event.
- **The Risk Desk shows future prices.** Its table reveals the open and low % for 04-03 through 04-08, so it is a pure arithmetic puzzle. There is no forecasting in it.
- **Account panel figures differ from the engine rules.** "Buying power" displays free margin × 5 (maximum notional at 5×), while the engine enforces margin + fee ≤ equity. The account-level "Margin lvl" is equity ÷ used margin, while the per-position M.lvl (which drives the margin call and liquidation) is (margin + P&L) ÷ margin. Both are internally consistent, but a reader may confuse them.
- **The margin field label is slightly misleading.** It says "$100–$4,000 per stock", but the $100 minimum is enforced on notional, not margin. At 2× or more, a margin under $100 can pass if the notional is at least $100.
- **Today's close can leak mid-animation.** While a session is still animating, the engine has already simulated that day's close. The limit-order pre-check message ("a buy limit must be below the last price X") quotes that close. Orders still fill only from the next open, so this is not exploitable for a market-order edge.
- **The second meme interruption is unused** (the Telegram-cousin line is never triggered).
- **Failed-run logging can be farmed.** ↺ after at least 5 sessions logs an abandoned run, so the Risk Desk can be unlocked in about 3 × 6 s of play without real attempts. The validator checks only that each run is genuine (not won, at least 5 sessions).
- **The tape auto-starts only after the briefing is dismissed.** On later visits it auto-plays immediately on load. A player who reloads mid-run resumes at the saved day with the tape running.
- **Only 5 symbols and the period Feb–May 2025** are available. The winning window is narrow in time (04-02 → 04-07/04-09) but broad in leverage and size choices.
