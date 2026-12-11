// Artist hubs (/artist/<id>/): one page per group, built only from data we already keep up to date
// (idol-groups.json, kpop-korea-live.json birthdays + events, concerts.json) and our own posts.
import groups from '../data/idol-groups.json';
import live from '../data/kpop-korea-live.json';
import concertData from '../data/concerts.json';
import memberData from '../data/artist-members.json';
import { getPosts, postSlug } from './posts';
import type { Lang } from '../i18n/ui';

// Other spellings used in our data or in post titles.
const ALIASES: Record<string, string[]> = {
  txt: ['TXT', 'TOMORROW X TOGETHER'], 'i-dle': ['i-dle', '(G)I-DLE', 'G)I-DLE'], 'nct-127': ['NCT 127'], 'nct-dream': ['NCT DREAM'], wayv: ['WayV', 'WAYV'], 'nct-wish': ['NCT WISH'], zerobaseone: ['ZEROBASEONE', 'ZB1'], hearts2hearts: ['Hearts2Hearts', 'H2H'],
  'girls-generation': ["Girls' Generation", 'SNSD'], seventeen: ['SEVENTEEN', 'Seventeen'], aespa: ['aespa', 'Aespa'],
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');

export type Artist = { id: string; name: string; ko: string; fandom?: string; debut?: number; photo?: any; kind: 'boy' | 'girl'; names: string[] };
export const ARTISTS: Artist[] = [
  ...(groups as any)['boy-groups'].map((g: any) => ({ ...g, kind: 'boy' })),
  ...(groups as any)['girl-groups'].map((g: any) => ({ ...g, kind: 'girl' })),
].map((g: any) => ({ ...g, names: [g.name, ...(ALIASES[g.id] ?? [])] }));

const matches = (a: Artist, who: string) => a.names.some((n) => norm(n) === norm(who));
const today = () => {
  const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
  return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10); // KST
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function artistData(a: Artist, lang: Lang) {
  const posts = await getPosts(lang);
  const bySlug = new Map(posts.map((p) => [postSlug(p.id), p]));
  const guideSlug = [`who-are-${a.id}`, (a as any).post].find((s) => s && bySlug.has(s));
  const guide = guideSlug ? bySlug.get(guideSlug) : undefined;
  const members = posts.filter((p) => postSlug(p.id).startsWith(`who-is-${a.id}-`));
  const used = new Set([guideSlug, ...members.map((p) => postSlug(p.id))]);
  const re = new RegExp(`(^|[^A-Za-z])(${a.names.map(esc).join('|')})([^A-Za-z]|$)`);
  const related = posts.filter((p) => !used.has(postSlug(p.id)) && (re.test(p.data.title) || (lang === 'ko' && p.data.title.includes(a.ko)))).slice(0, 8);
  const t = today();
  const concerts = (concertData.concerts as any[]).filter((c) => matches(a, c.artist) && (c.end || c.start) >= t).sort((x, y) => x.start.localeCompare(y.start));
  const events = (live.events as any[]).filter((e) => matches(a, e.who) && (e.end || e.start) >= t).sort((x, y) => x.start.localeCompare(y.start));
  const liveB = (live.birthdays as any[]).filter((b) => matches(a, b.group));
  // Full line-up when we keep one (artist-members.json), else the members we track on /kpop-korea-now/.
  const lineup = (memberData as any).groups[a.id] as { name: string; ko: string; born: string }[] | undefined;
  const memberSlugs = members.map((p) => postSlug(p.id));
  const postFor = (name: string, ko: string, given?: string) => {
    // A member's own profile first; a group guide from the live list only as a fallback.
    const key = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const own = memberSlugs.find((s) => s === `who-is-${a.id}-${key}` || s === `who-is-${a.id}-${key.replace(/-/g, '')}` || (s.startsWith(`who-is-${a.id}-`) && s.endsWith(`-${key.split('-').pop()}`)));
    if (own) return own;
    const p = [given, liveB.find((b) => b.ko === ko)?.post].find((x) => x && bySlug.has(x) && x.startsWith('who-is-'));
    return p;
  };
  const birthdays = (lineup
    ? lineup.map((m) => ({ name: m.name, ko: m.ko, d: m.born.slice(5), y: Number(m.born.slice(0, 4)), post: postFor(m.name, m.ko) }))
    : liveB.map((b) => ({ ...b, post: postFor(b.name, b.ko, b.post) })).sort((x, y) => x.d.localeCompare(y.d)));
  return { guide, guideSlug, members, related, concerts, events, birthdays, fullLineup: !!lineup };
}

/** Groups with enough of our own content for a useful page (a guide, a member profile or upcoming dates). */
export async function hubArtists(lang: Lang) {
  const out: Artist[] = [];
  for (const a of ARTISTS) {
    const d = await artistData(a, lang);
    if (d.guide || d.members.length || d.concerts.length) out.push(a);
  }
  return out;
}
