// /data/group-news.json: every group's headlines + official videos from the last 8 days, both languages.
// Read by the API for the weekly "My groups' news" email (it applies each reader's groups and detail level).
import type { APIRoute } from 'astro';
import groupsData from '../../data/idol-groups.json';
import { allGroupNews } from '../../lib/group-news';

export const GET: APIRoute = () => {
  const groups = [...(groupsData as any)['boy-groups'], ...(groupsData as any)['girl-groups']];
  const all = allGroupNews(8);
  const out: Record<string, any> = {};
  for (const g of groups) {
    const items = (all.get(g.id) ?? []).slice(0, 30);
    if (items.length) out[g.id] = { name: g.name, ko: g.ko, items };
  }
  return new Response(JSON.stringify({ updated: new Date().toISOString(), groups: out }), { headers: { 'Content-Type': 'application/json' } });
};
