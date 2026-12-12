// Game data for /kpop-trainee/ (K-pop trainee game v3, simple raising loop): outfits, hairstyles, songs, grades.
// Names are { en, ko }; other languages fall back to en. Song titles are our own, made up for the game (not real songs).

export type Slot = 'set' | 'hair';
// set hN  = starter outfits (owner's sheet, shared by girls and boys: sprites/{g}-hN.png); h1 is what every trainee starts in.
// set fbN / mbN = stage outfits (bald bodies sprites/{g}-bN.png); hair fN / mN = hairstyles drawn on top (sprites/{g}-hairN.png).
// price 0 = owned from the start. g = only for girls ('f') or boys ('m').
export interface Item { id: string; slot: Slot; en: string; ko: string; price: number; g?: 'f' | 'm' }

export const ITEMS: Item[] = [
  { id: 'set:h1', slot: 'set', en: 'Issued grey tracksuit', ko: '회색 지급 트레이닝복', price: 0 },
  { id: 'set:h6', slot: 'set', en: 'Black tee, sweats & slippers', ko: '검정 티 & 츄리닝 & 삼선 슬리퍼', price: 60 },
  { id: 'set:h2', slot: 'set', en: 'White tee & gym shorts', ko: '흰 티 & 체육 반바지', price: 80 },
  { id: 'set:h5', slot: 'set', en: 'Part-time job vest', ko: '편의점 알바 조끼', price: 100 },
  { id: 'set:h3', slot: 'set', en: 'Navy hoodie', ko: '네이비 후드티', price: 120 },
  { id: 'set:h4', slot: 'set', en: 'School PE tracksuit', ko: '학교 체육복', price: 150 },
  { id: 'set:fb1', slot: 'set', g: 'f', en: 'White crop top & black skirt', ko: '화이트 크롭 & 블랙 스커트', price: 120 },
  { id: 'set:fb2', slot: 'set', g: 'f', en: 'Black crop & wristbands', ko: '블랙 크롭 & 손목밴드', price: 120 },
  { id: 'set:fb3', slot: 'set', g: 'f', en: 'Black crop & pink skirt', ko: '블랙 크롭 & 핑크 스커트', price: 150 },
  { id: 'set:fb4', slot: 'set', g: 'f', en: 'Black tee & pleated skirt', ko: '블랙 티 & 플리츠 스커트', price: 160 },
  { id: 'set:fb5', slot: 'set', g: 'f', en: 'White crop & pink skirt', ko: '화이트 크롭 & 핑크 스커트', price: 120 },
  { id: 'set:fb6', slot: 'set', g: 'f', en: 'Logo crop & navy skirt', ko: '로고 크롭 & 네이비 스커트', price: 180 },
  { id: 'set:fb7', slot: 'set', g: 'f', en: 'White tee & black skirt', ko: '화이트 티 & 블랙 스커트', price: 100 },
  { id: 'set:fb8', slot: 'set', g: 'f', en: 'Black crop & knee socks', ko: '블랙 크롭 & 니삭스', price: 200 },
  { id: 'set:fb9', slot: 'set', g: 'f', en: 'Pink pinafore', ko: '핑크 멜빵 원피스', price: 260 },
  { id: 'set:fb10', slot: 'set', g: 'f', en: 'Heart tee & black skirt', ko: '하트 티 & 블랙 스커트', price: 240 },
  { id: 'set:fb11', slot: 'set', g: 'f', en: 'White vest set', ko: '화이트 베스트 세트', price: 300 },
  { id: 'set:fb12', slot: 'set', g: 'f', en: 'Pink layers & knee socks', ko: '핑크 레이어드 & 니삭스', price: 340 },
  { id: 'set:mb1', slot: 'set', g: 'm', en: 'White tee & black shorts', ko: '화이트 티 & 블랙 반바지', price: 120 },
  { id: 'set:mb2', slot: 'set', g: 'm', en: 'White tee & track pants', ko: '화이트 티 & 트랙 팬츠', price: 100 },
  { id: 'set:mb3', slot: 'set', g: 'm', en: 'Pink tracksuit', ko: '핑크 트레이닝복', price: 160 },
  { id: 'set:mb4', slot: 'set', g: 'm', en: 'Black tee & shorts', ko: '블랙 티 & 반바지', price: 120 },
  { id: 'set:mb5', slot: 'set', g: 'm', en: 'Ringer tee & shorts', ko: '링거 티 & 반바지', price: 120 },
  { id: 'set:mb6', slot: 'set', g: 'm', en: 'Black varsity & track pants', ko: '블랙 바시티 & 트랙 팬츠', price: 300 },
  { id: 'set:mb7', slot: 'set', g: 'm', en: 'White crop & track pants', ko: '화이트 크롭 & 트랙 팬츠', price: 180 },
  { id: 'set:mb8', slot: 'set', g: 'm', en: 'Black tee & grey sweats', ko: '블랙 티 & 회색 트레이닝 바지', price: 150 },
  { id: 'set:mb9', slot: 'set', g: 'm', en: 'Pink hoodie', ko: '핑크 후디', price: 200 },
  { id: 'set:mb10', slot: 'set', g: 'm', en: 'Black sports tee & shorts', ko: '블랙 스포츠 티 & 반바지', price: 160 },
  { id: 'set:mb11', slot: 'set', g: 'm', en: 'Raglan crop & cargo', ko: '래글런 크롭 & 카고', price: 240 },
  { id: 'set:mb12', slot: 'set', g: 'm', en: 'Black jersey & track pants', ko: '블랙 저지 & 트랙 팬츠', price: 340 },
  { id: 'hair:f1', slot: 'hair', g: 'f', en: 'Long black hair with bangs', ko: '앞머리 긴 생머리', price: 0 },
  { id: 'hair:f2', slot: 'hair', g: 'f', en: 'Brown ponytail', ko: '갈색 포니테일', price: 80 },
  { id: 'hair:f3', slot: 'hair', g: 'f', en: 'Brown bob', ko: '갈색 단발', price: 60 },
  { id: 'hair:f4', slot: 'hair', g: 'f', en: 'Pink space buns', ko: '핑크 똥머리', price: 180 },
  { id: 'hair:f5', slot: 'hair', g: 'f', en: 'Silver wolf cut', ko: '실버 울프컷', price: 200 },
  { id: 'hair:f6', slot: 'hair', g: 'f', en: 'Blonde waves', ko: '금발 웨이브', price: 240 },
  { id: 'hair:m1', slot: 'hair', g: 'm', en: 'Black side part', ko: '흑발 가르마', price: 0 },
  { id: 'hair:m2', slot: 'hair', g: 'm', en: 'Brown fluffy hair', ko: '갈색 펌', price: 80 },
  { id: 'hair:m3', slot: 'hair', g: 'm', en: 'Dark shaggy cut', ko: '다크 샤기컷', price: 100 },
  { id: 'hair:m4', slot: 'hair', g: 'm', en: 'Blonde curtain hair', ko: '금발 가르마', price: 200 },
  { id: 'hair:m5', slot: 'hair', g: 'm', en: 'Black spiky hair', ko: '흑발 투블럭', price: 140 },
  { id: 'hair:m6', slot: 'hair', g: 'm', en: 'Man bun', ko: '남자 묶음머리', price: 220 },
];

