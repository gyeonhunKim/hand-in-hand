// llms.txt: a plain-text guide to the site for AI assistants and LLM-based search (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { getPosts, postSlug } from '../lib/posts';
import { getTitles, slugOf } from '../lib/titles';
import faqs from '../data/faqs.json';

export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).toString();
  const posts = await getPosts('en');
  const line = (p: any) => `- [${p.data.title}](${abs(`/posts/${postSlug(p.id)}/`)}): ${(faqs as any)[postSlug(p.id)]?.summary ?? p.data.description}`;
  const group = (title: string, f: (d: any) => boolean) => { const g = posts.filter((p) => f(p.data)); return g.length ? `## ${title}\n\n${g.map(line).join('\n')}\n` : ''; };
  const reviews = (await getTitles('en')).map((r) => `- [${r.data.title} review](${abs(`/title/${slugOf(r.id)}/`)}): ${r.data.verdict} (${r.data.rating}/5)`).join('\n');
  const txt = `# KChingu

> KChingu (kchingu.net) explains Korea to foreigners, written by a native Korean living in Europe: Korea travel guides (itineraries, budget, transport, apps, shopping), learning Korean (the Korean people really use, free Hangul and vocabulary charts in several languages, a daily quiz, free corrections), K-pop and honest K-drama reviews with where to watch legally. Available in English, Korean, Spanish, Indonesian and Vietnamese.

Key pages:
- [Korea travel hub with map](${abs('/topics/travel/')})
- [Free printable Korean resources (Hangul chart, word charts, trip checklist)](${abs('/free/')})
- [Check my Korean: free corrections](${abs('/correct/')})
- [K-drama reviews](${abs('/dramas/')})
- [Daily Korean quiz](${abs('/quiz/')})

${group('Korea travel', (d) => d.category === 'travel')}
${group('Learn Korean', (d) => d.category === 'learn')}
${group('K-pop', (d) => ['idols', 'music'].includes(d.category))}
${group('K-dramas', (d) => d.category === 'dramas')}
${group('K-beauty', (d) => d.category === 'beauty')}
## K-drama and Korean film reviews

${reviews}
`;
  return new Response(txt.replace(/\n{3,}/g, '\n\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
