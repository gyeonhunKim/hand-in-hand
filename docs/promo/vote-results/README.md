# Monthly fan vote result cards (P)

The /vote/ season resets on the 1st at 00:00 UTC (09:00 KST, 01:00 CET). The API then returns last month's
top 3 per board (`prev`) and all of last month's votes (`prevTotal`, so cards can show %).

## On the 1st (first run: 2027-01-01 for December 2026)

1. Make the cards (needs `npm ci`; Playwright must be installed):
   - With access to kchingu.net: `node tools/make_vote_cards.cjs --fetch`
   - Without (e.g. a cloud session whose proxy blocks kchingu.net): open these four URLs in a browser,
     and save the `prev` + `prevTotal` of each into `docs/promo/vote-results/<yyyy-MM>.json` in the format of `sample.json`
     (without `"sample": true`), then `node tools/make_vote_cards.cjs --data docs/promo/vote-results/<yyyy-MM>.json`:
     - https://kchingu.net/api/votes?board=boy-groups
     - https://kchingu.net/api/votes?board=girl-groups
     - https://kchingu.net/api/votes?board=male-stars
     - https://kchingu.net/api/votes?board=female-stars
2. Check every card (names right, %, no SAMPLE stamp), commit `public/promo-img/vote-<yyyy-MM>/` + the `.md`/`.json`, push to main.
   After deploy the images are at `https://kchingu.net/promo-img/vote-<yyyy-MM>/{en,ko}/<card>.png` (Metricool/Buffer take URLs).
3. Captions are in `<yyyy-MM>.md` (EN for IG/TikTok, EN for X/Threads, KO for IG; per-board captions too; UTM links with
   `utm_campaign=vote-<yyyy-MM>`). Scheduling needs the owner's OK like any other post.

Cards: `story-*` 1080x1920 (Stories, TikTok/Shorts photo), `square-*` 1080x1080 (feed carousel, X, Threads);
`*-all` = the four winners, `*-<board>` = top 3 of one board. EN and KO sets.

## Rules
- Text only: no celebrity photos, no AI images of people.
- Always "a fun fan poll, not an official chart". No comparisons that put a group or person down.
- Colours are design accents only. Never write "official colour" in a caption.
- `sample.json` has made-up numbers; cards from it carry a SAMPLE stamp and go to the gitignored `vote-sample/` folder. Never post them.
