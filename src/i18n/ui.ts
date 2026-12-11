export type Lang = 'en' | 'ko' | 'ja' | 'es' | 'id' | 'vi' | 'hu' | 'de' | 'zh';

/** Languages of the site, ordered by expected readers (English, Korean, then the biggest K-pop/travel audiences). Extra languages (not en/ko) only appear once they have translated posts. */
export const LANGS: { code: Lang; name: string; locale: string; flag: string }[] = [
  { code: 'en', name: 'English', locale: 'en-GB', flag: 'gb' },
  { code: 'ko', name: '한국어', locale: 'ko-KR', flag: 'kr' },
  { code: 'ja', name: '日本語', locale: 'ja-JP', flag: 'jp' },
  { code: 'zh', name: '繁體中文', locale: 'zh-TW', flag: 'tw' },
  { code: 'es', name: 'Español', locale: 'es-ES', flag: 'es' },
  { code: 'id', name: 'Bahasa Indonesia', locale: 'id-ID', flag: 'id' },
  { code: 'de', name: 'Deutsch', locale: 'de-DE', flag: 'de' },
  { code: 'hu', name: 'Magyar', locale: 'hu-HU', flag: 'hu' },
];
export const EXTRA_LANGS = LANGS.filter((l) => l.code !== 'en' && l.code !== 'ko').map((l) => l.code);
/** hreflang / <html lang> value: zh is Traditional Chinese (Taiwan, Hong Kong). */
export const hreflangOf = (lang: string) => (lang === 'zh' ? 'zh-Hant' : lang);
export const locale = (lang: Lang) => LANGS.find((l) => l.code === lang)?.locale ?? 'en-GB';

// Working name: change it here and it changes everywhere.
export const SITE_NAME = 'KChingu';
export const SITE_DOMAIN = 'kchingu.net';
export const AUTHOR = 'KChingu';   // shown as the author: the site name, no personal name
export const CONTACT_EMAIL = 'hello@kchingu.net';
// Google AdSense publisher ID (public). Ads load only in the production build.
// Donation page (e.g. https://ko-fi.com/yourname). Empty = the support box stays hidden.
export const SUPPORT_URL = 'https://ko-fi.com/kchingu';
// Pinterest site verification code (the content of the p:domain_verify meta tag). Empty = no tag.
export const PINTEREST_VERIFY = '6d814e9c9c29687a2e319c3fd31cb921';
// Bing Webmaster Tools verification (content of the msvalidate.01 meta tag). Empty = no tag.
export const BING_VERIFY = '';
// Google Search Console HTML-tag verification code (the content="..." value). Public, not a secret.
export const GOOGLE_VERIFY = '';
// Naver Search Advisor verification (content of the naver-site-verification meta tag). Public, not a secret. Empty = no tag.
export const NAVER_VERIFY = '';
export const ADSENSE_CLIENT = 'ca-pub-8008642036768846';

