// "My groups' news": headlines from the K-News feed (src/data/news.json + news-archive/), sorted into groups by name.
// We only keep headline, source, time and link (same as /news/): no summaries, so nothing is invented, and no API cost.
// Used by home (/data/fav-<lang>.json), artist hubs and the weekly email (/data/group-news.json).
import groupsData from '../data/idol-groups.json';
import channels from '../data/group-channels.json';
import videos from '../data/group-videos.json';
import { liveNews, newsDays, type NewsItem } from './news';

/** k: n = news headline, v = new video on an official YouTube channel. Followers see everything (owner, 12-10: no detail levels). */
export type GroupNews = { t: string; u: string; s: string; d: string; l: 'en' | 'ko'; k: 'n' | 'v' };

// Extra spellings. Korean names that are everyday words (있지 = "you know", 아이들 = "children") are left out on purpose.
const EXTRA: Record<string, string[]> = {
  txt: ['TXT', '투바투'], 'stray-kids': ['SKZ', '스키즈'], 'girls-generation': ['SNSD'], 'nct-127': ['NCT127'],
  'i-dle': ['(G)I-DLE', 'I-DLE', '(여자)아이들', '아이들(i-dle)'], bigbang: ['Big Bang'], 'le-sserafim': ['LE SSERAFIM'],
};
const SKIP_KO = new Set(['있지', '아이들']);
// English names that are also normal words: match them only in capitals (TWICE, not "twice").
const CASE_SENSITIVE = new Set(['TWICE', 'IVE', 'TREASURE', 'TWS', 'EXO', 'ITZY']);
// Extra filter for a fan feed on top of fetch_news.py's BLOCK: no rumours, dating, health or exits (CLAUDE.md people rules).
const RUMOUR = /\breported(ly)?\b|rumou?r|dating|relationship|romance rumor|hospital|injur|health|hiatus|leav(e|es|ing) (the )?group|depart|contract dispute|controvers|열애|결별|열애설|불화|탈퇴|건강|입원|부상|활동 중단|휴식|계약 분쟁|전속계약|루머|의혹|해명/i;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tidy = (s: string) => s.replace(/[’‘`]/g, "'");

type Matcher = (title: string) => boolean;
function matcher(g: any): Matcher {
  const terms = [g.name, ...(SKIP_KO.has(g.ko) ? [] : [g.ko]), ...(EXTRA[g.id] ?? [])].filter(Boolean).map(tidy);
  const tests = terms.map((t) => {
    if (/[가-힣]/.test(t)) { const re = new RegExp(`(^|[^가-힣])${esc(t)}`); return (s: string) => re.test(s); } // particles may follow (뉴진스가)
    const re = new RegExp(`(^|[^A-Za-z0-9])${esc(t)}(?![A-Za-z0-9])`, CASE_SENSITIVE.has(t) ? '' : 'i');
    return (s: string) => re.test(s);
  });
  return (title) => { const s = tidy(title); return tests.some((f) => f(s)); };
}

const GROUPS: any[] = [...(groupsData as any)['boy-groups'], ...(groupsData as any)['girl-groups']];
const MATCH = new Map(GROUPS.map((g) => [g.id, matcher(g)]));

const cache = new Map<number, Map<string, GroupNews[]>>();
/** Every group's headlines from the last `days` days, newest first (both languages; filter by `l`). */
export function allGroupNews(days = 14): Map<string, GroupNews[]> {
  if (cache.has(days)) return cache.get(days)!;
  const pool: GroupNews[] = []; const seen = new Set<string>();
  const add = (i: NewsItem, l: 'en' | 'ko') => {
    const key = i.link || i.title;
    if (!i.title || seen.has(key) || seen.has(i.title)) return;
    seen.add(key); seen.add(i.title);
    pool.push({ t: i.title, u: i.link, s: i.source, d: i.date, l, k: 'n' });
  };
  for (const l of ['en', 'ko'] as const) liveNews(l).forEach((i) => add(i, l));
  for (const day of newsDays()) for (const l of ['en', 'ko'] as const) (day[l] ?? []).forEach((i) => add(i, l));
  const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
  const since = now.getTime() - days * 864e5;
  const fresh = pool.filter((i) => { const t = Date.parse(i.d); return t >= since && t <= now.getTime() + 864e5 && !RUMOUR.test(i.t); })
    .sort((a, b) => b.d.localeCompare(a.d));
  const vids = ((videos as any).items as any[]).filter((v) => Date.parse(v.d) >= since && !RUMOUR.test(v.t));
  const out = new Map(GROUPS.map((g) => [g.id, [
    ...fresh.filter((i) => MATCH.get(g.id)!(i.t)),
    ...vids.filter((v) => v.g === g.id).map((v): GroupNews => ({ t: v.t, u: v.u, s: v.s || 'YouTube', d: v.d, l: 'en', k: 'v' })),
  ].sort((a, b) => b.d.localeCompare(a.d))]));
  cache.set(days, out);
  return out;
}

/** One group's feed in a reader's language (Korean readers get Korean + English, everyone else English; videos for all). */
export function groupNews(id: string, lang: string, max = 30): GroupNews[] {
  const list = allGroupNews().get(id) ?? [];
  return (lang === 'ko' ? list : list.filter((i) => i.l === 'en' || i.k === 'v')).slice(0, max);
}

/** Official SNS / YouTube links for a group (YouTube only for channels the video fetcher verified). */
export function groupLinks(id: string): { x?: string; instagram?: string; weverse?: string; youtube?: string } {
  const c = (channels as any).groups[id] ?? {};
  const ok = ((videos as any).channels as any[]).find((v) => v.g === id);
  return { ...(c.links ?? {}), ...(ok ? { youtube: `https://www.youtube.com/channel/${ok.id}` } : {}) };
}
