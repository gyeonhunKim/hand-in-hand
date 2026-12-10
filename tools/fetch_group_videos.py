"""New videos from official YouTube channels → src/data/group-videos.json (for "My groups' news", level 2+).
Uses YouTube's public per-channel RSS feed (no key, no cost). Keeps only title, link, time and group id; the video stays on YouTube.
A channel id from src/data/group-channels.json is used only if its feed title contains the expected `name`,
so a wrong id is skipped (and logged) instead of showing someone else's videos.
Label channels (HYBE LABELS, SMTOWN, JYP) are shared: a video counts for a group only if its title names the group.
Runs in the deploy workflow; if every feed fails, the previous file is kept."""
import datetime as dt, html, json, pathlib, re, urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / 'src/data/group-channels.json').read_text())
GROUPS = json.loads((ROOT / 'src/data/idol-groups.json').read_text())
OUT = ROOT / 'src/data/group-videos.json'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; KChinguNews/1.0; +https://kchingu.net)'}
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
DAYS = 14
# Same rule as the site (src/lib/group-news.ts): English names that are normal words only in capitals.
CASE_SENSITIVE = {'TWICE', 'IVE', 'TREASURE', 'TWS', 'EXO', 'ITZY'}

def feed(cid):
    raw = urllib.request.urlopen(urllib.request.Request(f'https://www.youtube.com/feeds/videos.xml?channel_id={cid}', headers=UA), timeout=20).read()
    root = ET.fromstring(raw)
    title = (root.findtext('a:title', '', NS) or '').strip()
    vids = []
    for e in root.findall('a:entry', NS):
        vid = e.findtext('yt:videoId', '', NS); t = html.unescape(e.findtext('a:title', '', NS) or '').strip(); d = e.findtext('a:published', '', NS)
        if vid and t and d: vids.append({'t': t[:160], 'u': f'https://www.youtube.com/watch?v={vid}', 'd': d})
    return title, vids

def name_re(name):
    flags = 0 if name in CASE_SENSITIVE else re.I
    return re.compile(r'(^|[^A-Za-z0-9])' + re.escape(name) + r'(?![A-Za-z0-9])', flags)

def main():
    now = dt.datetime.now(dt.timezone.utc); since = now - dt.timedelta(days=DAYS)
    fresh = lambda v: dt.datetime.fromisoformat(v['d'].replace('Z', '+00:00')) >= since
    items, ok, seen = [], [], set()
    def add(gid, v, src):
        if v['u'] + gid in seen: return
        seen.add(v['u'] + gid); items.append({'g': gid, **v, 's': src})
    for gid, g in CFG['groups'].items():
        for ch in g.get('youtube', []):
            try:
                title, vids = feed(ch['id'])
            except Exception as e:
                print(f'videos {gid}: feed failed ({type(e).__name__})'); continue
            if ch['name'].lower() not in title.lower():
                print(f'videos {gid}: SKIPPED, feed title {title!r} does not contain {ch["name"]!r}'); continue
            ok.append({'g': gid, 'id': ch['id'], 'title': title})
            for v in filter(fresh, vids): add(gid, v, title)
            print(f'videos {gid}: {title} ok')
    all_groups = GROUPS['boy-groups'] + GROUPS['girl-groups']
    for lab in CFG.get('labels', []):
        try:
            title, vids = feed(lab['id'])
        except Exception as e:
            print(f'videos label {lab["name"]}: feed failed ({type(e).__name__})'); continue
        if lab['name'].lower() not in title.lower():
            print(f'videos label {lab["name"]}: SKIPPED, feed title {title!r}'); continue
        n = 0
        for v in filter(fresh, vids):
            for g in all_groups:
                if name_re(g['name']).search(v['t']): add(g['id'], v, title); n += 1
        print(f'videos label {title}: {n} matched')
    if not ok and OUT.exists():
        print('videos: no channel verified, keeping the previous file'); return
    items.sort(key=lambda v: v['d'], reverse=True)
    OUT.write_text(json.dumps({'updated': now.isoformat(), 'channels': ok, 'items': items}, ensure_ascii=False, indent=1))
    print(f'videos: {len(items)} from {len(ok)} channels')

if __name__ == '__main__':
    main()
