"""Fetch festivals and events in Korea from the Korea Tourism Organization's TourAPI (data.go.kr) into src/data/festivals.json.

Runs in the deploy workflow before the build. Needs the TOURAPI_KEY secret (the data.go.kr "Decoding" key works best;
an "Encoding" key is decoded first). Without a key, or if the API fails, the previous file is kept, so the build never breaks.

Photos: only images marked KOGL Type 1 or Type 3 are kept (most festival photos are Type 3: no changes allowed), with
the type stored so the page can credit it. The page shows them unaltered (scaled only, never cropped) and not as thumbnails.
English comes from EngService2, Korean from KorService2.
"""
import datetime as dt, json, os, pathlib, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/data/festivals.json'
BASE = 'https://apis.data.go.kr/B551011'
SERVICES = {'en': 'EngService2', 'ko': 'KorService2'}
KST = dt.timezone(dt.timedelta(hours=9))
OK_TYPES = {'type1', 'type3'}
AHEAD_DAYS = 75  # show what's on now and starting in the next ~2.5 months


def call(service, key, params, op='searchFestival2'):
    q = {'serviceKey': key, 'MobileOS': 'ETC', 'MobileApp': 'KChingu', '_type': 'json', **params}
    url = f'{BASE}/{service}/{op}?' + urllib.parse.urlencode(q)
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'KChingu/1.0'}), timeout=30) as r:
        data = json.loads(r.read().decode('utf-8'))
    body = data.get('response', {}).get('body', {})
    items = (body.get('items') or {}).get('item') or []
    return (items if isinstance(items, list) else [items]), int(body.get('totalCount') or 0)


def type1_image(lang, key, cid, cache, budget):
    """First KOGL Type 1/3 image [url, type] of a festival via detailImage2, cached by content id (keeps us inside the daily quota)."""
    if cid in cache and isinstance(cache[cid], list): return cache[cid]
    if budget[0] <= 0: return ['', '']
    budget[0] -= 1
    try:
        items, _ = call(SERVICES[lang], key, {'contentId': cid, 'imageYN': 'Y', 'numOfRows': 20, 'pageNo': 1}, op='detailImage2')
    except Exception:
        return ['', '']  # not cached: try again next run
    hit = next((i for i in items if str(i.get('cpyrhtDivCd', '')).lower() in OK_TYPES and i.get('originimgurl')), None)
    cache[cid] = [hit['originimgurl'].replace('http://', 'https://'), hit['cpyrhtDivCd']] if hit else ['', '']
    return cache[cid]


def fetch(lang, key, today, cache):
    start = (today - dt.timedelta(days=120)).strftime('%Y%m%d')  # catch long festivals that started earlier
    rows, page = [], 1
    while page <= 5:
        items, total = call(SERVICES[lang], key, {'eventStartDate': start, 'arrange': 'A', 'numOfRows': 200, 'pageNo': page})
        rows += items
        if len(rows) >= total or not items: break
        page += 1
    out, horizon, budget = [], today + dt.timedelta(days=AHEAD_DAYS), [40]
    for it in rows:
        try:
            s = dt.datetime.strptime(str(it['eventstartdate']), '%Y%m%d').date()
            e = dt.datetime.strptime(str(it['eventenddate']), '%Y%m%d').date()
        except (KeyError, ValueError):
            continue
        if e < today or s > horizon: continue
        img, typ = it.get('firstimage') or '', str(it.get('cpyrhtDivCd', ''))
        if not (img.startswith('http') and typ.lower() in OK_TYPES):
            # licence not given in the list: ask detailImage2 (cached); otherwise no photo
            img, typ = type1_image(lang, key, str(it.get('contentid', '')), cache, budget) if it.get('contentid') and img else ['', '']
        ok_img = img.startswith('http')
        out.append({
            'id': str(it.get('contentid', '')),
            'title': (it.get('title') or '').strip(),
            'addr': (it.get('addr1') or '').strip(),
            'start': s.isoformat(), 'end': e.isoformat(),
            'img': img.replace('http://', 'https://') if ok_img else '',
            'imgType': typ.title().replace('type', 'Type') if ok_img else '',
            'lat': float(it['mapy']) if it.get('mapy') else None,
            'lon': float(it['mapx']) if it.get('mapx') else None,
        })
    out.sort(key=lambda x: (x['start'], x['title']))
    return out


def main():
    base = os.environ.get('TOURAPI_KEY', '').strip()
    keys = {'ko': base, 'en': os.environ.get('TOURAPI_EN_KEY', '').strip() or base}
    if not any(keys.values()):
        print('fetch_festivals: no TOURAPI_KEY / TOURAPI_EN_KEY, keeping the previous file'); return
    keys = {k: urllib.parse.unquote(v) if '%' in v else v for k, v in keys.items()}
    today = dt.datetime.now(KST).date()
    try: old = json.loads(OUT.read_text(encoding='utf-8'))
    except Exception: old = {}
    result = {'updated': dt.datetime.now(KST).isoformat(timespec='minutes'), 'imgcache': {}}
    for lang in SERVICES:
        cache = dict((old.get('imgcache') or {}).get(lang, {}))
        try:
            if not keys[lang]: raise RuntimeError('no key')
            result[lang] = fetch(lang, keys[lang], today, cache)
        except Exception as e:  # keep the build alive; keep old data for this language
            print(f'fetch_festivals: {lang} failed: {e}', file=sys.stderr)
            result[lang] = old.get(lang, [])
        live = {f['id'] for f in result[lang]}
        result['imgcache'][lang] = {k: v for k, v in cache.items() if k in live}
    if not result['en'] and not result['ko']:
        print('fetch_festivals: nothing fetched, keeping the previous file'); return
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('fetch_festivals: ' + ', '.join(f"{l} {len(result[l])} ({sum(1 for f in result[l] if f['img'])} with KOGL photo)" for l in SERVICES))


if __name__ == '__main__':
    main()
