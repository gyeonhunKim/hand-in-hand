#!/usr/bin/env node
// Post-build: turn plain shop links in dist/**/*.html into Travelpayouts tracked links (src/data/affiliate.json).
// Only the href changes: no script, no click handler, no new tab (Chrome Abusive Experience safe). Runs from `npm run build`.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const cfg = JSON.parse(readFileSync('src/data/affiliate.json', 'utf8'));
const progs = Object.entries(cfg.programs).filter(([, v]) => v.p && v.campaign_id);
if (!cfg.marker || !cfg.trs || !progs.length) { console.log('affiliate-links: not configured, links stay plain'); process.exit(0); }
const byHost = new Map(progs);
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&#38;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;');
const RE = /href="(https:\/\/(?:[a-z0-9-]+\.)?(klook\.com|airalo\.com|trip\.com|kkday\.com)(?:[/?#][^"]*)?)"/gi;

let files = 0, links = 0;
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && fix(p); } };
function fix(p) {
  const html = readFileSync(p, 'utf8'); let n = 0;
  const out = html.replace(RE, (all, url, host) => {
    const v = byHost.get(host.toLowerCase()); if (!v) return all; n++;
    const q = new URLSearchParams({ marker: cfg.marker, trs: cfg.trs, p: v.p, u: unesc(url), campaign_id: v.campaign_id });
    return `href="${esc('https://tp.media/r?' + q.toString())}"`;
  });
  if (n) { writeFileSync(p, out); files++; links += n; }
}
walk('dist');
console.log(`affiliate-links: ${links} links in ${files} pages -> tp.media (${progs.map(([h]) => h).join(', ')})`);
