// Compact index of KChingu's own content for the AI trip planner (/api/plan).
// Built on every deploy, so only published posts are in it. The API sends it to the model and
// drops every link the model returns that is not in this file.
import type { APIRoute } from 'astro';
import { getPosts, postSlug } from '../lib/posts';
import films from '../data/filming.json';
import stays from '../data/stays.json';
import deals from '../data/post-deals.json';
import festivals from '../data/festivals.json';
import faqs from '../data/faqs.json';

const cut = (s: string, n = 200) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

export const GET: APIRoute = async () => {
  const en = (await getPosts('en')).filter((p: any) => ['travel', 'dramas'].includes(p.data.category));
  const ko = new Map((await getPosts('ko')).map((p: any) => [postSlug(p.id), p.data.title]));
  const live = new Set(en.map((p: any) => postSlug(p.id)));

  const guides = en.map((p: any) => {
    const slug = postSlug(p.id);
    return { id: slug, t: p.data.title, ...(ko.has(slug) ? { k: ko.get(slug) } : {}), c: p.data.category, d: cut((faqs as any)[slug]?.summary ?? p.data.description) };
  });

  const spots = (films as any[]).filter((f) => live.has(f.guide)).flatMap((f) =>
    f.spots.map((s: any, i: number) => ({ id: `${f.key}-${i + 1}`, n: s.en, k: s.ko, dr: f.en, a: s.area_en, g: f.guide })));

  const stayList = Object.entries(stays as Record<string, any>).filter(([key]) => key !== 'budapest').map(([key, s]) => ({
    id: key, n: s.en, k: s.ko, url: s.klook ?? `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(s.q)}`,
    areas: (s.areas ?? []).map((a: any) => `${a.en}: ${a.why_en}`).join('; '),
  }));

  // Booking links, one entry per URL (many posts share the same link).
  const seen = new Map<string, any>();
  for (const list of Object.values(deals as Record<string, any[]>)) for (const d of list) {
    if (!d.link || seen.has(d.link)) continue;
    seen.set(d.link, { id: `d${seen.size + 1}`, n: d.en.replace(/\s+/g, ' '), k: d.ko, url: d.link });
  }

  const today = new Date().toISOString().slice(0, 10);
  const horizon = new Date(Date.now() + 75 * 864e5).toISOString().slice(0, 10);
  const fest = ((festivals as any).en ?? []).filter((f: any) => f.end >= today && f.start <= horizon).slice(0, 60)
    .map((f: any) => ({ id: `f${f.id}`, n: f.title, a: cut(f.addr, 60), s: f.start, e: f.end }));

  const index = { built: new Date().toISOString(), guides, spots, stays: stayList, deals: [...seen.values()], festivals: fest };
  return new Response(JSON.stringify(index), { headers: { 'content-type': 'application/json; charset=utf-8' } });
};
