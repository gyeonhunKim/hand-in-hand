// Shared bits of the K-pop bias world cup (/kpop-bias-game/, BiasGamePage.astro) and its home-page box (HomeWorldCup.astro).
// Card colours are our own palette per group, not official fandom colours.
export const BIAS_COLORS: Record<string, string> = {
  bts: '#7b5cd6', seventeen: '#e98aa4', 'stray-kids': '#d83a3a', enhypen: '#b3263a', txt: '#3aa3e0', ateez: '#f06a2a', 'monsta-x': '#4a5f8c', cortis: '#d8342c',
  blackpink: '#ec4f8c', twice: '#ff7a59', aespa: '#6c4cf5', ive: '#e0407a', 'le-sserafim': '#1f9e8f', itzy: '#f2a20c', illit: '#f27fb3', katseye: '#a64bd6',
  'male-stars': '#2f6fdb', 'female-stars': '#e2557c',
};
/** Item id part for a member name: "Bang Chan" -> "bang-chan", "Rosé" -> "rose". Never change: ids are stored in the API. */
export const biasSlug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
