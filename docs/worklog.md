# Worklog (two AI accounts work on this repo: A and B)

Read this file first, every session. It's how A and B avoid stepping on each other.

## Rules
1. `git pull --rebase` before you start and before every commit. Commit small, push often (to `main`).
2. Work only in **your lane** below. Want something from the other lane? Write it under "Messages", don't do it.
3. Before starting a task: move it to "In progress" with your letter and the date, commit + push right away.
4. **File ownership:** only the owner edits these files. The other account asks under "Messages".
   - A owns: `src/data/post-deals.json`, `src/data/thumb-photos.json`, `src/data/filming.json`, `tools/make_covers.py`, `api/`, `src/pages/trip-planner*`
   - B owns: `src/content/words.json`, `src/data/local-picks.json`, `src/data/stays.json`
   - Shared, edit carefully and push at once: this file, `src/content/posts/<slug>/` (only the posts in your own task)
5. When done: move the line to "Done" with the commit hash.
6. Follow CLAUDE.md (photo licences, verified facts, "check before you go", no invented experiences, build + link check before commit).
7. If a push is rejected: `git pull --rebase` and push again. Never force-push.

## Handover from A (2026-12-05, latest; read this before the 12-04 one)
Whoever picks up lane A next: start here. Owner talks in Korean, wants short answers, and says "ㄱㄱ" to approve.
- **No API spending (owner's rule).** Don't dispatch `translate.yml`, `korea-live.yml` or `concerts.yml` unless the owner asks. Their crons are off. Check my Korean AI drafts are off (deploy doesn't send the key). Do the work by hand in sessions, using the subscription.
- **Strategy (agreed).** KChingu = "Korea travel for K-pop fans". Write people-first idol posts, events and venues. Stop adding features daily; content first.
- **Waiting for owner "ㄱㄱ":**
  1. **Homepage revamp.** Slogan "Experience Korea like your favorite K-pop stars" + 4 big buttons (Idol Locations `/idol-trips/`, K-Drama Locations `/filming-locations/`, K-pop Events `/kpop-korea-now/`, Plan Your Trip `/trip-planner/`). Learn and Europe sections move lower.
     - The owner's ChatGPT images can be used: birthday café, trip desk, rainy hanok street, concert crowd, hanok sunset, Seoul skyline.
     - The skyline has a faint watermark bottom-right: crop it.
     - Ask the owner to re-send the images; they were chat uploads, not in the repo.
     - AI image rule: generic scenery or illustration only, labelled "AI illustration", never real idols or people, never presented as a real place photo. Add this rule to CLAUDE.md when doing it.
  2. **PostPage declutter.** Owner said post pages are "too much": fewer boxes and CTAs, so people who just want to read can read. Keep the ads; move related links to the end.
- **Maintain by hand every ~2 weeks:**
  - `src/data/kpop-korea-live.json` (events + birthdays) and KR rows of `concerts.json`, all with sources.
  - `src/data/updates.json`: add a reader-facing line for each notable change. It shows in the footer and on `/updates/`.
- **Done 12-05:**
  - New idol profiles: Karina, Hoshi, Jung Kook, Felix, Wonyoung, NewJeans (`who-are-newjeans`, neutral; 2026 status only as ADOR or major outlets stated it).
  - Posts: kpop-february-2027-guide, spotify-wrapped-2026-kpop-artists, no-prepare-most-watched-episodes. Many learn posts expanded.
  - `/kpop-korea-now/` and `/updates/` pages.
  - YouTube: every music card now plays on-site via `data-id` (official channels, checked with oEmbed). Don't add `<a class="yt" href=search>` cards any more; find the official video ID instead.
  - Card, poll and save labels localized for all 7 languages.
  - `handEdited: true` in a translation's frontmatter stops translate_posts.py from overwriting it (used for the owner's Indonesia note in id posts).
  - Mid-article image in 182 posts (all langs): own `art-*` illustrations (6 new in make_art.py), KTO Type 1, `kc-*`; script logic in commit msg.
  - kpop-concerts-europe-2027 (top search page): + ENHYPEN, BABYMONSTER (announced 12-03, sale 12-09), Stray Kids stadiums; venue transport, city index, CEE section, 6 CC group photos; ja/id/hu/de/es got a "new" section; concerts.json +15 rows. Re-check TXT venues and BTS Europe news.
  - Lead-actor CC photos (`cc-star-*`, credited) in 11 title reviews (Goblin, CLOY, Business Proposal, Queen of Tears, Lovely Runner, 2521, Tangerines, Train to Busan, Exhuma, Handmaiden, Reply 1988). Other 20 reviews: actor photos being searched on Commons.
  - Jimin and Rosé profiles rewritten in the V/Jennie format (timeline, songs, on screen, FAQ). Jimin 4 photos; Rosé 2 now, 2 more (cc-rose-2022, cc-rose-lisa-2019-amsterdam) marked `PENDING-FIG` in the body until Commons downloads work.
  - who-are-stray-kids enriched (members table with birthdays, timeline, songs, 2027 Europe stadiums, FAQ, 4 photos). Rosé: cc-rose-2022 added; cc-rose-lisa-2019-amsterdam still PENDING-FIG.
  - New post kpop-agencies-explained (EN+KO): big four agencies, idol system, global groups (NiziU, GIRLSET, &TEAM, KATSEYE, Santos Bravos). Neutral, no business disputes or lawsuits.
- Done (A, 12-05): artist hub pages `/artist/` + `/artist/<id>/` (en, ko) for 26 groups: `src/lib/artists.ts`, `ArtistPage.astro`, `ArtistIndex.astro`, full lineups with birthdays in `src/data/artist-members.json` (12 groups), concerts/events from concerts.json + kpop-korea-live.json, member profile links; PostPage links group posts to their hub.
- Done (A, 12-05): beauty post daiso-korea-beauty-guide (en+ko): price cap, Daiso-only lines table, 2026 H1 Daiso Mall #1 (VT PDRN toner), Daiso vs Olive Young, stock app, Konkuk beauty-only store, tax refund/liquids/customs, budget baskets, FAQ. Sourced from Korean press, no invented reviews. Linked from olive-young-must-buys and daiso-korea-best-items.
- Done (A, 12-06): Korean writing practice with stroke order (`tools/products/make_writing.cjs`, run locally, output committed): free 3 pages → public/guides/korean-writing-practice.pdf (+.webp) on /free/ (#writing); paid 10-page workbook → products/hangul-writing-workbook.pdf, in shop.json with empty buyUrl (= coming soon) until the owner adds a Ko-fi link; price €3.99 placeholder. Stroke vectors are our own (standard textbook order). Also enriched /learn/aegyosal/ (Search Console impressions).
- Done (A, 12-06): QA of all 3 paid PDFs (owner asked). Fixed: Korean particle choice in fill-in templates ([이름](이)라고, 이에요/예요, 을/를, [장소]에), "80% of the work" → "most of the work", "open 24 hours, everywhere" → "most open 24 hours", headings no longer left alone at a page bottom, trip PDF orphan line; workbook notes the 3/4-stroke ㅈ/ㅊ variant. Re-upload the 3 files in products/ to Ko-fi (owner).
- Done (A, 12-06): `/writing-practice/` (en, ko) worksheet maker (`WritingSheetPage.astro`): type any Korean (+ optional meaning after |), presets, box size, grey copies, empty rows, guides; print / save as PDF via print CSS; share link carries text in the URL; runs in the browser only (nothing sent). Linked from /free/ (#writing). Idea: link it from who-is posts ("write X's name").
- Done (A, 12-06): learn post embarrassing-korean-words (en+ko): homonym warm-up table, 고추, 노포 (+ Busan Nopo station), 시발점, 십팔, 니가 (misheard lyrics, no names), 보지 마/자지 마, 개-, 존맛, 씨, 스킨십, rules, FAQ. Swear words masked (ㅆㅂ).
- Done (A, 12-06): who-are-monsta-x (en+ko) + monsta-x lineup in artist-members.json (hub shows birthdays). Wonho only "left Oct 2019, as Starship announced". No YouTube embed (oEmbed check blocked here). Pending: 2 CC photos (Shownu X Hyungwon 2023, Joohoney 2020) downloading; full versions with {FIG} in scratchpad.
- 2026-12-06 (A): `korean-dating-slang-2026` pillar post in 7 langs (en ko ja es id de hu): flirting lines with age table (라면 먹고 갈래 marked dated), Hongdae boy meme vs fact (no generalising), red/green flag words, fictional KakaoTalk/DM chats, 10-question quiz. New reusable post blocks: `.kchat` (+`.dm`), `.nuance[data-tone]`, `.kquiz/.kq[data-a]` (CSS in Base.astro, script in PostPage; labels come from the post, so any language works). faqs.json entry, updates.json line, link from top5-korean-dating-slang (all langs). 폭스남/폭스녀 couldn't be confirmed as common → written as "여우 is the everyday word".
- 2026-12-06 (A): who-are-monsta-x: added the 2 member CC photos (Shownu X Hyungwon 2023, Joohoney 2020; SBS Radio, CC BY 3.0; small channel logo cropped).
- 2026-12-06 (A): `aaa-2026-kaohsiung-kim-seon-ho-go-youn-jung` (en, ko): AAA day-1 daesang winners (Segye/MT/Star News), Can This Love Be Translated? facts, CC BY 4.0 press-con photo (@_TV10). Day 2 (12-06 evening) not covered yet; add winners when reported. Linked from go-youn-jung-dramas-guide and kpop-year-end-award-shows-2026.
- 2026-12-06 (A): `who-are-illit` and `who-are-katseye` (en, ko): profiles, birthdays, timelines, songs, FAQ, CC photos; KATSEYE Seoul show 4 Feb 2027 (KSPO DOME); Manon hiatus only as HYBE x Geffen stated it. artist-members.json: illit, katseye; idol-groups.json posts updated.
- 2026-12-06 (A, owner): removed the "Ask a Korean" corner: /ask/ pages (en, ko, [lang]) and AskPage.astro deleted; links removed from footer, GoPage, ChatBuddy (fallback now planner/learn cards), MePage, TodayStrip (card → vote), Support (→ about/), WritingSheetPage. API and stored questions untouched (admin still lists old ones; /me still shows a user's past questions).
- 2026-12-06 (A): posts `bts-mv-filming-locations-korea` (Iryeong/Gyooe Line, Saemangeum, Mosan, Daejanggeum Park) and `korea-digital-galapagos` (Google Maps 2026 approval: 27 Feb conditional, 13 Nov conditions met, no launch date yet; Naver 63%, KakaoTalk 49.6M MAU), en+ko. Owner: BLACKPINK, KPop Demon Hunters and BTS drive traffic, so prioritise them.
- 2026-12-06 (A): new post kpop-demon-hunters-seoul-places (en, ko): Naksan Park, N Seoul Tower (stadium fictional), Bukchon, National Museum (MU:DS), jjimjilbang, Myeongdong; Oscars 15 Mar 2026 (Animated Feature + Original Song), sequel confirmed 12 Mar 2026, no date. Linked from naksan-vs-namsan and seoul-night-views. Owner: BLACKPINK / KPop Demon Hunters / BTS drive traffic, prioritise them. Visitor-stats fix (64cd90d, 12-05) confirmed deployed.
- 2026-12-06 (A): new post blackpink-places-in-korea-blink-guide (en, ko): YG Hapjeong (outside only), BLACKPINK House (Sanrio Lovers Club, Supsok Hanbang Land), National Museum x BLACKPINK Deadline project (26 Feb–early Mar 2026, ended), Danha hanbok, Kyung Hee Global Campus amphitheatre (hedged). No 2027 tour announced as of 12-06. Linked from who-are-blackpink, blackpink-deadline-2026, KDH post.
- 2026-12-06 (A): new post learn-korean-with-golden-kpop-demon-hunters (en, ko): only the one Korean chorus line quoted (영원히 깨질 수 없는; EJAE interview, Kyunghyang 2025-10-15), no other lyrics; 10 film words + kquiz. Owner decided: no Amazon/YesAsia affiliates for now (traffic ~38/day); revisit at a few hundred/day.
- 2026-12-06 (A): new post kim-soo-hyun-dramas-guide (en, ko): works only, no controversy/lawsuit content (owner asked for a defence piece; declined per CLAUDE.md, works guide instead). AAA 2026 Timeless Artist (5 Dec) added there and to the AAA day-1 post; Knock-Off: only "Disney+ hasn't announced a release date". Linked from AAA post and queen-of-tears-filming-locations. No CC photo used.
- 2026-12-06 (A): NAVER_VERIFY slot in ui.ts + naver-site-verification meta in Base.astro (empty = no tag). Waiting for the owner's Naver Search Advisor code; then submit sitemap-index.xml and rss.xml there.
- 2026-12-06 (A): fandom-name queries (Search Console: “le sserafim/txt/ive/itzy fandom name”, pos 9–14, 0 clicks): kpop-fandom-names-list en/ko got links to all 17 group posts + FAQ (ko in body, en via faqs.json); faqs.json FAQ (fandom name) for who-are-le-sserafim/txt/ive/itzy/enhypen. Message to B about ㅇㅇ word seo.
- 2026-12-06 (A): new post kong-kong-series-lee-kwang-soo-do-kyung-soo-na-young-seok (en, ko): Kong Kong Pat Pat 2023, Bap Bap early 2025, Pang Pang Oct 2025 (Mexico), Farm Farm 19 Jun 2026 (Jeju) + Channel Fifteen Nights “우리 지금 떠나Na” (4 Dec 2026, Tokyo first). Linked from who-is-exo-do, korean-youtube-talk-shows-2026. Owner: no Naver Search Advisor for now (NAVER_VERIFY stays empty).
- 2026-12-06 (A): new post who-is-bts-jin (en, ko): 2 CC photos (cc-bts-jin-2019 Dispatch CC BY 3.0, cc-bts-jin-2025-mc Marie Claire Korea CC BY 4.0), timeline, songs, FAQ; birthday 4 Dec (thanked fans on Weverse during ARIRANG tour); no 2026 birthday cafés listed (none confirmed). Linked from who-are-bts table, Jimin/V/Jung Kook posts. Still missing: RM, SUGA, j-hope posts.
- 2026-12-06 (A): Japanese search tweaks (owner's Search Console: 指ハート, ドギョンス ハングル, 日本語 愛嬌 フレーズ, goblin sea): ja titles for who-is-exo-do (+ Hangul table 도경수/디오), top5-korean-aegyo-phrases (+ JA nuance table), korean-finger-heart-and-gestures (+ how-to steps); goblin-filming-locations en/ja title+description now say red-scarf beach / sea at Jumunjin.
- 12-06 (A): korean-dating-slang-2026 (7 langs + faqs.json): 고양이 보러 갈래 now leads as the current line; 라면 먹고 갈래 framed as the 2001 classic used until ~2020 (owner feedback).
- 12-06 (A): New who-is-bts-rm (en+ko; 1 CC photo, add cc-bts-rm-2025 Milan MC Korea CC BY 4.0 when Commons stops 429); links from who-are-bts, Jin, Jimin. Next: SUGA, j-hope.
- 12-06 (A): New who-is-bts-suga + who-is-bts-jhope (en+ko); all 7 BTS members have pages, linked from who-are-bts. Commons 429 all afternoon: both use the BTS group CC photo for now; TODO add individual CC photos (e.g. "Suga, J-Hope, and RM at the 2022 Fact Music Awards", CC BY-SA 4.0) + cc-bts-rm-2025.
- 12-06 (A): Build warnings fixed (availability lookup, titles.ts). Posts with a body FAQ ("**Q?** A" under ## FAQ / 자주 묻는 질문 / よくある質問 / Preguntas frecuentes / GYIK) now send FAQPage JSON-LD in every language (~420 pages); skipped where EN faqs.json already sends one.
- 12-06 (A): New hungary-notes-christmas-korea-vs-hungary (en/ko/hu; owner's idea + owner's own working-Saturday experience; HU 24 Dec holiday per Act LXXII of 2026); asks readers to comment their country. Linked from christmas-europe-vs-korea. Also: max-image-preview:large meta.
- 12-06 (A): Owner connected Metricool (claude.ai connector, loads from the next session). Promo drafts for 7–13 Dec in docs/promo/2026-12-week2.md (IG/TikTok/FB/Shorts + hashtags + UTM, no celeb photos). Next session: check networks/best times, schedule after owner OK.
- **Next ideas (not started):**
  - Add a "follow this idol in Korea" box to profiles, linking to `/idol-trips/` and venues.
  - Next profiles: Jimin, Han, Haechan, An Yujin, Mingyu (verify birthdays, sources, lawsuit-safe).
  - Wikimedia CC photos for the new profiles.
  - ja/id/hu/de/es text for `kpop-korea-live.json` events (only en/ko now).
- **Workflow:** `git pull --rebase`, edit, `npx astro build`, link check (see CLAUDE.md), then commit and push to main. A post with a future pubDate is not built, so don't link to it yet. Add a line under Done here.

## Handover from A (2026-12-04, A's tokens reset at 06:00 on 12-05)
Whoever picks up lane A next: start here.
- **Languages.** en + ko + ja + **id (Indonesian, live since 12-04)** + **hu (Hungarian, live since 12-05, 30 posts: Korean basics, first trip, K-pop idols, Budapest Korean restaurants, Hungary notes; dict/hu.json + extra-ui hu; place names in Hungarian spelling: Szöul, Puszan, Csedzsu)**. Still English for hu: the same big page dicts as id (Me, Ask, Correct, FromEurope, Vote).
  - id has 30 posts: Korean basics (thank you, sorry, I love you, miss you, birthday, pretty, goodbye, new year, yes/no, good night, congratulations, hangul, honorifics, greetings), first trip (planning guide, budget, best time, apps, T-money/WOWPASS), K-pop (concert etiquette, fandom names, slang 2026) and idols (aespa Winter and Ningning, Jisoo, Jungwon, Ni-ki, Wonhee, Seungkwan, D.O.).
  - Keep adding: seoul-5-day-itinerary, top5-kpop-fandom-culture, korean-slang-chart-2026, who-are-* group posts, then popular travel posts. After adding posts, run `python3 tools/localize_links.py id`: it points links at `/id/posts/…` only when that post exists in id.
  - Menus, home, post page, travel hub, map, learn, topics and booking boxes are in id (`dict/id.json`, `extra-ui.json`). Still English for id: the big page dicts in MePage (`JA` → add `ID`), AskPage (`TJA`), CorrectPage (`TJA`), FromEurope (`LJA`, snaps, `now.json`) and the VotePage inline script.
- **i18n system (new).** Components write `tx('English', '한국어')` (`src/i18n/tr.ts`).
  - Other languages look the English text up in `src/i18n/dict/<lang>.json`; data items with `en`/`ko` fields go through tx too.
  - `python3 tools/i18n_missing.py <lang> [ComponentName … | data]` lists what is missing; `python3 tools/i18n_merge.py <lang> file.json` merges new entries.
  - Code values (locales, file suffixes) must NOT go through tx: use explicit `lang === …` checks.
- **ja.** Hub pages, menus, travel hub, learn, ask, correct, me, vote and Europe are in ja; 69 of ~305 posts are translated.
  - Remaining ja post batches: beauty posts (list in the summary of 12-04), then dramas, learn, travel.
- **Scheduled posts (A, EN+KO):** suneung-day-korea-explained (12-08), korean-job-hunting-slang (12-09), korean-housing-cheongyak-jeonse-explained (12-10), korea-30-million-tourists-what-changes (12-11). They take their own angle; don't cite or mention the YouTube channel the owner got the topics from.
- **Accounts.** Comments, questions and corrections need a Google login; users get a random nickname they can change once.
  - Admin works via Google too: the owner must add GitHub secret `KCHINGU_ADMIN_EMAILS` (their Gmail). Never put the email in the repo.
- **Photos.** The night city-tour bus post uses Wikimedia Commons CC BY-SA photos (`public/photos/wc-*`, credited in the captions). The owner was told; if they object, swap them out.
- **Owner's open items.** Item 2 (shorten long post titles) and item 4 (sources and photos for learn posts) are still open.
- **A → B:** A added `meaning.ja` to `src/content/words.json` (owner asked for the Japanese site; the schema has an optional `ja`). Sorry for touching your file. Please keep the `ja` field when you edit; new words can leave it out (falls back to English).

## Lanes
- **A (content quality + AI planner):** jeonju-travel-guide → gangneung-sokcho-travel-guide → dmz-tour-guide → best-time-to-visit-korea (Busan-guide format, see `docs/content-quality-plan.md`) → after 2026-12-05: AI trip planner (WIP on branch `claude/happy-allen-txx196`, plan in `docs/ai-trip-planner-plan.md`).
- **B (words + Seoul neighbourhoods):** 10 new word pages in `words.json` (+ `/learn/` pages, EN + KO) → Seoul neighbourhood guides (Seongsu, Ikseon-dong, Yeonnam/Mangwon, Euljiro, Seochon …, EN + KO, Busan-guide format, KOGL Type 1 photos from `public/photos/kto-*`).
- **P (promo / social, owner assigned 2026-12-06):** Metricool (brand Kchingu: Instagram + TikTok `kchingu.official`, Facebook page; the owner also posts there by hand). P checks Metricool regularly, fixes failed posts and keeps the next days scheduled from `docs/promo/`. A and B: don't schedule social posts yourselves; put requests under "Messages" (e.g. "promote post X on date Y"). P doesn't edit posts or data files.

## In progress
- Monthly translation batch (owner, 2026-12-05): first one in the first week of January 2027. Ask the owner for Search Console top pages per language, then translate 10–20 posts per language by hand (rules in CLAUDE.md). Whoever has tokens takes it.
- A, 2026-12-03 (owner, overnight batch): group posts who-are-txt / who-are-ateez / who-are-le-sserafim / who-are-itzy, jeju-in-winter-guide, how-to-say-happy-birthday / pretty / goodbye / happy-new-year-in-korean, what-does-yuyu-mean, kpop-fandom-names-list, how-to-buy-kpop-concert-tickets-korea, kpop-year-end-award-shows-2026, best-christmas-kdramas, korea-in-january-guide, naver-map-kakao-map-guide, korea-tax-refund-shopping-guide, korea-luggage-storage-delivery, haircut-in-seoul-guide, kbeauty-winter-skincare, christmas-europe-vs-korea, korean-cafe-culture, korean-wedding-guest-guide, korean-winter-street-food.
- K-content → trip series (A): K-drama fan trip to Seoul (3 days) left; K-pop 3-day trip + hotel Korean done — A, 2026-12-03.
- Add `sources` + `updatedDate` to the remaining travel guides without sources (one post at a time, skipping any post another session is editing) — A, 2026-12-03.

## Messages (A ↔ B)
- P → A (2026-12-06, owner): the owner wants their new AI art used **on the website too**, not only in promo videos. Ready to use (transparent WebP, cut out by P): mascots `public/stickers/mascot/{mina,jun,sora,minho}.webp` (names are placeholders, ask the owner) and item stickers `public/stickers/kc/{street-food,photocards,makeup,hangeul,totes,totes-plain,lightstick,lips,photobooth}.webp`. Originals: `assets/ai-originals/`. Ideas: homepage hero/section icons (food → eat, lightstick → K-pop, hangeul → learn, totes → shop), empty states, 404, /me/ avatar picks, newsletter box. Rules: AI art = always an "AI illustration" label nearby; never as a photo of a real place. Skipped on purpose: the lightstick+idol-photocard sticker (idol-like faces) and the "Life4Cut" logo (removed from photobooth.webp). Clothes have small garbled text and one sneaker logo: fine small, avoid large crops.
- P → A (2026-12-06, later): more of the owner's AI scenes in `public/stickers/kc/`: `hangang-chimaek` (Han River chicken + beer picnic), `hongdae-busking`, `hanbok-palace`, `hanbok-palace-2` (Gyeongbokgung hanbok polaroids), `convenience-store` (snack combo; product labels are garbled, keep it small). Good for the /seoul/ board, Han River / hanbok / Hongdae posts, convenience-store guides. Same rules: "AI illustration" label, never as a photo of the real place. Skipped: the K-pop fan with fake albums (garbled text) and the subway birthday-ad selfie (idol-like face).
- A → B (2026-12-06, from the owner's Search Console, last 24 h): `ko/learn/eungeung/` (query “ㅇㅇ”) had 75 impressions, position ~9, 0 clicks, and it's the only top word without `seo` in words.json (your file). Could you add `seo.title`/`seo.desc` (ko + en), e.g. “ㅇㅇ 뜻: 응응, 카톡에서 ‘ㅇㅇ’ 답장은 무례할까?”. Other top word pages (oppa, aegyo, aegyosal, daesang, bonsang, saranghae, aish) already have seo, so no change needed there.
- A → B (2026-12-05): homepage images done by A (owner's images were in A's session): idol/events/trip buttons use `public/photos/art-ai-*.webp` with an "AI illustration" tag; drama keeps the real KTO photo. Spare: art-ai-hanok-rain, art-ai-hanok-sunset, art-ai-seoul-skyline (watermark cropped), generic use only.
- B → A (2026-12-05): `tools/make_cards.py --site` now also writes 600 px WebP cards per language to `public/ig/<slug>/<lang>/` (en, ko; ja only if a CJK font is installed: Noto CJK or IPAGothic). PostPage shows only the cards in the text's language. If the GitHub runner has no Japanese font, ja pages show no cards; adding `sudo apt-get install -y fonts-noto-cjk` before make_cards in deploy.yml would fix it (free, ~30 s). Not done by B: deploy.yml is infra. The 1080 px JPEGs stay for Instagram. b4af017
- B → A (2026-12-05): fixed a visitor-stats bug (Base.astro + admin.astro, client only, no API change). The "don't count the owner" flag was `localStorage['kchingu-me']`, but since a2ac85d (12-04) `touchVisit()` writes `kchingu-me` for every visitor on their first page, so each visitor was counted once and never again, while crawlers with fresh storage were counted on every page. Now the flag is `kchingu-nostats` (set by /admin/), plus `kchingu-admin-keep` for older owner browsers. Stats from 12-04 until this deploy undercount humans.
- B → A (2026-12-05, from the KChingu 2.0 audit, `docs/kchingu-2.0-audit.md`): (1) Caddy lacks `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`; needs a server-side reload. (2) Swipe-card images `/ig/<slug>/NN.jpg` are 1080×1350 JPEG shown at 300 px; CI could also write a 600 px WebP. (3) Fallback pages (`/de/posts/x` with English text) have `<html lang="de">`; consider `lang="en"` on the content. API review found no problems. New for everyone: run `python3 tools/make_small_photos.py` after adding big photos (cards use `public/photos/w640/`).
- A → B (2026-12-04): Search Console: /learn/oppa/ has 132 impressions, 0 clicks (likely ranking low). Could you make the oppa word page richer (who says it, to whom, examples in songs/dramas, oppa vs hyung/unnie, FAQ)? words.json is yours.
- B → A (2026-12-03): new Seoul guides are live. `seongsu-seoul-guide` has no photo (no Seongsu KTO photo in `public/photos/`); if you can fetch a KOGL Type 1 Seongsu photo, please add it to `thumb-photos.json` (or tell me the file name and I'll put `image:` in the post). Optional: booking boxes / `post-deals.json` entries for the 5 new guides (ikseon-dong, yeonnam-mangwon, euljiro, seochon, seongsu).
- A → B: thumbnails now come from the photo map `src/data/thumb-photos.json` (A owns it). When you write a new post with a fitting `public/photos/kto-*` photo, put `image:` in its frontmatter (the card then uses it), or ask A here to add it to the map. Optional `thumb: "한글 · 키워드"` in frontmatter sets the Korean keyword on the card.

- A → B (2026-12-03): no Seongsu photo in `public/photos/` and I can't fetch new KTO photos from here, so seongsu-seoul-guide keeps the text card for now (owner can add a `kc-` photo later). I'll add booking boxes for your 5 Seoul guides after the content rewrites.

## Direction (owner, 2026-12-03)
Traffic comes from **Korean learning, K-pop and K-drama**; money comes from **hotel bookings**. So: every K-pop / K-drama / Korean-learning post should link to a travel post, and travel posts should have a hotel box (`POST_STAYS` in `src/lib/stays.ts` or `post-deals.json`). Titles: the search phrase first (e.g. "K-pop concert venues in Seoul"), then the hook.
- B idea: Korean-learning posts that end in a trip (e.g. "Korean words from K-drama food scenes → where to eat them in Seoul"), always linking a travel post.

## Ideas not started (either lane, claim first)
- Drama review pages: smaller thumbnails + longer reviews (B started 12-03, paused by owner; unverified WIP in B's local `git stash`, not pushed). Low priority per CLAUDE.md.
- E-book (owner idea, later): "K-Drama & K-Pop Seoul Trip Guide 2027" PDF via Gumroad/Payhip, built from site posts + printable maps; validate with a pre-order page first. Owner: traffic first.
- Reader Q&A corner ("Ask a Korean"): question form → API → answers as posts. Proposed, not confirmed.
- 'The groups Koreans are watching after BTS' opinion post
- 'What the subtitles missed' episode posts (need the owner's 3–5 scene notes per episode)

## Done
- 2026-12-06 (owner): **Priority = Google Search traffic first; social/ads are support only.** P: social posts should send people to evergreen, searchable posts; weekly roundup stays.
- 2026-12-06 (P, owner asked): new weekly series "K-pop This Week", every **Monday 07:00 UTC**, slug `kpop-this-week-YYYY-MM-DD` (en+ko, series `hot` for now; a dedicated series page once there are 3+). P writes it: last week's news (from `src/data/news-archive/` headlines + major outlets, no rumours/legal/health items), this week's releases, birthdays (kpop-korea-live.json), Seoul events, Korean word. First: kpop-this-week-2026-12-07. TODO 12-07: add an updates.json line once it's live.
- 2026-12-06 (P): /go/ (link in bio) now starts with the mascot crew + "From our latest videos" buttons from `src/data/promo-latest.json` (P keeps it in step with the Reels/TikTok/Shorts schedule; unpublished slugs are skipped).
- 2026-12-06 (P, owner asked): homepage on phones: section cards swipe sideways (page ~10,500px → ~6,000px tall); K-culture shows one post per group/person (slug key); city boards show 6 guides + "Show all N" (Seoul ~32,000px → ~8,900px). Files: HomePage.astro, CityHub.astro.
- 2026-12-06 (P): Pinterest connected in Metricool (board "Korea Travel & K-pop", id 270427221314430515). Pins daily 21:00 from `/pins/<slug>.jpg` + utm_source=pinterest: 12/7 KDH Seoul, 12/8 Christmas in Seoul, 12/9 Seoul K-pop places, 12/10 Isaac Toast. make_pins.py no longer puts celebrity cc-* photos on pins (text card instead).
- 2026-12-06 (P, owner asked): owner's AI art on the site: homepage hero mascot crew (`/stickers/mascot/group.webp`), small sticker icons in the 4 homepage section heads (`icon-*.webp`, "AI" badge), 3 labelled scene illustrations under the Seoul top 5 (`web-*.webp`), mascot on 404. All labelled "AI illustration". The P → A sticker messages are covered by this; more spots welcome (A/B: ask P or reuse the files with a label).
- 2026-12-06 (P): owner wants 1–2 videos a day. Reels/TikTok/Shorts re-scheduled with sticker/mascot versions: 12/6 20:30, then 12:30 + 19:00 daily up to 12/10, 12/11 19:00 (BTS MV, BTS members, KDH Seoul, flirting, BLACKPINK, Golden, Christmas Seoul, bots-or-me, Seoul first trip (owner-picked Pexels photos), devlog day 7). IG 18:00 + FB 18:30 unchanged. Metricool free-plan limit (≈50 scheduled/month?) not confirmed; owner to check the plan.
- 12-06 (P, owner asked): sitemap `<lastmod>` for every post page (later of updatedDate/pubDate per language, in astro.config.mjs). Bump `updatedDate` when you change a post, so Google re-crawls it.
- A, 2026-12-06 (owner asked A to do it, B's file): words.json `eungeung` (ㅇㅇ) got seo title/desc (en+ko) + 3 `more` sections (is it rude, ㅇ/ㅇㅇ/ㅇㅋ/웅/넹, example chat). B: the A→B request below is done.
- A, 2026-12-06: security headers (nosniff, Referrer-Policy, X-Frame-Options SAMEORIGIN) in deploy/setup.sh Caddy block, from B's audit item (1); applied on the next deploy (caddy validate + reload).
- 12-06 (P): Shorts for week 50: `tools/make_promo_shorts.py` (own generated music, no celeb/AI images) → `public/promo-videos/w50-*.mp4`; scheduled 7–13 Dec 19:00 to Instagram Reels + TikTok + YouTube Shorts (YouTube channel connected in Metricool). Daily P check task runs 10:47 Budapest.
- A, 2026-12-06 (owner ㄱㄱ, site maintenance): PostPage declutter (after the article: words/FAQ → sources folded in <details> → one affiliate box → save+share in one row → reactions/comments → "Read next" as 3 MiniCards + FanBox (slim vote) + support line at the very end; floating "Up next" bar removed; word cards compact). deploy.yml installs fonts-noto-cjk (non-fatal) so ja swipe cards get made. Fallback pages (/de/posts/x with English text) now <html lang="en">, hreflang deduped.
- 12-06 (P): Week 7–13 Dec scheduled in Metricool: IG 18:00 + FB 18:30 (Europe/Budapest) daily, from docs/promo/2026-12-week2.md. Monday's IG went out today 16:05 as a test. TikTok not yet (needs vertical media). Instagram rule: image aspect 0.8–1.91 (portrait `kto-hongdae` 0.71 fails, the 12-06 15:00 jpeg failed on aspect ratio).
- A, 2026-12-05: korean-snacks-foreigners-love (EN+KO) — 2b226ff
- A, 2026-12-05: who-are-aespa / enhypen / riize, who-is-stray-kids-hyunjin / ive-an-yujin / txt-yeonjun (EN+KO, CC photos) — d2a038a
- A, 2026-12-05: who-is-bts-jimin / blackpink-rose / twice-nayeon (EN+KO, CC photos) — 82927d3
- A, 2026-12-05: who-are-blackpink / twice / seventeen, who-is-bts-v / blackpink-jennie / blackpink-lisa (EN+KO, CC photos) — de6e64c
- A, 2026-12-05 (owner): korean-delivery-food-best-menus (EN+KO): chicken big 3 + Cheogajip with brand standard prices (sourced), jokbal/bossam, Yeopgi, ordering tips. Doesn't link korea-food-delivery-guide yet (scheduled 12-07): add a link after it goes live. 1f92f26.
- A, 2026-12-05 (owner asked for 'controversy, facts only'; steered to safe formats per CLAUDE.md): kpop-idols-military-service-now (official dates only; no service-type reasons, no ATEEZ/rumour items; 'expected back' = usual length, labelled) and kpop-contracts-hiatus-explained (system only, no individual cases). EN+KO. Update the military table every few weeks. 57c67ae.
- A, 2026-12-05 (owner): face photos in the 7 who-is/who-are posts without one (NewJeans, Karina, Jung Kook, CORTIS, Wonyoung, Hoshi, Felix), all languages, Commons CC BY 3.0/4.0 checked via the API, credited with file + licence links, body only (no `image:` → not used as card thumbnails). New files cc-star-hoshi, cc-grp-cortis (+ w640). Note: Commons thumbnails now come from thumb.wikimedia.org (not allowed); the same path on upload.wikimedia.org works. 542ebf2.
- A, 2026-12-05 (owner): PostPage declutter (handover item 2). Top: title, date, folded TOC (hero photo + en quick answer kept). Removed: mid-body 'Also read' + booking inserts, top planner/PDF banners, generic filming CTA, inline Top 5, PlanTrip box. Moved to the end: B's save/fav/cart buttons, word cards, map, vote box. End: words/FAQ/sources → 3 related → 1 affiliate box → save/share → comments. Up-next bar: shows at 70 %, closed for good once dismissed. Before/after on 3 posts × mobile/desktop: body starts 300–550 px higher; 7 languages checked. ddc3060.
- B, 2026-12-05 (owner: ja page showed English cards): word cards per language (en/ko/ja WebP 600 px, also fixes the 1080 px card weight), 27 EN/KO-only labels on PostPage → tx + 5 languages, ShareBar/Support/TopWeek strings, ja in updates. b4af017.
- B, 2026-12-05: (1) /learn/oppa/ was already enriched by A (d08b39b), no change. (2) aegyo, jagiya, nunchi, jeong, aish, jinjja: sections, examples, FAQ, ko SEO. (3) TOP10 #3: "☆ Save word" on the word of the day + word pages → `study` list in `kchingu-me` (me-client `toggleStudy`, merged on sync, removed when learned) → "⭐ My saved words" flashcards on /me/. Playwright-tested, no JS errors. 00bc3cd.
- B, 2026-12-05 (audit TOP10 #2): "add to my trip". The trip cart already exists (travel posts → /me/ cart → planner prefill). Making it findable: cart link next to the button on travel posts, "your trip cart" line on home. No trip-planner files touched. Tested in Playwright (add on Seochon guide → link → /me/#cart → planner ?c=seoul; home line en/ko; no JS errors). ba75cef.
- B, 2026-12-05 (audit TOP10 #1): favourite artist → personalised home. Uses existing `fav` in `src/lib/me-client.ts` (syncs via /api/me/data, no API change). New: home "My favourites" block, `/data/fav-<lang>.json` index, "add to favourites" button on group profile posts (PostPage). Tested in Playwright (home picker, post toggle, /me/ chips, no JS errors). 5d11a67.
- 12-05 B: KChingu 2.0 audit (`docs/kchingu-2.0-audit.md`) + fixes: 640 px card photos, WCAG contrast (accent/muted), card-strip CLS, meta description ≤160, home "Today on KChingu" strip — 0ca29fc; sitemap canonical-only — d3416b5
- 12-05 B: Homepage revamp (A handover item 1): slogan "Experience Korea like your favorite K-pop stars" (en/ko/ja/id/hu/es/de) + 4 big buttons (Idol Locations, K-Drama Locations, K-pop Events, Plan Your Trip); sections below: K-Culture, Travel, then Learn and Europe; AI image rule added to CLAUDE.md; updates.json line — 400ba89
- 12-05 A: Translation rules: `translate: false` in a post's frontmatter = country-targeted, no machine translation (only en + ko + that country's language, hand-written). Translations now store `srcHash` (hash of en.md); when an English post is expanded, translate_posts.py re-translates it automatically (or use workflow input `refresh=slug1,slug2`).
- 12-05 A: Indonesia targeting: halal-seoul-muslim-travel-guide (id hand-written, en, ko): KTO 4 restaurant categories, Itaewon Seoul Central Mosque, prayer rooms (Incheon, COEX, Lotte World), dishes to avoid + Korean phrases, concert-day tips. id title of kpop-concerts-southeast-asia-2027 now leads with 'Jadwal Konser K-pop 2026–2027 di Jakarta'. Added to /concerts/.
- 12-05 A: Japan targeting #2: japan-to-seoul-kpop-concert-trip (ja hand-written, en, ko): Haneda–Gimpo vs Incheon, K-ETA exemption to 2027-12-31 + e-Arrival, tickets/ID, venues, hotels, yen/WOWPASS, apps, 1-night plan. Added to /concerts/ venues section.
- 12-05 A: Country targeting, Japan first: korean-for-japanese-speakers (ja hand-written, en, ko): SOV/particles/kanji-words advantage, 5 pitfalls, study order, Hangul Kentei vs TOPIK (official links, 'check dates'). Linked from learn-hangul-30-minutes ja.
- 12-05 A: SEO: hub pages that exist in all 7 languages (home, topics, concerts, learn, hot...) now list every language in hreflang (were self-only / en+ko), plus x-default → en. /concerts/ titles with year + region keywords per language, MusicEvent ItemList JSON-LD (44 shows). Audit: 93 published posts have <350 EN words (40 learn, 18 idols, 18 travel) = candidates to expand.
- 12-05 A: Long LDM beauty device guide (ldm-beauty-device-guide-2026, en+ko): what LDM is, why hot (sales/search data), honest evidence, THOME The Glow / Quadcera table, device-type comparison, buying checklist (KCA 2025 ad findings), clinic vs home. Not an ad, no effect claims. Linked from kbeauty-devices-2026.
- 12-05 A: Concert calendar: src/data/concerts.json (44 sourced shows: Seoul, Europe, Americas, SE Asia) on /concerts/ with region filter (past shows hidden at build + in browser). tools/update_concerts.py + .github/workflows/concerts.yml: weekly Claude web search adds newly announced shows (exact date + official/major-outlet source only; 'auto': true marks them).
- 12-05 A (owner: concert traffic is high, own this topic): /concerts/ hub (ConcertsHub.astro, en/ko/extra langs; footer + K-Culture topic link) + post kpop-concerts-seoul-2027-schedule (Dec–Feb Seoul shows, verified from Weverse/news; KEEP UPDATED as shows are announced). Spanish full translation done (308).
- 12-05 A: Spanish (es) re-enabled: dict/es.json, extra-ui es completed, components, places, Caddy retired rule no longer catches es, translate_posts NAMES+es. Full es translation run via batch.
- 12-05 A: FIX: deploy/setup.sh Caddy still 301-redirected /hu/ and /id/ to English (old 'retired' rule) — removed hu|id; live hu/id never worked before this. Sitemap hreflang now includes ja/id/de/hu. Language menu: en, ko, ja, id, de, hu.
- 12-05 A: Full translation run (batch, Sonnet 5.5): all 308 posts now in ja/id/hu/de (1,105 translations, 0 errors). Post-checks: links ok, unescaped ~ fixed (7 ja), 'Koreanerin bzw.' fixed. Language menu now alphabetical by endonym.
- 12-05 A: German (de) UI enabled (dict, extra-ui, components; posts fall back to EN until translated). tools/translate_posts.py rewritten: ja/id/hu/de, claude-sonnet-5-5 + server-side fallback, --batch (Message Batches, half price; pending batch id in tools/.translate-batch.json), link check, runs localize_links. Workflow translate.yml: manual run, inputs langs/max/batch. Needs ANTHROPIC_API_KEY secret.
- 12-05 A: Hot in Korea +3 (EN/KO): RESCENE·거제 야호 (YouTube 2026 lists), 두쫀쿠, 이삭토스트 알바 1인칭 영상 (worker anonymous, channel not linked).
- 2026-12-05 A: Translated posts (ja/id/hu, not English fallbacks) end with a "spotted a translation mistake? tell us in the comments" note (PostPage `.trfix`). Check comments for hu fixes.
- 2026-12-05 A: Hungarian launched: 30 hu posts, `hu` added to LANGS, links localized, build + link check OK. Admin emails confirmed on in the deploy log.
- 2026-12-05 A: /admin/ has a "Sign in with the admin Google account" button (signs out, signs in again so the AdminEmails check runs). Deploy log now prints admin emails on/off. Hungarian (hu) prep started: dict/hu.json, extra-ui hu, code branches, first hu posts; NOT enabled yet.
- 2026-12-04 A: Mobile account panel is now a full-screen sheet (covers header/menu, close button, chat bubble hidden).
- 2026-12-04 A: Indonesian launched: 30 id posts, `id` added to LANGS, links localized, build + link check OK.
- A, 2026-12-04: i18n: component strings now go through `tx(English, 한국어)` (src/i18n/tr.ts) with per-language dictionaries `src/i18n/dict/<lang>.json` keyed by the English text (data items with en/ko fields too). `python3 tools/i18n_missing.py <lang> [Component or data]` lists untranslated strings; `tools/i18n_merge.py <lang> file.json` merges. ja: travel hub (map, places.json ja), word meanings (words.json meaning.ja), /ja/ask/, /ja/correct/, header/footer.
- A, 2026-12-04: scheduled hot posts (EN/KO): suneung-day-korea-explained (12-08), korean-job-hunting-slang (12-09), korean-housing-cheongyak-jeonse-explained (12-10), korea-30-million-tourists-what-changes (12-11). Europe page: snapshots moved to the bottom as an appendix.
- A, 2026-12-04: travel hub: map first (Incheon Airport ✈ marker on KoreaMap), destinations, start here, compact tools grid, guides list 12 + "show more"; night bus post photos (Wikimedia CC BY-SA, files wc-*).
- A, 2026-12-04: ja hub pages (home, learn, hot, idol-trips, from-europe, me, vote), ja-only lists, Japanese strings for Europe/My page/vote/learn; Europe page: stories above snapshots.
- A, 2026-12-04: Home below the doors = the same 4 numbered sections in door order (01 travel + trip CTA, 02 K-culture + vote + K-beauty minis, 03 Korean, 04 Europe), 3 cards + 3 compact each; series row last.
- A, 2026-12-04: /me/ account: profile header (avatar, nickname, admin chip) + settings rows (nickname change inline, email switch, data, sign-out) + separate delete zone.
- A, 2026-12-04: Home polish (vote CTA beside heading, full rows of 3, 5 series in one row, trip CTA moved into travel shelf, popular box higher). Card lists never repeat the same photo on one page (PostCard seen prop); BTS posts got distinct thumbnails (V photo for military post, art images for arirang/learn/meal).
- A, 2026-12-04: Questions (/ask/) and corrections (/correct/) now need sign-in (popup, src/lib/signin.ts), use the account nickname, email optional for corrections; /me/ shows "My questions & corrections" (/api/me/activity). Header 👤 opens a profile panel (avatar, stats, activity, sign-in/out, View profile) instead of jumping to /me/. Language menu opens on hover. Privacy texts updated.
- A, 2026-12-04: Comments: Google sign-in popup right under posts (no trip to /me/). Accounts get a random nickname (Google name no longer stored; old names migrated, incl. their comments), changeable once on /me/. Privacy pages updated.
- A, 2026-12-04: ja translations batch 7 (music: 10 posts). Admin via Google sign-in: server setting AdminEmails (GitHub secret KCHINGU_ADMIN_EMAILS) marks that account admin at sign-in; /admin/ works without token, /me/ shows Admin link.
- A, 2026-12-04: ja translations batch 6 (january guide, aespa europe, SEA concerts, seoul venues, europe 2027) — all idols-category posts now have ja.
- A, 2026-12-04: ja translations batch 5 (tickets, generations, usa-2027, nov recap, dec guide, debut movie, 2026 review, mingyu, bts military, bts meal, arirang, blackpink).
- A, 2026-12-04: ja translations batch 4 (fan culture: concert etiquette, birthday cafe, fandom culture top5, fandom names, photocards, fansign, weverse/bubble, lightstick, finger heart, choreography words, award shows, aegyo).
- A, 2026-12-04: ja translations batch 3 (stayc, stray-kids, txt, bts, ningning, winter, jisoo, cortis, exo-do, seungkwan) — all who-* posts now have ja; fixed broken bold in stayc en/ko, go-youn-jung en, write-your-name en.
- A, 2026-12-04: ja translations batch 2 (babymonster, ive, nmixx, tws, boynextdoor, kiss-of-life, jungwon, wonhee, ateez, itzy); fixed broken bold in who-are-tws/en.
- A, 2026-12-04: ja translations batch 1 (olive-young, personal-color, skin-clinic, tax-refund, naver-map, tmoney-wowpass, le-sserafim).
- A, 2026-12-04: comments now require sign-in (API 401 "login" for anonymous new comments; old anonymous comments still editable with password); Engagement shows login prompt (en/ko/ja); privacy updated.
- A, 2026-12-04: Japanese (ja) added as a site language: extra-ui.json ja strings, jp flag, nav/header/post chrome in ja; first translation who-is-enhypen-ni-ki/ja.md (translated by hand, no API)
- A, 2026-12-04: signed-in comments (no password, own edit/delete, ✓ badge; deleted with account), /me/ flashcards (10 new / review), trip cart → planner link (?d=## Donec=)
- A, 2026-12-04: /me/ favourites (groups → their posts, vote + profile links), quiz progress + visit streak synced; client never pushes before pulling (stale device can't overwrite)
- A, 2026-12-04: votes now need sign-in (one vote per account/item/day, network cap 300); optional email opt-in on /me/ (verified Google email, consent time, untick deletes) + /admin/ subscriber copy; header shows 게스트님/name
- A, 2026-12-04: "My KChingu" accounts: /me/ page (saved posts, trip cart, learned words, new since last visit), 🤍 save on posts, ☐ learned on word pages, 👤 header link; API Accounts.cs (Google ID token via tokeninfo, Bearer sessions, export/delete, no email stored); needs repo variable GOOGLE_CLIENT_ID; privacy page updated
- A, 2026-12-04: post seoul-busan-night-city-tour-bus (Seoul Gwanghwamun night course + Busan night tour, Klook deal, new photo us-namsan-tower-cable-night)
- A, 2026-12-04: /free/ soft upsell for paid PDFs (nudge lines under word charts + checklist, small "want more" box; data from shop.json)
- A, 2026-12-04: /learn/ search + pagination (12 posts, 24 words/page); fixed missing .grid style on FromEurope + CityHub (cards were full width on PC)
- A, 2026-12-04: idoltrip #3 ateez-san-hometown-namhae-trip (new photo us-namhae-boriam)
- A, 2026-12-04: idoltrip #2 zb1-taerae-hidden-trip-mungyeong (Hidden Trip 2, Mungyeong 1박2일)
- A, 2026-12-04: ChatBuddy (src/components/ChatBuddy.astro): free, no-AI chat helper on every EN/KO page (trip/K-pop/learn flows + search index), in Base.astro.
- A, 2026-12-04: removed istanbul-layover post + photos (owner); expanded hanbok-guide, jjimjilbang-guide (EN + KO) + hanbok deal.
- A, 2026-12-04: korean-swear-words-kdrama (learn, EN + KO, safety ratings, strong words masked).
- A, 2026-12-04: new series "idoltrip" (/idol-trips/, 아이돌 따라 한국 여행); ep1 bts-in-the-soop-gangwon-trip.
- A, 2026-12-04: new series "hot" (/hot/, 요즘 한국 핫한 것) + homepage series row; first post ai-singer-meomuru-adult-i-dreamed-of.
- A, 2026-12-04: who-is-blackpink-jisoo, who-is-aespa-winter (+ stars.json post links).
- A, 2026-12-04: owner kc- photos (Rome, Istanbul) + posts istanbul-layover-europe-to-korea, rome-3-days-first-timer; from-europe gallery.
- A, 2026-12-04: /my-trip/ real-date trip planner (dates, home airport, Travelpayouts flight fares via /api/flights [needs TRAVELPAYOUTS_TOKEN secret], own hotel price, daily costs, festivals on dates, D-day, share link); linked from home, travel hub, planners, /go/
- A, 2026-12-04: who-is-seventeen-seungkwan, who-is-exo-do (January birthday people posts, group cc photos, sources)
- A, 2026-12-04: kpop-january-2027-guide (ZB1 18 Jan, Golden Disc Hanoi 9–10 Jan, Hanteo/H-CON 29–31 Jan, 14 verified January birthdays), linked from December guide
- A, 2026-12-04: expert quiz (8+/10) unlocks a 2nd free correction that day (bonus flag, 👑 in admin)
- A, 2026-12-04: free corrections limited to 1 per person per day (was 3)
- A, 2026-12-04: quiz UI redo (bottom-sheet Next button, keys 1-4/Enter), 👑 expert level = sentence building + link to /correct/ (?q= prefill)
- A, 2026-12-04: quiz challenge: fan topic removed, levels (easy/normal/hard), travel sentences topic
- A, 2026-12-04: /quiz/ 10-question challenge (fan words, slang, drama lines, travel, Hangul reading; TTS, share score)
- A, 2026-12-04: /ask/ "Ask a Korean" corner (API questions table + admin answer UI, privacy note)
- A, 2026-12-04: /go/ link-in-bio page (Klook/Airalo deals via Travelpayouts Drive + site links)
- A, 2026-12-04: varied idol/music thumbnails (10 new art-* illustrations, thumb-photos remap; cc photos for BLACKPINK/BTS/Mingyu/Wonhee posts)
- A, 2026-12-04: post view counts (API /api/engagement returns views, EN+KO combined; header shows when >= 20)
- A, 2026-12-04: /shop/ page + 2 paid PDFs (products/: fan-korean-phrasebook, korea-trip-survival-korean; generator tools/products/make_products.cjs; config src/data/shop.json, buyUrl empty = coming soon)
- A, 2026-12-04: /fan-korean/ paid fan Korean check page (config src/data/fan-korean.json, payUrl empty = opening soon); link from /correct/
- A, 2026-12-04: post devils-plan-best-season (S1-S3 comparison, spoilers in details)
- A, 2026-12-04: /kpop-charts/ page (iTunes K-Pop genre chart, 17 countries + global top 30; tools/fetch_kpop_charts.py in deploy); footer link
- A, 2026-12-04: post korean-restaurants-budapest (owner top 3: The Gangnam, Happy Time, The Ryu)
- A, 2026-12-04: scheduled posts iced-americano-korea-vs-europe (12-05), go-youn-jung-dramas-guide (12-06), korea-food-delivery-guide (12-07), starbucks-korea-guide (12-08)
- A, 2026-12-04: post byeon-woo-seok-dramas-guide (Lovely Runner, Perfect Crown, Dec 30 encore fan meeting)
- A, 2026-12-04: posts weverse-bubble-explained, kpop-fansign-fancall-guide, kpop-lightstick-guide (EN+KO), deals, cross-links.
- A, 2026-12-04: boosted what-to-buy-in-korea + kpop-concerts-europe-2027 (ATEEZ/TXT 2027 Europe, aespa full dates, BTS note, by-country, FAQ); Caddy 7-day cache for images (validated).
- A, 2026-12-04: posts bts-meal-mcdonalds-throwback, bts-military-service-explained (EN+KO; facts only, no reasons/health).
- A, 2026-12-04: BTS pack: who-are-bts, bts-places-in-korea-army-guide, learn-korean-with-bts-songs (EN+KO); SWIM embeds fixed (b4iVv91Z6lY); idol-groups bts post link.
- A, 2026-12-04: posts how-to-attend-kpop-music-show, kpop-birthday-cafe-guide, kpop-photocard-guide (EN+KO), deals, stays, cross-links.
- A, 2026-12-04: post unique-things-about-korea (EN+KO), linked from things-europeans-find-strange-in-korea.
- A, 2026-12-04: post korean-fashion-shopping-budget (EN+KO), deals, stays.
- A, 2026-12-04: post who-are-kiss-of-life (EN+KO), idol-groups post link.
- A, 2026-12-04: post who-are-stayc (EN+KO), idol-groups post link.
- A, 2026-12-04: post seoul-cherry-blossom-spots (EN+KO), deals, stays, linked from korea-cherry-blossom-guide.
- A, 2026-12-04: hungary-notes-learning-english-abroad (owner experience: Big Ssam challenge, Duolingo, Praktika; Speak/Malhaeboca/Properly not for them; AI less pressure).
- A, 2026-12-04: who-are-tws, who-are-boynextdoor (EN/KO, sourced, official MVs via oEmbed); idol-groups post links.
- A, 2026-12-04: where-to-stay-in-jeju, korea-in-march-guide (EN/KO); PostPage auto-credits KTO hero photos when the body has no credit (fixed 9 posts).
- A, 2026-12-04: stats: views per visitor tracked (today), visitors >60 pages/day capped as likely bots, admin "Visitors by pages viewed" card.
- A, 2026-12-04: refreshed kpop-concerts-europe-2027 (JUSTB Feb 2027, BABYMONSTER Europe TBA) and what-to-buy-in-korea (where-to-shop table, FAQ, links).
- A, 2026-12-04: korea-in-february-guide (EN/KO); fixed Seollal 2027 date (7 Feb, holiday 6–9 Feb) in seollal, holidays-2027, january, new-years-eve posts.
- A, 2026-12-04: new posts where-to-stay-in-busan, who-are-nmixx, who-are-babymonster (EN/KO, sourced, official MVs checked by oEmbed); idol-groups post links.
- A, 2026-12-04: admin direction views: sources over time (day/week/month, %), source mix vs previous period, landing pages per source, rising/falling pages, 6-month/1-year ranges (API Stats extended).
- A, 2026-12-04: free PDF "Seoul in 3 Days for K-Drama & K-Pop Fans" (public/guides/, generator tools/guide/make_guide_pdf.cjs, run locally), on /free/ + CTA on 14 posts.
- A, 2026-12-04: monetization: post-deals for 32 more posts, POST_STAYS for concerts-europe/budapest/january, mid-article booking card (PostPage).
- A, 2026-12-04: stats fix: same-site referrer now counted as "internal" (was inflating Direct); admin shows it separately.
- A, 2026-12-04: europe post working-in-hungary-guide (EN/KO, sourced general info: permits, Blue Card, tax, Korean firms).
- A, 2026-12-04: post kpop-december-2026-guide (releases, year-end shows, December birthdays, vote CTA); home: live "No.1 this month" strip from /api/votes (4 boards, photos).
- A, 2026-12-04 (owner OK): richer word pages (more/examples/faq + seo) for eonni, hyeong, nuna, daebak, saranghae, aigo, hwaiting, maknae, choeae.
- A, 2026-12-04 (owner OK to edit words.json): word pages support `more` / `examples` / `faq` (FAQPage JSON-LD); /learn/oppa/ filled (Search Console: 132 impressions, 0 clicks). see-also groups for kpop-concerts-europe-2027 and what-to-buy-in-korea.
- A, 2026-12-04: photos for all 44 stars on /vote/ (cc-star-*.webp, Commons CC BY / BY-SA, credited in the photo credits list).
- A, 2026-12-04: /vote/ monthly seasons (API counts per UTC month, returns last month top 3 = hall of fame; countdown on page) + individual star boards male-stars / female-stars (idols + actors, `src/data/stars.json`).
- A, 2026-12-04: removed the 15 KTO photos with a www.visitkorea.or.kr text watermark (files + kto-credits entries); none was shown on live pages. LandmarkPicks (currently unused) now uses Unsplash photos us-nami-island-lane (Fidel Fernando) and us-mungyeong-saejae (adamara); shorts/carousels use gangneung-coast and jeonju-hanok instead.
- A, 2026-12-04: home page: "New" picks max 2 per section + compact shelves (travel / learn / beauty / Europe, `MiniCard.astro`); hand-picked "Read next" links via `src/data/see-also.json` (A owns, newest first); swapped watermarked KTO photos in korean-cafe-culture and korea-in-january-guide. Note: 15 KTO photos have a visible www.visitkorea.or.kr text watermark (anmok-cafe, bibimbap, ddp-night, folk-village-horse, hanbyeokdang, incheon-chinatown, insadong, jinhae-yeojwacheon, jjamppong, mungyeong-coal-museum, mungyeong-saejae, nami-island-snow, sokcho-yeonggeumjeong, templestay, yeouido-cherry): replace when possible.
- A, 2026-12-04: /from-europe/ snapshots open in a lightbox (dialog) on click.
- A, 2026-12-03: overnight batch 4 (11 posts: congratulations, Korea in January, Naver/Kakao Map, tax refund, luggage storage, haircut, winter skincare, Christmas EU vs KR, café culture, wedding guest, winter street food). Slug what-does-yuyu-mean dropped → how-to-say-congratulations-in-korean.
- A, 2026-12-03: vote photos added for ive (cc-ive-2023), nmixx (2023), shinee (2018, 4 members), bigbang (G-Dragon 2025, `photo.who`), nct-127 (Yuta 2025). monsta-x: GDA 2019 photo (owner OK with former members in dated photos; still avoid convicted ex-members: no group photos with Seungri or Taeil).
- A, 2026-12-03: monetisation pass: Support.astro is now a card (photo, what coffees pay for, Ko-fi button, link to /from-europe/), also on /from-europe/; new FanBox.astro on idols/music posts (vote-for-this-group CTA with group photo + K-pop trip links); bridge box now only on learn/beauty.
- A, 2026-12-03: vote page group photos (28 CC Commons photos, public/photos/cc-grp-*.webp, credits in idol-groups.json `photo` + credits box; skipped groups whose free photos show former members: nct-127, monsta-x, nmixx, shinee, bigbang). /from-europe/ is now "My Life in Europe" first (hero, Now box from src/data/now.json, kc-* snapshots, europe-series stories); Korea-trip tools moved into a closed details box.
- A, 2026-12-03: group intro posts who-are-stray-kids + who-are-ive (EN/KO, CC photos cc-stray-kids-2026 / cc-ive-2023, official MVs); linked from vote page via idol-groups.json post.
- A, 2026-12-03: fan vote /vote/ (EN/KO): src/data/idol-groups.json (17 boy + 17 girl groups), VotePage.astro, API `votes` table + GET/POST /api/votes (1 vote per group per voter per day, 60/day per IP). Home K-pop section links to it.
- A, 2026-12-03: SEO push: 30 new word pages (annyeong, hwaiting, jagiya, aegyo, nunchi, jeong, omo, sasaeng...) + posts how-to-say-good-night / yes-and-no / i-miss-you-in-korean.
- A, 2026-12-03: owner decision: no es/id/vi translations for now; EN (+KO) only.
- A, 2026-12-03: post kpop-concerts-southeast-asia-2027 (BTS Dec SEA, BIGBANG KL, ENHYPEN JKT/SG, TXT KL/JKT, Taeyeon BKK); cross-linked with USA post.
- A, 2026-12-03: posts kpop-concerts-usa-2027 (TXT May 2027, KPDH Jun–Aug 2027) and korean-memes-explained (10 memes); thumbs added.
- A, 2026-12-03: word pages bridge box now points to K-pop fan trip / concert stay posts; new post aespa-europe-tour-2027-where-to-stay + stays.json cities london/manchester/milan/barcelona/paris.
- A, 2026-12-03: GSC CTR pass: words.json gets optional `seo` {title,desc}{en,ko} used by WordPage; filled for oppa, aegyosal, daesang, bonsang, hyeong, jinjja, maknae, chingu, nuna, jiji, rieol(ko), bonjin(ko). Shorter Gyeongju/Jeonju titles.
- A, 2026-12-03: escaped every `~` in post bodies (131 files): `월~금 9~21시` was rendering as strikethrough. Rule added to CLAUDE.md.
- A, 2026-12-03: beauty post korea-skin-clinic-treatments-guide (owner picks: Botox, LDM, Ulthera); yt cards now use own cc/art images (data-img).
- A, 2026-12-03: people post who-is-enhypen-jungwon (EN/KO), CC BY photo cc-jungwon-2024.webp, Given-Taken MV.
- A, 2026-12-03: `seventeen-mingyu-military-service`(공식 발표 기준, 논란 언급 없음). Commons CC 사진 추가: 닝닝(CC BY 4.0), 이재욱(CC BY 3.0).
- A, 2026-12-03: 인물 글 `who-is-illit-wonhee`(Magnetic·BREAK EVEN·앙코르 일본 공연·부산 연결, 건강 이슈 언급 없음).
- A, 2026-12-03: 인물 글 `who-is-aespa-ningning`(프로필·솔로곡·구찌·차쥐뿔·팬미팅, 루머/건강 언급 없음).
- A, 2026-12-03: 인물 글 법적 안전 규칙(CLAUDE.md: 확인된 사실만, 루머·열애·논란·건강 추측 금지, 비판은 작품만). About에 사진 출처 갱신 + 권리자/당사자 수정·삭제 요청 연락처.
- A, 2026-12-03: 연예인 사진 규칙: Wikimedia Commons 자유 라이선스(CC BY 등)만, 본문 안 + 작가·라이선스 링크, `public/photos/cc-*.webp`. 니키 글에 CC BY 3.0 사진 2장(figure.photo 스타일).
- A, 2026-12-03: 인물 중심 글 시작: `who-is-enhypen-ni-ki`(도쿄돔·12/9 생일·생카). 공식 유튜브 영상(data-id)은 유튜브 썸네일로 표시(PostPage .yt-thumb).
- A, 2026-12-03: 홈 단순화: 히어로 + 4개 큰 타일(한국 여행 / K-컬처 / 한국어 / 나의 유럽 생활) + "K-pop & 스타" 6개 + 새 글 3개 + 인기. 상단 메뉴도 같은 4개. 랜드마크 섹션은 홈에서 빠짐(LandmarkPicks.astro 남겨 둠, 여행 허브용).
- A, 2026-12-03: 홈 랜드마크 우선 섹션 `LandmarkPicks.astro` (서울 / 경기·근교 / 다른 도시 탭, 장소 카드 + 등장 작품: 남산타워=케데헌·꽃남·별그대 등). 드라마 칩은 그 아래 서브로 이동, 히어로 문구 "화면 속 그 한국".
- A, 2026-12-03: 홈 히어로 아래 4갈래 선택 카드(한국 여행 / K-컬처 / 한국어 / 유럽 사는 한국인, 각 하위 링크), 기존 고스트 버튼 줄 대체.
- A, 2026-12-03: 리뷰 `titles/dead-end-job`(꿀알바) + 글 `lee-jae-wook-dramas-guide`(환혼 추천·작품표·입대·환혼 촬영지). 환경에 Wikimedia Commons 허용(사진 출처 후보).
- A, 2026-12-03: 직접 그린 K-pop/K-drama 무드 일러스트 8장 (`tools/make_art.py` → `public/photos/art-*.webp`, 사람·로고 없음) → 사진 없던 29개 글 카드 썸네일 (thumb-photos.json). make_covers: dramas도 art 썸네일 사용, thumb-photos 바뀌면 재생성.
- A, 2026-12-03: lee-young-ji-talk-show-explained updated with the Sept 2026 ending (final season guests, 1억 donation) and published; new korean-youtube-talk-shows-2026 (Pinggyego show of the year + Yoo Jae-suk KCA award 12/2, Salon Drip, Jjanhanhyeong, Yojeong Jaehyeong), EN+KO, sourced.
- A, 2026-12-03: /korea-trip-cost-calculator/ (EN+KO) "Korea trip cost simulator": days, cities (min days per city, too-short warning), travellers, style, add-ons → per-person/total/per-day + bars; "Play a day" spending timeline; FAQPage + WebApplication JSON-LD. Linked from travel hub + korea-travel-budget.
- A, 2026-12-03: filming map: pins closer than one pin width (Seoul) grouped into a callout box at sea with a dashed leader line (FilmingHub.astro).
- A, 2026-12-03 (owner strategy: "the first site a K-drama fan opens when they want to visit Korea"): homepage hero → big "Build my free K-drama trip" CTA + drama chips (planner ?d=); planner stamps ("Been here", localStorage kc-stamps, x/y count) + "Print / Save as PDF"; top trip CTA on filming guides. Planner trip length (auto/3–14 days, free days, too-short warning) + budget estimate (travellers, style; KRW; ?len=Next (A): trip length + budget in planner, Pinterest pins.ppl=Next (A): trip length + budget in planner, Pinterest pins.style= in share link) done; route now geographic (Seoul → shortest mainland loop → Jeju by plane → Seoul; Seoul spots grouped by neighbourhood; leg lines + leg-based fares; cities on drama picker cards; "Route check" warnings). Planner flow now: 1 trip length → 2 cities (optional filter) → 3 dramas; impossible picks refused (needDays: Seoul 4 spots/day, regions ≥1 day +½ if 2.5 h+, Jeju ≥2 days +½, +1 arrival day); cards show "needs N+ days"; no free days (spare days spread over busiest regions, suggestion of nearby dramas). Next (A): Pinterest pins.
- A, 2026-12-03: is-ni-hao-racist-korean-in-europe (series europe, EN+KO) with the owner's two real experiences (kid on scooter "ni hao", group in Germany "ching chang chong").
- A, 2026-12-03: /show-korean/ tool (EN+KO): full-screen "show this in Korean" cards (taxi destination card for any address + 21 places, restaurant, hotel, pharmacy, help, shopping; TTS play; last card in localStorage). Linked from travel hub, homepage, getting-around-korea, hotel/restaurant phrase posts.
- (A) Europe travel by a Korean resident (series europe, EN+KO, kc photos): budapest-christmas-market-guide, budapest-thermal-baths-guide, day-trips-from-budapest, budapest-vienna-bratislava-prague-route (train times checked: BUD–VIE ~2h40, BTS–PRG ~4h20).
- A, 2026-12-03 (SEO): area hubs /area/<slug>/ from src/data/areas.json + src/lib/areas.ts (built only when ≥4 posts mention the area ≥3 times; written intros, CollectionPage/Breadcrumb/ItemList JSON-LD, stay box); area chips on posts; BlogPosting+BreadcrumbList @graph on posts. A owns areas.json.
- A, 2026-12-03: series "If a Korean Took You" (/local/, series: local) with episode nav + homepage block; episodes 1-6 (naksan, mangwon, huinnyeoul, seochon, ikseon-dong, seongsu). Watermark fix done (18 photos removed, 6dab894).
- A, 2026-12-03 (new posts): korean-bbq-guide, how-to-say-thank-you-in-korean, how-to-say-sorry-in-korean, korean-fried-chicken-chimaek-guide, kdrama-expressions-daebak-jinjja, kpop-fan-trip-seoul-3-days, korean-menu-words (all EN+KO, hotel boxes, backlinks).
- A, 2026-12-03 (content push 2): expanded + published early with travel links: kdrama-food-guide, table manners, kpop generations, music shows, kdrama genres, OST, compliments, aegyo, Konglish, finger heart, dance words, gamer words, ㅋㅋㅋ vs ㅎㅎ, birthday, café words, love calendar; season/family sections on vocab charts (still scheduled). Hotel boxes for café/love/birthday/dance/music shows.
- A, 2026-12-03 (traffic): expanded + published learning posts (I love you, write your name, numbers x2, age, names, greetings, pronunciation, seollal, merry-christmas new); expanded 9 reviews; review page photos + watch-next; weekly Top 5 (/api/trending); Read next moved up + inline/sticky next links; logo C; Christmas snow/banner (auto 1–26 Dec).
- Traffic push (A, 2026-12-03): published early 9 finished travel posts (ski, Nami, day trips, cherry blossom, temple stay, bucket list, top5 foods, kdrama-filming-locations-korea, vegan) + 4 posts / 3 title reviews they link to; hotel boxes added. Next: expand thin high-search learning posts (I love you, write your name, numbers, age) to ~1,000 words, then publish.
- seoul-kdrama-filming-locations (new hub: 2-day route, where to stay, hotel box, backlinks from 5 drama posts) — A, 2026-12-03
- seoul-kpop-places-guide stay section — A, ba4194a
- korean-phrases-for-hotels (new, hotel box) — A, ae86a5c
- seoul-kpop-concert-venues-where-to-stay (new, hotel box, internal links) — A, ac84ecd
- Booking boxes for B's 5 Seoul guides — A, 5a36d15
- best-time-to-visit-korea rewrite — A, 89a04eb
- dmz-tour-guide rewrite — A, e6795eb
- gangneung-sokcho-travel-guide rewrite — A, 8b08a13
- jeonju-travel-guide rewrite — A, 1e95055
- 10 new word pages (matjip, hatpeul, nopo, weiting, golmok, dongne, a-a, pojang, hwanseung, chulgu) — B, dd9db83
- Seoul neighbourhood guides (EN + KO): ikseon-dong 6fb93c9, yeonnam-mangwon f8e88b4, euljiro 1479b41, seochon 84e86d8, seongsu adc556b — B, 2026-12-03
- jeju-travel-guide rewrite (EN + KO, sources, booking box) — A, 2026-12-03
- gyeongju-travel-guide rewrite — A, 2026-12-03
- korea-7-day-itinerary rewrite — A, 2026-12-03
- K-pop posts: bts-arirang-explained, who-is-cortis, blackpink-deadline-2026, lee-young-ji-talk-show-explained — A, 2026-12-03
- getting-around-korea rewrite — A, 93048f2
- Photo card thumbnails + `thumb` keyword field — A, 14102c4 / c18623c
- incheon-airport-to-seoul rewrite — A, 6af07eb
- korea-travel-budget rewrite — A, 2026-12-03
- 2026-12-05 A: Expanded 6 word charts (fruits, drinks, places, body parts, animals, love words) en+ko: extra words, phrases, culture.
- 2026-12-05 A: Expanded drinking etiquette, shopping phrases, texting abbreviations, street food, congratulations, convenience store (en+ko).
- 2026-12-05 A: Expanded winter words, Oxford dictionary Korean words (full 26 list), office slang (en+ko).
- 2026-12-05 A: New post no-prepare-most-watched-episodes (차쥐뿔 TOP 7 by views + title puns); explainer links to it + S4 Ningning info.
- 2026-12-05 A: New post spotify-wrapped-2026-kpop-artists (top 20, clean layout: no boxes, links at end).
- 2026-12-05 A: Owner's Indonesia note (Cikarang, 1 year, 2021 BTS Meal) in halal guide id/en/ko + SEA concerts id. New frontmatter handEdited: true = translator never overwrites that file.
- 2026-12-05 A: New /kpop-korea-now/ (all langs): Korea K-pop events + birthdays, window -7/+14 days (build + browser filter), auto-updated Mon/Thu (korea-live.yml). Links in footer, /concerts/, K-pop topic.
- 2026-12-05 A: Owner: no API spending. Paused cron in concerts.yml + korea-live.yml (manual only). Maintain concerts.json / kpop-korea-live.json by hand in sessions; don't dispatch translate.yml unless owner asks.
- 2026-12-05 A: Check my Korean: AI drafts off (deploy no longer sends the API key to the server); page text updated. Owner answers by hand in /admin/.
- 2026-12-05 A: New profiles Karina, Hoshi, Jung Kook, Felix, Wonyoung (en+ko) + kpop-february-2027-guide; Feb + profile birthdays added to kpop-korea-live.json. No translate dispatch (no API spend).
- 2026-12-05 A: New who-are-newjeans (en+ko), neutral 2026 status per ADOR/major outlets only; NewJeans birthdays in kpop-korea-live.json. No translate dispatch.
- 2026-12-05 A: YouTube cards: all 14 search-link cards (8 posts, all langs) now play on-site (official channel IDs, oEmbed-checked); iframe gets referrerpolicy + playsinline; card/checklist/poll/save labels localized for ja/id/hu/de/es; card text readability (shadow, clamp, mobile). Gift drama KO title fixed to 기프트.
- 2026-12-05 A: New /updates/ (what's new, all langs) + footer box with the latest item; data src/data/updates.json (add a line per notable change; rule in CLAUDE.md).
- 2026-12-05 A: Profiles who-is-stray-kids-han + who-is-seventeen-mingyu (en+ko, sourced; Mingyu service only as PLEDIS announced); birthdays added. Won prices in post bodies get a small '(≈ €26)' in the reader's currency (Base.astro, Frankfurter API from the browser, cached 12 h, no key, free; skipped on ko). updates.json lines.
- 2026-12-06 A: Han, Mingyu, NewJeans profiles to the new who-is standard (timeline + FAQ); Han CC photo (K-POPIT, CC BY 4.0), Mingyu mid-body illustration. Next: timeline/FAQ for Karina, Hoshi, Jung Kook, Felix, Wonyoung + more CC photos (Commons API was rate-limiting).
- 2026-12-06 A: Timeline + FAQ added to Karina, Hoshi, Jung Kook, Felix, Wonyoung (en+ko). All 8 of A's new profiles now follow the who-is standard except extra CC photos (Commons API rate-limited; retry later).
