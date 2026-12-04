"""Fetch the iTunes Store K-Pop genre chart (top songs, genre 51) for several countries into src/data/kpop-charts.json.

Free public Apple RSS feed, no key needed. Only rank, artist, song title and the Apple link are kept (no cover art).
A "global" list is computed from all countries: a song scores (51 - rank) in every country where it charts.
Runs in the deploy workflow before the build; if every feed fails, the previous file is kept, so the build never breaks.
"""
import datetime as dt, json, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/data/kpop-charts.json'
COUNTRIES = ['us', 'gb', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'hu', 'se', 'jp', 'ph', 'id', 'br', 'mx', 'au', 'ca']
LIMIT = 50
URL = 'https://itunes.apple.com/{cc}/rss/topsongs/limit={n}/genre=51/json'


def key(artist, title):
    t = re.sub(r'\s*[\(\[].*?[\)\]]', '', title.lower())  # drop "(feat. …)", "[Remix]"
    return re.sub(r'\W+', '', artist.lower().split(',')[0].split('&')[0]) + '|' + re.sub(r'\W+', '', t)


def fetch(cc):
    req = urllib.request.Request(URL.format(cc=cc, n=LIMIT), headers={'User-Agent': 'KChingu/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        entries = json.loads(r.read().decode('utf-8'))['feed'].get('entry') or []
    entries = entries if isinstance(entries, list) else [entries]
    out = []
    for i, e in enumerate(entries, 1):
        out.append({'rank': i, 'artist': e['im:artist']['label'], 'title': e['im:name']['label'],
                    'url': e.get('id', {}).get('label', '').split('?')[0]})
    return out


def main():
    charts = {}
    for cc in COUNTRIES:
        try:
            rows = fetch(cc)
            if rows: charts[cc] = rows
        except Exception as ex:
            print(f'{cc}: {ex}', file=sys.stderr)
    if len(charts) < 3:
        print('too few charts fetched, keeping the previous file', file=sys.stderr)
        return
    score = {}
    for cc, rows in charts.items():
        for r in rows:
            k = key(r['artist'], r['title'])
            s = score.setdefault(k, {'artist': r['artist'], 'title': r['title'], 'url': r['url'], 'score': 0, 'countries': 0, 'best': 99})
            s['score'] += LIMIT + 1 - r['rank']
            s['countries'] += 1
            s['best'] = min(s['best'], r['rank'])
    glob = sorted(score.values(), key=lambda s: (-s['score'], s['best']))[:30]
    data = {'updated': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'source': 'iTunes Store K-Pop chart',
            'global': glob, 'countries': {cc: rows[:20] for cc, rows in charts.items()}}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(charts)} countries, {len(glob)} global songs')


if __name__ == '__main__':
    main()
