// Which game mission and 1-question quiz a post gets (build time). Data: src/data/trainee-bridge.json.
import B from '../../data/trainee-bridge.json';
type Txt = { en: string; ko: string };
type QSide = { q: string; o: string[]; why: string };
export type Quiz = { en: QSide; ko: QSide; answer: number };
export type Place = { id: string; match?: string; icon: string; en: string; ko: string; mission: Txt & { task: 'dance' | 'vocal' | 'practice' }; quiz?: Quiz };
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const placeOf = (slug: string) => (B.places as Place[]).find((p) => new RegExp(`(^|-)(${p.match})`).test(slug));

/** Mission card for travel and K-pop posts (game exists in en + ko only). */
export function missionFor(slug: string, category: string): Place | null {
  if (category === 'travel') return placeOf(slug) ?? (B.travel as Place);
  if (category === 'idols' || category === 'music') return B.kpop as Place;
  return null;
}
/** One question: the place's own, else one from the category pool (stable per post); options shuffled per post. */
export function quizFor(slug: string, category: string): Quiz | null {
  const pool = category === 'travel' ? B.pools.travel : category === 'idols' || category === 'music' ? B.pools.kpop : category === 'learn' ? B.pools.learn : null;
  if (!pool) return null;
  const q = (category === 'travel' ? placeOf(slug)?.quiz : undefined) ?? (pool as Quiz[])[hash(slug) % pool.length];
  const n = q.en.o.length, order = [...Array(n).keys()];
  let h = hash(`${slug}:q`);
  for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const sh = (s: QSide) => ({ ...s, o: order.map((k) => s.o[k]) });
  return { en: sh(q.en), ko: sh(q.ko), answer: order.indexOf(q.answer) };
}
export const COINS = B.coins;
