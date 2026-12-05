import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') && !page.includes('/news/'), i18n: { defaultLocale: 'en', locales: { en: 'en', ko: 'ko', ja: 'ja', id: 'id', de: 'de', hu: 'hu', es: 'es' } } })],
});
