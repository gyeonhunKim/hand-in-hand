// Shared bits of the K-pop bias world cup (/kpop-bias-game/, BiasGamePage.astro) and its home-page box (HomeWorldCup.astro).
import photoData from '../data/bias-photos.json';
import memberData from '../data/artist-members.json';
// Card colours are our own palette per group, not official fandom colours.
export const BIAS_COLORS: Record<string, string> = {
  bts: '#7b5cd6', seventeen: '#e98aa4', 'stray-kids': '#d83a3a', enhypen: '#b3263a', txt: '#3aa3e0', ateez: '#f06a2a', 'monsta-x': '#4a5f8c', cortis: '#d8342c',
  'nct-127': '#2fbf71', 'nct-dream': '#7ccf3a', wayv: '#1c9c8a', 'nct-wish': '#4fc3e8', treasure: '#2b7de9', riize: '#e8742c',
  boynextdoor: '#3fa34d', zerobaseone: '#4a8fe7', tws: '#5ab4f0', shinee: '#38c6b5',
  blackpink: '#ec4f8c', twice: '#ff7a59', aespa: '#6c4cf5', ive: '#e0407a', 'le-sserafim': '#1f9e8f', itzy: '#f2a20c', illit: '#f27fb3', katseye: '#a64bd6',
  babymonster: '#c2185b', 'i-dle': '#9b30d9', 'red-velvet': '#d6244a', nmixx: '#2c4fd6',
  'kiss-of-life': '#e03a5f', stayc: '#f26b9b', hearts2hearts: '#f0588a', 'girls-generation': '#e86fa8',
  'male-stars': '#2f6fdb', 'female-stars': '#e2557c',
};
/** Item id part for a member name: "Bang Chan" -> "bang-chan", "Rosé" -> "rose". Never change: ids are stored in the API. */
export const biasSlug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Members who play in the world cup: only those with a credited free photo in bias-photos.json (owner 12-10: no name cards).
 *  A group plays when at least 4 of its members have one. Artist hubs still show the full line-up. */
export const withPhoto = <T extends { name: string }>(groupId: string, lineup: T[] | undefined, photos: Record<string, { src?: string }>) =>
  (lineup ?? []).filter((m) => photos[`${groupId}--${biasSlug(m.name)}`]?.src);
/** True when this group has its own set in the world cup (same rule as BiasGamePage). */
export const groupInGame = (groupId: string) => withPhoto(groupId, (memberData as any).groups[groupId], photoData as any).length >= 4;