const baseUi = {
  en: {
    tagline: 'K-drama filming locations, Korea trip plans and local tips from a real Korean living in Hungary. Like asking your Korean friend (chingu).',
    heroTitle: 'Korea, explained by a Korean',
    topics: { filming: 'Filming Locations', planner: 'Trip Planner', europe: 'From Europe', free: 'Free PDFs', correct: 'Check my Korean', kpop: 'K-Pop', news: 'K-News', dramas: 'K-Dramas', beauty: 'K-Beauty', idols: 'Idols', music: 'Music', top5: 'Top 5', local: 'If a Korean Took You', hot: 'Hot in Korea Now', idoltrip: 'Travel Like an Idol', beyond: 'Korea, Beyond the Ordinary', quiz: 'Quiz', learn: 'Learn Korean', travel: 'Korea Travel', events: 'K-Events' },
    quiz: { title: 'Daily Korean Quiz', lead: 'One new question every day. Keep your 🔥 streak alive!', meaning: 'What does this mean?', howToSay: 'How do you say this in Korean?', correct: 'Correct! 🎉', wrong: 'Not quite!', answer: 'Answer', streak: 'day streak', best: 'best', solved: 'solved', next: 'Next quiz in', share: 'Share my result', copied: 'Copied! Paste it anywhere 💖', practice: 'Practice more', learnMore: 'Learn this word →', day: 'Day', done: 'You did today\'s quiz!' },
    top5Title: 'Top 5, by a Korean',
    hotTitle: 'Hot in Korea Now, Explained by a Korean',
    idoltripTitle: 'Travel Like an Idol: Korea Trips from K-pop Shows',
    idoltripLead: 'Idols went on a trip in Korea for a show. We review the episode, then turn it into a trip you can actually take: the same places in order, how to get there, rough costs and where to stay.',
    hotLead: 'What Koreans are talking about right now: the song everyone plays, the snack everyone queues for, the show everyone quotes. What it is, why it blew up, and what a Korean actually thinks about it.',
    beyondTitle: 'Korea, Beyond the Ordinary',
    beyondLead: 'Not another "Top 10 things to do in Seoul". Strange, funny and surprisingly deep stories from everyday Korea: a day on $10, Korean words English can\'t translate, and what-if trips through time. Checked facts, written by a Korean.',
    localTitle: 'If a Korean Took You',
    localLead: 'Tourists usually go here. A Korean friend would take you there instead. Famous spot vs local pick, one place at a time, with how to get there and where to stay.',
    top5Lead: 'Short lists a real Korean would give you: slang, phrases and things to try. Use them on your Korean friends and watch them laugh.',
    topicLeads: {
      beauty: 'Korean makeup and skincare the way Koreans actually do it, with the Korean words you will see on the packaging.',
      idols: 'K-pop news, comebacks and awards, summarised by a Korean, with the fan words you need to know.',
      music: 'Song picks and what the lyrics and titles really mean. Learn a Korean word with every song.',
      kpop: 'Idols, comebacks, music shows, concerts and fan culture, explained by a Korean. Plus the Korean words every K-pop fan should know.',
      travel: 'Planning a trip to Korea? Itineraries, costs, transport, apps and the Korean you need, from a Korean who knows what tourists get wrong.',
    },
    latest: 'Latest',
    wordOfDay: 'Korean word of the day',
    koreanCorner: 'Korean corner',
    readMore: 'Read →',
    sources: 'Sources',
    seeAll: 'See all →',
    react: { heart: 'Love it', laugh: 'Haha', useful: 'Useful' },
    comments: 'Comments', noComments: 'No comments yet. Be the first chingu to say something! 👋',
    yourName: 'Name (optional)', yourComment: 'Say something nice… (in any language)', post: 'Post',
    commentNote: 'Comments are public. Be kind, and please don\'t share personal information.',
    password: 'Password (to edit or delete later)', editBtn: 'Edit', deleteBtn: 'Delete', save: 'Save', cancel: 'Cancel', confirmDelete: 'Delete', edited: 'edited',
    commentErrors: { password: 'Please set a password of at least 4 characters.', wrongpw: 'Wrong password.', tries: 'Too many tries. Please wait an hour.', slow: 'Please wait a few seconds before posting again.', limit: 'You have posted a lot today. Please come back tomorrow!', links: 'Please include at most one link.', length: 'Your comment is too short or too long.', page: 'Something went wrong.', network: 'Could not post. Please try again.' },
    popular: 'Most loved by chingus',
    searchPlaceholder: 'Search a title (English or Korean)…',
    myCountry: 'My country',
    allTypes: 'All', drama: 'Drama', movie: 'Movie', variety: 'Variety',
    whereToWatch: 'Where to watch',
    notChecked: 'I haven\'t checked streaming services for this one yet. Search it on JustWatch for your country:',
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
    tagline: 'K-드라마 촬영지, 한국 여행 코스, 현지 꿀팁. 헝가리 사는 한국인이 외국인 친구에게 알려 주듯 정리합니다.',
    heroTitle: '한국인이 직접 알려 주는 한국',
    topics: { filming: '드라마 촬영지', planner: '여행 플래너', europe: '유럽에서', free: '무료 자료', correct: '한국어 첨삭', kpop: 'K-POP', news: 'K-뉴스', dramas: 'K-드라마', beauty: 'K-뷰티', idols: '아이돌', music: '음악', top5: 'TOP 5', local: '한국인이 데려간다면', hot: '요즘 한국 핫한 것', idoltrip: '아이돌 따라 한국 여행', beyond: '뻔하지 않은 한국', quiz: '퀴즈', learn: '한국어', travel: '한국 여행', events: 'K-이벤트' },
    quiz: { title: '오늘의 한국어 퀴즈', lead: '매일 새 문제 하나. 🔥 연속 기록을 이어가세요!', meaning: '이 말의 뜻은?', howToSay: '한국어로 뭐라고 할까요?', correct: '정답! 🎉', wrong: '아쉬워요!', answer: '정답', streak: '일 연속', best: '최고', solved: '맞힌 문제', next: '다음 퀴즈까지', share: '결과 공유하기', copied: '복사했어요! 어디든 붙여넣기 💖', practice: '더 풀어 보기', learnMore: '이 단어 배우기 →', day: 'Day', done: '오늘의 퀴즈 완료!' },
    top5Title: '한국인이 알려주는 TOP 5',
    hotTitle: '한국인이 말아주는 요즘 한국 핫한 것',
    idoltripTitle: '아이돌 따라 한국 여행: 예능 속 여행 그대로',
    idoltripLead: '아이돌이 예능에서 다녀온 한국 여행. 방송을 리뷰하고, 실제로 갈 수 있는 코스로 바꿔 드려요. 같은 장소를 순서대로, 가는 법, 대략 비용, 숙소까지.',
    hotLead: '요즘 한국 사람들이 다 얘기하는 그것. 다들 듣는 노래, 줄 서는 간식, 다들 따라 하는 장면. 뭔지, 왜 떴는지, 한국인은 진짜 어떻게 생각하는지.',
    beyondTitle: '뻔하지 않은 한국 (Korea, Beyond the Ordinary)',
    beyondLead: '"서울 가볼 만한 곳 TOP 10"은 이제 그만. 10달러로 서울에서 하루 버티기, 영어로 번역 안 되는 한국어, 조선 사람이 지금 서울에 온다면? 한국 일상 속 이상하고 재밌는 이야기를 사실 확인해서 한국인이 씁니다.',
    localTitle: '한국인이 데려간다면',
    localLead: '관광객은 보통 여기 가요. 근데 한국 친구라면 여기로 데려가요. 유명한 곳 vs 현지인 픽, 가는 법과 숙소까지.',
    top5Lead: '진짜 한국인이 골라 주는 짧은 리스트. 요즘 슬랭, 표현, 해 볼 만한 것들. 한국인 친구한테 써 보면 빵 터질걸요?',
    topicLeads: {
      beauty: '한국 사람이 실제로 하는 메이크업과 스킨케어. 화장품에 적힌 한국어까지 같이 알려 드려요.',
      idols: 'K-pop 소식, 컴백, 시상식을 한국인이 정리해요. 팬이라면 알아야 할 단어도 함께.',
      music: '노래 추천과 제목, 가사에 담긴 진짜 뜻. 노래 한 곡에 한국어 단어 하나씩.',
      kpop: '아이돌, 컴백, 음악방송, 콘서트, 팬 문화. 외국인 K-pop 팬에게 알려 주고 싶은 것들을 정리해요.',
      travel: '외국인 친구가 한국 여행을 온다면? 일정, 비용, 교통, 앱, 필요한 한국어까지. 외국인 친구에게 그대로 보내 주세요.',
    },
    latest: '최신 글',
    wordOfDay: '오늘의 한국어',
    koreanCorner: '한국어 한 스푼',
    readMore: '보기 →',
    sources: '출처',
    seeAll: '전체 보기 →',
    react: { heart: '좋아요', laugh: '웃겨요', useful: '유익해요' },
    comments: '댓글', noComments: '아직 댓글이 없어요. 첫 댓글을 남겨 주세요! 👋',
    yourName: '이름 (선택)', yourComment: '따뜻한 한마디… (어떤 언어든 좋아요)', post: '등록',
    commentNote: '댓글은 모두에게 공개돼요. 서로 배려해 주시고, 개인정보는 적지 말아 주세요.',
    password: '비밀번호 (수정·삭제할 때 필요해요)', editBtn: '수정', deleteBtn: '삭제', save: '저장', cancel: '취소', confirmDelete: '삭제하기', edited: '수정됨',
    commentErrors: { password: '비밀번호를 4자 이상 정해 주세요.', wrongpw: '비밀번호가 틀렸어요.', tries: '시도 횟수가 너무 많아요. 1시간 뒤에 다시 해 주세요.', slow: '몇 초 뒤에 다시 등록해 주세요.', limit: '오늘은 댓글을 많이 남기셨어요. 내일 또 만나요!', links: '링크는 하나까지만 넣을 수 있어요.', length: '댓글이 너무 짧거나 길어요.', page: '문제가 생겼어요.', network: '등록하지 못했어요. 다시 시도해 주세요.' },
    popular: '친구들이 가장 좋아한 글',
    searchPlaceholder: '작품 검색 (한국어 또는 영어)…',
    myCountry: '내 나라',
    allTypes: '전체', drama: '드라마', movie: '영화', variety: '예능',
    whereToWatch: '어디서 볼 수 있나요',
    notChecked: '아직 이 작품의 시청처는 확인하지 못했어요. JustWatch에서 내 나라 기준으로 검색해 보세요:',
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

import extraUi from './extra-ui.json';
const merge = (a: any, b: any): any => Object.fromEntries(Object.keys(a).map((k) =>
  [k, a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], b?.[k] ?? {}) : (b?.[k] ?? a[k])]));
