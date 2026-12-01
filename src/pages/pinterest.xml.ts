// Pinterest feed: one item per post with a vertical 2:3 pin image (public/pins/, made by tools/make_pins.py).
// In Pinterest: Settings > Bulk create Pins > Auto-publish from RSS feed > https://kchingu.net/pinterest.xml
import type { APIRoute } from 'astro';
import { getPosts, postSlug } from '../lib/posts';
import { href, SITE_NAME, ui } from '../i18n/ui';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
export const GET: APIRoute = async ({ site }) => {
  const abs = (u: string) => new URL(u, site).toString();
  const items = (await getPosts('en')).slice(0, 60).map((p) => {
    const slug = postSlug(p.id); const link = abs(href('en', `posts/${slug}/`)) + '?utm_source=pinterest&utm_medium=social';
    const img = abs(`/pins/${slug}.jpg`);
    return `<item><title>${esc(p.data.title)}</title><link>${esc(link)}</link><guid isPermaLink="false">${slug}</guid><pubDate>${p.data.pubDate.toUTCString()}</pubDate><description>${esc(p.data.description)}</description><enclosure url="${img}" type="image/jpeg" length="0"/><media:content url="${img}" medium="image"/></item>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${SITE_NAME}</title><link>${abs('/')}</link><description>${esc(ui.en.tagline)}</description><language>en</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
