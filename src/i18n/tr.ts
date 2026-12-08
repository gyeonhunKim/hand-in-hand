// Component strings for every language. Code keeps English + Korean inline: tx('English', '한국어').
// Other languages look the English text up in src/i18n/dict/<lang>.json and fall back to English.
// To add a language: add it to LANGS in ui.ts and create dict/<lang>.json (run `python3 tools/i18n_missing.py <lang>` for the list).
import ja from './dict/ja.json';
import id from './dict/id.json'; import hu from './dict/hu.json'; import de from './dict/de.json'; import es from './dict/es.json'; import zh from './dict/zh.json';
import type { Lang } from './ui';

const DICTS: Partial<Record<Lang, Record<string, string>>> = { ja, id, hu, de, es, zh };

export function tr(lang: Lang, en: string, ko: string): string {
  if (lang === 'ko') return ko;
  if (lang === 'en') return en;
  return DICTS[lang]?.[en] ?? en;
}
/** const tx = mk(lang); tx('English', '한국어') */
export const mk = (lang: Lang) => (en: string, ko: string) => tr(lang, en, ko);
