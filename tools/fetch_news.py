"""Fetch the latest K-entertainment headlines from public RSS feeds into src/data/news.json.
Only headline, link, source and time are kept: we link to the original article and never copy it.
Runs in the deploy workflow before the build; if every feed fails, the previous file is kept."""
import html, json, pathlib, re, sys, urllib.request, email.utils, datetime as dt
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/data/news.json'
# (source, url, filter): filter=None keeps everything; otherwise a headline must match one of the topic keyword lists.
FEEDS = {
    'en': [('Soompi', 'https://www.soompi.com/feed', None),
           ('Yonhap', 'https://en.yna.co.kr/RSS/culture.xml', 'kpop+travel'),
           ('The Korea Times', 'https://www.koreatimes.co.kr/www/rss/entertainment.xml', None),
           ('Korea.net', 'https://www.korea.net/koreanet/rss/news/2', 'kpop+travel')],
    'ko': [('연합뉴스', 'https://www.yna.co.kr/rss/entertainment.xml', 'kpop'),
           ('연합뉴스', 'https://www.yna.co.kr/rss/culture.xml', 'travel')],
}
TOPICS = {
    'kpop': re.compile(r'K-?pop|K-?drama|idol|BTS|BLACKPINK|Stray Kids|SEVENTEEN|NewJeans|aespa|TWICE|EXO|IVE|ENHYPEN|TXT|ATEEZ|LE SSERAFIM|'
                       r'Hallyu|Korean Wave|K-?culture|K-?beauty|Netflix|concert|album|singer|actor|actress|drama|webtoon|'
                       r'케이팝|K팝|아이돌|가요|컴백|음원|앨범|콘서트|월드투어|투어|드라마|배우|가수|팬|빌보드|차트|뮤직비디오|예능|웹툰|한류|K-?뷰티|넷플릭스|OST|걸그룹|보이그룹|데뷔|소속사|엔터|뮤지션|음악|K-?컬처', re.I),
    'travel': re.compile(r'touris|travel|visitor|festival|K-?ETA|visa|airport|Jeju|Busan|Gyeongju|palace|hanok|temple stay|K-?food|'
                         r'여행|관광|관광객|외국인 관광|축제|명소|여행지|공항|제주|부산|경주|고궁|궁궐|한옥|템플스테이|K-?푸드|맛집|방한|입국', re.I),
}
# Headlines we never want on a fan/travel site (crime, court cases, deaths, politics).
BLOCK = re.compile(r'혐의|재판|기소|구속|검찰|경찰|고소|고발|별세|사망|숨져|부고|음주|마약|폭행|성추행|사기|논란|사과|이혼|정부|尹|李|대통령|국회|의원|'
                   r'arrest|indict|court|trial|prosecut|police|died|death|dies|scandal|apolog|lawsuit|sued|DUI|drug|assault|divorce|president|minister|lawmaker', re.I)

def keep(title, flt):
    if BLOCK.search(title): return False
    if not flt: return True
    return any(TOPICS[t].search(title) for t in flt.split('+'))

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
        for source, url, flt in feeds:
            try:
                got = fetch(source, url); kept = [i for i in got if keep(i['title'], flt)]; items += kept
                print(f'news[{lang}] {source} ({flt or "all"}): {len(kept)}/{len(got)}')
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
