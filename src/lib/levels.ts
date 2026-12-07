// Korean-lesson levels: badge on post cards and the filter on /learn/.
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type Level = (typeof LEVELS)[number];
const L: Record<string, Record<Level | 'culture' | 'all', string>> = {
  en: { all: 'All', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', culture: 'Culture' },
  ko: { all: '전체', beginner: '초급', intermediate: '중급', advanced: '고급', culture: '문화' },
  ja: { all: 'すべて', beginner: '初級', intermediate: '中級', advanced: '上級', culture: '文化' },
  id: { all: 'Semua', beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Mahir', culture: 'Budaya' },
  hu: { all: 'Összes', beginner: 'Kezdő', intermediate: 'Középhaladó', advanced: 'Haladó', culture: 'Kultúra' },
  de: { all: 'Alle', beginner: 'Anfänger', intermediate: 'Mittelstufe', advanced: 'Fortgeschritten', culture: 'Kultur' },
  es: { all: 'Todo', beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzado', culture: 'Cultura' },
};
export const levelIcon: Record<Level | 'culture', string> = { beginner: '🌱', intermediate: '🌿', advanced: '🌳', culture: '🏮' };
export const levelLabel = (lang: string, k: Level | 'culture' | 'all') => (L[lang] ?? L.en)[k];
