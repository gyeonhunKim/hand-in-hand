import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL / BASE_PATH are set by the deploy workflow once the GitHub repo exists.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ko'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ filter: (page) => !page.includes('/admin'), i18n: { defaultLocale: 'en', locales: { en: 'en', ko: 'ko', es: 'es', pt: 'pt-BR', id: 'id', vi: 'vi', th: 'th', hu: 'hu', ru: 'ru' } } })],
});
