# Focus pages (Search Console), 2026-12-07

Owner asked for a list of pages to focus on. Source: the Search Console numbers the owner has shared so far (in docs/worklog.md). No full GSC export is in the repo yet, so this is **v1**. With a 28-day export (Performance → Pages + Queries → Export CSV, put it in `docs/gsc/`) the list can be re-ranked by real impressions and positions.

Site as a whole (owner, 12-07): ~7.45k impressions/day, CTR 0.5%, average position 12.3, so most pages sit on **page 2**. Pushing page-2 pages to the top 10 is the fastest win.

## Tier 1: Google already shows them, almost nobody clicks (fix first)
Pages with impressions but 0 clicks, or position 9–14. To do: title and description that match the query, a "quick answer" at the top, FAQ, internal links from strong pages, bump `updatedDate`.

| Page | GSC signal (owner) | What to do |
|---|---|---|
| who-is-ive-wonyoung | head term "wonyoung": impressions, 0 clicks | Title with Korean name 장원영 + "age, birthday, height (official)"; link from jang-ka-seol posts (done), IVE group post |
| who-is-stray-kids-hyunjin | "hwang hyunjin": impressions, 0 clicks | Timeline + FAQ done 12-07; next: long-tail title ("Hyunjin birthday, songs, solo") |
| who-is-seventeen-seungkwan | "seungkwan": impressions, 0 clicks | Same as Hyunjin |
| who-are-babymonster | "babymonster": impressions, 0 clicks | Members + birthdays table at the top; section on their first Latin America + Europe tour (Yonhap, 3 Dec) |
| kpop-fandom-names-list + who-are-le-sserafim / txt / ive / itzy | "X fandom name", position 9–14 | Done 12-06 (links + FAQ). Next: put "fandom name: FEARNOT" in the first line of each group post |
| /learn/oppa/, /learn/aegyosal/, /ko/learn/eungeung/ (ㅇㅇ) | 75–132 impressions, 0 clicks | B owns words.json; seo titles done; check again in the export |
| who-is-exo-do (ja), top5-korean-aegyo-phrases (ja), korean-finger-heart-and-gestures (ja), goblin-filming-locations | Japanese queries (ドギョンス ハングル, 日本語 愛嬌 フレーズ, 指ハート, goblin sea) | ja titles done 12-06; next: add these to the ja translation batch first |
| seoul-5-day-itinerary, hometown-cha-cha-cha-filming-locations | Title fixes 12-07 (P) | Check CTR change in 2 weeks |

## Tier 2: what makes KChingu different (the core, keep deepening)
Few other sites can match these, so they are worth the most work. Each gets: verified addresses, map, "how to get there", stay box, link to the trip planner.

- Filming hub: kdrama-filming-locations-korea, seoul-kdrama-filming-locations, goblin / crash-landing-on-you / itaewon-class / lovely-runner / hometown-cha-cha-cha filming locations
- Idol places: bts-mv-filming-locations-korea, blackpink-places-in-korea-blink-guide, kpop-demon-hunters-seoul-places, seoul-kpop-places-guide, idol hometown trips (ateez-san-hometown-namhae-trip, tws-shinyu-hometown-yesan-trip)
- Fan trips: kdrama-fan-trip-seoul-3-days, kpop-fan-trip-seoul-3-days, kpop-concerts-seoul-2027-schedule
- Tools (good for links): /trip-planner/, /korean-name/, /korea-trip-cost-calculator/, /show-korean/
- Who-is profiles of the top groups (BTS 7 members, BLACKPINK, Stray Kids, SEVENTEEN, aespa, IVE): top traffic group = K-pop fans

## Tier 3: thin or overlapping (merge or strengthen, don't add more)
Under ~300 words in EN; risk of looking like mass-produced pages. Don't publish more like these until Tier 1 is done.

- Scheduled short word charts (korean-colors, korean-days-of-the-week, korean-family-words, korean-weather-words, korean-slang-chart-2026, top5-korean-food-words): expand to ~800+ words before their pubDate, or merge into one "basic Korean words for travellers" pillar
- 26 `top5-*` posts: keep the ones with impressions in the export, merge the rest into their pillar posts (e.g. top5-korean-dating-slang → korean-dating-slang-2026, top5-kpop-fan-words → fan words pillar), with redirects
- korea-debate-* (3) and culture-clash-* (3): fine for social, weak for search; keep short, don't make more

## Next
1. Owner: export GSC (28 days, Pages + Queries; also by country/language) → `docs/gsc/`.
2. Then re-rank Tier 1 by impressions × (position 5–20), and pick the 20 pages for the next 2 weeks.
3. Content changes are A's lane (posts); P handles promo for Tier 2 pages (evergreen links in social posts).
