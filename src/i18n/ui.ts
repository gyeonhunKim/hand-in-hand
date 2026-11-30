export type Lang = 'en' | 'ko';

// Working name: change it here and it changes everywhere.
export const SITE_NAME = 'KChingu';
export const SITE_DOMAIN = 'kchingu.net';
export const AUTHOR = 'Gyeonghun Kim';
export const CONTACT_EMAIL = 'gyeonghun657@gmail.com';
// Google AdSense publisher ID (public). Ads load only in the production build.
export const ADSENSE_CLIENT = 'ca-pub-8008642036768846';

export const ui = {
  en: {
    tagline: 'Your Korean chingu (friend) for everything K 💖 K-dramas, idols, K-beauty and music, explained by a real Korean in Europe. Plus a little Korean along the way.',
    heroTitle: 'Everything K, from your Korean chingu',
    topics: { dramas: 'K-Dramas', beauty: 'K-Beauty', idols: 'Idols', music: 'Music', top5: 'Top 5', learn: 'Learn Korean', events: 'K-Events' },
    top5Title: 'Top 5, by a Korean',
    top5Lead: 'Short lists a real Korean would give you: slang, phrases and things to try. Use them on your Korean friends and watch them laugh.',
    topicLeads: {
      beauty: 'Korean makeup and skincare the way Koreans actually do it, with the Korean words you will see on the packaging.',
      idols: 'K-pop news, comebacks and awards, summarised by a Korean, with the fan words you need to know.',
      music: 'Song picks and what the lyrics and titles really mean. Learn a Korean word with every song.',
    },
    latest: 'Latest',
    wordOfDay: 'Korean word of the day',
    koreanCorner: 'Korean corner',
    readMore: 'Read →',
    sources: 'Sources',
    seeAll: 'See all →',
    searchPlaceholder: 'Search a title (English or Korean)…',
    myCountry: 'My country',
    allTypes: 'All', drama: 'Drama', movie: 'Movie', variety: 'Variety',
    whereToWatch: 'Where to watch',
    notAvailable: 'Not on an official service in this country right now (as far as we checked).',
    checked: 'Availability checked on',
    availabilityNote: 'Catalogues change often. Always confirm on the service itself. We only list official services.',
    episodes: 'episodes',
    myScore: 'My score',
    about: 'About', reviews: 'Reviews', events: 'K-Events', learn: 'Learn Korean',
    noResults: 'No titles match your search yet.',
    access: { subscription: 'Subscription', free: 'Free', rent: 'Rent', buy: 'Buy' },
    readReview: 'Read review →',
    spoilers: { none: 'No Spoilers', light: 'Light Spoilers', full: 'Spoilers' },
    footer: 'We never host or link to unofficial streams. Watch on official services and support the creators.',
    switchLang: '한국어',
    learnTitle: 'Learn Korean from K-dramas',
    learnLead: 'Words and phrases from the shows you watch, explained by a native Korean: what they really mean, how to say them, and when Koreans actually use them.',
    learnFromShow: 'Learn Korean from this show',
    listen: 'Listen',
    example: 'Example',
    meaningOf: 'meaning',
    heardIn: 'Heard in',
    allWords: 'All words →',
    levels: { beginner: 'Beginner', intermediate: 'Intermediate' },
    eventsTitle: 'K-pop parties & K-culture events in Europe',
    eventsLead: 'K-pop club nights, concerts, Korean film festivals and culture events across Europe, collected by a Korean living here.',
    noEvents: 'No upcoming events listed yet. Know one? Tell us!',
    submitEvent: 'Submit an event',
    officialLink: 'Official page →',
    upcoming: 'Upcoming K-events',
    allCities: 'All cities',
    kinds: { party: 'K-pop party', concert: 'Concert', film: 'Film', festival: 'Festival', culture: 'Culture' },
    eventsNote: 'Dates and details can change. Always check the official page before you go.',
  },
  ko: {
    tagline: '한국인 친구가 알려주는 K-모든 것 💖 K-드라마, 아이돌, K-뷰티, 음악까지. 유럽 사는 진짜 한국인이 설명하고, 중간중간 한국어도 한 스푼.',
    heroTitle: '한국인 친구가 알려주는 K‑모든 것',
    topics: { dramas: 'K-드라마', beauty: 'K-뷰티', idols: '아이돌', music: '음악', top5: 'TOP 5', learn: '한국어', events: 'K-이벤트' },
    top5Title: '한국인이 알려주는 TOP 5',
    top5Lead: '진짜 한국인이 골라 주는 짧은 리스트. 요즘 슬랭, 표현, 해 볼 만한 것들. 한국인 친구한테 써 보면 빵 터질걸요?',
    topicLeads: {
      beauty: '한국 사람이 실제로 하는 메이크업과 스킨케어. 화장품에 적힌 한국어까지 같이 알려 드려요.',
      idols: 'K-pop 소식, 컴백, 시상식을 한국인이 정리해요. 팬이라면 알아야 할 단어도 함께.',
      music: '노래 추천과 제목, 가사에 담긴 진짜 뜻. 노래 한 곡에 한국어 단어 하나씩.',
    },
    latest: '최신 글',
    wordOfDay: '오늘의 한국어',
    koreanCorner: '한국어 한 스푼',
    readMore: '보기 →',
    sources: '출처',
    seeAll: '전체 보기 →',
    searchPlaceholder: '작품 검색 (한국어 또는 영어)…',
    myCountry: '내 나라',
    allTypes: '전체', drama: '드라마', movie: '영화', variety: '예능',
    whereToWatch: '어디서 볼 수 있나요',
    notAvailable: '현재 이 나라에서는 공식 서비스에 없어요 (확인한 범위 기준).',
    checked: '시청처 확인일',
    availabilityNote: '서비스 목록은 자주 바뀌어요. 꼭 해당 서비스에서 다시 확인하세요. 공식 서비스만 안내합니다.',
    episodes: '부작',
    myScore: '내 점수',
    about: '소개', reviews: '리뷰', events: 'K-이벤트', learn: '한국어',
    noResults: '검색과 맞는 작품이 아직 없어요.',
    access: { subscription: '구독', free: '무료', rent: '대여', buy: '구매' },
    readReview: '리뷰 보기 →',
    spoilers: { none: '스포 없음', light: '약스포', full: '스포 있음' },
    footer: '불법 스트리밍은 올리거나 링크하지 않습니다. 공식 서비스에서 보고 창작자를 응원해 주세요.',
    switchLang: 'English',
    learnTitle: 'K-드라마로 배우는 한국어',
    learnLead: '드라마와 예능에 나오는 한국어 표현을 원어민이 설명해요. 진짜 뜻, 발음, 그리고 실제로 언제 쓰는지까지. 외국인 친구에게 알려 주기에도 좋아요.',
    learnFromShow: '이 작품으로 배우는 한국어',
    listen: '듣기',
    example: '예문',
    meaningOf: '뜻',
    heardIn: '나오는 작품',
    allWords: '전체 단어 →',
    levels: { beginner: '초급', intermediate: '중급' },
    eventsTitle: '유럽 K-pop 파티 & K-컬처 행사',
    eventsLead: '유럽 곳곳의 K-pop 클럽 파티, 콘서트, 한국 영화제, 문화 행사를 유럽 사는 한국인이 모았습니다.',
    noEvents: '아직 등록된 예정 행사가 없어요. 아는 행사가 있다면 알려주세요!',
    submitEvent: '행사 제보하기',
    officialLink: '공식 페이지 →',
    upcoming: '다가오는 K-이벤트',
    allCities: '모든 도시',
    kinds: { party: 'K-pop 파티', concert: '콘서트', film: '영화', festival: '페스티벌', culture: '문화' },
    eventsNote: '날짜와 내용은 바뀔 수 있어요. 가기 전에 꼭 공식 페이지를 확인하세요.',
  },
} as const;

/** Builds a link inside the site for a language, respecting the base path. */
export function href(lang: Lang, path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const prefix = lang === 'en' ? '' : '/ko';
  const clean = path.replace(/^\//, '');
  return `${base}${prefix}/${clean}`;
}
