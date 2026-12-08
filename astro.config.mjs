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
const NOINDEX = ['/admin', '/news/', '/pinit/', '/correct/result/'];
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

// SITE_URL / BASE_PATH are set by the deploy workflow once the GitHub repo exists.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  // Merged or retired pages keep working for old links.
  redirects: {
    '/posts/daiso-korea-guide': '/posts/daiso-korea-best-items/',
    '/ko/posts/daiso-korea-guide': '/ko/posts/daiso-korea-best-items/',
    '/events': '/topics/kpop/',
    '/ko/events': '/ko/topics/kpop/',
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
