"""Post today's KChingu article to Bluesky with a link card. Needs BLUESKY_HANDLE and BLUESKY_APP_PASSWORD."""
import datetime as dt, json, os, sys, urllib.request
from social_common import pick_today, url, SITE, TAGS

API = 'https://bsky.social/xrpc/'
def call(method, body=None, token=None, raw=None, ctype='application/json'):
    req = urllib.request.Request(API + method, data=raw if raw is not None else (json.dumps(body).encode() if body is not None else None),
                                 headers={'Content-Type': ctype, **({'Authorization': f'Bearer {token}'} if token else {})})
    return json.load(urllib.request.urlopen(req, timeout=30))

handle, pw = os.environ.get('BLUESKY_HANDLE'), os.environ.get('BLUESKY_APP_PASSWORD')
slug, fm, _ = pick_today()
cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
tags = ' '.join(t for t in TAGS.get(cat, TAGS['learn']).split()[:3])
text = f"{fm['title']}\n\n{tags}"[:290]
link = url(slug, 'bluesky')
if '--dry-run' in sys.argv or not (handle and pw):
    print('(dry run)' if handle else 'BLUESKY_HANDLE / BLUESKY_APP_PASSWORD not set: dry run'); print(text, '\n', link); sys.exit(0)
try:
    s = call('com.atproto.server.createSession', {'identifier': handle, 'password': pw})
    embed = {'$type': 'app.bsky.embed.external', 'external': {'uri': link, 'title': fm['title'], 'description': fm['description'][:300]}}
    try:  # link-card image: the post's cover
        img = urllib.request.urlopen(f'{SITE}/covers/{slug}-en.jpg', timeout=30).read()
        embed['external']['thumb'] = call('com.atproto.repo.uploadBlob', token=s['accessJwt'], raw=img, ctype='image/jpeg')['blob']
    except Exception as e:
        print('no thumbnail:', type(e).__name__)
    rec = {'$type': 'app.bsky.feed.post', 'text': text, 'createdAt': dt.datetime.now(dt.timezone.utc).isoformat().replace('+00:00', 'Z'), 'langs': ['en'], 'embed': embed}
    # make the hashtags clickable
    b = text.encode(); facets = []
    for t in tags.split():
        i = b.find(t.encode())
        if i >= 0: facets.append({'index': {'byteStart': i, 'byteEnd': i + len(t.encode())}, 'features': [{'$type': 'app.bsky.richtext.facet#tag', 'tag': t[1:]}]})
    if facets: rec['facets'] = facets
    r = call('com.atproto.repo.createRecord', {'repo': s['did'], 'collection': 'app.bsky.feed.post', 'record': rec}, token=s['accessJwt'])
    print('posted:', slug, r.get('uri'))
except urllib.error.HTTPError as e:
    print('Bluesky error:', e.code, e.read()[:200]); sys.exit(1)
