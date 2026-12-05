import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';

// Posts under /ja/, /id/, /de/, /hu/, /es/ without their own translation show the English text with a canonical
// to the English page: keep them out of the sitemap (only canonical URLs belong there).
const EXTRA = ['ja', 'id', 'de', 'hu', 'es'];
const untranslated = new Set();
for (const slug of fs.readdirSync('src/content/posts')) for (const l of EXTRA)
  if (!fs.existsSync(`src/content/posts/${slug}/${l}.md`)) untranslated.add(`/${l}/posts/${slug}/`);
// noindex pages (redirect helpers, personal results) don't belong there either.
const NOINDEX = ['/admin', '/news/', '/pinit/', '/correct/result/'];
const inSitemap = (page) => {
  const path = new URL(page).pathname.replace(/^\/+/, '/');
  return !NOINDEX.some((x) => path.includes(x)) && !untranslated.has(path);
};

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
  integrations: [sitemap({ filter: inSitemap, i18n: { defaultLocale: 'en', locales: { en: 'en', ko: 'ko', ja: 'ja', id: 'id', de: 'de', hu: 'hu', es: 'es' } } })],
});
