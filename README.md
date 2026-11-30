# KChingu (kchingu.net)

K-dramas, films and K-culture from a Korean living in Europe:
where to watch legally (by country), reviews, what the subtitles miss, Korea vs. the world,
and K-pop parties & K-culture events in Europe. English and Korean.

## Add content
- Review: `src/content/titles/<slug>/en.md` and `ko.md` (copy the Squid Game template; remove `draft: true` to publish)
- Where to watch: `src/content/availability/<slug>.json`
- Event: `src/content/events/<id>.json` (always with the official link)

## Run locally
```bash
npm install
npm run dev
```

Every push to `main` deploys to the server; the site also rebuilds daily.
The previous Hand in Hand dating app is kept on the `hand-in-hand-final` branch.
