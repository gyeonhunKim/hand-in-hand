// Official streaming services only. We never link to unofficial streams.
export const services: Record<string, { name: string; url: string; color: string }> = {
  netflix: { name: 'Netflix', url: 'https://www.netflix.com', color: '#e50914' },
  disney: { name: 'Disney+', url: 'https://www.disneyplus.com', color: '#113ccf' },
  prime: { name: 'Prime Video', url: 'https://www.primevideo.com', color: '#1a98ff' },
  viki: { name: 'Rakuten Viki', url: 'https://www.viki.com', color: '#1e90ff' },
  apple: { name: 'Apple TV+', url: 'https://tv.apple.com', color: '#111111' },
  max: { name: 'HBO Max', url: 'https://www.max.com', color: '#5b2be0' },
  tving: { name: 'TVING', url: 'https://www.tving.com', color: '#ff153c' },
  coupang: { name: 'Coupang Play', url: 'https://www.coupangplay.com', color: '#5b3df5' },
  wavve: { name: 'Wavve', url: 'https://www.wavve.com', color: '#1351f9' },
  youtube: { name: 'YouTube', url: 'https://www.youtube.com', color: '#ff0000' },
};

export const countries: Record<string, { flag: string; en: string; ko: string }> = {
  US: { flag: '🇺🇸', en: 'United States', ko: '미국' },
  GB: { flag: '🇬🇧', en: 'United Kingdom', ko: '영국' },
  CA: { flag: '🇨🇦', en: 'Canada', ko: '캐나다' },
  AU: { flag: '🇦🇺', en: 'Australia', ko: '호주' },
  DE: { flag: '🇩🇪', en: 'Germany', ko: '독일' },
  FR: { flag: '🇫🇷', en: 'France', ko: '프랑스' },
  ES: { flag: '🇪🇸', en: 'Spain', ko: '스페인' },
  HU: { flag: '🇭🇺', en: 'Hungary', ko: '헝가리' },
  NL: { flag: '🇳🇱', en: 'Netherlands', ko: '네덜란드' },
  IT: { flag: '🇮🇹', en: 'Italy', ko: '이탈리아' },
  PT: { flag: '🇵🇹', en: 'Portugal', ko: '포르투갈' },
  BR: { flag: '🇧🇷', en: 'Brazil', ko: '브라질' },
  MX: { flag: '🇲🇽', en: 'Mexico', ko: '멕시코' },
  ID: { flag: '🇮🇩', en: 'Indonesia', ko: '인도네시아' },
  PH: { flag: '🇵🇭', en: 'Philippines', ko: '필리핀' },
  IN: { flag: '🇮🇳', en: 'India', ko: '인도' },
  JP: { flag: '🇯🇵', en: 'Japan', ko: '일본' },
  KR: { flag: '🇰🇷', en: 'South Korea', ko: '한국' },
};
