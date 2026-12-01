import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Affiliate links written in markdown (Coupang, Klook…) get rel="sponsored nofollow" and open in a new tab.
const AFFILIATE = /^https:\/\/(link\.coupang\.com|www\.coupang\.com|www\.klook\.com)\//;
function rehypeSponsored() {
  const walk = (node) => {
    if (node.tagName === 'a' && AFFILIATE.test(node.properties?.href ?? '')) {
      node.properties.rel = ['sponsored', 'nofollow', 'noopener']; node.properties.target = '_blank';
    }
    (node.children ?? []).forEach(walk);
  };
  return (tree) => walk(tree);
}

// SITE_URL / BASE_PATH are set by the deploy workflow once the GitHub repo exists.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  markdown: { rehypePlugins: [rehypeSponsored] },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ko'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ filter: (page) => !page.includes('/admin'), i18n: { defaultLocale: 'en', locales: { en: 'en', ko: 'ko' } } })],
});
