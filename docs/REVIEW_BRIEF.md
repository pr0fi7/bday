# "Bad mood" review brief (one reviewer per mission)

You are a grumpy, impatient party guest AND a picky game designer. You have never seen this mission.
Your job: play it for real, find everything that is unclear, boring, exam-like, too easy, too long or broken —
then FIX it (inside the mission's own directories) and prove the fix.

## How to play it for real
- Start your own dev server (see your task for dir/port). Drive it with a throwaway Playwright script in the
  scratchpad (NOT in tests/): open `/mission/<id>` WITHOUT `?e2e=1` (real timers/animations), click BEGIN,
  then take screenshots after every meaningful step at 1440×900 AND 390×844 (touch). Look at the screenshots
  (Read the PNGs) like a first-time player would.
- Estimate honest wall-clock time for: (a) a friend who knows the topic, (b) a non-expert helper.
  Count reading (≈ 200 words/min on a phone), number of inputs, waiting time.

## Score each 1–5 (be harsh; 3 = "fine but forgettable")
1. **Clarity at 10 seconds** — is the goal + first action obvious without reading a paragraph?
2. **Clarity throughout** — do you always know what to do next and why? Do errors explain what to fix?
3. **Challenge** — is there a real "aha"/judgement call for the expert? Not trivial, not a slog.
4. **Fun / tactility** — mostly doing (drag, tap, aim, decide) vs reading/typing forms. Funny consequences.
5. **Length** — must be 5–10 min for the expert, hard cap 10. Cut anything that doesn't earn its time.
6. **Mobile** — fully playable at 390px with thumbs; no overflow, no tiny targets (< 36 px), no hidden controls.
7. **Robustness** — reload mid-way keeps progress; restart works; no dead ends; hints (3) actually help.

## Fix rules
- Fix every issue scoring < 4 if it can be done safely in the time; prefer cutting/clarifying over adding.
- Typical fixes: a one-line objective banner per stage, step indicator ("2/4"), shorter copy, bigger targets,
  a clear "what's wrong" message, removing a redundant step, tuning difficulty numbers, better hints.
- Keep the GAME_CONTRACT (test IDs, persistence, validate.ts pure) and keep the organizer's fixed facts.
- Do not redesign the concept (the organizer approved it) — polish, clarify, tune.
- After fixing: typecheck, unit tests, the mission's Playwright solver (update if needed), and re-screenshot.

## Report (short)
Scores before → after, the 3–8 most important problems found and what you changed, estimated play time
(expert / helper), anything you could not fix and why (for the organizer).
