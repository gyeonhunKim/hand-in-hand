// Helpers for the K-News pages: today's headlines, the daily archive and Korean news vocabulary.
import live from '../data/news.json';
import glossary from '../data/news-glossary.json';
import type { Lang } from '../i18n/ui';

export type NewsItem = { title: string; link: string; source: string; date: string };
export type NewsWord = { ko: string; rom: string; en: string };
export type NewsDay = { date: string; en: NewsItem[]; ko: NewsItem[] };

const archive = import.meta.glob<{ default: NewsDay }>('../data/news-archive/*.json', { eager: true });

/** Archived days, newest first. */
export function newsDays(): NewsDay[] {
  return Object.values(archive).map((m) => m.default).sort((a, b) => b.date.localeCompare(a.date));
}

export function liveNews(lang: Lang | 'ko' | 'en'): NewsItem[] {
  const n = live as any;
  return (n[lang] ?? []) as NewsItem[];
}

/** News words that appear in a Korean headline (longest first, no overlaps). */
export function wordsIn(title: string, max = 4): NewsWord[] {
  const found: NewsWord[] = [];
  let rest = title;
  for (const w of glossary as NewsWord[]) {
    if (found.length >= max) break;
    if (rest.includes(w.ko)) { found.push(w); rest = rest.split(w.ko).join(' '); }
  }
  return found;
}
