import { getCollection } from 'astro:content';
import { EXTRA_LANGS, type Lang } from '../i18n/ui';

export const postSlug = (id: string) => id.split('/')[0];
const langOf = (id: string) => id.split('/')[1] as Lang;

/** Published posts in one language, newest first (drafts only in `npm run dev`). */
export async function getPosts(lang: Lang, filter: (d: any) => boolean = () => true) {
  if (EXTRA_LANGS.includes(lang)) {
    // Same posts as English: translated where available, otherwise the English entry.
    const own = new Map((await ownPosts(lang, filter)).map((p) => [postSlug(p.id), p]));
    return (await ownPosts('en', filter)).map((p) => own.get(postSlug(p.id)) ?? p);
  }
  return ownPosts(lang, filter);
}

/** For lists and hubs: in extra languages (ja) only the translated posts, so a list never mixes in English cards. */
export async function listPosts(lang: Lang, filter: (d: any) => boolean = () => true) {
  return ownPosts(lang, filter);
}

async function ownPosts(lang: Lang, filter: (d: any) => boolean = () => true) {
  // SITE_NOW lets you preview the site as of a future date (e.g. SITE_NOW=2026-12-05).
  const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
  const all = await getCollection('posts', ({ id, data }) =>
    langOf(id) === lang && (import.meta.env.DEV || (!data.draft && data.pubDate <= now)) && filter(data));
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function postHasTranslation(slug: string, lang: Lang) {
  return (await getPosts(lang !== 'ko' ? 'ko' : 'en')).some((p) => postSlug(p.id) === slug);
}

/** Languages in which a post is published. */
export async function postLangs(slug: string): Promise<Lang[]> {
  const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
  const all = await getCollection('posts', ({ id, data }) => postSlug(id) === slug && (import.meta.env.DEV || (!data.draft && data.pubDate <= now)));
  return all.map((p) => langOf(p.id));
}

/** Extra languages (beyond en/ko) that have at least one published post. */
export async function activeExtraLangs(): Promise<Lang[]> {
  const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
  const all = await getCollection('posts', ({ id, data }) => EXTRA_LANGS.includes(langOf(id)) && !data.draft && data.pubDate <= now);
  return [...new Set(all.map((p) => langOf(p.id)))];
}
