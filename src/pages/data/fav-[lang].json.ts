// /data/fav-<lang>.json: what home shows for a reader's favourite groups (the `fav` list in My KChingu).
// No idol photos here (CC celebrity photos stay inside credited articles). Per group: member birthdays, K-pop events in Korea, newest posts. Fetched only by readers who picked a favourite.
import type { APIRoute } from 'astro';
import groupsData from '../../data/idol-groups.json';
import live from '../../data/kpop-korea-live.json';
import { LANGS, href, type Lang } from '../../i18n/ui';
import { getPosts, postSlug } from '../../lib/posts';
import { small } from '../../lib/img';
import { thumbPhoto } from '../../lib/thumbs';
import { groupNews, groupLinks } from '../../lib/group-news';
import { hubArtists } from '../../lib/artists';

export function getStaticPaths() { return LANGS.map((l) => ({ params: { lang: l.code } })); }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang; const ko = lang === 'ko';
  const groups = [...(groupsData as any)['boy-groups'], ...(groupsData as any)['girl-groups']];
  const posts = await getPosts(lang);
  const out: Record<string, any> = {};
  const hubs = new Set((await hubArtists(lang)).map((a) => a.id));
  for (const g of groups) {
    const id = norm(g.id), nm = norm(g.name);
    const isMine = (who: string) => { const w = norm(who); return w === nm || w === id || (w.length >= 3 && id.startsWith(w)); };
    const re = new RegExp(`(^|[^a-z])(${[g.name, g.ko].filter(Boolean).map(esc).join('|')})([^a-z]|$)`, 'i');
    const slugRe = new RegExp(`(^|-)${esc(g.id)}(-|$)`);
    const ps = posts.filter((p: any) => re.test(p.data.title) || slugRe.test(postSlug(p.id))).slice(0, 4).map((p: any) => ({
      t: p.data.title, u: href(lang, `posts/${postSlug(p.id)}/`),
      i: small(p.data.image && /^\/photos\/(kto|kc|art|us)-/.test(p.data.image) ? p.data.image : thumbPhoto(postSlug(p.id), p.data.category, p.data.image) ?? `/stickers/${p.data.sticker}.webp`),
    }));
    const b = (live as any).birthdays.filter((x: any) => isMine(x.group)).map((x: any) => ({ d: x.d, n: ko ? x.ko : x.name }));
    const ev = (live as any).events.filter((x: any) => re.test(x.who) || isMine(x.who)).map((x: any) => ({ s: x.start, e: x.end ?? x.start, t: ko ? x.ko : x.en, p: x.place }));
    // "My groups' news" (headlines + official videos; the reader's detail level is applied in the browser).
    const kst = (d: string) => new Date(Date.parse(d) + 9 * 3600e3).toISOString().slice(0, 10);
    const n = groupNews(g.id, lang, 20).map((i) => ({ t: i.t, u: i.u, s: i.s, d: kst(i.d), k: i.k }));
    out[g.id] = { n: ko ? g.ko : g.name, prof: g.post && posts.some((p: any) => postSlug(p.id) === g.post) ? href(lang, `posts/${g.post}/`) : null, b, e: ev, p: ps,
      news: n, hub: hubs.has(g.id) ? href(lang, `artist/${g.id}/`) : null, sns: groupLinks(g.id) };
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
