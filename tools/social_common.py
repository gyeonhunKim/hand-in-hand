"""Shared helpers for the social posting scripts: pick which posts to share and write captions."""
import datetime as dt, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://kchingu.net'
TAGS = {
    'travel': '#korea #koreatravel #visitkorea #seoul #busan #jeju #travelkorea',
    'learn': '#learnkorean #korean #koreanlanguage #hangul #studykorean #한국어',
    'idols': '#kpop #kpopfan #kpopidol #korea', 'music': '#kpop #koreanmusic #kpopfan',
    'dramas': '#kdrama #kdramas #koreandrama #kdramalover', 'beauty': '#kbeauty #koreanskincare #koreanbeauty',
}

def front(md):
    m = re.match(r'---\n(.*?)\n---', md, re.S); out = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(':'); v = v.strip()
        if v.startswith('"'):
            try: v = json.loads(v)
            except json.JSONDecodeError: v = v.strip('"')
        out[k.strip()] = v
    return out

def posts(now=None):
    """Published English posts, newest first: [(slug, frontmatter, pubDate)]."""
    now = now or dt.datetime.now(dt.timezone.utc); res = []
    for f in (ROOT / 'src/content/posts').glob('*/en.md'):
        fm = front(f.read_text())
        if fm.get('draft') == 'true': continue
        d = dt.datetime.fromisoformat(fm['pubDate'].replace('Z', '+00:00'))
        if d <= now: res.append((f.parent.name, fm, d))
    return sorted(res, key=lambda r: r[2], reverse=True)

def pick_today(now=None):
    """Today's post: the newest one from the last 24 h, otherwise an older one in rotation."""
    now = now or dt.datetime.now(dt.timezone.utc); all_ = posts(now)
    fresh = [p for p in all_ if now - p[2] < dt.timedelta(hours=24)]
    if fresh: return fresh[0]
    return all_[now.toordinal() % len(all_)]

def url(slug, campaign):
    return f'{SITE}/posts/{slug}/?utm_source={campaign}&utm_medium=social'

def caption(slug, fm, campaign, hashtags=True):
    cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
    text = f"{fm['title']}\n\n{fm['description']}\n\n👉 {url(slug, campaign)}"
    if hashtags: text += '\n\n' + TAGS.get(cat, TAGS['learn']) + ' #kchingu'
    return text
