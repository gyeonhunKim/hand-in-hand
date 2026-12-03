// Area hubs (/area/<slug>/): every published post that really covers a neighbourhood, grouped on one page
// with a written intro and a hotel box. A hub is only built when at least MIN_POSTS posts cover the area,
// so there are no thin pages.
import areas from '../data/areas.json';
import { getPosts, postSlug } from './posts';
import type { Lang } from '../i18n/ui';

export type Area = (typeof areas)[number];
export const AREAS = areas as Area[];
export const MIN_POSTS = 4;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** How many times a post mentions the area (title counts triple). */
export function mentions(area: Area, lang: Lang, post: any): number {
  const kws = lang === 'ko' ? area.kw_ko : area.kw_en;
  const re = new RegExp(kws.map(esc).join('|'), lang === 'ko' ? 'g' : 'gi');
  const body = (post.body ?? '').match(re)?.length ?? 0;
  const head = `${post.data.title} ${post.data.description ?? ''}`.match(re)?.length ?? 0;
  return body + head * 3;
}

/** Posts covering the area, most relevant first. */
export async function areaPosts(area: Area, lang: Lang) {
  const posts = await getPosts(lang === 'ko' ? 'ko' : 'en', (d) => d.series !== 'europe');
  return posts.map((p) => ({ p, n: mentions(area, lang === 'ko' ? 'ko' : 'en', p) }))
    .filter((x) => x.n >= 3).sort((a, b) => b.n - a.n || +b.p.data.pubDate - +a.p.data.pubDate).map((x) => x.p);
}

/** Areas that have a hub page in this language. */
const liveCache = new Map<string, Promise<{ area: Area; count: number }[]>>();
export function liveAreas(lang: Lang) {
  const k = lang === 'ko' ? 'ko' : 'en';
  if (!liveCache.has(k)) liveCache.set(k, computeLive(k as Lang));
  return liveCache.get(k)!;
}
async function computeLive(lang: Lang) {
  const out: { area: Area; count: number }[] = [];
  for (const area of AREAS) { const n = (await areaPosts(area, lang)).length; if (n >= MIN_POSTS) out.push({ area, count: n }); }
  return out;
}

/** Areas a post covers well enough to link to its hub (max 3). */
export async function postAreas(lang: Lang, post: any) {
  const live = await liveAreas(lang);
  return live.map(({ area }) => ({ area, n: mentions(area, lang === 'ko' ? 'ko' : 'en', post) }))
    .filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.area);
}
export { postSlug };
