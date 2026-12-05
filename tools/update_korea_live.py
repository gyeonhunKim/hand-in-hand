"""Keep /kpop-korea-now/ fresh: Claude + web search finds K-pop events IN KOREA (concerts, fan meetings, pop-ups,
award shows, releases, festivals) and upcoming idol birthdays, and adds sourced ones to src/data/kpop-korea-live.json.

Only entries with an exact date and a source from an official channel or a major outlet are added. Events that ended
more than 14 days ago are removed. Runs twice a week from .github/workflows/korea-live.yml (needs ANTHROPIC_API_KEY).
  python3 tools/update_korea_live.py [--dry-run] [--max-searches 12]
"""
import argparse, datetime, json, os, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from update_concerts import BAD_HOSTS, MODEL  # same source rules and model

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'src/data/kpop-korea-live.json'
TYPES = {'concert', 'fanmeet', 'award', 'popup', 'release', 'festival'}

PROMPT = """Today is {today}. You keep a live list for foreign K-pop fans travelling to Korea: what is happening in K-pop
IN SOUTH KOREA between {today} and {until}.

Search the web (Korean and English sources) for:
- concerts and fan concerts in Korea (KSPO DOME, Gocheok Sky Dome, Inspire Arena, Jamsil, Olympic Hall, Busan…)
- fan meetings, idol pop-up stores and exhibitions in Seoul (The Hyundai Seoul, Seongsu, COEX…)
- award shows and year-end music festivals held in Korea, with venue
- big comebacks / album releases by well-known groups (release date in Korea)
- K-pop festivals in Korea
- idol birthdays (well-known members of popular groups) between {today} and {until}, if not already listed

ALREADY LISTED (who | start), don't repeat:
{known}
BIRTHDAYS ALREADY LISTED (MM-DD name): {bdays}

Rules:
- Exact dates only, no rumours or "planned". Source = official channel (agency, Weverse notice, official site, venue,
  official ticket seller) or a major outlet (Yonhap, Korea Herald, JoongAng, Korea Times, Soompi, Sports Kyunghyang,
  Newsis, Star News, Topstar News, Billboard). Never social media, resellers or wikis.
- Facts only, neutral wording. Nothing about dating, scandals, health or lawsuits.
- Write the description in English ("en") AND natural Korean ("ko"), each under 120 characters.

End with ONE ```json block: {{"events": [{{"type": one of concert|fanmeet|award|popup|release|festival, "start": "YYYY-MM-DD",
"end": "YYYY-MM-DD", "who": "artist or event name", "en": "...", "ko": "...", "place": "venue or \\"\\"", "area": "district, city or \\"\\"",
"source": "URL"}}], "birthdays": [{{"d": "MM-DD", "name": "stage name", "ko": "Korean stage name", "group": "group", "y": birth year,
"source": "URL"}}]}}. Empty lists if nothing new."""


def ok_source(u):
    from urllib.parse import urlparse
    h = urlparse(u or '').netloc.lower()
    return bool(h) and not any(b in h for b in BAD_HOSTS)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--max-searches', type=int, default=12)
    a = ap.parse_args()
    data = json.loads(DATA.read_text())
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()
    until = today + datetime.timedelta(days=30)
    before = len(data['events'])
    data['events'] = [e for e in data['events'] if datetime.date.fromisoformat(e.get('end') or e['start']) >= today - datetime.timedelta(days=14)]
    removed = before - len(data['events'])
    have = {(re.sub(r'[^a-z0-9]', '', e['who'].lower())[:12], e['start']) for e in data['events']}
    bday_have = {(b['d'], b['name'].lower()) for b in data['birthdays']}
    if not os.environ.get('ANTHROPIC_API_KEY'):
        print('ANTHROPIC_API_KEY is not set: nothing to do.'); return
    import anthropic
    client = anthropic.Anthropic()
    known = '\n'.join(f"{e['who']} | {e['start']}" for e in data['events'])
    bdays = ', '.join(f"{b['d']} {b['name']}" for b in data['birthdays'])
    messages = [{'role': 'user', 'content': PROMPT.format(today=today, until=until, known=known, bdays=bdays)}]
    for _ in range(6):
        resp = client.beta.messages.create(model=MODEL, max_tokens=16000, betas=['server-side-fallback-2026-07-01'], fallbacks='default',
            output_config={'effort': 'medium'}, tools=[{'type': 'web_search_20260318', 'name': 'web_search', 'max_uses': a.max_searches}], messages=messages)
        if resp.stop_reason != 'pause_turn': break
        messages.append({'role': 'assistant', 'content': resp.content})
    text = ''.join(b.text for b in resp.content if b.type == 'text')
    m = re.findall(r'```json\s*(.*?)```', text, re.S)
    if not m: raise SystemExit('no JSON block in answer')
    found = json.loads(m[-1])
    print('usage:', resp.usage.input_tokens, 'in /', resp.usage.output_tokens, 'out')
    added = 0
    for e in (found.get('events') or [])[:40]:
        try:
            s = datetime.date.fromisoformat(e['start']); en = datetime.date.fromisoformat(e.get('end') or e['start'])
        except (KeyError, ValueError, TypeError):
            print('  skip bad date', e.get('who')); continue
        if e.get('type') not in TYPES or not e.get('who') or not e.get('en') or not e.get('ko'): print('  skip fields', e.get('who')); continue
        if en < s or en < today or s > until or (en - s).days > 45: print('  skip range', e['who']); continue
        if not ok_source(e.get('source')): print('  skip source', e['who'], e.get('source')); continue
        k = (re.sub(r'[^a-z0-9]', '', e['who'].lower())[:12], e['start'])
        if k in have: continue
        have.add(k); added += 1
        item = {'type': e['type'], 'start': e['start'], 'end': e.get('end') or e['start'], 'who': e['who'].strip(), 'en': e['en'].strip(), 'ko': e['ko'].strip(),
                'place': (e.get('place') or '').strip(), 'area': (e.get('area') or '').strip(), 'source': e['source'].strip(), 'auto': True}
        data['events'].append({k2: v for k2, v in item.items() if v != ''}); print('  add', item['who'], item['start'], item['source'])
    for b in (found.get('birthdays') or [])[:30]:
        if not (isinstance(b.get('d'), str) and re.fullmatch(r'\d\d-\d\d', b['d']) and b.get('name') and b.get('group') and ok_source(b.get('source'))): continue
        if (b['d'], b['name'].lower()) in bday_have: continue
        bday_have.add((b['d'], b['name'].lower())); added += 1
        data['birthdays'].append({k2: b[k2] for k2 in ('d', 'name', 'ko', 'group', 'y', 'source') if b.get(k2)}); print('  add birthday', b['d'], b['name'])
    print(f'removed {removed}, added {added}')
    if a.dry_run or not (added or removed): return
    data['events'].sort(key=lambda e: (e['start'], e['who']))
    data['updated'] = today.isoformat()
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
