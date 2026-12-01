"""Fetch the latest K-entertainment headlines from public RSS feeds into src/data/news.json.
Only headline, link, source and time are kept: we link to the original article and never copy it.
Runs in the deploy workflow before the build; if every feed fails, the previous file is kept."""
import html, json, pathlib, re, sys, urllib.request, email.utils, datetime as dt
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/data/news.json'
FEEDS = {
    'en': [('Soompi', 'https://www.soompi.com/feed'),
           ('Yonhap', 'https://en.yna.co.kr/RSS/culture.xml'),
           ('The Korea Times', 'https://www.koreatimes.co.kr/www/rss/entertainment.xml'),
           ('Korea.net', 'https://www.korea.net/koreanet/rss/news/2')],
    'ko': [('연합뉴스', 'https://www.yna.co.kr/rss/entertainment.xml')],
}
UA = {'User-Agent': 'Mozilla/5.0 (compatible; KChinguNews/1.0; +https://kchingu.net)'}

def parse_date(s):
    if not s: return None
    try: return email.utils.parsedate_to_datetime(s).astimezone(dt.timezone.utc)
    except Exception: pass
    try: return dt.datetime.fromisoformat(s.replace('Z', '+00:00')).astimezone(dt.timezone.utc)
    except Exception: return None

def fetch(source, url):
    raw = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20).read()
    root = ET.fromstring(raw); items = []
    for it in root.iter():
        tag = it.tag.split('}')[-1]
        if tag not in ('item', 'entry'): continue
        get = lambda n: next((c for c in it if c.tag.split('}')[-1] == n), None)
        t = get('title'); l = get('link')
        d = next((e for e in (get('pubDate'), get('published'), get('updated'), get('date')) if e is not None), None)  # (Elements without children are falsy)
        link = (l.get('href') or l.text) if l is not None else None
        title = html.unescape(html.unescape(re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', (t.text or '') if t is not None else '')))).strip()
        when = parse_date(d.text if d is not None else None)
        if title.startswith(('[인사]', '[부고]', '[게시판]')): continue
        if title and link and when: items.append({'title': title[:160], 'link': link.strip(), 'source': source, 'date': when.isoformat()})
    return items

def main():
    now = dt.datetime.now(dt.timezone.utc); out = {'updated': now.isoformat()}; total = 0
    for lang, feeds in FEEDS.items():
        items = []
        for source, url in feeds:
            try:
                got = fetch(source, url); items += got; print(f'news[{lang}] {source}: {len(got)}')
            except Exception as e:
                print(f'news[{lang}] {source}: failed ({type(e).__name__})')
        fresh = [i for i in items if (now - dt.datetime.fromisoformat(i['date'])).days < 4]
        seen, uniq = set(), []
        for i in sorted(fresh, key=lambda i: i['date'], reverse=True):
            if i['title'] not in seen: seen.add(i['title']); uniq.append(i)
        out[lang] = uniq[:30]; total += len(out[lang])
    if total == 0 and OUT.exists():
        print('news: nothing fetched, keeping the previous file'); return
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1)); print(f'news: {total} headlines')
    # Daily archive: the first run of each (UTC) day keeps that day's headlines as a permanent page.
    day = OUT.parent / 'news-archive' / f'{now:%Y-%m-%d}.json'
    if not day.exists() and total:
        day.parent.mkdir(exist_ok=True)
        day.write_text(json.dumps({'date': f'{now:%Y-%m-%d}', 'en': out['en'][:15], 'ko': out['ko'][:15]}, ensure_ascii=False, indent=1))
        print(f'news: archived {day.name}')

if __name__ == '__main__':
    main()
