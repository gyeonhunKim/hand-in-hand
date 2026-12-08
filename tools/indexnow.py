"""Tell Bing, Yandex, Naver and other IndexNow search engines about new or changed pages.
Runs after each deploy: submits pages from the sitemap that were published in the last 3 days
(plus the home pages). The key file lives at https://kchingu.net/<key>.txt."""
import json, pathlib, re, sys, urllib.request, datetime as dt
from social_common import posts

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEY = (ROOT / 'tools/indexnow.key').read_text().strip()
HOST = 'kchingu.net'
now = dt.datetime.now(dt.timezone.utc)
urls = [f'https://{HOST}/', f'https://{HOST}/ko/', f'https://{HOST}/topics/travel/', f'https://{HOST}/news/']
urls += [f'https://{HOST}/{l}/{p}' for l in ('ja', 'zh', 'id', 'hu', 'de', 'es') for p in ('', 'concerts/', 'kpop-korea-now/', 'learn/', 'updates/')]
for slug, fm, d in posts(now):
    if now - d < dt.timedelta(days=3):
        urls.append(f'https://{HOST}/posts/{slug}/'); urls.append(f'https://{HOST}/ko/posts/{slug}/')
for f in (ROOT / 'src/content/posts').glob('*/*.md'):
    lang = f.stem
    if lang in ('en', 'ko'): continue
    m = re.search(r'^pubDate:\s*(\S+)', f.read_text(), re.M)
    if m:
        d = dt.datetime.fromisoformat(m.group(1).replace('Z', '+00:00'))
        if dt.timedelta(0) <= now - d < dt.timedelta(days=3) or (now - dt.datetime.fromtimestamp(f.stat().st_mtime, dt.timezone.utc)) < dt.timedelta(days=1):
            urls.append(f'https://{HOST}/{lang}/posts/{f.parent.name}/')
urls = sorted(set(urls))
body = json.dumps({'host': HOST, 'key': KEY, 'keyLocation': f'https://{HOST}/{KEY}.txt', 'urlList': urls}).encode()
if '--dry-run' in sys.argv:
    print(len(urls), 'urls'); print('\n'.join(urls[:10])); sys.exit(0)
try:
    r = urllib.request.urlopen(urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=30)
    print(f'IndexNow: {r.status} for {len(urls)} urls')
except urllib.error.HTTPError as e:
    print(f'IndexNow: {e.code} {e.reason}')
