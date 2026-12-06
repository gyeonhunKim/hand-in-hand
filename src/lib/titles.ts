import { getCollection, getEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

/** Entry ids look like "squid-game/en". */
export const slugOf = (id: string) => id.split('/')[0];
export const langOf = (id: string) => id.split('/')[1] as Lang;

/** Build time; SITE_NOW lets a preview build pretend to be in the future. */
const now = () => (process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date());

/** Published reviews in one language (drafts show only in `npm run dev`). */
export async function getTitles(lang: Lang) {
  const all = await getCollection('titles', ({ id, data }) =>
    langOf(id) === lang && (import.meta.env.DEV || (!data.draft && data.pubDate <= now())));
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Only titles with a checked availability file have one; look up quietly (getEntry warns on misses). */
export async function getAvailability(slug: string) {
  return (await getCollection('availability')).find((e) => e.id === slug)?.data;
}

/** True when the same title exists (and is published) in the other language. */
export async function hasTranslation(slug: string, lang: Lang) {
  const other = await getTitles(lang !== 'ko' ? 'ko' : 'en');
  return other.some((t) => slugOf(t.id) === slug);
}

export const stars = (rating: number) =>
  '★'.repeat(Math.floor(rating)) + (rating % 1 >= 0.5 ? '½' : '') + '☆'.repeat(5 - Math.ceil(rating));
