# Party-readiness & missing-media checklist (organizer only)

## The day before
- [ ] `npm install && npm run typecheck && npm test` — all green.
- [ ] `npx playwright test tests/e2e/full-run.spec.ts` — full rehearsal reaches the finale.
- [ ] Names on screen are Olha, Dmytrii, Yaro (trader), Borys, Yaroslav (Taiwan), Liia, Valeriia, Myro, Maksym
      (hub, `/play`, mission headers, finale cards). Yaro's and Yaroslav's missions/stories are not swapped.
- [ ] Liia's mission shows the four real memories (Zolote Runo bike trip in Kurakhove ~2016, Ardennes with Benjamin the corgi
      Oct 2024, Camino de Santiago summer 2025, Paris by car New Year 2025–2026), the dog is Benjamin, and no `[DEMO]` or
      `[ORGANIZER` text is visible anywhere.
- [ ] Finale: open Myro's appreciation card. It must show paragraph breaks, not one block of text.
- [ ] Read every appreciation message once more in `src/content/friends.ts` and `src/content/finale.ts`.
- [ ] `npm run build` succeeds.

## Media (all optional — fallbacks exist; tick what you actually have)
Check `/admin` → "Media readiness": it HEAD-requests every slot.
- [ ] `public/media/avatars/{9 ids}.png`
- [ ] `public/media/memes/{9 ids}.mp4` (+ `-poster.png`)
- [ ] `public/media/song/finale.mp3`
- [ ] `public/media/song/finale.lrc` (else neutral captions from `FINALE.fallbackLyrics` are shown, not lyrics)
- [ ] `public/media/finale/group.mp4`
- [x] `public/media/missions/liya/` — ardennes-benjamin.jpg, camino-santiago.jpg, camino-coast.mp4 (+ poster), paris-street.jpg,
      paris-night.jpg (already in the repo; no Kurakhove photo)
- [ ] Watch `camino-coast.mp4` once: no recorded audio/video was changed during the name pass, so an old spelling in a clip would remain.
- [ ] Videos are H.264 MP4 (plays everywhere), songs MP3. Keep each < 50 MB.
- [ ] Test the sound through the TV once (browsers block autoplay with sound until the first click — click anywhere on the host screen at the start).

## One hour before
- [ ] Laptop on power, sleep disabled, browser zoom 100 %, TV in fullscreen (F11).
- [ ] `npm run start -- -H 0.0.0.0 -p 3000` on the laptop (or Vercel URL with Supabase).
- [ ] Open `/admin`, unlock (PIN), press **RESET EVERYTHING**, then lock again on the TV browser
      (or use a separate browser profile for admin) so the GM SKIP buttons are not visible to players.
- [ ] Open `/host`, **START PARTY SESSION**, check the QR and LAN URL from one phone.
- [ ] On one phone: join, open a mission, check the sync badge says online.
- [ ] Firewall allows port 3000 on the laptop (Linux: `sudo ufw allow 3000`).

## During the party — if something breaks
| Problem | Fix |
|---|---|
| Phone can't reach the laptop | Use mobile hotspot from the laptop, or have the friend play on the laptop itself |
| Sync badge "offline" | Keep playing; at the end read the completion code (e.g. `OLYA-…`) into host → Manual code entry |
| A mission is stuck / too hard | Hints (💡, three levels). Still stuck: `/admin` → Force complete, or GM SKIP inside the mission |
| Yaro's market keeps crashing them | Goal is $11,000 from $10,000 (bust below $8,000); make sure Hard mode (+25%) is OFF. After 3 genuine failed runs the Risk Desk alternative unlocks automatically |
| Someone refreshed | Progress is saved per mission in that browser |
| Want to replay a mission | ↺ Restart in the mission header (fragments already earned are kept) |
| Finale needs testing | `/admin` → "Simulate all 9 completed" + "Place recovered fragments" → `/finale` (YOUMATTER, then 5108) |
