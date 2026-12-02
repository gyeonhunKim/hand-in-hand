"""Streaming-style key art (dark cinematic glow, big Hangul, red K badge), shared by:
- review titles: public/covers/title-<slug>.jpg (social share image for /title/<slug>/)
- K-drama posts: their cover and card images (called from make_covers.py)
Same look as src/components/Cover.astro. Our own design: no posters or copyrighted images."""
import pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold'))
MOOD = [(r'horror|zombie', 160), (r'thriller|revenge|crime|mystery', 355), (r'romance|romantic|melo', 330), (r'comedy|slice', 22),
        (r'fantasy|sci-?fi', 268), (r'action|war', 212), (r'reality|variety|survival|strategy', 290), (r'medical|legal|office', 190), (r'historical|sageuk', 35)]
PALETTE = [355, 330, 290, 268, 230, 212, 190, 170, 22]

def hsl(h, s, l):
    import colorsys; r, g, b = colorsys.hls_to_rgb(h / 360, l, s); return (int(r * 255), int(g * 255), int(b * 255))

def slug_hash(slug):
    h = 0
    for ch in slug: h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    return h

def hues(slug, genres):
    h = slug_hash(slug)
    hue = next((v for p, v in MOOD if any(re.search(p, g, re.I) for g in genres)), PALETTE[h % len(PALETTE)])
    h2 = PALETTE[(h >> 3) % len(PALETTE)]
    return hue, (hue + 140) % 360 if h2 == hue else h2

def fit(d, text, path, maxw, hi, lo=28):
    for s in range(hi, lo - 1, -4):
        f = ImageFont.truetype(path, s)
        if d.textlength(text, font=f) <= maxw: return f, s
    return ImageFont.truetype(path, lo), lo

def keyart(out, slug, korean, english, label, genres=(), rating=None, year=None, W=1200, H=630, primary='ko'):
    """primary='en': English title big, Korean small (English pages). primary='ko': Korean big, English small."""
    hue, hue2 = hues(slug, list(genres))
    im = Image.new('RGB', (W, H), (10, 10, 15))
    glow = Image.new('RGB', (W, H), (10, 10, 15)); g = ImageDraw.Draw(glow)
    g.ellipse((int(W * .55), int(-H * .55), int(W * 1.25), int(H * .75)), fill=hsl(hue, .75, .42))
    g.ellipse((int(-W * .25), int(H * .55), int(W * .35), int(H * 1.45)), fill=hsl(hue2, .7, .30))
    im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(W // 7)), .95)
    d = ImageDraw.Draw(im)
    big = (korean.replace(' ', '') or 'K')[0]
    d.text((W + 60, H + 120), big, font=ImageFont.truetype(BLACK, int(H * 1.25)), fill=(255, 255, 255), anchor='rs')
    im = Image.blend(Image.new('RGB', (W, H), (10, 10, 15)).copy(), im, 1)  # keep
    over = Image.new('RGBA', (W, H)); od = ImageDraw.Draw(over)
    od.text((W + 60, H + 120), big, font=ImageFont.truetype(BLACK, int(H * 1.25)), fill=(255, 255, 255, 22), anchor='rs')
    base = Image.new('RGB', (W, H), (10, 10, 15)); base = Image.blend(base, glow.filter(ImageFilter.GaussianBlur(W // 7)), .95).convert('RGBA')
    base.alpha_composite(over)
    vig = Image.new('L', (1, H)); [vig.putpixel((0, y), int(215 * max(0, (y / H - .35) / .65))) for y in range(H)]
    base.alpha_composite(Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [vig.resize((W, H))]))
    d = ImageDraw.Draw(base); pad = int(W * .055)
    d.rounded_rectangle((pad, pad, pad + 50, pad + 50), radius=9, fill=(229, 9, 20))
    d.text((pad + 25, pad + 26), 'K', font=ImageFont.truetype(BLACK, 36), fill='white', anchor='mm')
    d.text((pad + 68, pad + 26), '  '.join(label.upper()), font=ImageFont.truetype(BOLD, 22), fill=(255, 255, 255, 220), anchor='lm')
    ky = int(H * .64)
    if primary == 'en' and english:
        fe, _ = fit(d, english, BLACK, W - 2 * pad, int(H * .17), 40)
        d.text((pad, ky), english, font=fe, fill='white', anchor='ls')
        fk, _ = fit(d, korean, BOLD, W - 2 * pad, 44, 24)
        d.text((pad, ky + 62), korean, font=fk, fill=(255, 255, 255, 225), anchor='ls')
    else:
        fk, sk = fit(d, korean, BLACK, W - 2 * pad, int(H * .21))
        d.text((pad, ky), korean, font=fk, fill='white', anchor='ls')
        if english:
            fe, _ = fit(d, ' '.join(english.upper()), BOLD, W - 2 * pad, 38, 18)
            d.text((pad, ky + 64), ' '.join(english.upper()), font=fe, fill=(255, 255, 255, 220), anchor='ls')
    x = pad; by = H - pad
    if rating is not None:
        r = f'★ {rating:g}'; fr = ImageFont.truetype(BLACK, 30); w = d.textlength(r, font=fr) + 32
        d.rounded_rectangle((x, by - 50, x + w, by), radius=8, fill=(229, 9, 20)); d.text((x + w / 2, by - 25), r, font=fr, fill='white', anchor='mm'); x += w + 22
    meta = ' · '.join([str(year)] * bool(year) + list(genres)[:3])
    if meta: d.text((x, by - 25), meta, font=ImageFont.truetype(BOLD, 26), fill=(255, 255, 255, 200), anchor='lm')
    base.convert('RGB').save(out, 'JPEG', quality=86, optimize=True)

def front(md):
    m = re.match(r'---\n(.*?)\n---', md, re.S); out = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(':'); out[k.strip()] = v.strip()
    return out

def titles():
    out = ROOT / 'public/covers'; out.mkdir(parents=True, exist_ok=True); n = 0
    for md in sorted((ROOT / 'src/content/titles').glob('*/en.md')):
        slug = md.parent.name
        # title-<slug>.jpg: English title first (English pages); title-<slug>-ko.jpg: Korean title first (Korean pages)
        for dst, primary in ((out / f'title-{slug}.jpg', 'en'), (out / f'title-{slug}-ko.jpg', 'ko')):
            if dst.exists() and dst.stat().st_mtime > md.stat().st_mtime and '--force' not in sys.argv: continue
            fm = front(md.read_text())
            q = lambda k: fm.get(k, '').strip('"')
            genres = re.findall(r'"([^"]+)"', fm.get('genres', ''))
            en = re.sub(r'\s*\([^)]*\)\s*$', '', q('title'))
            keyart(dst, slug, q('originalTitle'), en, {'drama': 'Drama', 'movie': 'Movie', 'variety': 'Variety'}.get(q('type'), q('type')),
                   genres, float(q('rating') or 0) if q('rating') else None, q('year'), primary=primary); n += 1
    print(f'title key art: {n} made')

if __name__ == '__main__':
    titles()
