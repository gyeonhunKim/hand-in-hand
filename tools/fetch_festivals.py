"""Fetch festivals and events in Korea from the Korea Tourism Organization's TourAPI (data.go.kr) into src/data/festivals.json.

Runs in the deploy workflow before the build. Needs the TOURAPI_KEY secret (the data.go.kr "Decoding" key works best;
an "Encoding" key is decoded first). Without a key, or if the API fails, the previous file is kept, so the build never breaks.

Photos: only images marked KOGL Type 1 (cpyrhtDivCd == "Type1") are kept, credited to the Korea Tourism Organization.
English comes from EngService2, Korean from KorService2.
"""
import datetime as dt, json, os, pathlib, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/data/festivals.json'
BASE = 'https://apis.data.go.kr/B551011'
SERVICES = {'en': 'EngService2', 'ko': 'KorService2'}
KST = dt.timezone(dt.timedelta(hours=9))
AHEAD_DAYS = 75  # show what's on now and starting in the next ~2.5 months


def call(service, key, params):
    q = {'serviceKey': key, 'MobileOS': 'ETC', 'MobileApp': 'KChingu', '_type': 'json', **params}
    url = f'{BASE}/{service}/searchFestival2?' + urllib.parse.urlencode(q)
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'KChingu/1.0'}), timeout=30) as r:
        data = json.loads(r.read().decode('utf-8'))
    body = data.get('response', {}).get('body', {})
    items = (body.get('items') or {}).get('item') or []
    return (items if isinstance(items, list) else [items]), int(body.get('totalCount') or 0)


def fetch(lang, key, today):
    start = (today - dt.timedelta(days=120)).strftime('%Y%m%d')  # catch long festivals that started earlier
    rows, page = [], 1
    while page <= 5:
        items, total = call(SERVICES[lang], key, {'eventStartDate': start, 'arrange': 'A', 'numOfRows': 200, 'pageNo': page})
        rows += items
        if len(rows) >= total or not items: break
        page += 1
    out, horizon = [], today + dt.timedelta(days=AHEAD_DAYS)
    for it in rows:
        try:
            s = dt.datetime.strptime(str(it['eventstartdate']), '%Y%m%d').date()
            e = dt.datetime.strptime(str(it['eventenddate']), '%Y%m%d').date()
        except (KeyError, ValueError):
            continue
        if e < today or s > horizon: continue
        img = it.get('firstimage') or ''
        ok_img = img.startswith('http') and str(it.get('cpyrhtDivCd', '')).lower() == 'type1'
        out.append({
            'id': str(it.get('contentid', '')),
            'title': (it.get('title') or '').strip(),
            'addr': (it.get('addr1') or '').strip(),
            'start': s.isoformat(), 'end': e.isoformat(),
            'img': img.replace('http://', 'https://') if ok_img else '',
            'lat': float(it['mapy']) if it.get('mapy') else None,
            'lon': float(it['mapx']) if it.get('mapx') else None,
        })
    out.sort(key=lambda x: (x['start'], x['title']))
    return out


def main():
    key = os.environ.get('TOURAPI_KEY', '').strip()
    if not key:
        print('fetch_festivals: no TOURAPI_KEY, keeping the previous file'); return
    if '%' in key: key = urllib.parse.unquote(key)
    today = dt.datetime.now(KST).date()
    result = {'updated': dt.datetime.now(KST).isoformat(timespec='minutes')}
    for lang in SERVICES:
        try:
            result[lang] = fetch(lang, key, today)
        except Exception as e:  # keep the build alive; keep old data for this language
            print(f'fetch_festivals: {lang} failed: {e}', file=sys.stderr)
            try: result[lang] = json.loads(OUT.read_text(encoding='utf-8')).get(lang, [])
            except Exception: result[lang] = []
    if not result['en'] and not result['ko']:
        print('fetch_festivals: nothing fetched, keeping the previous file'); return
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"fetch_festivals: {len(result['en'])} en, {len(result['ko'])} ko")


if __name__ == '__main__':
    main()
