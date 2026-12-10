import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';

// Posts under /ja/, /id/, /de/, /hu/, /es/ without their own translation show the English text with a canonical
// to the English page: keep them out of the sitemap (only canonical URLs belong there).
const EXTRA = ['ja', 'id', 'de', 'hu', 'es', 'zh'];
const untranslated = new Set();
for (const slug of fs.readdirSync('src/content/posts')) for (const l of EXTRA)
  if (!fs.existsSync(`src/content/posts/${slug}/${l}.md`)) untranslated.add(`/${l}/posts/${slug}/`);
// noindex pages (redirect helpers, personal results) don't belong there either.
const NOINDEX = ['/admin', '/news/', '/pinit/', '/correct/result/', '/me/'];
// Hub pages still in English in some languages (keep in sync with EN_ONLY in src/i18n/ui.ts): canonical to English.
const EN_ONLY = { 'kpop-korea-now/': ['ja', 'zh', 'es', 'id', 'de', 'hu'], 'from-europe/': ['es', 'id', 'de', 'hu'], 'correct/': ['zh', 'es', 'id', 'de', 'hu'] };
for (const [p, ls] of Object.entries(EN_ONLY)) for (const l of ls) untranslated.add(`/${l}/${p}`);
const inSitemap = (page) => {
  const path = new URL(page).pathname.replace(/^\/+/, '/');
  return !NOINDEX.some((x) => path.includes(x)) && !untranslated.has(path);
};

// <lastmod> for post pages: the later of updatedDate and pubDate in that language's frontmatter,
// so search engines see which pages are new or changed (CI checks out shallow, so git dates can't be used).
const lastmod = new Map();
for (const slug of fs.readdirSync('src/content/posts')) {
  for (const f of fs.readdirSync(`src/content/posts/${slug}`)) {
    const m = f.match(/^([a-z]{2})\.md$/); if (!m) continue;
    const fm = fs.readFileSync(`src/content/posts/${slug}/${f}`, 'utf8').split('\n---')[0];
    const dates = ['pubDate', 'updatedDate'].map((k) => fm.match(new RegExp(`^${k}:\\s*['"]?([^'"\\s]+)`, 'm'))?.[1])
      .filter(Boolean).map((d) => new Date(d)).filter((d) => !isNaN(d) && d <= new Date());
    if (dates.length) lastmod.set(`${m[1] === 'en' ? '' : '/' + m[1]}/posts/${slug}/`, new Date(Math.max(...dates)).toISOString());
  }
}

// Merged posts: old slug -> new slug, for every language prefix. Absolute destinations: Astro drops the leading
// slash of a destination that matches the dynamic /[lang]/posts/ route (url=ja/posts/… would resolve wrongly).
const SITE = process.env.SITE_URL ?? 'https://example.com';
const MOVED = {};
for (const [from, to] of Object.entries(JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8')).posts))
  for (const pre of ['', '/ko', ...EXTRA]) MOVED[`${pre}/posts/${from}`] = new URL(`${pre}/posts/${to}/`, SITE).href;

// SITE_URL / BASE_PATH are set by the deploy workflow once the GitHub repo exists.
export default defineConfig({
  site: SITE,
  // Merged or retired pages keep working for old links. Posts: src/data/redirects.json (every language prefix);
  // the server answers those with a real 301 first (tools/make_caddy_redirects.mjs), these pages are the fallback.
  redirects: {
    ...MOVED,
    '/events': '/topics/kpop/',
    '/ko/events': '/ko/topics/kpop/',
    // The fan vote (/vote/) became the K-pop bias world cup (12-09). Server 301s: tools/make_caddy_redirects.mjs.
    '/vote': '/kpop-bias-game/',
    '/ko/vote': '/ko/kpop-bias-game/',
    ...Object.fromEntries(EXTRA.map((l) => [`/${l}/vote`, '/kpop-bias-game/'])),
  },
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ko'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ filter: inSitemap,
    serialize: (item) => { const lm = lastmod.get(new URL(item.url).pathname); return lm ? { ...item, lastmod: lm } : item; }, i18n: { defaultLocale: 'en', locales: { en: 'en', ko: 'ko', ja: 'ja', id: 'id', de: 'de', hu: 'hu', es: 'es', zh: 'zh-Hant' } } })],
});
