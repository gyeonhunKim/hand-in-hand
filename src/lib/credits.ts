// Credit line for KTO (KOGL Type 1) photos used on hub pages: "Photos: Korea Tourism Organization / A, B (KOGL Type 1)".
import credits from '../data/kto-credits.json';
const C = credits as Record<string, { title: string; by: string }>;
/** Pass image paths or KTO keys; non-KTO images (e.g. the owner's kc-* photos) are skipped. */
export function ktoCredit(imgs: string[], lang: string): string {
  const names = [...new Set(imgs.map((i) => /kto-([a-z0-9-]+)\.webp$/.exec(i)?.[1] ?? i).map((k) => C[k]?.by).filter(Boolean))];
  if (!names.length) return '';
  return lang === 'ko'
    ? `사진: 한국관광공사 / ${names.join(', ')} (공공누리 제1유형)`
    : lang === 'hu' ? `Fotó: Korea Tourism Organization / ${names.join(', ')} (KOGL 1. típus)`
    : lang === 'es' ? `Fotos: Korea Tourism Organization / ${names.join(', ')} (KOGL Tipo 1)`
    : lang === 'de' ? `Fotos: Korea Tourism Organization / ${names.join(', ')} (KOGL Typ 1)`
    : lang === 'id' ? `Foto: Korea Tourism Organization / ${names.join(', ')} (KOGL Tipe 1)`
    : lang === 'zh' ? `照片：韓國觀光公社 / ${names.join(', ')}（KOGL第1類型）`
    : lang === 'ja' ? `写真: 韓国観光公社 / ${names.join(', ')}（公共ヌリ第1類型）`
    : `Photos: Korea Tourism Organization / ${names.join(', ')} (KOGL Type 1)`;
}
