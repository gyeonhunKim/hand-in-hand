# KChingu (kchingu.net) — notes for Claude

Korea travel site for foreigners, EN + KO. Core: **K-drama filming locations**, Korea travel (Seoul/Busan/Jeju boards), trip planner, Europe angle (owner is a Korean living in Budapest). Owner talks in Korean; answer in Korean, short.

## Stack
- Astro static site. Posts: `src/content/posts/<slug>/{en,ko}.md` (both languages). Reviews: `src/content/titles/`.
- Merging posts: delete the old post dir, add `old-slug: new-slug` to `src/data/redirects.json` (301 on the server for every language prefix + fallback pages), point internal links at the new slug.
- Scheduling: posts with a future `pubDate` go live automatically (CI rebuilds every 3 h). Use a pubDate in the past to publish now.
- Deploy: push to `main` → GitHub Actions → Hetzner (Caddy). API: `api/KChingu.Api` (.NET, SQLite: comments, reactions, stats).
- CI generates `public/covers`, `public/pins` (gitignored): `tools/make_covers.py`, `tools/keyart.py` (title art: `title-<slug>.jpg` EN-first, `-ko.jpg` KO-first; use `localCover()`).
- Data: `src/data/filming.json` (filming guides → hub, map, planner), `local-picks.json` (eat/buy), `stays.json` + `src/lib/stays.ts` (hotel links), `post-deals.json` (Klook etc.), `kto-credits.json` (photo credits).
- K-pop in Korea now: `/kpop-korea-now/` (last 7 days + next 14) from `src/data/kpop-korea-live.json` + KR rows of `concerts.json`; maintained by hand in Claude sessions (no API cost); `tools/update_korea_live.py` exists but its schedule is off.
- Home 'Korea now' box (mobile: in place of the mascot): `src/data/home-now.json`, by hand (P): K-pop dates, dramas & comebacks, trip ideas for this month + next; past items drop out automatically. Refresh at each month change and bump `updated`.
- Festivals: `/festivals/` from KTO TourAPI via `tools/fetch_festivals.py` (CI secrets `TOURAPI_KEY` (KO) and `TOURAPI_EN_KEY` (EN)). Festival photos are mostly KOGL **Type 3** (no changes): show only inside an opened card, scaled, never cropped or used as thumbnails, credited with their type.
- What's new: add a reader-facing line (en+ko, other langs optional) to `src/data/updates.json` (newest first) for each notable new page/feature/post batch; footer shows the latest, `/updates/` lists all.
- Pages: `/filming-locations/`, `/trip-planner/`, `/seoul|busan|jeju/`, `/from-europe/`, `/admin/` (token).

## Rules
- Traffic core = K-pop fans (mostly young women). Write people-first posts (who is X, their dramas/songs, birthdays, tours), including members who aren't the most famous but are popular overseas. Drama reviews are low priority.
- People posts must be lawsuit-safe: only facts confirmed by official announcements or major outlets, with sources; neutral or positive tone. Never write rumours, dating, scandals, health/mental-health speculation, lawsuits, criticism of a person's looks or character, or "why X left" guesses. Announced facts (e.g. a member's departure, enlistment) only as the agency stated them. Criticism only of works (a show, a song), never of people. Removal requests: see /about/.
- AI accounts share this repo (owner, 12-07): **A = content** (new posts, strengthening posts; owner 12-07: "content, not maintenance"), **P = promo / social** (Metricool), B = words.json etc. Read `docs/worklog.md` first every session and stay in your lane.
- Photos: only Korea Tourism Organization **KOGL Type 1** (credit "사진: 한국관광공사 / 이름 (공공누리 제1유형)" / "Photo: Korea Tourism Organization / name (KOGL Type 1)"), owner's own `kc-*` photos, Pixabay, Unsplash, Pexels (free licence; check each photo's licence page, no watermarks; credit the photographer anyway, e.g. "Photo: Name / Unsplash"). Celebrity photos: only free-licensed ones from Wikimedia Commons (CC0 / public domain / CC BY / CC BY-SA, e.g. CC fancam screenshots), inside articles and on the bias world cup cards (owner 12-09; `src/data/bias-photos.json`, credit on each card + list on the page), credited "Photo: author / Wikimedia Commons, licence" with links to the file page and licence; save as `public/photos/cc-*.webp`; never in ads or as an endorsement. Official YouTube videos (official channels only, check with oEmbed) can be embedded. Still no posters, stills or press/making-of photos (studio copyright), no watermarked stock. Check that photo matches caption.
- AI images (e.g. the owner's ChatGPT images): generic scenery or illustration only; never real idols or real people, never presented as a photo of a real place (no "photo" captions, no photo credits). No per-image "AI" label (owner, 12-06): AI use is disclosed once on /about/ ("Illustrations"). Crop out any watermark.
- Layout (owner, 12-05): every post gets at least one image in the middle of the body, not only the cover (own `art-*` illustrations from `tools/make_art.py`, KTO, `kc-*`, CC photos). Who-is posts: 2–4 credited CC photos, a timeline, songs guide and FAQ. Birthday cafés: only with confirmed locations and sources, never vague.
- Korean lessons (category learn): set `level: beginner|intermediate|advanced` in every language file (badge + /learn/ filter); culture posts have no level.
- Markdown: GFM turns `~a~` into strikethrough, so write ranges as `9\~21시` / `월\~금` (escaped tilde) in post bodies.
- Facts: verify locations/addresses by search; say "check before you go" for hours/prices. No invented personal experiences; fictional guides must be labelled.
- No owner name on the site. Never put tokens/secrets in chat or code.
- Affiliate links via Travelpayouts Drive (auto-converts joined programs; script removed 12-09 after Chrome Abusive Experience "unexpected click areas" fail, re-add only with Targeted offers + Smart previews OFF, never any click-anywhere/new-tab feature); mark with "광고 · 제휴 링크" and rel="sponsored". Agoda/Booking not approved yet (traffic too low).
- Translations (ja, id, hu, de, es): new posts are written EN+KO only. Twice a month (owner, 12-07: 1st and 3rd week), translate a batch by hand in a session (no translate.yml / API cost): 10–20 posts per language, chosen from the owner's Search Console numbers (ja: K-pop, trips from Japan; id: K-pop, halal; hu/de/es: trips from Europe, Korean basics). Skip time-sensitive posts (military lists, prices, monthly concert guides). Untranslated pages fall back to English, so nothing breaks in between.
- Before commit: `npm run build` + internal link check (no links to unpublished posts). Commit to `main`, `git pull --rebase && git push`.

## Related
- Owner's GitHub blog: `gyeonhunKim/hungary-dev-blo` (Astro, GitHub Pages, "부업 개발일지" + Hungary life). Short promo posts there link to KChingu with utm tags.
- Promo assets: `tools/make_shorts.py` (vertical videos), `tools/make_carousels.py` (Instagram) → `social/` (gitignored).
