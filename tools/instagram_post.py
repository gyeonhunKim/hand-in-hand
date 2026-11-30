"""
Publish the next Top 5 carousel to Instagram with the official Instagram API
(Instagram Login, graph.instagram.com). Run daily by .github/workflows/instagram.yml.

Picks the oldest published Top 5 post that isn't on the account yet. A post counts
as "already on Instagram" when a recent caption contains its URL (kchingu.net/posts/<slug>/),
so running it twice never double-posts.

Env:
  IG_ACCESS_TOKEN   long-lived Instagram user access token (GitHub secret)
  SITE              site base URL (default https://kchingu.net)
  DRY_RUN=1         show what would be posted, publish nothing
"""
import json, os, re, sys, time, pathlib, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
VERSION = os.environ.get('IG_API_VERSION', 'v23.0')
API = f'https://graph.instagram.com/{VERSION}'
SITE = os.environ.get('SITE', 'https://kchingu.net').rstrip('/')
TOKEN = os.environ.get('IG_ACCESS_TOKEN', '').strip()
DRY = os.environ.get('DRY_RUN') == '1'

def call(method, url, params=None):
    params = dict(params or {}); params['access_token'] = TOKEN
    data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(url + ('?' + data.decode() if method == 'GET' else ''), data=None if method == 'GET' else data, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors='replace')
        sys.exit(f'::error::Instagram API {method} {url.split("?")[0]} failed ({e.code}): {body[:500]}')

def published_top5():
    posts = []
    for md in (ROOT / 'src/content/posts').glob('*/en.md'):
        fm = md.read_text(encoding='utf-8').split('---')[1]
        if not re.search(r'^series:\s*top5\s*$', fm, re.M) or re.search(r'^draft:\s*true', fm, re.M): continue
        when = datetime.fromisoformat(re.search(r'^pubDate:\s*(\S+)', fm, re.M).group(1).replace('Z', '+00:00'))
        if when.tzinfo is None: when = when.replace(tzinfo=timezone.utc)
        if when <= datetime.now(timezone.utc): posts.append((when, md.parent.name))
    return [slug for _, slug in sorted(posts)]

def fetch(url):
    with urllib.request.urlopen(url, timeout=30) as r: return r.read()

def exists(url):
    try:
        urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=30); return True
    except Exception: return False

def main():
    if not TOKEN:
        print('::notice::IG_ACCESS_TOKEN is not set yet; nothing to do. See tools/INSTAGRAM-SETUP.md'); return

    # Diagnose obviously wrong tokens without printing them (only the 4-letter type prefix and length).
    kind = TOKEN[:4]
    hint = {'IGAA': 'Instagram-login token', 'EAA': 'Facebook-login token (uses the linked Facebook Page)'}
    print(f"Token check: starts with '{kind}', {len(TOKEN)} characters -> {hint.get(kind, hint.get(TOKEN[:3], 'unknown type'))}")
    if any(c.isspace() for c in TOKEN) or TOKEN[:1] in '\'"':
        print('::warning::The token contains spaces, line breaks or quotes. Paste only the token itself.')

    global API
    if TOKEN.startswith('EAA'):
        # Facebook-login token: the Instagram account is reached through its linked Facebook Page.
        API = f'https://graph.facebook.com/{VERSION}'
        who = call('GET', f'{API}/me', {'fields': 'id,name'})
        print(f"Facebook user: {who.get('name')}")
        perms = call('GET', f'{API}/me/permissions').get('data', [])
        granted = sorted(p['permission'] for p in perms if p.get('status') == 'granted')
        print('Granted permissions:', ', '.join(granted) or 'none')
        need = {'instagram_basic', 'instagram_content_publish', 'pages_show_list'}
        if need - set(granted): print(f"::warning::Missing permissions: {', '.join(sorted(need - set(granted)))}")
        pages = call('GET', f'{API}/me/accounts', {'fields': 'name,instagram_business_account{id,username}'}).get('data', [])
        ig = [(p['name'], p['instagram_business_account']) for p in pages if p.get('instagram_business_account')]
        print('Facebook Pages:', ', '.join(p['name'] for p in pages) or 'none')
        if not ig: sys.exit('::error::No Instagram professional account is linked to a Facebook Page this token can see.')
        page_name, acct = ig[0]; user_id = acct['id']
        print(f"Instagram account: @{acct.get('username')} (via Page '{page_name}')")
        media_path = f'{API}/{user_id}/media'
    else:
        # Instagram-login token (IGAA…). Keep the 60-day token alive (works once it is 24h old).
        try:
            r = urllib.request.urlopen(f'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token={TOKEN}', timeout=30)
            print(f"Token refreshed, valid for about {json.load(r).get('expires_in', 0) // 86400} more days.")
        except Exception:
            print('::warning::Token refresh skipped (normal during the first 24 hours of a new token).')
        me = call('GET', f'{API}/me', {'fields': 'user_id,username'})
        user_id = me['user_id']; print(f"Instagram account: @{me['username']}")
        media_path = f'{API}/me/media'

    captions = ' '.join(m.get('caption', '') for m in call('GET', media_path, {'fields': 'caption', 'limit': 50}).get('data', []))
    todo = [s for s in published_top5() if f'kchingu.net/posts/{s}/' not in captions]
    if not todo: print('Everything is already on Instagram. 🎉'); return
    slug = todo[0]; print(f'Next post: {slug} ({len(todo) - 1} more waiting)')

    base = f'{SITE}/ig/{slug}'
    images = [f'{base}/{i:02d}.jpg' for i in range(1, 11) if exists(f'{base}/{i:02d}.jpg')]
    if len(images) < 2: sys.exit(f'::error::Cards for {slug} are not on the site yet ({base}/01.jpg). Deploy the site first.')
    caption = fetch(f'{base}/caption.txt').decode('utf-8')
    print(f'{len(images)} slides, caption starts: {caption.splitlines()[0][:80]}')
    if DRY: print('DRY_RUN=1: not publishing.'); return

    children = [call('POST', f'{API}/{user_id}/media', {'image_url': url, 'is_carousel_item': 'true'})['id'] for url in images]
    carousel = call('POST', f'{API}/{user_id}/media', {'media_type': 'CAROUSEL', 'children': ','.join(children), 'caption': caption})['id']
    for _ in range(30):  # wait until Instagram has processed the images
        status = call('GET', f'{API}/{carousel}', {'fields': 'status_code'}).get('status_code')
        if status == 'FINISHED': break
        if status == 'ERROR': sys.exit('::error::Instagram could not process the carousel.')
        time.sleep(10)
    media = call('POST', f'{API}/{user_id}/media_publish', {'creation_id': carousel})
    print(f"Published! Media id {media['id']} ✅")

if __name__ == '__main__':
    main()
