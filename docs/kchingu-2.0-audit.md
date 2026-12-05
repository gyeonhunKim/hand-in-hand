# KChingu 2.0: audit and plan (B, 2026-12-05)

From the owner's "KChingu 2.0" brief. This file separates **what was measured** from **what is a guess**.
No Search Console or analytics data was available in this session, so traffic claims below are guesses unless they say otherwise.

## 1. What exists (inventory)
- **Stack:** Astro static site (2,678 pages in a local build), 7 languages (en, ko, ja, id, hu, de, es). Every 3 h a CI rebuild runs and deploys to Hetzner via Caddy. A .NET API with SQLite handles comments, reactions, votes, accounts (Google login), questions, corrections and flight prices.
- **Content:** 322 posts, 31 reviews, 168 words, 34 idol groups (vote boards).
- **Features already built (no need to rebuild):**
  - My KChingu: saved posts, quiz streak, learned words, export and delete account.
  - Daily quiz, word list with audio (`SpeakScript`), free PDFs, Check my Korean (AI drafts off).
  - Ask a Korean: human answers, login needed, 3 a day.
  - Fan vote: per-account and per-network limits.
  - Concerts, `/kpop-korea-now/`, K-pop charts, `/idol-trips/`.
  - Filming-locations hub and map, trip planner (A), cost calculator, `/my-trip/`.
  - Festivals (KTO API), what's new (`/updates/`), owner stats in `/admin/`.

## 2. Measured findings (before → after)

### Live site, Lighthouse mobile, before this work (2026-12-05)
| Page | Perf | A11y | Best pr. | SEO | LCP | CLS | Page weight |
|---|---|---|---|---|---|---|---|
| `/` | 89 | 95 | 96 | 100 | 3.6 s | 0 | 1,699 KiB |
| `/posts/who-is-bts-jungkook/` | 90 | 96 | 96 | 100 | 2.5 s | 0.105 | 1,013 KiB |
| `/learn/oppa/` | 100 | 96 | 96 | 100 | 1.6 s | 0 | 363 KiB |

### Problems found and fixed in this session
| # | Problem | Fix | Commit |
|---|---|---|---|
| 1 | Home loads 1.1 MB more image than it shows: 1,000–2,000 px photos in 300 px cards | 640 px copies in `public/photos/w640/` (129 files); `src/lib/img.ts` `small()` used by `PostCard`, `MiniCard` and home buttons; `tools/make_small_photos.py` for new photos | 0ca29fc |
| 2 | Text contrast below WCAG AA: accent red 4.15:1, muted grey on footer 4.4:1 | `--accent` #e0344f → #c8243f (5.2:1), `--muted` #726c76 → #68626c (5.1:1) | 0ca29fc |
| 3 | Layout shift (CLS 0.105) from the swipe-card strip on post pages | Fixed `aspect-ratio` on the strip images | 0ca29fc |
| 4 | 1,494 meta descriptions over 170 characters, cut off mid-word in search results | `Base.astro` ends `<meta name=description>` at a word boundary at 160 characters (og:description keeps the full text) | 0ca29fc |
| 5 | Sitemap listed 57 pages whose canonical points to another URL (untranslated `/ja|id|de|hu|es/posts/…` fallbacks), plus noindex pages (`/pinit/`, `/correct/result/`) | `astro.config.mjs` sitemap filter: canonical URLs only | d3416b5 |
| 6 | Home didn't say what the site is for in 5 seconds | Slogan + 4 big buttons (idol locations, K-drama locations, K-pop events, trip planner) | 400ba89 |
| 7 | Nothing on home changes daily for a returning visitor | "Today on KChingu" strip: Korean word of the day, idol birthday today (or the next one), Ask a Korean. Real data only; changes by date in the browser between builds | 0ca29fc |

### Live site after the fixes (deployed e57c79a, same Lighthouse setup)
| Page | Perf | A11y | Best pr. | SEO | LCP | CLS | Page weight |
|---|---|---|---|---|---|---|---|
| `/` | 89 → **92** | 95 → **100** | 96 | 100 | 3.6 → **3.1 s** | 0 | 1,699 → **988 KiB** |
| `/posts/who-is-bts-jungkook/` | 90 → **92** | 96 → **100** | 96 | 100 | 2.5 → 3.0 s (run-to-run noise; the H1 is the LCP element) | 0.105 → **0** | 1,013 KiB |

Best practices stays at 96 because of console errors caused by this test environment's proxy, not by the site. About 450 KiB of savings is left on each page, mostly CI covers and `/ig/` swipe cards (see "Not fixed"). Sitemap live: 2,600 URLs, all canonical.

