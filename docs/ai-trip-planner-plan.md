# Saturday plan (agreed 2026-12-02, start after Sat 2026-12-05)

Order:
0. **Word pages that already get Google impressions** (Search Console, 2026-12-03): oppa, aegyosal,
   daesang, chingu, honbap, jinjja, hyeong, maknae, nuna, bonsang. Add an optional `more` block to
   `src/content/words.json` (EN + KO) and render it in `WordPage.astro`: one-line answer first, how
   Koreans really use it, common mistakes, similar words and the difference, a K-drama/K-pop scene
   explained in our words (no quotes/clips), short FAQ (FAQPage JSON-LD). Include a Korean's view
   (e.g. how Koreans feel when a foreigner says "oppa"). Then: keep `kpop-concerts-europe-2027` fresh
   (dates + official ticket links), and give `what-to-buy-in-korea` the Busan-style treatment.
1. **Seoul neighbourhood guides** (data + pages), below
2. **AI trip planner v1**, using that neighbourhood data, below
3. **Must-do experiences in Korea** hub, below
4. **Trip budget calculator** (small, client-side): days, city, travel style (budget/mid/comfort) →
   stay, food, transport, activities per day in KRW and the visitor's currency (reuse the From Europe
   ECB rate fetch). Put it inside `korea-travel-budget` and on `/trip-planner/`. Ranges, not promises:
   "check before you go". Link the booking boxes (stays, passes, eSIM).
5. **Interactive map upgrade**: filters (sights, food, cafés, filming spots, free spots, festivals) and
   "save to my list" (localStorage, no account), built on the neighbourhood + filming + festival data.
6. Same neighbourhood format for Busan and Jeju
7. Later, only if the owner joins an affiliate for it (e.g. Creatrip): K-beauty booking guide
   (personal colour, hair, skincare; foreigner-friendly, English support, price ranges). No medical
   procedures. Low priority because beauty is not the site's core.

## 1. Seoul neighbourhood guides
- Data file `src/data/seoul-areas.json` (EN + KO), pages `/seoul/<area>/` and `/ko/seoul/<area>/`, linked from `/seoul/`.
- Areas (first batch): Myeongdong/Jung-gu, Hongdae/Yeonnam, Jongno-Insadong-Bukchon, Gangnam/Yeoksam, Seongsu,
  Itaewon/Hannam, Jamsil, Konkuk Univ. (Kondae), Yeouido.
- Each area:
  - **A Korean's view** (the angle the owner wants): what this neighbourhood *means* to Koreans, e.g.
    Yeoksam = office towers and startups, busy at lunch, quiet at weekends; Yeouido = finance district,
    securities firms and the National Assembly, IFC Mall and the 63 Building, Hangang Park picnics and the
    spring cherry blossom road; Kondae = student area, cheap food and bars by Konkuk Univ. station.
    Opinions are fine, but facts (landmarks, stations) are verified by search. No invented personal stories.
  - Who it suits (first trip, shopping, nightlife, quiet, families)
  - Half-day / one-day walking route from a named subway station exit, in order
  - Nearby K-drama filming spots (from `filming.json`) and what to eat
  - Where to stay + Klook hotel link, travel times to the airport and to Myeongdong/Gangnam (checked)
- KTO KOGL Type 1 photos with credits; "check before you go".

## 3. Must-do experiences in Korea
- Existing posts `korean-experiences-foreigners-love` and `korea-bucket-list` overlap: turn them into one
  strong hub (keep both URLs; one links to the other) instead of a third similar post.
- Each experience: what it is, a Korean's view (how Koreans actually do it), where in Seoul/Busan/Jeju,
  price range ("check before you go"), how to book, and a Klook link when one exists.
- Candidates: hanbok + palace (free palace entry in hanbok), jjimjilbang, noraebang, temple stay,
  Korean cooking class, K-pop dance class, personal colour analysis, Han River picnic + delivery chicken,
  night markets, baseball game, DMZ tour, Nami Island, ski day (link the existing guides).
- Feed the same data to the AI planner ("add one experience per day").

## 2. AI trip planner — first version

Goal: a visitor types a short plan ("Seoul 5 nights, staying in Konkuk Univ. area, likes K-drama spots")
and gets a day-by-day plan built ONLY from KChingu's own content, with links to our guides and booking links.

Scope (v1):
- UI: one textarea + button on `/trip-planner/` (EN + KO), result rendered below.
- API: `POST /api/plan` in `api/KChingu.Api` using the existing ANTHROPIC_API_KEY; cheap model; short output.
- Grounding: send the model a compact index built at deploy time (published posts: slug/title/city/summary,
  filming.json spots, stays.json areas, post-deals.json links, festivals.json). The model may only use items
  from that index; server drops any link not in the index.
- Output: JSON (days → stops → linked guide slug / deal key); the page renders it, adds "check before you go"
  and the "Ad · Affiliate link" label on booking links.
- Limits: 3 plans per IP per day, input max ~500 chars, log only counts (no personal data stored).
- Measure for 2–3 weeks: plans per day, clicks on guide/booking links from plans. Then decide whether to grow it.