/** level the trainee needs before an item can be bought: starter outfits at once, stage outfits as a debut-team member / star */
export const unlockLv = (i: Item) => /^set:h/.test(i.id) || i.price === 0 ? 1 : i.slot === 'hair' ? (i.price <= 100 ? 1 : i.price <= 200 ? 5 : 10) : i.price <= 200 ? 5 : 10;

// Mini-game songs (made up for this game). rank = grade needed to unlock (0 basement trainee, 1 debut team, 2 star).
export interface Song { id: string; game: 'dance' | 'vocal'; en: string; ko: string; bpm: number; rank: number; level: number; key: number }
export const SONGS: Song[] = [
  { id: 'neon', game: 'dance', en: 'Neon Heartbeat', ko: '네온 하트비트', bpm: 100, rank: 0, level: 1, key: 0 },
  { id: 'runner', game: 'dance', en: 'Seoul Runner', ko: '서울 러너', bpm: 116, rank: 1, level: 2, key: 5 },
  { id: 'cypher', game: 'dance', en: 'Starlight Cypher', ko: '스타라이트 싸이퍼', bpm: 128, rank: 2, level: 3, key: 2 },
  { id: 'river', game: 'vocal', en: 'Han River Lullaby', ko: '한강 자장가', bpm: 84, rank: 0, level: 1, key: 0 },
  { id: 'snow', game: 'vocal', en: 'First Snow Letter', ko: '첫눈 편지', bpm: 96, rank: 1, level: 2, key: 3 },
  { id: 'encore', game: 'vocal', en: 'Moonlight Encore', ko: '문라이트 앙코르', bpm: 108, rank: 2, level: 3, key: 7 },
];

// Grades by level: Lv.1-4 basement trainee, Lv.5-9 debut team, Lv.10+ K-pop star (stage background).
export const GRADES = [
  { en: 'Basement trainee', ko: '반지하 연습생', lv: 1 },
  { en: 'Debut team', ko: '데뷔조', lv: 5 },
  { en: 'K-pop star', ko: 'K-Pop 스타', lv: 10 },
];
export const gradeOf = (lv: number) => (lv >= 10 ? 2 : lv >= 5 ? 1 : 0);
export const xpNeed = (lv: number) => 50 + lv * 25;
export const MAX_MEMBERS = 4;
export const NEW_MEMBER_LV = 5; // the newest member must reach this level before the next one can join
