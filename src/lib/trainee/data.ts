// Game data for /kpop-trainee/ (K-pop trainee simulator v1): outfit items, songs, ranks.
// Names are { en, ko }; other languages fall back to en. Song titles are our own, made up for the game (not real songs).

export type Slot = 'hair' | 'top' | 'bottom' | 'shoes' | 'acc';
export type Concept = 'fresh' | 'hip' | 'glam';
export interface Item { id: string; slot: Slot; en: string; ko: string; price: number; style: number; concept?: Concept }

// price 0 = owned from the start. style = visual points while worn.
export const ITEMS: Item[] = [
  { id: 'hair:long', slot: 'hair', en: 'Long straight', ko: '긴 생머리', price: 0, style: 2 },
  { id: 'hair:short', slot: 'hair', en: 'Comma hair', ko: '쉼표 머리', price: 0, style: 2 },
  { id: 'hair:bob', slot: 'hair', en: 'Tucked bob', ko: '단발 보브', price: 80, style: 4, concept: 'fresh' },
  { id: 'hair:pony', slot: 'hair', en: 'High ponytail', ko: '하이 포니테일', price: 120, style: 5, concept: 'hip' },
  { id: 'hair:wolf', slot: 'hair', en: 'Curtain wolf cut', ko: '가르마 울프컷', price: 160, style: 6, concept: 'glam' },
  { id: 'hair:twin', slot: 'hair', en: 'Twin tails', ko: '양갈래', price: 200, style: 7, concept: 'fresh' },

  { id: 'top:tee', slot: 'top', en: 'White tee', ko: '흰 티셔츠', price: 0, style: 1 },
  { id: 'top:varsity', slot: 'top', en: 'Sky varsity jacket', ko: '하늘색 바시티 재킷', price: 0, style: 3 },
  { id: 'top:knit', slot: 'top', en: 'Butter knit', ko: '버터 니트', price: 90, style: 4, concept: 'fresh' },
  { id: 'top:hoodie', slot: 'top', en: 'Pink hoodie', ko: '핑크 후드티', price: 110, style: 4, concept: 'hip' },
  { id: 'top:sailor', slot: 'top', en: 'Sailor collar top', ko: '세일러 칼라 상의', price: 150, style: 6, concept: 'fresh' },
  { id: 'top:denim', slot: 'top', en: 'Denim jacket', ko: '청재킷', price: 150, style: 6, concept: 'hip' },
  { id: 'top:crop', slot: 'top', en: 'Black crop tee', ko: '블랙 크롭티', price: 180, style: 7, concept: 'hip' },
  { id: 'top:blazer', slot: 'top', en: 'Stage blazer', ko: '무대 블레이저', price: 260, style: 9, concept: 'glam' },
  { id: 'top:sequin', slot: 'top', en: 'Sequin stage top', ko: '스팽글 무대 의상', price: 320, style: 10, concept: 'glam' },

  { id: 'bottom:jeans', slot: 'bottom', en: 'Blue jeans', ko: '청바지', price: 0, style: 2 },
  { id: 'bottom:shorts', slot: 'bottom', en: 'Beige shorts', ko: '베이지 반바지', price: 70, style: 3, concept: 'fresh' },
  { id: 'bottom:cargo', slot: 'bottom', en: 'Cargo pants', ko: '카고 팬츠', price: 120, style: 5, concept: 'hip' },
  { id: 'bottom:pleated', slot: 'bottom', en: 'Navy pleated skirt', ko: '네이비 플리츠 스커트', price: 120, style: 5, concept: 'fresh' },
  { id: 'bottom:check', slot: 'bottom', en: 'Red check skirt', ko: '레드 체크 스커트', price: 150, style: 6, concept: 'hip' },
  { id: 'bottom:tennis', slot: 'bottom', en: 'White tennis skirt', ko: '화이트 테니스 스커트', price: 200, style: 7, concept: 'glam' },
  { id: 'bottom:leather', slot: 'bottom', en: 'Leather pants', ko: '가죽 바지', price: 220, style: 8, concept: 'glam' },

  { id: 'shoes:sneakers', slot: 'shoes', en: 'White sneakers', ko: '흰 운동화', price: 0, style: 1 },
  { id: 'shoes:loafers', slot: 'shoes', en: 'Loafers', ko: '로퍼', price: 80, style: 3, concept: 'fresh' },
  { id: 'shoes:hightops', slot: 'shoes', en: 'Red high-tops', ko: '빨간 하이탑', price: 110, style: 4, concept: 'hip' },
  { id: 'shoes:boots', slot: 'shoes', en: 'Brown boots', ko: '갈색 부츠', price: 140, style: 5, concept: 'glam' },
  { id: 'shoes:platform', slot: 'shoes', en: 'Platform sneakers', ko: '키높이 스니커즈', price: 180, style: 6, concept: 'glam' },

  { id: 'acc:none', slot: 'acc', en: 'Nothing', ko: '없음', price: 0, style: 0 },
  { id: 'acc:pin', slot: 'acc', en: 'Star hairpin', ko: '별 머리핀', price: 50, style: 2, concept: 'fresh' },
  { id: 'acc:glasses', slot: 'acc', en: 'Round glasses', ko: '동그란 안경', price: 70, style: 2, concept: 'fresh' },
  { id: 'acc:cap', slot: 'acc', en: 'Black cap', ko: '검은 모자', price: 90, style: 3, concept: 'hip' },
  { id: 'acc:phones', slot: 'acc', en: 'Pink headphones', ko: '핑크 헤드폰', price: 110, style: 4, concept: 'hip' },
  { id: 'acc:beret', slot: 'acc', en: 'Red beret', ko: '빨간 베레모', price: 130, style: 4, concept: 'glam' },
  { id: 'acc:mic', slot: 'acc', en: 'Headset mic', ko: '헤드셋 마이크', price: 170, style: 5, concept: 'glam' },
  { id: 'acc:crown', slot: 'acc', en: 'Tiny crown', ko: '작은 왕관', price: 300, style: 8, concept: 'glam' },
];

export const HAIR_COLORS = ['#2b2222', '#5a3a2a', '#c79a5b', '#e8a0c0', '#8fa8d8', '#d9d9e3'];
export const SKINS = ['#fbe3d3', '#f7d7c4', '#e9b896', '#c98d6a', '#8d5a3e'];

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
  { skill: 24, visual: 11, concept: 'fresh' }, // C → B
  { skill: 60, visual: 20, concept: 'hip' },   // B → A
  { skill: 110, visual: 28, concept: 'glam' }, // A → debut team
];
export const CONCEPTS: Record<Concept, { en: string; ko: string; icon: string }> = {
  fresh: { en: 'Fresh & cute', ko: '청량 & 큐트', icon: '🍋' },
  hip: { en: 'Hip-hop & street', ko: '힙합 & 스트릿', icon: '🧢' },
  glam: { en: 'Glam stage', ko: '화려한 무대', icon: '💎' },
};

export const STAMINA_MAX = 5;
export const STAMINA_REGEN_MIN = 12;   // 1 stamina every 12 minutes
export const DRINK_PRICE = 25;
export const DRINKS_PER_DAY = 3;
export const DAILY_GIFT = 60;
