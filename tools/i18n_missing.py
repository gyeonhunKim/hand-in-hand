#!/usr/bin/env python3
"""List component strings (tx('English', '한국어')) that have no translation in src/i18n/dict/<lang>.json.
Usage: python3 tools/i18n_missing.py ja [component-name ...]   → prints a JSON object of missing keys (value = Korean, as a hint)."""
import re, sys, json, glob, os
lang = sys.argv[1]; only = sys.argv[2:]
SQ = r"'((?:[^'\\\n]|\\.)*)'"
DQ = r'"((?:[^"\\\n]|\\.)*)"'
STR = "(?:" + SQ + "|" + DQ + ")"
pat = re.compile(r"\btx\(" + STR + r",\s*" + STR + r"\)")
d = json.load(open(f'src/i18n/dict/{lang}.json')) if os.path.exists(f'src/i18n/dict/{lang}.json') else {}
miss = {}
for f in sorted(glob.glob('src/components/*.astro') + glob.glob('src/layouts/*.astro')):
    if only and os.path.basename(f).replace('.astro', '') not in only: continue
    for a, b, c, d2 in pat.findall(open(f).read()):
        en = (a or b).replace("\\'", "'").replace('\\"', '"'); ko = (c or d2).replace("\\'", "'").replace('\\"', '"')
        if en not in d: miss[en] = ko
print(json.dumps(miss, ensure_ascii=False, indent=1))
print(f'# {len(miss)} missing', file=sys.stderr)

# Data files: any object with string "en" and "ko" fields is shown through tx(item.en, item.ko).
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('en'), str) and isinstance(o.get('ko'), str):
            yield o['en'], o['ko']
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)
if not only or 'data' in only:
    dmiss = {}
    for f in sorted(glob.glob('src/data/*.json')):
        try: data = json.load(open(f))
        except Exception: continue
        for en, ko in walk(data):
            if en not in d and en not in miss: dmiss[en] = ko
    if dmiss:
        print(json.dumps(dmiss, ensure_ascii=False, indent=1))
        print(f'# {len(dmiss)} missing from data files', file=sys.stderr)
