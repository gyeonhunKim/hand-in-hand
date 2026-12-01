// Static search index (one per language), loaded by the header search box on demand.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getPosts, postSlug } from '../../lib/posts';
import { getTitles, slugOf } from '../../lib/titles';
import { href, ui, type Lang } from '../../i18n/ui';

export function getStaticPaths() { return [{ params: { lang: 'en' } }, { params: { lang: 'ko' } }]; }

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang; const t = ui[lang];
  const items: { t: string; d: string; u: string; k: string; x?: string }[] = [];
  for (const p of await getPosts(lang))
    items.push({ t: p.data.title, d: p.data.description, u: href(lang, `posts/${postSlug(p.id)}/`), k: p.data.series === 'top5' ? t.topics.top5 : t.topics[p.data.category as 'learn'] });
  for (const r of await getTitles(lang))
    items.push({ t: r.data.title, d: r.data.verdict, u: href(lang, `title/${slugOf(r.id)}/`), k: t.reviews, x: `${r.data.originalTitle} ${r.data.genres.join(' ')}` });
  for (const w of await getCollection('words'))
    items.push({ t: `${w.data.korean} (${w.data.romanization})`, d: w.data.meaning[lang], u: href(lang, `learn/${w.id}/`), k: t.topics.learn });
  return new Response(JSON.stringify(items), { headers: { 'content-type': 'application/json' } });
};
