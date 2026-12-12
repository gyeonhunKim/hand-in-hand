// Shared bits of the K-pop bias world cup (/kpop-bias-game/, BiasGamePage.astro) and its home-page box (HomeWorldCup.astro).
// Card colours are our own palette per group, not official fandom colours.
export const BIAS_COLORS: Record<string, string> = {
  bts: '#7b5cd6', seventeen: '#e98aa4', 'stray-kids': '#d83a3a', enhypen: '#b3263a', txt: '#3aa3e0', ateez: '#f06a2a', 'monsta-x': '#4a5f8c', cortis: '#d8342c',
  blackpink: '#ec4f8c', twice: '#ff7a59', aespa: '#6c4cf5', ive: '#e0407a', 'le-sserafim': '#1f9e8f', itzy: '#f2a20c', illit: '#f27fb3', katseye: '#a64bd6',
  'male-stars': '#2f6fdb', 'female-stars': '#e2557c',
};
/** Item id part for a member name: "Bang Chan" -> "bang-chan", "Rosé" -> "rose". Never change: ids are stored in the API. */
export const biasSlug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Lineups = Record<string, { name: string }[]>;
/** Star-set rows that are the same person as a group member (e.g. star--ni-ki = enhypen--ni-ki, same name + known for that group).
 *  Both ids stay valid in games; rankings add the star row's results to the member (owner 12-12: Ni-ki showed up twice). */
export function starAliases(stars: Record<string, any>, lineups: Lineups, artists: { id: string; name: string }[]): Record<string, string> {
  const n = (t: string) => biasSlug(t).replace(/-/g, ''); // "Jang Won-young" = "Jang Wonyoung", "Jungkook" = "Jung Kook"
  const byGroup = new Map(artists.flatMap((a) => [[n(a.id), a.id], [n(a.name), a.id]] as [string, string][]));
  const out: Record<string, string> = {};
  for (const key of ['male-stars', 'female-stars']) for (const x of (stars[key] ?? []) as any[]) {
    const gid = byGroup.get(n(x.en_known ?? '')); if (!gid) continue;
    const m = lineups[gid]?.find((y) => n(y.name) === n(x.name));
    if (m) out[`star--${x.id}`] = `${gid}--${biasSlug(m.name)}`;
  }
  return out;
}
type WcStats = { games?: number; wins?: Record<string, number>; matches?: Record<string, [number, number]> } | null;
/** Folds aliased ids into their main id: wins added, 1:1 [won, played] added. Returns a new object. */
export function mergeAliases<S extends WcStats>(s: S, alias: Record<string, string>): S {
  if (!s) return s;
  const wins: Record<string, number> = {}, matches: Record<string, [number, number]> = {};
  for (const [i, n] of Object.entries(s.wins ?? {})) { const k = alias[i] ?? i; wins[k] = (wins[k] ?? 0) + n; }
  for (const [i, [w, p]] of Object.entries(s.matches ?? {})) { const k = alias[i] ?? i; const o = matches[k] ?? [0, 0]; matches[k] = [o[0] + w, o[1] + p]; }
  return { ...s, wins, matches };
}
