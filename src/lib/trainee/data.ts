// Game data for /kpop-trainee/ (K-pop trainee simulator v1): outfit items, songs, ranks.
// Names are { en, ko }; other languages fall back to en. Song titles are our own, made up for the game (not real songs).

export type Slot = 'set' | 'hair' | 'top' | 'bottom' | 'shoes' | 'acc';
export type Concept = 'fresh' | 'hip' | 'glam';
// color = recolour target on the owner's pixel character ('' = the original sheet colours). price 0 = owned from the start.
// slot 'set' with id fbN / mbN = new-style outfit: a bald body (sprites/{g}-bN.png) that wears a hairstyle from slot 'hair' (sprites/{g}-hairN.png).
// slot 'set' = a full outfit drawn by the owner (own sprite frames: sprites/{g}-{id}-{frame}.png); it replaces jacket, pants and shoes. g = only for that trainee.
export interface Item { id: string; slot: Slot; en: string; ko: string; price: number; style: number; color?: string; concept?: Concept; g?: 'f' | 'm' }

export const ITEMS: Item[] = [
  { id: 'set:none', slot: 'set', en: 'Mix & match', ko: '직접 코디', price: 0, style: 0 },
  { id: 'set:school', slot: 'set', g: 'f', en: 'Navy varsity & pleated skirt', ko: '네이비 바시티 & 플리츠 스커트', price: 300, style: 17, concept: 'fresh' },
  { id: 'set:fb1', slot: 'set', g: 'f', en: 'White crop top & black skirt', ko: '화이트 크롭 & 블랙 스커트', price: 0, style: 6, concept: 'fresh' },
  { id: 'set:fb2', slot: 'set', g: 'f', en: 'Black crop & wristbands', ko: '블랙 크롭 & 손목밴드', price: 120, style: 8, concept: 'hip' },
  { id: 'set:fb3', slot: 'set', g: 'f', en: 'Black crop & pink skirt', ko: '블랙 크롭 & 핑크 스커트', price: 150, style: 9, concept: 'fresh' },
  { id: 'set:fb4', slot: 'set', g: 'f', en: 'Black tee & pleated skirt', ko: '블랙 티 & 플리츠 스커트', price: 160, style: 9, concept: 'hip' },
  { id: 'set:fb5', slot: 'set', g: 'f', en: 'White crop & pink skirt', ko: '화이트 크롭 & 핑크 스커트', price: 120, style: 8, concept: 'fresh' },
  { id: 'set:fb6', slot: 'set', g: 'f', en: 'Logo crop & navy skirt', ko: '로고 크롭 & 네이비 스커트', price: 180, style: 10, concept: 'fresh' },
  { id: 'set:fb7', slot: 'set', g: 'f', en: 'White tee & black skirt', ko: '화이트 티 & 블랙 스커트', price: 100, style: 7, concept: 'fresh' },
  { id: 'set:fb8', slot: 'set', g: 'f', en: 'Black crop & knee socks', ko: '블랙 크롭 & 니삭스', price: 200, style: 11, concept: 'hip' },
  { id: 'set:fb9', slot: 'set', g: 'f', en: 'Pink pinafore', ko: '핑크 멜빵 원피스', price: 260, style: 13, concept: 'glam' },
  { id: 'set:fb10', slot: 'set', g: 'f', en: 'Heart tee & black skirt', ko: '하트 티 & 블랙 스커트', price: 240, style: 12, concept: 'glam' },
  { id: 'set:fb11', slot: 'set', g: 'f', en: 'White vest set', ko: '화이트 베스트 세트', price: 300, style: 14, concept: 'glam' },
  { id: 'set:fb12', slot: 'set', g: 'f', en: 'Pink layers & knee socks', ko: '핑크 레이어드 & 니삭스', price: 340, style: 15, concept: 'glam' },
  { id: 'set:mb1', slot: 'set', g: 'm', en: 'White tee & black shorts', ko: '화이트 티 & 블랙 반바지', price: 0, style: 6, concept: 'fresh' },
  { id: 'set:mb2', slot: 'set', g: 'm', en: 'White tee & track pants', ko: '화이트 티 & 트랙 팬츠', price: 100, style: 7, concept: 'fresh' },
  { id: 'set:mb3', slot: 'set', g: 'm', en: 'Pink tracksuit', ko: '핑크 트레이닝복', price: 160, style: 9, concept: 'fresh' },
  { id: 'set:mb4', slot: 'set', g: 'm', en: 'Black tee & shorts', ko: '블랙 티 & 반바지', price: 120, style: 8, concept: 'hip' },
  { id: 'set:mb5', slot: 'set', g: 'm', en: 'Ringer tee & shorts', ko: '링거 티 & 반바지', price: 120, style: 8, concept: 'fresh' },
  { id: 'set:mb6', slot: 'set', g: 'm', en: 'Black varsity & track pants', ko: '블랙 바시티 & 트랙 팬츠', price: 300, style: 14, concept: 'glam' },
  { id: 'set:mb7', slot: 'set', g: 'm', en: 'White crop & track pants', ko: '화이트 크롭 & 트랙 팬츠', price: 180, style: 10, concept: 'hip' },
  { id: 'set:mb8', slot: 'set', g: 'm', en: 'Black tee & grey sweats', ko: '블랙 티 & 회색 트레이닝 바지', price: 150, style: 9, concept: 'hip' },
  { id: 'set:mb9', slot: 'set', g: 'm', en: 'Pink hoodie', ko: '핑크 후디', price: 200, style: 11, concept: 'fresh' },
  { id: 'set:mb10', slot: 'set', g: 'm', en: 'Black sports tee & shorts', ko: '블랙 스포츠 티 & 반바지', price: 160, style: 9, concept: 'hip' },
  { id: 'set:mb11', slot: 'set', g: 'm', en: 'Raglan crop & cargo', ko: '래글런 크롭 & 카고', price: 240, style: 12, concept: 'hip' },
  { id: 'set:mb12', slot: 'set', g: 'm', en: 'Black jersey & track pants', ko: '블랙 저지 & 트랙 팬츠', price: 340, style: 15, concept: 'glam' },

  { id: 'hair:f1', slot: 'hair', g: 'f', en: 'Long black hair with bangs', ko: '앞머리 긴 생머리', price: 0, style: 2 },
  { id: 'hair:f2', slot: 'hair', g: 'f', en: 'Brown ponytail', ko: '갈색 포니테일', price: 80, style: 3, concept: 'fresh' },
  { id: 'hair:f3', slot: 'hair', g: 'f', en: 'Brown bob', ko: '갈색 단발', price: 60, style: 3, concept: 'fresh' },
  { id: 'hair:f4', slot: 'hair', g: 'f', en: 'Pink space buns', ko: '핑크 똥머리', price: 180, style: 5, concept: 'glam' },
  { id: 'hair:f5', slot: 'hair', g: 'f', en: 'Silver wolf cut', ko: '실버 울프컷', price: 200, style: 5, concept: 'hip' },
  { id: 'hair:f6', slot: 'hair', g: 'f', en: 'Blonde waves', ko: '금발 웨이브', price: 240, style: 6, concept: 'glam' },
  { id: 'hair:m1', slot: 'hair', g: 'm', en: 'Black side part', ko: '흑발 가르마', price: 0, style: 2 },
  { id: 'hair:m2', slot: 'hair', g: 'm', en: 'Brown fluffy hair', ko: '갈색 펌', price: 80, style: 3, concept: 'fresh' },
  { id: 'hair:m3', slot: 'hair', g: 'm', en: 'Dark shaggy cut', ko: '다크 샤기컷', price: 100, style: 4, concept: 'hip' },
  { id: 'hair:m4', slot: 'hair', g: 'm', en: 'Blonde curtain hair', ko: '금발 가르마', price: 200, style: 5, concept: 'glam' },
  { id: 'hair:m5', slot: 'hair', g: 'm', en: 'Black spiky hair', ko: '흑발 투블럭', price: 140, style: 4, concept: 'hip' },
  { id: 'hair:m6', slot: 'hair', g: 'm', en: 'Man bun', ko: '남자 묶음머리', price: 220, style: 6, concept: 'glam' },

  { id: 'top:sky', slot: 'top', en: 'Starter varsity jacket', ko: '기본 바시티 재킷', price: 0, style: 3, color: '' },
  { id: 'top:white', slot: 'top', en: 'Milk white jacket', ko: '밀크 화이트 재킷', price: 60, style: 4, color: '#f3f1ee', concept: 'fresh' },
  { id: 'top:butter', slot: 'top', en: 'Butter yellow jacket', ko: '버터 옐로 재킷', price: 90, style: 5, color: '#f7d46b', concept: 'fresh' },
  { id: 'top:mint', slot: 'top', en: 'Mint jacket', ko: '민트 재킷', price: 110, style: 5, color: '#8fe0c0', concept: 'fresh' },
  { id: 'top:pink', slot: 'top', en: 'Cherry pink jacket', ko: '체리 핑크 재킷', price: 130, style: 6, color: '#f58fbc', concept: 'fresh' },
  { id: 'top:red', slot: 'top', en: 'Red varsity', ko: '레드 바시티', price: 130, style: 6, color: '#e2464f', concept: 'hip' },
  { id: 'top:black', slot: 'top', en: 'All-black jacket', ko: '올블랙 재킷', price: 160, style: 7, color: '#34323e', concept: 'hip' },
  { id: 'top:khaki', slot: 'top', en: 'Khaki bomber', ko: '카키 항공점퍼', price: 160, style: 7, color: '#8a9152', concept: 'hip' },
  { id: 'top:lavender', slot: 'top', en: 'Lavender stage jacket', ko: '라벤더 무대 재킷', price: 220, style: 8, color: '#b99af5', concept: 'glam' },
  { id: 'top:silver', slot: 'top', en: 'Silver stage jacket', ko: '실버 무대 재킷', price: 280, style: 9, color: '#c8cfdc', concept: 'glam' },
  { id: 'top:gold', slot: 'top', en: 'Gold stage jacket', ko: '골드 무대 재킷', price: 340, style: 10, color: '#e6b93c', concept: 'glam' },

  { id: 'bottom:denim', slot: 'bottom', en: 'Starter cargo pants', ko: '기본 카고 팬츠', price: 0, style: 2, color: '' },
  { id: 'bottom:white', slot: 'bottom', en: 'White trousers', ko: '화이트 팬츠', price: 70, style: 3, color: '#ecebe8', concept: 'fresh' },
  { id: 'bottom:beige', slot: 'bottom', en: 'Beige chinos', ko: '베이지 면바지', price: 90, style: 4, color: '#cdb08a', concept: 'fresh' },
  { id: 'bottom:black', slot: 'bottom', en: 'Black cargo', ko: '블랙 카고', price: 120, style: 5, color: '#26252c', concept: 'hip' },
  { id: 'bottom:khaki', slot: 'bottom', en: 'Olive cargo', ko: '올리브 카고', price: 140, style: 6, color: '#6e7643', concept: 'hip' },
  { id: 'bottom:pink', slot: 'bottom', en: 'Pink stage pants', ko: '핑크 무대 바지', price: 200, style: 7, color: '#e58bb4', concept: 'glam' },
  { id: 'bottom:wine', slot: 'bottom', en: 'Wine velvet pants', ko: '와인 벨벳 바지', price: 240, style: 8, color: '#7d2a44', concept: 'glam' },

  { id: 'shoes:white', slot: 'shoes', en: 'White sneakers', ko: '흰 운동화', price: 0, style: 1, color: '' },
  { id: 'shoes:pink', slot: 'shoes', en: 'Pink sneakers', ko: '핑크 운동화', price: 70, style: 3, color: '#ff9cc6', concept: 'fresh' },
  { id: 'shoes:red', slot: 'shoes', en: 'Red high-tops', ko: '빨간 하이탑', price: 100, style: 4, color: '#e8444f', concept: 'hip' },
  { id: 'shoes:black', slot: 'shoes', en: 'Black boots', ko: '검정 부츠', price: 120, style: 5, color: '#2a2830', concept: 'hip' },
  { id: 'shoes:gold', slot: 'shoes', en: 'Gold stage shoes', ko: '골드 무대 신발', price: 180, style: 6, color: '#f0c341', concept: 'glam' },

  { id: 'acc:none', slot: 'acc', en: 'Nothing', ko: '없음', price: 0, style: 0 },
  { id: 'acc:pin', slot: 'acc', en: 'Star hairpin', ko: '별 머리핀', price: 50, style: 2, concept: 'fresh' },
  { id: 'acc:ribbon', slot: 'acc', en: 'Red ribbon', ko: '빨간 리본', price: 80, style: 3, concept: 'fresh' },
  { id: 'acc:cap', slot: 'acc', en: 'Black cap', ko: '검은 모자', price: 100, style: 4, concept: 'hip' },
  { id: 'acc:phones', slot: 'acc', en: 'Pink headphones', ko: '핑크 헤드폰', price: 130, style: 5, concept: 'hip' },
  { id: 'acc:aura', slot: 'acc', en: 'Stage sparkle', ko: '무대 반짝이', price: 200, style: 6, concept: 'glam' },
  { id: 'acc:crown', slot: 'acc', en: 'Tiny crown', ko: '작은 왕관', price: 300, style: 8, concept: 'glam' },
];

