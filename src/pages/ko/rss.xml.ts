// RSS feed of the latest posts and reviews (for feed readers, aggregators and auto-posting tools).
import type { APIRoute } from 'astro';
import { getPosts, postSlug } from '../../lib/posts';
import { getTitles, slugOf } from '../../lib/titles';
import { href, SITE_NAME, ui } from '../../i18n/ui';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
export const GET: APIRoute = async ({ site }) => {
  const lang = 'ko' as const;
  const items = [
    ...(await getPosts(lang)).map((p) => ({ t: p.data.title, d: p.data.description, u: href(lang, `posts/${postSlug(p.id)}/`), date: p.data.pubDate })),
    ...(await getTitles(lang)).map((r) => ({ t: r.data.title, d: r.data.verdict, u: href(lang, `title/${slugOf(r.id)}/`), date: r.data.pubDate })),
  ].sort((a, b) => b.date.valueOf() - a.date.valueOf()).slice(0, 50);
  const abs = (u: string) => new URL(u, site).toString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE_NAME}</title><link>${abs(href(lang))}</link><description>${esc(ui[lang].tagline)}</description><language>${lang}</language>${items.map((i) => `<item><title>${esc(i.t)}</title><link>${abs(i.u)}</link><guid>${abs(i.u)}</guid><pubDate>${i.date.toUTCString()}</pubDate><description>${esc(i.d)}</description></item>`).join('')}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
