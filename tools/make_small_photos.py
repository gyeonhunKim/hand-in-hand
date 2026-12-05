#!/usr/bin/env python3
"""Make 640 px wide copies of big public/photos/*.webp in public/photos/w640/ (used by src/lib/img.ts for cards and tiles).
Run after adding photos: python3 tools/make_small_photos.py   (skips photos <= 760 px wide or when the copy saves < 15 %)."""
import os
from PIL import Image
SRC, OUT = 'public/photos', 'public/photos/w640'
os.makedirs(OUT, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.webp') or os.path.exists(os.path.join(OUT, f)):
        continue
    p = os.path.join(SRC, f); im = Image.open(p)
    if im.width <= 760:
        continue
    q = os.path.join(OUT, f)
    im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS).save(q, 'WEBP', quality=78, method=6)
    if os.path.getsize(q) >= os.path.getsize(p) * 0.85:
        os.remove(q)
    else:
        print('made', q)
