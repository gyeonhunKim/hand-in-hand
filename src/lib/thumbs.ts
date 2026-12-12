// Card pictures for posts without their own photo (src/data/thumb-photos.json, A owns it).
// Hand-picked photo or illustration per slug first, else one from the category's `_pool` picked by slug,
// so no post card is ever text-only. Same pick as pool_pick() in tools/make_covers.py.
import map from '../data/thumb-photos.json';
import fs from 'node:fs';
import path from 'node:path';

const M = map as unknown as Record<string, string> & { _pool: Record<string, string[]> };
const has = (key: string) => fs.existsSync(path.join(process.cwd(), 'public', 'photos', `${key}.webp`));

export function poolPick(slug: string, cat: string, avoid = ''): string | null {
  const pool = (M._pool[cat] ?? M._pool.travel).filter((k) => k !== avoid);
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 4294967296;
  return pool.length && slug ? pool[h % pool.length] : null;
}

/** /photos/<key>.webp for a post card: the hand-picked one, else a pool illustration (never the post's own image). */
export function thumbPhoto(slug: string, cat: string, image?: string): string | null {
  const own = /^\/photos\/([a-z0-9-]+)\.webp$/.exec(image ?? '')?.[1] ?? '';
  const picked = typeof M[slug] === 'string' && M[slug] !== own && has(M[slug]) ? M[slug] : null;
  const key = picked ?? poolPick(slug, cat, own);
  return key ? `/photos/${key}.webp` : null;
}

/** True when the slug has a hand-picked photo in thumb-photos.json. */
export const hasPickedThumb = (slug: string) => typeof M[slug] === 'string' && !slug.startsWith('_') && has(M[slug]);
