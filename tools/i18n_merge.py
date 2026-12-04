#!/usr/bin/env python3
"""Merge a JSON file of translations into src/i18n/dict/<lang>.json. Usage: python3 tools/i18n_merge.py ja new.json"""
import sys, json
lang, src = sys.argv[1], sys.argv[2]
p = f'src/i18n/dict/{lang}.json'
d = json.load(open(p)); d.update(json.load(open(src)))
json.dump(dict(sorted(d.items())), open(p, 'w'), ensure_ascii=False, indent=1)
print(len(d))
