#!/usr/bin/env python3
"""Fill missing bias world cup photos from Wikimedia Commons (free licences only).

Reads src/data/bias-photos-todo.json: { "<item id>": {"file": "File:..."} or {"names": [...], "group": [...], "exclude": [...]} }.
For each item it uses the given file, or searches Commons for a single-person file whose title has one of `names` and one of `group`
(and none of `exclude`, i.e. the other members). Only CC0 / public domain / CC BY / CC BY-SA files are taken. The photo is saved as
public/photos/cc-bias-<item>.webp (max 960 px wide), credited in src/data/bias-photos.json, and removed from the todo list.
Items with no usable file stay in the todo list (the game shows a name card for them).

Runs in GitHub Actions (.github/workflows/bias-photos.yml) because Commons rate-limits some shared IPs; works locally too:
    python3 tools/fetch_bias_photos.py [--dry-run]
After it ran, look at every new photo: it must show that one member, clearly, with no watermark.
"""
import html, io, json, re, sys, time, unicodedata, urllib.parse, urllib.request
from PIL import Image

API = 'https://commons.wikimedia.org/w/api.php'
UA = 'KChinguPhotoBot/1.0 (https://kchingu.net/about/)'
TODO, PHOTOS = 'src/data/bias-photos-todo.json', 'src/data/bias-photos.json'
FREE = re.compile(r'^(cc0|public domain|pd\b|cc by(-sa)? \d(\.\d)?( [a-z]+)?$)', re.I)
BAD = re.compile(r'logo|signature|autograph|album|cover|poster|wordmark|textlogo|\.svg$|\.gif$|\.tiff?$|\.pdf$|\.webm$|\.ogv$', re.I)
DRY = '--dry-run' in sys.argv


def get(params, tries=6):
    url = API + '?' + urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': 2})
    return json.loads(fetch(url, tries))


def fetch(url, tries=6):
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or n == tries - 1:
                raise
            time.sleep(10 * (n + 1))
    raise RuntimeError('unreachable')


def norm(s):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return ' ' + re.sub(r'[^a-z0-9.]+', ' ', s.replace('_', ' ')).strip() + ' '


def has(title, words):
    t = norm(title)
    return any(norm(w) in t for w in words)


def info(titles):
    r = get({'action': 'query', 'titles': '|'.join(titles), 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 960,
             'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|Artist|Credit'})
    return {p['title']: p['imageinfo'][0] for p in r['query']['pages'] if p.get('imageinfo')}


def free(ii):
    m = ii.get('extmetadata', {})
    return bool(FREE.match(m.get('LicenseShortName', {}).get('value', '').strip()))


def search(spec):
    # Every name spelling x group spelling (plus the bare full names); the first query alone misses many files.
    qs = [f'{n} {g}' for n in spec['names'] for g in spec['group']] + spec.get('full', [])
    titles = []
    for q in qs[:8]:
        r = get({'action': 'query', 'list': 'search', 'srsearch': q, 'srnamespace': 6, 'srlimit': 50, 'srprop': ''})
        titles += [x['title'] for x in r['query']['search'] if x['title'] not in titles]
        time.sleep(1)
    ok = [t for t in titles if not BAD.search(t) and has(t, spec['names']) and (has(t, spec['group']) or has(t, spec.get('full', [])) or spec.get('loose'))
          and not has(t, spec.get('exclude', [])) and not re.search(r'\b(and|with|&|x)\b.*\b(and|with|&)\b', norm(t)) and ' and ' not in norm(t) and ' & ' not in t]
    if not ok:
        # Show what Commons has, so a person can pick a `file` by hand.
        print('  candidates:', ' | '.join(t for t in titles if has(t, spec['names']))[:1500] or '-')
        return None, None
    best = None
    for t, ii in info(ok[:40]).items():
        if not free(ii):
            continue
        w, h = ii['width'], ii['height']
        yrs = re.findall(r'20\d\d', t)  # newer photos win ties
        score = (2 if h >= w else 0) + (1 if w >= 900 else 0) + (1 if 'cropped' in t.lower() else 0) + ((int(yrs[-1]) - 2000) / 100 if yrs else 0)
        if best is None or score > best[0]:
            best = (score, t, ii)
    if not best:
        print('  candidates (not free):', ' | '.join(ok)[:1500])
    return (best[1], best[2]) if best else (None, None)


def author(ii):
    m = ii.get('extmetadata', {})
    a = re.sub(r'<[^>]+>', '', html.unescape(m.get('Artist', {}).get('value', ''))).strip()
    return re.sub(r'\s+', ' ', a)[:80] or 'Wikimedia Commons contributor'


def main():
    todo = json.load(open(TODO, encoding='utf-8'))
    photos = json.load(open(PHOTOS, encoding='utf-8'))
    done, failed = [], []
    for item, spec in list(todo.items()):
        if item.startswith('_') or item in photos:
            continue
        try:
            if spec.get('file'):
                t = spec['file'] if spec['file'].startswith('File:') else 'File:' + spec['file']
                ii = info([t]).get(t)
                if ii and not free(ii):
                    print('not free:', item, t); ii = None
                if not ii and spec.get('names'):
                    t, ii = search(spec)
            else:
                t, ii = search(spec)
            if not ii:
                failed.append(item); print('none:', item); continue
            src = f'/photos/cc-bias-{item.replace("--", "-")}.webp'
            if not DRY:
                im = Image.open(io.BytesIO(fetch(ii.get('thumburl') or ii['url']))).convert('RGB')
                if im.width > 960:
                    im = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
                im.save('public' + src, 'WEBP', quality=80, method=6)
            m = ii['extmetadata']
            photos[item] = {'src': src, 'author': author(ii), 'file': ii['descriptionurl'],
                            'licence': m['LicenseShortName']['value'].strip(), 'licenceUrl': m.get('LicenseUrl', {}).get('value', '')}
            del todo[item]
            done.append(item); print('ok:', item, '<-', t, '|', photos[item]['licence'], '|', photos[item]['author'])
            time.sleep(2)
        except Exception as e:  # keep going; the item stays in the todo list
            failed.append(item); print('error:', item, e)
    if not DRY:
        json.dump(photos, open(PHOTOS, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(PHOTOS, 'a').write('\n')
        json.dump(todo, open(TODO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(TODO, 'a').write('\n')
    print(f'\n{len(done)} added, {len(failed)} left: {", ".join(failed)}')


if __name__ == '__main__':
    main()