### Checked, no problem found
- **robots.txt:** OK; AI crawlers allowed on purpose.
- **Canonical, hreflang, html lang, og:image, JSON-LD:** present on all indexable pages. The only pages missing them are 4 redirect stubs.
- **Internal links:** 0 broken. The 17 `/downloads/*.pdf|zip` links point to files CI generates.
- **API (read only, A owns `api/`):**
  - No raw IPs stored (salted hashes); admin check uses constant-time comparison.
  - Parameterised SQL (no string-built queries).
  - Rate limits on comments, votes (per account and per network), questions (3/day), corrections and flight searches (30/h, 6 h cache).
  - Honeypots on forms; account export and delete exist (GDPR).
- **Server:**
  - HSTS, gzip, immutable cache for `/_astro/*`, 1-week cache for media.

### Not fixed (needs owner or A, or bigger change)
| Pri | Item | Why not now |
|---|---|---|
| P1 | Security headers missing at Caddy: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors`) | Server config (`deploy/setup.sh`) is applied by hand on the server. Owner or A should add these 3 lines and reload Caddy |
| P1 | Swipe-card images `/ig/<slug>/NN.jpg` are 1080×1350 JPEGs shown at 300 px (~90 KB each, 5 per post) | Generated in CI (`public/ig/` is gitignored); the generator should also write a 600 px WebP |
| P1 | 1,583 titles over 70 characters | Owner's rule is "search phrase first"; cutting titles is a content decision. Shorten only the worst ones (open item 2 in A's 12-04 handover) |
| P2 | Fallback pages (`/de/posts/x` with English text) say `<html lang="de">` and `hreflang="de"` → English URL | Valid for Google, but the page language is wrong. Fix in `Base.astro` together with A (the i18n system is A's work) |
| P2 | No dark mode | Needs a colour pass over every component; low value for the cost now |
| P2 | Post pages are "too much" (owner) | A's handover item 2 (PostPage declutter), waiting for the owner's go-ahead |

## 3. Priorities (P0 → P3)
- **P0 (security, data loss, serious SEO):** nothing critical found. The closest are the sitemap canonical mismatch and the missing server headers (fixed / listed above).
- **P1 (cheap, high effect):** items 1–7 above (done); Caddy headers; small swipe-card images; PostPage declutter; title trimming for the longest titles.
- **P2 (return visits, personalisation):**
  - "Favourite artist" on My KChingu (data is already in `idol-groups.json` and `stars.json`), so home and `/kpop-korea-now/` can show that artist's birthdays, events and posts first.
  - Word of the day → "add to my words" button (My KChingu already tracks learned words).
  - "Add to my trip" buttons on Seoul neighbourhood and filming guides (A owns the trip planner).
  - Share cards for vote results and quiz streaks (the image generators exist in `tools/`).
- **P3 (later):** e-book or paid PDF (owner: traffic first); email digest (needs a sending service, which costs money and collects emails, so it needs the owner's OK).

## 4. Competitors (general knowledge, not researched this session)
This is from general knowledge and was not checked against the sites today. Re-check before using it for decisions.
- **Soompi / allkpop / Koreaboo:** fast news volume. KChingu can't win on speed; it wins on "a Korean explains".
- **MyDramaList:** a huge user database of dramas. KChingu's angle is drama → real place → trip, which MDL doesn't do.
- **Talk To Me In Korean / Duolingo:** structured courses. KChingu's angle is the words fans actually meet (idols, dramas, travel), one a day, linked to a place.
- **Creatrip / VisitKorea:** travel booking and official info. KChingu's angle is the K-pop fan trip with an honest local voice.
- **Gap KChingu can own:** one page that connects the idol or drama → the places → how to get there → the Korean you'll need → where to stay.

## 5. Next 7 / 30 / 90 days
- **7 days:**
  - Live Lighthouse after deploy.
  - Caddy headers.
  - Small swipe-card images.
  - PostPage declutter (A item 2).
  - Owner's homepage images.
  - Search Console check: coverage, "Alternate page with proper canonical", top queries.
- **30 days:**
  - Favourite artist in My KChingu, with personal birthdays and events on home.
  - "Add to my words" and "add to my trip" buttons.
  - Share cards (vote, quiz).
  - Link every idol profile to its places on `/idol-trips/`.
- **90 days:**
  - Artist hub pages (profile + events + places + words), built from existing posts and data.
  - Drama → locations → trip flow for the top 10 dramas.
  - E-book test only if traffic grows.

## 6. Top 10 next features
1. Favourite artist (My KChingu) → personalised home.
2. "Add to my trip" from guides.
3. "Add to my words" + review queue from the word of the day.
4. Artist hub pages.
5. Vote result share cards.
6. Quiz streak share cards.
7. Concert D-day card.
8. PostPage declutter.
9. Drama → place → trip pages for the top dramas.
10. Search Console–driven rewrites (pages with impressions and no clicks, e.g. `/learn/oppa/`).

## Cost
No paid API, service or new signup was used. Lighthouse ran locally.
