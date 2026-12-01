// One Pinterest RSS feed per board, so each feed can auto-publish to its own board:
//   /pinterest/travel.xml  -> board "Korea Travel Tips"
//   /pinterest/learn.xml   -> board "Learn Korean"
//   /pinterest/kculture.xml -> board "K-Pop, K-Drama & K-Beauty"
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, postSlug } from '../../lib/posts';
import { href, SITE_NAME } from '../../i18n/ui';

const BOARDS: Record<string, { title: string; match: (c: string) => boolean }> = {
  travel: { title: 'Korea Travel Tips', match: (c) => c === 'travel' },
  learn: { title: 'Learn Korean', match: (c) => c === 'learn' },
  kculture: { title: 'K-Pop, K-Drama & K-Beauty', match: (c) => !['travel', 'learn'].includes(c) },
};
export const getStaticPaths: GetStaticPaths = () => Object.keys(BOARDS).map((board) => ({ params: { board } }));

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
export const GET: APIRoute = async ({ site, params }) => {
  const b = BOARDS[params.board as string];
  const abs = (u: string) => new URL(u, site).toString();
  const items = (await getPosts('en')).filter((p) => b.match(p.data.category)).slice(0, 50).map((p) => {
    const slug = postSlug(p.id);
    const link = abs(href('en', `posts/${slug}/`)) + `?utm_source=pinterest&utm_medium=social&utm_campaign=${params.board}`;
    const img = abs(`/pins/${slug}.jpg`);
    return `<item><title>${esc(p.data.title)}</title><link>${esc(link)}</link><guid isPermaLink="false">${slug}</guid><pubDate>${p.data.pubDate.toUTCString()}</pubDate><description>${esc(p.data.description)}</description><enclosure url="${img}" type="image/jpeg" length="0"/><media:content url="${img}" medium="image"/></item>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${SITE_NAME}: ${b.title}</title><link>${abs('/')}</link><description>${esc(b.title)} from a Korean, in English.</description><language>en</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