/** UI strings per language: extra languages fall back to English for anything not translated yet. */
export const ui: Record<Lang, any> = { ...baseUi, ...Object.fromEntries(EXTRA_LANGS.map((l) => [l, merge(baseUi.en, (extraUi as any)[l] ?? {})])) } as any;

/** Builds a link inside the site for a language, respecting the base path. */
/** Paths that exist in the extra languages (es/id/vi): home, every post, the main topic pages and Top 5. */
// Pages that are still English in some extra languages (title + body): those copies point their canonical at the English
// page and are left out of hreflang, links and the sitemap, like untranslated posts (SEO audit 12-10: they were indexed
// as duplicates of the English page). Remove a language here once the page is translated for it.
export const EN_ONLY: Record<string, string[]> = {
  'kpop-korea-now/': ['ja', 'zh', 'es', 'id', 'de', 'hu'],
  'from-europe/': ['es', 'id', 'de', 'hu'],
  'correct/': ['zh', 'es', 'id', 'de', 'hu'],
};
export function existsInExtra(path: string, lang?: string) {
  const p = path.replace(/^\//, '');
  if (lang && EN_ONLY[p]?.includes(lang)) return false;
  return p === '' || /^posts\/[^/]+\/?$/.test(p) || /^topics\/(travel|kpop|beauty|idols|music)\/?$/.test(p)
    || ['korea-shopping/', 'top5/', 'concerts/', 'kpop-korea-now/', 'updates/', 'local/', 'hot/', 'idol-trips/', 'learn/', 'from-europe/', 'me/', 'correct/', 'kpop-bias-game/', 'kpop-dream-group/'].includes(p);
}
// Free downloads have their own per-language pages.
const FREE_PAGES = ['es', 'id', 'hu', 'de'];

export function href(lang: Lang, path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (lang !== 'en' && lang !== 'ko') {
    if (path.replace(/^\//, '') === 'free/' && FREE_PAGES.includes(lang)) return `${base}/free/${lang}/`;
    if (!existsInExtra(path, lang)) lang = 'en';  // everything else is English-only for now
  }
  const prefix = lang === 'en' ? '' : `/${lang}`;
  const clean = path.replace(/^\//, '');
  return `${base}${prefix}/${clean}`;
}

/** Title key art comes in two versions: English-first (title-<slug>.jpg) and Korean-first (title-<slug>-ko.jpg). */
export const localCover = (src: string | undefined, lang: string) =>
  src && lang === 'ko' && /^\/covers\/title-[^/]+\.jpg$/.test(src) && !src.endsWith('-ko.jpg') ? src.replace(/\.jpg$/, '-ko.jpg') : src;
