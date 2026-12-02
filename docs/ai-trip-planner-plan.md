# AI trip planner — first version (agreed 2026-12-02, start after Sat 2026-12-05)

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
