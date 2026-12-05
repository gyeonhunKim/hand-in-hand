"""Find newly announced K-pop concerts worldwide with Claude + web search and add them to src/data/concerts.json.

Only shows with an exact date, a city and a source from an official channel or a major outlet are added.
Nothing is changed or deleted except shows that ended more than 30 days ago (tidy-up).
Runs weekly from .github/workflows/concerts.yml (needs ANTHROPIC_API_KEY). Usage:
  python3 tools/update_concerts.py [--dry-run] [--max-searches 15]
"""
import argparse, datetime, json, os, pathlib, re, sys
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'src/data/concerts.json'
MODEL = os.environ.get('CONCERTS_MODEL', 'claude-sonnet-5-5')
# Sources we never accept (resellers, social media, user-edited pages).
BAD_HOSTS = ('twitter.com', 'x.com', 'instagram.com', 'facebook.com', 'tiktok.com', 'reddit.com', 'stubhub', 'viagogo', 'vividseats',
             'seatgeek', 'ticketswap', 'namu.wiki', 'wikipedia.org', 'fandom.com', 'pinterest', 'youtube.com', 'threads.net')
COUNTRIES = set('KR JP TW HK MO CN TH MY SG ID PH VN AU NZ IN GB IE NL BE DE FR ES PT IT CH AT PL CZ HU SE DK NO FI US CA MX BR CL AR PE CO AE SA QA TR'.split())

PROMPT = """Today is {today}. You keep a calendar of K-pop concerts worldwide for a fan site.
Search the web for K-pop concerts (Korean idol groups and soloists: concerts, world tours, fan concerts in arenas or stadiums)
that were ANNOUNCED or got new dates recently and take place between {today} and {until}, in any country (Korea, Japan, Asia,
Europe, the Americas, Oceania). Prioritise big names and new tours.

These shows are ALREADY in the calendar (artist | city | first date), don't return them again:
{known}

Rules:
- Only include a show if a source states the artist, the city and the exact date(s). No "TBA", no rumours, no reports of
  "planned" tours without dates.
- The source must be the official channel (agency, Weverse, official site, venue, official ticket seller, tour promoter) or a
  major outlet (Yonhap, Korea Herald, Korea JoongAng Daily, Korea Times, Soompi, Billboard, Variety, NME, Rolling Stone,
  Sports Kyunghyang, Newsis, Star News, Topstar News, Ticketmaster/Live Nation news). Never social media, resellers or wikis.
- One entry per city run (e.g. three nights in one city = one entry with start and end).
- Use the city's usual English name and the 2-letter ISO country code.

When you are done searching, end your answer with ONE JSON block in ```json fences: a list of objects with keys
artist, tour, start (YYYY-MM-DD), end (YYYY-MM-DD), city, country, venue ("" if unknown), source (URL). Return [] if nothing new."""


def key(e):
    return (re.sub(r'[^a-z0-9]', '', e['artist'].lower()), re.sub(r'[^a-z]', '', e['city'].lower().split(',')[0]), e['start'])


def valid(e, today, until):
    try:
        if not all(isinstance(e.get(k), str) and e[k].strip() for k in ('artist', 'start', 'city', 'country', 'source')): return 'missing field'
        s = datetime.date.fromisoformat(e['start']); en = datetime.date.fromisoformat(e.get('end') or e['start'])
    except ValueError:
        return 'bad date'
    if en < s or en < today or s > until or (en - s).days > 14: return 'date out of range'
    if e['country'].upper() not in COUNTRIES: return 'unknown country'
    host = urlparse(e['source']).netloc.lower()
    if not host or any(b in host for b in BAD_HOSTS): return 'source not allowed'
    return None


def ask_claude(known, today, until, max_searches):
    import anthropic
    client = anthropic.Anthropic()
    messages = [{'role': 'user', 'content': PROMPT.format(today=today, until=until, known=known)}]
    for _ in range(6):  # pause_turn: let the server-side search loop continue
        resp = client.beta.messages.create(
            model=MODEL, max_tokens=16000, betas=['server-side-fallback-2026-07-01'], fallbacks='default',
            output_config={'effort': 'medium'},
            tools=[{'type': 'web_search_20260318', 'name': 'web_search', 'max_uses': max_searches}],
            messages=messages)
        if resp.stop_reason != 'pause_turn': break
        messages.append({'role': 'assistant', 'content': resp.content})
    if resp.stop_reason == 'refusal':
        raise RuntimeError('refused')
    text = ''.join(b.text for b in resp.content if b.type == 'text')
    m = re.findall(r'```json\s*(.*?)```', text, re.S)
    if not m:
        raise RuntimeError('no JSON block in answer')
    print('usage:', resp.usage.input_tokens, 'in /', resp.usage.output_tokens, 'out')
    return json.loads(m[-1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--max-searches', type=int, default=15)
    a = ap.parse_args()
    data = json.loads(DATA.read_text())
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()
    until = today + datetime.timedelta(days=365)
    # Tidy up: drop shows that ended more than 30 days ago.
    before = len(data['concerts'])
    data['concerts'] = [c for c in data['concerts'] if datetime.date.fromisoformat(c['end']) >= today - datetime.timedelta(days=30)]
    removed = before - len(data['concerts'])
    have = {key(c) for c in data['concerts']}
    known = '\n'.join(f"{c['artist']} | {c['city']} | {c['start']}" for c in data['concerts'])
    if not os.environ.get('ANTHROPIC_API_KEY'):
        print('ANTHROPIC_API_KEY is not set: nothing to do.'); return
    found = ask_claude(known, today, until, a.max_searches)
    added = []
    for e in found[:60]:
        why = valid(e, today, until)
        if why: print('  skip', e.get('artist'), e.get('city'), e.get('start'), '-', why); continue
        e = {'artist': e['artist'].strip(), 'tour': (e.get('tour') or '').strip(), 'start': e['start'], 'end': e.get('end') or e['start'],
             'city': e['city'].strip(), 'country': e['country'].upper(), 'venue': (e.get('venue') or '').strip(), 'source': e['source'].strip(), 'auto': True}
        e = {k: v for k, v in e.items() if v not in ('', None)}
        if key(e) in have: continue
        have.add(key(e)); added.append(e); print('  add', e['artist'], e['city'], e['start'], e['source'])
    print(f'removed {removed} old, added {len(added)} new')
    if a.dry_run or not (added or removed): return
    data['concerts'] = sorted(data['concerts'] + added, key=lambda c: (c['start'], c['artist']))
    data['updated'] = today.isoformat()
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
