#!/usr/bin/env python3
"""In translated posts (src/content/posts/<slug>/<lang>.md), point /posts/<slug>/ links to /<lang>/posts/<slug>/
when that post exists in <lang>, and back to English /posts/<slug>/ when it doesn't. Usage: python3 tools/localize_links.py id"""
import re, sys, glob, os
lang = sys.argv[1]
base = 'src/content/posts'
has = {os.path.basename(os.path.dirname(f)) for f in glob.glob(f'{base}/*/{lang}.md')}
pat = re.compile(r'\]\((?:/' + lang + r')?/posts/([a-z0-9-]+)/(#[^)]*)?\)')
n = 0
for f in glob.glob(f'{base}/*/{lang}.md'):
    s = open(f).read()
    t = pat.sub(lambda m: f"](/{lang}/posts/{m.group(1)}/{m.group(2) or ''})" if m.group(1) in has else f"](/posts/{m.group(1)}/{m.group(2) or ''})", s)
    if t != s: open(f, 'w').write(t); n += 1
print(f'{len(has)} {lang} posts, {n} files updated')
