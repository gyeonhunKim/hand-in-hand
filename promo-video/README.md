# Promo videos with Remotion (lane P)
Vertical shorts (1080x1920) as React components. Text, own music (from tools/make_promo_shorts.py `bgm()`), no celebrity or AI images.
- `npm install` here once, then `node render.mjs [ids]` → `../social/videos/<id>.mp4`
- Data for the generations short comes from `tools/guide/make_fan_pdfs.cjs` (exported to `src/gen.json`).
- To schedule in Metricool, copy the mp4 to `public/promo-videos/`, push, wait for the deploy.
Remotion licence: free for individuals and companies with up to 3 people (check remotion.dev/license if that changes).