## Extra ideas from the owner's research (2026-12-02), not yet scheduled
- New post: **What's cheaper in Korea than in Europe (and what isn't)**: verify every price claim by search.
  Likely worth it: glasses, K-beauty/Olive Young sales, pharmacy basics, Korean fashion, Daiso. A "looks cheap
  but don't" section: phones/electronics (not clearly cheaper, Korean-model camera shutter sound, network/eSIM
  and warranty issues, EU customs allowance and VAT on arrival). Add tax refund basics; link
  what-to-buy-in-korea, korean-pharmacy-must-buys, korean-snacks-to-bring-home, daiso-korea-best-items.
- New post: **Food delivery in Korea for travellers** (owner's idea, a Korean's view): the big three apps
  (Baemin, Coupang Eats, Yogiyo); whether a foreigner can actually use them (Korean phone number, foreign
  cards, English UI — verify by search, it changes); what Koreans order (chicken + beer, jjajangmyeon,
  tteokbokki, jokbal/bossam, late-night food) and how (delivery to hotels/Airbnb, Han River delivery spots,
  no tipping, delivery fees, minimum order, "leave at the door"); Korean habits and opinions such as
  doubting that "one-order delivery" (한집배달) is really one order (label as opinion); alternatives for
  travellers (English delivery services, convenience-store food). Link korea-travel-apps and the planner.
- **K-pop as a link hub** (owner's idea, avoids copyright problems): per group/topic, curated links to
  OFFICIAL places only (official YouTube MV embeds, official sites/socials, Weverse, ticket sellers for
  concerts in Korea and Europe), plus our own explanations (terms like daesang/bonsang/comeback). Never
  re-host photos, lyrics or clips. Search Console already shows K-pop term queries as entry points.
- **Foreigner-favourite hotels per destination** (owner's idea): 3–6 hotels per area (Seoul neighbourhoods,
  Busan, Jeju, Gyeongju) that are well reviewed by international guests and easy for foreigners (near a
  station, English at the desk, airport access). Check each hotel by search at writing time; describe in
  our own words, no copied reviews or invented stays, ratings only as "well rated on booking sites, check
  current reviews". Link Klook hotel detail pages (affiliate, labelled). Goes into the neighbourhood pages
  and `where-to-stay-in-seoul`.
- New posts: **Free things to do in Seoul** (high-search, ads + planner data); **Korean hair salons for
  foreigners** only once a Creatrip (or similar) affiliate is approved.
- Seasonal calendar: refresh `korea-cherry-blossom-guide` for 2027 in early Feb; write an **autumn foliage
  guide** by Aug 2027; K-pop concerts in Korea (Seoul) next to the Europe concerts post.
- Owner actions: apply to **Creatrip** affiliate (beauty/experiences, up to 8% or 40% of deposits) and check
  whether **KKday** is available via Travelpayouts.
- Later, only if the AI planner shows demand: a paid "plan checked by a Korean" option.
- Already done / in place: keyword titles for Seoul 5 days, where to stay, KTX, eSIM, budget, mistakes,
  7 days; festival calendar; affiliate-first model (no own booking/payment, no accounts/community yet).

## Languages (decided 2026-12-03)
- No new languages now. In 1–2 months, check Search Console impressions by country; pick ONE of German or
  French (whichever has more), not both; Japanese only if Japan shows up strongly.
- Translate only ~20 money pages first (From Europe, Seoul/Busan/Jeju, 7-day itinerary, where to stay,
  transport, eSIM, budget), not the whole site. The i18n setup already supports extra languages
  (`EXTRA_LANGS`, `[lang]` routes, `extra-ui.json`).

## Weekly series: "What the subtitles missed" (decided 2026-12-03)
- Shows: Lee Young-ji's "차린 건 쥐뿔도 없지만" (YouTube talk show), BLACKPINK's official YouTube content,
  BTS's official YouTube content (BANGTANTV etc.). Aim for 1–2 posts a week in total, not 3 every week.
- Format: Korean slang, wordplay, honorific/casual switches and cultural context from one episode,
  explained by a Korean. Each term links to its `/learn/<word>/` page (add new words to `words.json`).
- Copyright: embed the OFFICIAL YouTube video only; no screenshots, thumbnails, transcripts or long quotes;
  paraphrase. No celebrity photos.
- Workflow: owner watches and sends 3–5 lines ("this scene, this line"); Claude writes EN + KO, verifies
  episode facts (title, guest, upload date) from the official video page or news.
- Category `music`/`dramas` as fits; a hub page later if the series sticks. Revenue: AdSense + traffic,
  bridge box to travel pages.
- Evergreen "background a Korean can explain" posts alongside the series (owner's idea): first
  **Korean military service explained for K-pop fans (with BTS as the example)**: why idols serve, length,
  boot camp, leave, discharge culture, fan words (입대, 전역, 군백기) linked to word pages; then
  **What "Bangtan" (방탄) means** and a BTS/ARMY fandom glossary. Facts (service dates etc.) verified from
  official announcements/news; no rumours, private life or member photos.
- Opinion post (owner's idea): **"The groups Koreans are watching after BTS"**: a Korean's view, positive
  and warm about each group (CORTIS, ENHYPEN and a few others widely talked about; re-check current
  activity at writing time). No ranking, no "the next BTS is X", no put-downs of other groups. Label as
  opinion; facts (debut year, agency, achievements) verified by search; official YouTube embeds only,
  no member photos.
