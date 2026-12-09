// Hotel links (Klook city hotel pages first, then Booking.com search and Agoda). Travelpayouts Drive turns them into affiliate links
// for the programs this site has joined. Edit src/data/stays.json to change places or neighbourhoods.
import stays from '../data/stays.json';
export const STAYS = stays as Record<string, { en: string; ko: string; q: string; klook?: string; agoda?: string; areas: { en: string; ko: string; q: string; why_en: string; why_ko: string }[] }>;
export const bookingUrl = (q: string, lang: string) => `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(q)}&lang=${lang === 'ko' ? 'ko' : 'en-gb'}`;
// Which places each post should offer hotels for.
export const POST_STAYS: Record<string, string[]> = {
  // 12-07 new guides
  'myeongdong-where-to-eat-route': ['seoul'], 'gangnam-where-to-eat-route': ['seoul'], 'hongdae-where-to-eat-route': ['seoul'], 'seongsu-where-to-eat-route': ['seoul'],
  'itaewon-where-to-eat-route': ['seoul'], 'kdrama-fan-trip-seoul-3-days': ['seoul'], 'bts-arirang-tour-korea-guide': ['busan', 'seoul'], 'snow-day-trips-from-seoul': ['seoul'],
  'korea-in-april-guide': ['seoul', 'busan'], 'korea-in-may-guide': ['seoul', 'busan'], 'korea-in-june-guide': ['seoul', 'busan'], 'korea-in-july-guide': ['seoul', 'busan'], 'korea-in-august-guide': ['seoul', 'busan'], 'korea-in-september-guide': ['seoul', 'busan'], 'korea-in-october-guide': ['seoul', 'busan'], 'korea-in-november-guide': ['seoul', 'busan'], 'korea-in-december-guide': ['seoul', 'busan'], 'flights-from-europe-to-korea-prices': ['seoul'], 'korea-top-50-tier-list': ['seoul', 'busan', 'jeju'],
  'where-to-stay-in-seoul': ['seoul'], 'seoul-5-day-itinerary': ['seoul'], 'top5-things-to-do-in-seoul': ['seoul'], 'seoul-night-views': ['seoul'],
  'seoul-palaces-guide': ['seoul'], 'seoul-kpop-places-guide': ['seoul'], 'korea-trip-planning-guide': ['seoul', 'busan'], 'korea-7-day-itinerary': ['seoul', 'gyeongju', 'busan'],
  'incheon-airport-to-seoul': ['seoul'], 'solo-travel-korea': ['seoul'], 'best-places-solo-travel-korea': ['seoul', 'busan', 'jeonju', 'gangneung', 'jeju'],
  'busan-travel-guide': ['busan'], 'where-to-stay-in-busan': ['busan'], 'where-to-stay-in-jeju': ['jeju'], 'top5-things-to-do-in-busan': ['busan'], 'jeju-travel-guide': ['jeju'], 'top5-things-to-do-in-jeju': ['jeju'],
  'gyeongju-travel-guide': ['gyeongju'], 'jeonju-travel-guide': ['jeonju'], 'gangneung-sokcho-travel-guide': ['gangneung', 'sokcho'],
  'gangneung-kdrama-day-trip': ['gangneung'], 'suwon-kdrama-day-trip': ['suwon'], 'historical-kdrama-places-korea': ['seoul', 'mungyeong'],
  'goblin-filming-locations': ['gangneung', 'seoul'], 'hometown-cha-cha-cha-filming-locations': ['pohang'], 'when-life-gives-you-tangerines-filming-locations': ['jeju'],
  'extraordinary-attorney-woo-filming-locations': ['suwon', 'changwon'], 'twenty-five-twenty-one-filming-locations': ['jeonju', 'gangneung'],
  'itaewon-class-filming-locations': ['seoul'], 'lovely-runner-filming-locations': ['suwon'], 'queen-of-tears-filming-locations': ['mungyeong'],
  'crash-landing-on-you-filming-locations': ['chungju'], 'squid-game-filming-locations': ['seoul'], 'the-glory-filming-locations': ['cheongju', 'gangneung'],
  'vincenzo-filming-locations': ['seoul'], 'parasite-filming-locations': ['seoul'], 'kdrama-filming-locations-korea': ['gangneung', 'jeju', 'busan'],
  'hungary-notes-budapest-night-view': ['budapest'], 'hungary-notes-3-surprises': ['budapest'],
  'jeju-car-rental-guide': ['jeju'], 'jeju-in-winter-guide': ['jeju'], 'seoul-kpop-concert-venues-where-to-stay': ['seoul'], 'korean-phrases-for-hotels': ['seoul', 'busan', 'jeonju'],  'seoul-kdrama-filming-locations': ['seoul'],
  'korean-pick-seochon-vs-bukchon': ['seoul'], 'korean-pick-ikseon-dong-vs-insadong': ['seoul'], 'korean-pick-seongsu-vs-gangnam': ['seoul'],
  'korean-pick-naksan-park-vs-namsan': ['seoul'], 'korean-pick-mangwon-market-vs-myeongdong': ['seoul'], 'korean-pick-huinnyeoul-vs-haeundae': ['busan'],
  'kpop-fan-trip-seoul-3-days': ['seoul'], 'aespa-europe-tour-2027-where-to-stay': ['london', 'manchester', 'milan', 'barcelona', 'paris'], 'korean-menu-words': ['seoul'],
  'korean-fried-chicken-chimaek-guide': ['seoul', 'suwon'], 'kdrama-expressions-daebak-jinjja': ['seoul'],
  'korean-bbq-guide': ['seoul', 'jeju'], 'how-to-say-thank-you-in-korean': ['seoul'], 'how-to-say-sorry-in-korean': ['seoul'],
  'top5-korean-cafe-words': ['seoul'], 'korean-valentines-white-day-black-day': ['seoul'], 'korean-birthday-culture': ['seoul'], 'kpop-choreography-words': ['seoul'], 'korean-music-shows-explained': ['seoul'], 'merry-christmas-in-korean': ['seoul'], 'seollal-korean-lunar-new-year': ['seoul'], 'ski-resorts-near-seoul': ['seoul', 'gangneung'], 'nami-island-day-trip': ['seoul'], 'seoul-day-trips': ['seoul', 'suwon'], 'temple-stay-korea-guide': ['seoul', 'gyeongju'], 'korea-bucket-list': ['seoul', 'busan', 'jeju'],
  'korea-in-february-guide': ['seoul', 'gangneung'], 'korea-in-march-guide': ['jeju', 'busan', 'seoul'], 'seoul-cherry-blossom-spots': ['seoul'], 'korean-fashion-shopping-budget': ['seoul'], 'how-to-attend-kpop-music-show': ['seoul'], 'kpop-birthday-cafe-guide': ['seoul'], 'bts-places-in-korea-army-guide': ['seoul', 'gangneung', 'busan'], 'kpop-concerts-europe-2027': ['london', 'manchester', 'milan', 'barcelona', 'paris'], 'budapest-christmas-market-guide': ['budapest'], 'budapest-thermal-baths-guide': ['budapest'], 'day-trips-from-budapest': ['budapest'], 'working-in-hungary-guide': ['budapest'], 'korea-in-january-guide': ['seoul', 'gangneung'], 'kpop-december-2026-guide': ['seoul'],
  'top5-cities-to-visit-in-korea': ['seoul', 'busan', 'gyeongju', 'jeonju', 'jeju'], 'korea-cherry-blossom-guide': ['seoul', 'busan'],
  'kpop-concerts-india-2027': ['mumbai', 'new-delhi'], 'kpop-concerts-philippines-2027': ['manila'], 'kpop-concerts-indonesia-2027': ['jakarta'], 'kpop-concerts-southeast-asia-2027': ['jakarta', 'manila'], 'iu-world-tour-2027': ['manila', 'jakarta'],
};
