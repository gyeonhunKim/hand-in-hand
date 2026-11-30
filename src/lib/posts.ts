import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';

export const postSlug = (id: string) => id.split('/')[0];
const langOf = (id: string) => id.split('/')[1] as Lang;

/** Published posts in one language, newest first (drafts only in `npm run dev`). */
export async function getPosts(lang: Lang, filter: (d: any) => boolean = () => true) {
  const now = new Date();
  const all = await getCollection('posts', ({ id, data }) =>
    langOf(id) === lang && (import.meta.env.DEV || (!data.draft && data.pubDate <= now)) && filter(data));
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function postHasTranslation(slug: string, lang: Lang) {
  return (await getPosts(lang === 'en' ? 'ko' : 'en')).some((p) => postSlug(p.id) === slug);
}
