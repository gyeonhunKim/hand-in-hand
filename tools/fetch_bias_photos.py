#!/usr/bin/env python3
"""Fill missing bias world cup photos from Wikimedia Commons (free licences only).

Reads src/data/bias-photos-todo.json: { "<item id>": {"file": "File:..."} or {"names": [...], "group": [...], "exclude": [...]} }.
For each item it uses the given file, or searches Commons for a single-person file whose title has one of `names` and one of `group`
(and none of `exclude`, i.e. the other members). Only CC0 / public domain / CC BY / CC BY-SA files are taken. The photo is saved as
public/photos/cc-bias-<item>.webp (max 960 px wide), credited in src/data/bias-photos.json, and removed from the todo list.
Items with no usable file stay in the todo list (the game shows a name card for them).

Extra photos (a different photo each new game): {"more": N, "skip": ["File:..."]} on an item that already has a photo adds up to N more
free-licensed single-person files from the member's Commons category (found from the categories of their current photo; set "cat"
to override) or, failing that, from a search. One file per photo set (title minus trailing numbers), newest first, portrait first.
Saved as public/photos/cc-bias-<item>-<n>.webp and listed under "more" of the item in bias-photos.json. "skip" lists files that were
checked and rejected by eye, so a re-run does not take them again. "loose": true also takes search results, files in the member's
own category whose title doesn't name them, and wider photos (for members with few photos; check these by eye even more carefully).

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
    q = f'{spec["names"][0]} {spec["group"][0]}'
    r = get({'action': 'query', 'list': 'search', 'srsearch': q, 'srnamespace': 6, 'srlimit': 50, 'srprop': ''})
    titles = [x['title'] for x in r['query']['search']]
    ok = [t for t in titles if not BAD.search(t) and has(t, spec['names']) and (has(t, spec['group']) or has(t, spec.get('full', [])))
          and not has(t, spec.get('exclude', [])) and not re.search(r'\b(and|with|&|x)\b.*\b(and|with|&)\b', norm(t)) and ' and ' not in norm(t) and ' & ' not in t]
    if not ok:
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
    return (best[1], best[2]) if best else (None, None)


def members():
    g = json.load(open('src/data/artist-members.json', encoding='utf-8'))['groups']
    slug = lambda x: re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', x).encode('ascii', 'ignore').decode().lower()))
    return {f'{gid}--{slug(m["name"])}': (m['name'], [o['name'] for o in ms if o['name'] != m['name']], gid) for gid, ms in g.items() for m in ms}


def squash(s):
    return norm(s).replace(' ', '').replace('.', '')


def hasname(title, names):
    """Like has(), but also finds names written with or without spaces/hyphens (Mingyu = Kim Min-gyu), for names of 5+ letters."""
    return has(title, names) or any(len(squash(n)) >= 5 and squash(n) in squash(title) for n in names)


def setkey(title):
    """Photo set of a file: its title without extension, trailing numbers, dates and crop marks."""
    t = re.sub(r'\.[a-z]+$', '', title[5:].lower())
    t = re.sub(r'\(cropped\)|cropped|\(\d+\)|[\s_,-]+\d{1,3}$', '', t)
    return re.sub(r'[\s_,-]+\d{1,3}$', '', t).strip()


def more(item, spec, entry, who):
    name, others, gid = who
    cur = 'File:' + urllib.parse.unquote(entry['file'].split('File:')[1]).replace('_', ' ')
    have = {cur} | {'File:' + urllib.parse.unquote(x['file'].split('File:')[1]).replace('_', ' ') for x in entry.get('more', [])}
    skip = set(spec.get('skip', [])) | have
    cats = [spec['cat']] if spec.get('cat') else []
    if not cats:
        r = get({'action': 'query', 'titles': cur, 'prop': 'categories', 'cllimit': 100, 'clshow': '!hidden'})
        cats = [c['title'] for p in r['query']['pages'] for c in p.get('categories', []) if hasname(c['title'], [name])]
    # "Category:Joshua Hong in 2024" -> also the person's own category, which holds the other years.
    cats += [c2 for c in cats if (c2 := re.sub(r' in (19|20)\d\d$', '', c)) != c and c2 not in cats]
    cats.sort(key=lambda c: bool(re.search(r' in (19|20)\d\d$', c)))  # person's own category first
    names = [name] + [re.sub(r'\s*\(.*?\)| in (19|20)\d\d$', '', c[9:]) for c in cats]
    titles = []
    for c in cats[:4]:
        r = get({'action': 'query', 'list': 'categorymembers', 'cmtitle': c, 'cmtype': 'file|subcat', 'cmlimit': 500})
        for x in r['query']['categorymembers']:
            if x['ns'] == 6: titles.append(x['title'])
            elif x['ns'] == 14 and hasname(x['title'], names) and len(titles) < 400:
                sub = get({'action': 'query', 'list': 'categorymembers', 'cmtitle': x['title'], 'cmtype': 'file', 'cmlimit': 200})
                titles += [y['title'] for y in sub['query']['categorymembers']]
    incat = set(titles)
    if not titles or spec.get('loose'):
        r = get({'action': 'query', 'list': 'search', 'srsearch': f'{name} {gid.replace("-", " ")}', 'srnamespace': 6, 'srlimit': 50, 'srprop': ''})
        titles += [x['title'] for x in r['query']['search'] if has(x['title'], [gid.replace('-', ' ')]) or (spec.get('loose') and hasname(x['title'], [name]))]
    exclude = [o for o in others if len(o) > 2] + spec.get('exclude', [])
    ok = [t for t in dict.fromkeys(titles) if t not in skip and not BAD.search(t) and re.search(r'\.(jpe?g|png|webp)$', t, re.I)
          and (hasname(t, names) or (spec.get('loose') and t in incat and len(cats) == 1)) and not has(t, exclude) and ' and ' not in norm(t) and ' & ' not in t and ' with ' not in norm(t)]
    sets = {setkey(t) for t in have}
    picks = []
    for i in range(0, min(len(ok), 150), 40):
        for t, ii in info(ok[i:i + 40]).items():
            w, h = ii['width'], ii['height']
            if not free(ii) or w < 500 or h < w * (0.6 if spec.get('loose') else 0.75):
                continue
            yrs = re.findall(r'20\d\d', t)
            picks.append(((int(yrs[-1]) if yrs else 2000) + (0.5 if h >= w else 0) + (0.3 if 'cropped' in t.lower() else 0), t, ii))
        time.sleep(1)
    print(f'  {item}: categories {cats}, {len(titles)} files, {len(ok)} named, {len(picks)} free + big enough')
    out = []
    for _, t, ii in sorted(picks, key=lambda x: -x[0]):
        if len(out) >= spec['more'] or setkey(t) in sets:
            continue
        sets.add(setkey(t)); out.append((t, ii))
    return out


def save(ii, src):
    if DRY:
        return
    im = Image.open(io.BytesIO(fetch(ii.get('thumburl') or ii['url']))).convert('RGB')
    if im.width > 960:
        im = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
    im.save('public' + src, 'WEBP', quality=80, method=6)


def credit(ii, src):
    m = ii['extmetadata']
    return {'src': src, 'author': author(ii), 'file': ii['descriptionurl'],
            'licence': m['LicenseShortName']['value'].strip(), 'licenceUrl': m.get('LicenseUrl', {}).get('value', '')}


def author(ii):
    m = ii.get('extmetadata', {})
    a = re.sub(r'<[^>]+>', '', html.unescape(m.get('Artist', {}).get('value', ''))).strip()
    return re.sub(r'\s+', ' ', a)[:80] or 'Wikimedia Commons contributor'


def main():
    todo = json.load(open(TODO, encoding='utf-8'))
    photos = json.load(open(PHOTOS, encoding='utf-8'))
    done, failed = [], []
    who = members()
    for item, spec in list(todo.items()):
        if item.startswith('_'):
            continue
        if spec.get('more') and item in photos:
            try:
                got = more(item, spec, photos[item], who.get(item, (item.split('--')[-1].replace('-', ' '), [], item.split('--')[0])))
                lst = photos[item].setdefault('more', [])
                for t, ii in got:
                    n = len(lst) + 2
                    src = f'/photos/cc-bias-{item.replace("--", "-")}-{n}.webp'
                    save(ii, src); lst.append(credit(ii, src)); time.sleep(1)
                    print('more:', item, n, '<-', t, '|', lst[-1]['licence'], '|', lst[-1]['author'])
                if not lst:
                    del photos[item]['more']
                print(f'more done: {item}: {len(got)} new, {1 + len(lst)} photos in all')
                del todo[item]; done.append(item)
            except Exception as e:
                failed.append(item); print('error:', item, e)
            time.sleep(2)
            continue
        if item in photos:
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