// Mini-game songs (made up for this game). rank = trainee rank needed to unlock.
export interface Song { id: string; game: 'dance' | 'vocal'; en: string; ko: string; bpm: number; rank: number; level: number; key: number }
export const SONGS: Song[] = [
  { id: 'neon', game: 'dance', en: 'Neon Heartbeat', ko: '네온 하트비트', bpm: 100, rank: 0, level: 1, key: 0 },
  { id: 'runner', game: 'dance', en: 'Seoul Runner', ko: '서울 러너', bpm: 116, rank: 1, level: 2, key: 5 },
  { id: 'cypher', game: 'dance', en: 'Starlight Cypher', ko: '스타라이트 싸이퍼', bpm: 128, rank: 2, level: 3, key: 2 },
  { id: 'river', game: 'vocal', en: 'Han River Lullaby', ko: '한강 자장가', bpm: 84, rank: 0, level: 1, key: 0 },
  { id: 'snow', game: 'vocal', en: 'First Snow Letter', ko: '첫눈 편지', bpm: 96, rank: 1, level: 2, key: 3 },
  { id: 'encore', game: 'vocal', en: 'Moonlight Encore', ko: '문라이트 앙코르', bpm: 108, rank: 2, level: 3, key: 7 },
];

// Ranks. need = what the monthly evaluation asks before you can apply for the next rank.
export const RANKS = [
  { en: 'Trainee C', ko: '연습생 C등급' },
  { en: 'Trainee B', ko: '연습생 B등급' },
  { en: 'Trainee A', ko: '연습생 A등급' },
  { en: 'Debut team', ko: '데뷔조' },
];
export const EVALS: { skill: number; visual: number; concept: Concept }[] = [
  { skill: 24, visual: 10, concept: 'fresh' }, // C → B
  { skill: 60, visual: 17, concept: 'hip' },   // B → A
  { skill: 110, visual: 24, concept: 'glam' }, // A → debut team
];
export const CONCEPTS: Record<Concept, { en: string; ko: string; icon: string }> = {
  fresh: { en: 'Fresh & cute', ko: '청량 & 큐트', icon: '🍋' },
  hip: { en: 'Hip-hop & street', ko: '힙합 & 스트릿', icon: '🧢' },
  glam: { en: 'Glam stage', ko: '화려한 무대', icon: '💎' },
};

/** level needed to buy an item (pricier items unlock later, so levelling up keeps opening the wardrobe) */
export const itemLevel = (i: Item) => (i.price === 0 ? 1 : Math.min(8, 1 + Math.ceil(i.price / 60)));
export const xpNeed = (lv: number) => 40 + lv * 20;
export const REST_MIN = 20;        // a nap gives stamina, once every 20 minutes
export const REST_GAIN = 2;
export const LEVEL_COINS = 50;

export const STAMINA_MAX = 5;
export const STAMINA_REGEN_MIN = 12;   // 1 stamina every 12 minutes
export const DRINK_PRICE = 25;
export const DRINKS_PER_DAY = 3;
export const DAILY_GIFT = 60;
