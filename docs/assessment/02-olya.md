## 1. The Investment Committee — Olya (`olya`)

**Who this is for.** Olya works in private equity (dossier: "Clearance: PRIVATE EQUITY. Known to read footnotes for pleasure."). The identity theme in `src/content/friends.ts` is "Ambition, persistence and striving toward goals. Her determination inspired him when he questioned his direction." The game asks her to do a small piece of investment due diligence: check pitch-deck numbers against source data, reject the startups that lie, and close a term sheet at the right valuation. The fund is called "Persistence Partners", a reference to the identity theme.

**Concept in one paragraph.** The player is a Senior Associate on an investment committee (IC) with a €100,000 fund. Three fictional startups pitch: 🐶 Pawbnb ("Airbnb for pets"), 🙇 ExcuseFlow ("B2B excuses-as-a-service") and 🚚 RouteSage ("Route optimisation for small fleets"). Each has a pitch slide with big gold "SLIDE CLAIMS" and white "RAW DATA" cards (billing export, bank-balance chart, burn bar chart). Two of the six slide claims are false. The player catches them by dropping the false claim onto the raw number that disproves it. This triggers an Ace-Attorney-style "OBJECTION!" splash. The player then invests in the honest startup at the right valuation. The tone is comedic finance: a golden-retriever Head of Finance, an auditor called "Kowalczyk & Daughters", and a partner who "stares silently at each founder for 11 minutes". The visual identity is navy (#0a1628) with gold (#d4af37) accents, a serif "TERM SHEET" on cream paper, and a red "STAMP & SEND TO THE IC" button.
Shell texts (shared intro screen): title "The Investment Committee"; tagline "€100,000. Three startups. One of them is lying about a zero."; opening hook "THE FUND HAS €100,000 AND ZERO JUDGEMENT. A Senior Associate has been summoned."; corrupted record "RECORD DAMAGED: source of 'ambition' module not found. AI assumes ambition was downloaded for free."

**Target time / difficulty.** Expert (PE/VC analyst): about 3–5 minutes. ARR = customers × price × 12 and runway = cash ÷ burn are standard, and an expert can spot both lies by mental arithmetic without using the calculator. Non-expert with a helper: about 7–12 minutes, mostly spent learning the tap/drag interaction and the calculator. There are two moments of insight ("aha"):
1. Pawbnb's "€720K ARR" is 10× the real €72,000, because a zero was added.
2. ExcuseFlow's "18 MONTHS RUNWAY*" has a footnote. The real runway is €70k ÷ €35k = 2 months.
A third, smaller one is on the term sheet: the founders' floor (€900k pre-money) is exactly the valuation that gives 10% ownership.

### Player flow, step by step

**0. Shell intro.** BEGIN MISSION ▶. On the first start (never under `?e2e=1`) a 5-card tutorial modal opens, titled "Investment Committee · how to play". It shows "n/5" and has Back / Skip / Next buttons, with "Let's go" on the last card. A floating "? How to play" button (bottom-right) reopens it. Cards, verbatim:
1. 🎯 **Your objective** — "You sit on the Investment Committee with €100k. Three startups pitch, two of their slides contain a lie. Catch both lies, then invest in the honest startup."
2. 🧰 **Your tools** — "One tab per startup. Gold dashed numbers = **SLIDE claims** (marketing). White cards = **RAW DATA** (the truth). The **calculator** turns raw numbers into ARR and runway."
3. ▶ **How to play** — "Tap a raw number, then its calculator slot. If a slide claim doesn't match the raw data, drag it (or tap → tap) onto the raw number or result that busts it → **OBJECTION!**"
4. 🏆 **How you win** — "Both lies BUSTED and the honest startup's calculator filled in. Then ✍ Term sheet: pick it, write a €100k cheque at a valuation the founders sign and that gets you ≥ 10%, sign, stamp."
5. 💡 **Tip** — "ARR = customers × price × 12. Runway = cash ÷ monthly burn. Objecting to a true claim only costs 🎩 credibility (and pride)."

**Persistent chrome.**
- Fund ribbon: "Persistence Partners · €100k fund" / "MANDATE: one startup · real numbers only".
- Pills: `ARR ≥ €200k`, `runway ≥ 9 mo`, `€100k → ≥ 10%`, and `🎩 cred 100%`.
- Four tabs: 🐶 Pawbnb, 🙇 ExcuseFlow, 🚚 RouteSage, ✍ Term sheet. On 390px mobile, tabs show icons only. A company tab gets a green ✓ when its filled calculator passes the mandate, a red ✗ when it fails, and ⚡ once one of its claims has been busted.
- Objective banner with a `n/2 lies caught` counter. The banner text is contextual (verbatim):
  - Default: "**Step 1/2 · 2 of the 6 SLIDE claims are lies.** Check them against the RAW DATA, catch both, then invest in the honest startup."
  - On a tab whose calculator shows a mandate failure: "**Your maths says ✗.** Does a slide claim say otherwise? Drag it onto your result → OBJECTION."
  - On a tab already busted: "**Busted ⚡** This startup lied. {n} more lie(s) hiding in the other tabs."
  - Both caught: "**Both lies caught.** Make sure the honest startup's calculator is filled, then open **✍ Term sheet**."
  - Term-sheet tab with fewer than 2 caught: "**Not yet.** {n} lying slide(s) still uncaught — go back and yell OBJECTION first." (The tab stays usable.)
  - Term-sheet tab with both caught: "**Step 2/2 · Close the deal.** Pick the honest startup, slide the valuation until the founders sign *and* the pie hits 10%, sign."
- Under the banner on company tabs: "**🧮 Check:** tap a **RAW** number, then its slot in the calculator (or drag)." and "**⚡ Object:** drop a **slide** number on the raw number / result that proves it wrong."

**1. Company tabs (Pawbnb, ExcuseFlow, RouteSage).** Each tab shows:
- **Pitch slide** (navy/purple gradient), headed "PITCH DECK · SLIDE 3 · TRACTION" with a "SLIDE CLAIMS · may lie" tag. It holds two big gold dashed claim chips and a footnote line (see data below).
- **RAW DATA cards** (white):
  - Billing card: "paying customers" chip × "price each" chip, a row of emoji icons (1 icon ≈ 10 customers, max 30) and an extra line.
  - "Bank of Optimism · balance" line chart, Jul–Oct, with a "cash today" chip.
  - "Monthly net burn" bar chart, Aug–Oct, with a dashed average line and an "avg / month" chip.
  - A yellow sticky note from the founder or a customer.
- **Due-diligence calculator** ("▦ DUE-DILIGENCE CALC · NAME"), with two rows:
  - `ARR = [customers] × [€/mo] × 12 = result`
  - `Runway = [cash] ÷ [burn/mo] = result`
  
  Each result shows a ✓/✗ badge against the mandate (`✓ ≥ €200k` / `✗ < €200k`, `✓ ≥ 9 mo` / `✗ < 9 mo`). The header reads "INVESTABLE ✓" or "MANDATE ✗". On mobile the calculator is sticky at the top of the scroll area. Filled slots have a small ✕ to clear them.

**Controls.** Every number (raw chip, claim chip, calculator slot, calculator result) is both draggable and a drop target.
- **Tap → tap:** the first tap picks the item up. A gold pill appears at the bottom: "✋ <label> — now tap where it goes", with ✕ to cancel. The second tap combines the two items. Tapping the same item again puts it down.
- **Drag:** pointer movement over 8px starts a drag with a floating gold ghost label. Dropping onto another item combines them.
- While an item is held, valid targets glow and pulse. Only targets that are logically allowed glow, for example only the matching-kind slot of the same company.
- Switching tab drops the held item.

The interaction is identical on desktop and 390px mobile. Layout: one column on mobile, two columns from `lg`.

**Combination outcomes.**

| Combination | Outcome |
|---|---|
| Raw number + its matching slot | Fills the slot. Toast "`<label>` → `<kind>`" (e.g. "240 customers → customers"). |
| Raw number + wrong-kind slot | Toast: "That's {kind}, this slot wants {the customer count / the monthly price / cash in the bank / the monthly burn}." |
| Raw number from another company + slot | Toast "Wrong company's number." (In practice unreachable because tabs drop the held item.) |
| Slide claim + slot | Refused, −5 credibility. Toast: "🙅 Deck numbers aren't verification (mandate §1). Biscuit is offended." |
| Result + slot | Toast "That's already a result — feed the calculator RAW numbers." |
| Claim + claim | Toast "Comparing a slide with a slide is how the hamster NFT happened." |
| Raw + raw | Toast "Those two agree. Drag a SLIDE claim onto the raw number that busts it — or a raw number into the calculator." |
| Claim + raw number or result (either order) | An **objection**, judged as in the next table. |

**Objection judging.** The result is a full-screen splash that auto-dismisses after 2.6s (0.4s in test mode) and never blocks input. It shows either "OBJECTION!" (gold, with the founder's line) or "OVERRULED." (grey, with the IC's line).

| Case | Verdict and line |
|---|---|
| Lie + a busting target | **OBJECTION!** The claim is struck through and gets a red rotated "BUSTED" stamp. The ⚡ appears on the tab and the counter goes up. |
| True claim + anything | **OVERRULED.**, −10 credibility, the claim's own "overruled" line (see data). |
| Lie + a non-busting raw number of the same company | **OVERRULED.**, −10 credibility, one of three misfire lines picked by `(claimId.length + targetId.length) % 3`: "That number has nothing to do with this claim. The founder looks relieved." / "Wrong exhibit, counsel. The founder starts a victory TikTok." / "The IC squints. Those two numbers aren't even talking about the same thing." |
| Lie + result chip, but the calculator row is not from correct raw numbers | "Your own calculation isn't from the right raw numbers yet. Fix the calculator first." |
| Target from another company | "That's another company's number. Cross-examining the wrong witness." |

Founder lines on OBJECTION!:
- Pawbnb: "Biscuit… did you add a zero again? (Biscuit wags guiltily.)"
- ExcuseFlow: "So sorry — our product generated that slide. And this apology."

**Meme interruptions** (shell "emergency broadcast" banner, 5s, never in test mode):
- 3s after the first Pawbnb bust: "📣 The founder of Pawbnb is calling. He would like to discuss 'vibes-based revenue'."
- On the first company pick on the term sheet: "📣 URGENT: The AI tried to invest the whole fund in a hamster NFT. The transaction was blocked by common sense."

**Credibility (🎩).** Starts at 100%, minimum 0. It goes down by:
- 10 for each OVERRULED,
- 5 for each claim put into a slot,
- 5 for each failed submit.

It is flavour only. Nothing reads it for validation.

**2. ✍ Term sheet tab.** Left column:
- **"① PICK THE ONE COMPANY"**: three buttons with a live status line. The status is "slide busted" (plus a rotated "OBJECTION" stamp), "not verified yet", "passes your calc", or "fails: ARR + runway"-style text.
- **"💬 #negotiation · pre-money"** chat, with fixed lines:
  - 🐶 Pawbnb: "€3M pre-money. Because dogs."
  - 🙇 ExcuseFlow: "€2M pre. Sorry this message is 3 h late."
  - 🚚 RouteSage: "€1.2M pre. Negotiable — we're reasonable people."
  - Our partner: "\*stares silently at each founder for 11 minutes\*"
  
  Below these is a live founder bubble ("… · live, reacting to your slider"):
  - pre < €900,000: "€X?! We walk. 🚪 The stare has limits." (red)
  - pre = €900,000: "…FINE. €900,000. You win. 😩 Please stop staring."
  - pre ≥ the selected company's opening ask: "€X? Deal! Where do I sign?! 🍾"
  - otherwise: "€X? Sure, we'd sign that today. 😊"
  
  With no company selected, the speaker is "All founders". The same reply is also shown inline under the dials.

Right column, a cream "TERM SHEET" ("NON-BINDING · SUBJECT TO IC", "Persistence Partners Fund I → ____"):
- **② Cheque** dial: − / slider / + buttons. Range €10,000–€150,000, step €10,000, **default €50,000**. Above €100k it shows the warning "⚠ more than the fund has!".
- **③ Pre-money valuation** dial: range €500,000–€3,000,000, step €100,000, **default €1,500,000**.
- **Ownership pie** with a tick at 10%. It shows "X.X%" and "fund owns", and turns red below 10%.
- Readouts: "post-money = pre + cheque" and "fund cash left" (€100,000 − cheque).
- **④ Sign here**: a 300×80 freehand signature pad (finger or mouse) with a "clear" link. Caption: "Scribble with your finger or mouse — with conviction." It changes to "✓ Signed. Witness: the AI, who promises to stop saying “vibes”." once the ink length is at least 80 units.
- **🔨 STAMP & SEND TO THE IC** submits. On failure, a "RETURNED" stamped box shows "IC MINUTES · ATTEMPT #n" and the reason text (see validation). On success, the shell's reward screen appears.

### Rules, data and formulas

**Mandate.** Fund €100,000; verified ARR ≥ €200,000; runway ≥ 9 months; ownership ≥ 10%; founders' floor (lowest signing pre-money) €900,000.

**Formulas.**
- ARR = customers × €/month × 12
- Runway = cash today ÷ monthly net burn
- Post-money = pre + cheque
- Ownership = cheque ÷ post

Tolerances in `calcCorrect`: ARR ±0.5, runway ±0.01. Display formats: results as "€72,000" and "2 mo". Chart labels use `fmtK` (e.g. "€400k").

**Raw data (ground truth).**

| | Customers | €/mo | ARR | Bank Jul/Aug/Sep/Oct (cash today = Oct) | Burn Aug/Sep/Oct → avg chip | Runway | Opening ask |
|---|---|---|---|---|---|---|---|
| Pawbnb | 240 | 25 | **€72,000** ✗ | 460k / 440k / 420k / **400k** | 19k / 21k / 20k → **€20,000/mo** | 20 mo ✓ | €3,000,000 |
| ExcuseFlow | 500 | 40 | €240,000 ✓ | 175k / 140k / 105k / **70k** | 34k / 36k / 35k → **€35,000/mo** | **2 mo** ✗ | €2,000,000 |
| RouteSage | 150 | 160 | €288,000 ✓ | 216k / 204k / 192k / **180k** | 11k / 13k / 12k → **€12,000/mo** | 15 mo ✓ | €1,200,000 |

Only RouteSage passes the mandate. Pawbnb fails on ARR; ExcuseFlow fails on runway.

Card texts:
- Billing titles: "Stripe · billing export Oct" / "Auditor letter · Kowalczyk & Daughters" / "customer_metrics_oct.xlsx".
- Billing extras: "Churn 0%* — *the Cancel button opens a video of a sad beagle" / "Verified & reconciled to bank receipts ✔" / "Logo churn 3% · NRR 104% · NPS 61".

**Slide claims** (two per company; two are lies):

| Claim (verbatim) | Truth | Lie? | Busted by | Overruled line (verbatim, true claims) |
|---|---|---|---|---|
| "€720K ARR 🚀" (Pawbnb) | €72k | **yes** | raw `240`, raw `€25/mo`, or the ARR result chip (only if the ARR row is correctly filled) | — |
| "240 happy households" (Pawbnb) | 240 | no | — | "240 is exactly what Stripe says. Biscuit is smug now. Thanks." |
| "€240K ARR (audited!)" (ExcuseFlow) | €240k | no | — | "The auditors signed it: 500 × €40 × 12 = €240k. Annoyingly, it's true." |
| "18 MONTHS RUNWAY*" (ExcuseFlow) | 2 mo | **yes** | raw `€70,000`, raw `€35,000/mo`, or the runway result chip (if correct) | — |
| "≈ €290K ARR" (RouteSage) | €288k | no | — | "“≈” means approximately. €288k → €290k is rounding, not fraud. The CEO adjusts his one suit nervously." |
| "15 months runway" (RouteSage) | 15 | no | — | "€180k ÷ €12k = 15. Boring. Correct. Boringly correct." |

Slide footnotes:
- Pawbnb: "Figures prepared by Biscuit, Head of Finance (golden retriever, 4). Very good boy."
- ExcuseFlow: "\*assuming we stop paying salaries, rent and the espresso machine — and the machine agrees."
- RouteSage: "We optimise routes. That's it. That's the deck."

Sticky notes:
- Pawbnb: "Numbers are a social construct. The ARR looked lonely, so we gave it some company. 🐶" — founder@pawbnb.pet
- ExcuseFlow: "Runway is a state of mind. Also my uncle might have some money in a sock." — CEO, ExcuseFlow
- RouteSage: "I deliver only to my mother. Twice a day. It found a route that avoids my ex. 10/10." — customer #88

**Term-sheet maths.** €100k cheque:
- €900k pre → €1.0M post → 10.0% (the only pre-money that both signs and reaches 10%).
- €1.0M pre → 9.1%.
- €1.2M pre → 7.7%.

A pre-money below €900k gives over 10%, but the founders walk.

**Persistence.** Slots, objections, term sheet, current tab, credibility, flags and attempt count are persisted per mission (they survive a reload; cleared by Restart).

### Win condition and validation

The UI submits `{ slots, objections, term }`. `validate.ts` re-checks everything from raw token ids, in this order. The first failing check returns its reason verbatim:

1. Not an object → "Empty IC pack."
2. **Calculator contents.** For every company, any filled slot must be a known raw token of that company and of the matching kind. Failure reasons:
   - "{Name}: unknown number in the calculator."
   - "{Name}: a pitch-deck number is in the calculator. Decks are marketing, not verification."
   - "{Name}: that calculator uses another company's numbers."
   - "{Name}: the {customers|price|cash|burn} slot holds the wrong kind of number."
   
   Empty slots are allowed. Only the invested company must be complete.
3. **Objections.** Each objection on record is re-judged with `judgeObjection` against the submitted slots:
   - Malformed → "A malformed objection was filed."
   - Not sustained → "Unsupported objection on the record: {judge line}".
   
   Both `p-claim-arr` and `e-claim-runway` must be present. Otherwise: "One pitch slide is still lying and nobody objected. Look hard at {Pawbnb|ExcuseFlow}'s slide versus its raw data."
4. **Term sheet** (`checkTermSheet`):
   - No company → "No company on the term sheet. The fund cannot invest in 'general optimism'."
   - Invested in an objected company → "You yelled OBJECTION at {Name} and then tried to wire them money. The IC is confused and slightly impressed."
   - Chosen company's calculator not fully and correctly filled → "You never verified {Name}'s numbers. Fill both rows of its calculator before wiring a cent."
   - Chosen company fails the mandate → "{Name} fails the mandate: {verified ARR is only €72,000 | runway is 2 months — the money runs out before the champagne arrives}. Term sheet shredded. Confetti made from it." (In practice this is preceded by the objection check for Pawbnb/ExcuseFlow if the player objected.)
   - Cheque ≤ 0 or non-numeric → "The cheque is blank."
   - Cheque > €100k → "The fund only has €100,000. You tried to wire €X. The hamster NFT was blocked for less."
   - Cheque < €100k → "Mandate: one ticket only — the full €100,000. Grandma didn't lend us money to be timid."
   - No pre-money → "No valuation on the term sheet."
   - Pre < €900k → "At €X pre-money the founders walked out. Nice ownership, zero company. Find the lowest number they still sign."
   - Pre = €1,200,000 and RouteSage → "€1.2M is just RouteSage's opening ask — that's 7.7%. The partner stared for 11 minutes; don't waste the stare."
   - Ownership < 10% → "Ownership X.X% — mandate says ≥ 10%. Push the valuation down until the pie hits the line (the founders have a floor)."
   - Signature ink length < 80 (in the 300×80 viewbox) → "Unsigned term sheet. Scribble your signature — with conviction."

**Success:** both lies objected with valid targets, RouteSage calculator fully correct, term = RouteSage / €100,000 / €900,000 / signed. Because cheque and pre-money are on fixed steps, exactly one cheque/valuation pair is accepted.

### Hints (verbatim)
1. "Slides are marketing; the white RAW DATA cards are the truth. Check each big slide number against the raw numbers — the calculator does the maths if you feed it (tap a raw number, then its slot)."
2. "ARR = customers × price × 12. Runway = cash today ÷ monthly net burn. One slide added a zero; another promises a runway the bank chart laughs at. Drop that slide number on the raw number (or your result) that proves it wrong → OBJECTION!"
3. "Pawbnb: 240 × €25 × 12 = €72k, slide says €720k → object. ExcuseFlow: €70k ÷ €35k = 2 months, slide says 18 → object. RouteSage is honest (≈€290k is rounding): verify its calculator, invest €100k. Founders won't go below €900k pre, and €900k is exactly 10%."

### Exact winning walkthrough
1. BEGIN MISSION. Close or skip the tutorial.
2. **🐶 Pawbnb tab.** Tap `240`, then the `customers` slot. Tap `€25/mo`, then the `€/mo` slot. The ARR result shows €72,000 ✗ < €200k. Drag (or tap → tap) "€720K ARR 🚀" onto the €72,000 result. You get OBJECTION! and BUSTED. (Shortcut: drop the claim directly on `240` or `€25/mo` without filling the calculator.)
3. **🙇 ExcuseFlow tab.** Drop "18 MONTHS RUNWAY*" onto `€70,000` (cash today) or `€35,000/mo`. You get OBJECTION! and the counter shows 2/2. (Alternatively fill cash and burn and drop the claim on the "2 mo" result.)
4. **🚚 RouteSage tab.** Fill all four slots: `150` → customers, `€160/mo` → €/mo, `€180,000` → cash, `€12,000/mo` → burn. The results are €288,000 ✓ and 15 mo ✓, and the header shows "INVESTABLE ✓". Do not object to anything here.
5. **✍ Term sheet tab.** Tap **RouteSage**. Press Cheque **+** five times (€50,000 → €100,000). Press Pre-money **−** six times (€1,500,000 → €900,000). The founder bubble says "…FINE. €900,000. You win. 😩 Please stop staring." and the pie shows 10.0%.
6. Scribble a signature in the pad until the caption says "✓ Signed…".
7. Press **🔨 STAMP & SEND TO THE IC**. The reward screen appears.

The Playwright solver (`tests/e2e/solvers/olya.ts`) follows exactly this path. It uses drag on desktop and tap-tap on mobile for the Pawbnb objection, and a tap-tap of the ExcuseFlow claim onto `€70,000`.

### Other valid solutions / common wrong paths
- **Valid variations.**
  - Objections can target either the raw number or the calculator result. The order of tabs does not matter.
  - Filling Pawbnb's or ExcuseFlow's calculators correctly is allowed but not required.
  - Overruled objections do not block the win. They only cost credibility and are not recorded.
  - Partially filled calculators of non-invested companies are allowed, as long as each filled slot has the correct raw token.
  - The term sheet can be opened at any time.
- **Common wrong paths.**
  - Objecting to "≈ €290K ARR": a classic over-pedantic catch, OVERRULED.
  - Objecting to "240 happy households" (true): OVERRULED.
  - Objecting to "€240K ARR (audited!)" (true): OVERRULED.
  - Trying to drag a slide number into the calculator: refused.
  - Leaving RouteSage's runway row empty: "You never verified RouteSage's numbers…".
  - Leaving the cheque at the €50,000 default.
  - Trying a pre-money below €900k for more ownership: the founders walk.
  - Stopping at RouteSage's €1.2M opening ask: 7.7%, with a special message.
  - Forgetting the signature.

### Optional AI (Claude) behaviour, if any
None. There is no `/api/olya` route. All reactions are scripted and deterministic.

### Side gags / decorative extras
- The "OBJECTION!" and "OVERRULED." splash screens are an Ace Attorney parody.
- Biscuit the golden retriever is Pawbnb's Head of Finance.
- Pawbnb's billing card has the sad-beagle cancel button.
- ExcuseFlow's founder is "CEO (running late)". RouteSage's CEO "owns one suit".
- Customer icon rows use the company emoji (1 icon ≈ 10 customers).
- The credibility meter (🎩) is decorative.
- Two meme interruptions (listed above).
- Victory line (shell reward): "Term sheet signed. The AI has learned the word 'diligence' and refuses to stop using it."

### Known limitations, placeholders, open questions for the reviewer
- The credibility score has no gameplay consequence. A player who notices this may brute-force objections by trying every claim on every number, since only sustained objections are recorded.
- An objection recorded against a **result chip** depends on the calculator state. If the player later clears that calculator row with the ✕, validation will reject the run with "Unsupported objection on the record: Your own calculation isn't from the right raw numbers yet. Fix the calculator first." The objection stays visible as BUSTED in the UI, so the player gets no hint about why. Objections against raw numbers do not have this issue.
- Each claim is recorded only once, with the first busting target.
- The valuation answer is a single discrete point (€900k). The "founders' floor" is only communicated by the live founder bubble ("We walk" below €900k) and hint 3, not by any visible rule. Players must discover it by sliding.
- Pre-money values between €900k and the company's ask make the founders say "Sure…", which may read as "this is fine" even though ownership is below 10%. The pie turns red there.
- The opening asks of Pawbnb (€3M) and ExcuseFlow (€2M) are decorative, since those companies cannot be invested in.
- Mental-maths shortcut: an expert never needs the calculators for Pawbnb or ExcuseFlow. RouteSage's calculator must still be filled (four tap pairs) even if the expert already knows the answer.
- On mobile the calculator is sticky at the top of the scroll area and the raw cards scroll beneath it. Tap → tap is the intended mobile interaction.
