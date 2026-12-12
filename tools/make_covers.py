"""Editorial cover image for every post and language: public/covers/<slug>-<lang>.jpg (1200x675).
Used on post cards and as the social-share image. Run before `npm run build`."""
import json, multiprocessing, os, pathlib, re, shutil, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
W, H = 1200, 675
# deep, calm colours per section (top-left -> bottom-right)
PAL = {
    'dramas': ((24, 31, 56), (58, 44, 92)), 'beauty': ((92, 33, 50), (150, 62, 80)), 'idols': ((40, 24, 74), (92, 45, 120)),
    'music': ((14, 54, 62), (32, 96, 104)), 'learn': ((28, 40, 70), (46, 84, 120)), 'travel': ((22, 68, 54), (40, 110, 92)),
    'top5': ((60, 22, 30), (150, 40, 60)),
}
LABEL = {'en': {'dramas': 'K-DRAMAS', 'beauty': 'K-BEAUTY', 'idols': 'IDOLS', 'music': 'MUSIC', 'learn': 'LEARN KOREAN', 'travel': 'KOREA TRAVEL', 'top5': 'TOP 5'},
         'ko': {'dramas': 'K-드라마', 'beauty': 'K-뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '한국 여행', 'top5': 'TOP 5'}}
EMOJI_RE = re.compile('[\U0001F000-\U0001FAFF☀-➿️]')

def font(p, s): return ImageFont.truetype(p, s)

THUMB_PHOTOS = json.loads((ROOT / 'src/data/thumb-photos.json').read_text())
CREDITS = json.loads((ROOT / 'src/data/kto-credits.json').read_text())

def short_title(fm, lang):
    """The hook of the title for the card image: 'Top 5 Korean Café Words', 'When a Korean Mom Visits Europe'."""
    t = EMOJI_RE.sub('', fm['title']).strip()
    head, sep, tail = t.partition(':')
    if sep and re.search(r'#\d+$', head.strip()): t = tail
    elif sep: t = head
    t = re.split(r' [—–-] |\(|（', t)[0]
    if lang == 'en': t = re.sub(r'\s+(by|from) a Korean.*$', '', t, flags=re.I)
    else: t = re.sub(r'^.{0,14}?(에게|이) (알려 주는|설명하는|설명해 주는|추천하는|짜 주는) ', '', t)
    if '?' in t: t = t[:t.index('?') + 1]
    return t.strip(' ,.')

def pool_pick(slug, cat, avoid=''):
    """Illustration for a post with no photo: picked from its category's pool by slug (same hash as src/lib/thumbs.ts)."""
    pool = [k for k in THUMB_PHOTOS['_pool'].get(cat, THUMB_PHOTOS['_pool']['travel']) if k != avoid]
    h = 0
    for c in slug: h = (h * 31 + ord(c)) % 4294967296
    return pool[h % len(pool)] if pool and slug else None

def photo_for(fm, slug):
    """A licensed photo for the card: the post's own KTO/kc photo image, else the hand-picked one, else a pool illustration."""
    img = fm.get('image', '')
    key = re.match(r'/photos/((?:kto|kc)-[a-z0-9-]+)\.webp$', img)
    key = key.group(1) if key else THUMB_PHOTOS.get(slug)
    if not key or not (ROOT / 'public/photos' / f'{key}.webp').exists():
        own = re.match(r'/photos/([a-z0-9-]+)\.webp$', img)
        key = pool_pick(slug, fm.get('category', 'learn'), own.group(1) if own else '')
    p = ROOT / 'public/photos' / f'{key}.webp' if key else None
    return (p, key) if p and p.exists() else (None, None)

def credit(key, lang):
    if not key.startswith('kto-') or key[4:] not in CREDITS: return ''
    by = CREDITS[key[4:]]['by']
    return f'사진: 한국관광공사 / {by} (공공누리 제1유형)' if lang == 'ko' else f'Photo: Korea Tourism Organization / {by} (KOGL Type 1)'

def fit(d, text, sizes, width, max_lines):
    for size in sizes:
        f = font(BLACK, size); lines = wrap(d, text, f, width)
        if len(lines) <= max_lines and all(d.textlength(l, font=f) <= width for l in lines): return f, size, lines
    return f, size, lines[:max_lines]

def pill(d, x, y, text):
    f = font(BOLD, 26); w = d.textlength(text, font=f)
    d.rounded_rectangle((x, y, x + w + 40, y + 48), 24, fill=(255, 92, 120))
    d.text((x + 20, y + 24), text, font=f, fill='white', anchor='lm')

def photo_thumb(fm, lang, cat, photo, key, out):
    """Card image: the photo, darkened at the bottom, with the title's hook and the Korean keyword."""
    im = Image.open(photo).convert('RGB')
    s = max(W / im.width, H / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((l, t, l + W, t + H))
    shade = Image.linear_gradient('L').resize((W, H)).point(lambda v: int(240 * max(0, (v / 255 - .3) / .7) ** 1.2))
    im = Image.composite(Image.new('RGB', (W, H), (8, 8, 16)), im, shade)
    d = ImageDraw.Draw(im)
    pill(d, 56, 52, LABEL['en' if lang != 'ko' else 'ko'][cat])
    kw = keywords(fm, lang, cat)
    main, sub = short_title(fm, lang), (kw if lang != 'ko' else '')  # Korean cards: the title says it all
    f, size, lines = fit(d, main, (100, 90, 80, 72, 64), W - 130, 2)
    lh = int(size * 1.15); y = H - 120 - lh * len(lines)
    for ln in lines: d.text((60, y), ln, font=f, fill='white'); y += lh
    d.text((62, H - 100), sub, font=font(BOLD, 40), fill=(255, 196, 208))
    c = credit(key, lang)
    if c: d.text((W - 24, H - 22), c, font=font(SEMI, 18), fill=(220, 220, 228), anchor='rs')
    im.save(out, 'JPEG', quality=84, optimize=True)

def front(md):
    m = re.match(r'---\n(.*?)\n---', md, re.S); out = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(':'); v = v.strip()
        if v.startswith('"') and v.endswith('"'): v = v[1:-1].replace('\\"', '"')
        out[k.strip()] = v
    return out

def wrap(d, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

HANGUL = re.compile('[\uAC00-\uD7A3]')
def keywords(fm, lang, cat):
    """1-2 Korean words that say what this post is about (from the English title, else the bold Korean in the text)."""
    if fm.get('thumb'): return fm['thumb']
    words = [w for w in re.findall(r'[\uAC00-\uD7A3]{2,}', fm['title'])] if lang == 'en' else []
    if not words:
        for b in re.findall(r'\*\*([^*\n]{1,14})\*\*', fm.get('_body', '')):
            b = re.sub(r'[^\uAC00-\uD7A3 0-9]', '', b).strip()
            if HANGUL.search(b) and len(b) <= 6 and b not in words and not any(b in w or w in b for w in words): words.append(b)
            if len(words) == 2: break
    if not words:
        words = re.findall(r'[\uAC00-\uD7A3]{2,}', fm.get('_body', ''))[:1]
    return ' · '.join(words[:2]) if words else {'dramas': '드라마', 'beauty': '뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '여행', 'top5': 'TOP 5'}.get(cat, '한국')

_GRAD = {}
def gradient(c1, c2):
    # Only 7 backgrounds exist; drawing one pixel by pixel is slow, so each is made once and copied (same as make_cards.py).
    if (c1, c2) not in _GRAD:
        g = Image.new('RGB', (W, H)); px = g.load()
        for y in range(H):
            for x in range(0, W, 4):
                t = (x / W * 0.6 + y / H * 0.4)
                col = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
                for dx in range(4): px[x + dx, y] = col
        _GRAD[(c1, c2)] = g
    return _GRAD[(c1, c2)].copy()

def cover(fm, lang, out, thumb=False):
    cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
    if thumb and cat == 'dramas' and THUMB_PHOTOS.get(out.name.rsplit('-', 2)[0], '').startswith('art-'):  # hand-picked mood illustration beats key art
        photo, key = photo_for(fm, out.name.rsplit('-', 2)[0])
        if photo: photo_thumb(fm, lang if lang in LABEL else 'en', cat, photo, key, out); return
    if cat == 'dramas':  # K-drama posts use the same streaming-style key art as the reviews
        from keyart import keyart
        en = '' if thumb else EMOJI_RE.sub('', fm['title']).strip()
        en = en if len(en) <= 46 else en[:44].rsplit(' ', 1)[0] + '…'
        keyart(out, out.stem, keywords(fm, lang, cat), en, 'K-Drama', W=W, H=H); return
    lang = lang if lang in LABEL else 'en'  # extra languages use the English section labels
    if thumb:
        photo, key = photo_for(fm, out.name.rsplit('-', 2)[0] if out.name.endswith('-card.jpg') else '')
        if photo: photo_thumb(fm, lang, cat, photo, key, out); return
    c1, c2 = PAL.get(cat, PAL['learn'])
    im = gradient(c1, c2)
    d = ImageDraw.Draw(im)
    # big faint Korean characters from the title as texture on the right

    if not thumb:
        d.rectangle((70, 70, 76, 108), fill=(255, 92, 120))
        d.text((92, 89), f"KCHINGU  ·  {LABEL[lang][cat]}", font=font(BOLD, 26), fill=(255, 255, 255), anchor='lm')
    if thumb:  # card image (no photo): the title's hook in English, the Korean keyword big and faint behind it
        kw = keywords(fm, lang, cat)
        d.text((W + 30, H // 2), kw.split(' · ')[0], font=font(BLACK, 330), fill=tuple(min(255, v + 14) for v in c2), anchor='rm')
        try:
            st = Image.open(ROOT / 'public/stickers' / f"{fm.get('sticker', 'hanguk')}.webp").convert('RGBA'); st.thumbnail((210, 210))
            im.paste(st, (W - 270, 56), st)
        except Exception: pass
        pill(d, 64, 60, LABEL['en' if lang != 'ko' else 'ko'][cat])
        main, sub = short_title(fm, lang), (kw if lang != 'ko' else '')  # Korean cards: the title says it all
        f, size, lines = fit(d, main, (104, 92, 82, 72, 64), W - 360, 3)
        lh = int(size * 1.15); y = H // 2 - (lh * len(lines) + 60) // 2 + 30
        for ln in lines: d.text((66, y), ln, font=f, fill='white'); y += lh
        d.text((68, y + 18), sub, font=font(BOLD, 42), fill=(255, 196, 208))
        im.save(out, 'JPEG', quality=84, optimize=True); return
    ko = {'dramas': '드라마', 'beauty': '뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '여행', 'top5': '5'}.get(cat, '한')
    d.text((W + 30, H // 2 - 20), ko, font=font(BLACK, 360), fill=tuple(min(255, v + 12) for v in c2), anchor='rm')
    # title
    title = EMOJI_RE.sub('', fm['title']).strip()
    for size in (74, 66, 58, 52, 46, 40):
        f = font(BLACK, size); lines = wrap(d, title, f, W - 160)
        if len(lines) <= 4: break
    lines = lines[:4]
    lh = int(size * 1.22); y = H - 90 - lh * len(lines)
    for ln in lines:
        d.text((70, y), ln, font=f, fill=(255, 255, 255)); y += lh
    d.text((70, H - 62), 'kchingu.net', font=font(SEMI, 24), fill=(255, 200, 210))
    im.save(out, 'JPEG', quality=86, optimize=True)

def make(job):
    md, out, thumb = job
    fm = front(md.read_text()); fm['_body'] = md.read_text().split('---', 2)[-1]
    cover(fm, md.stem, out, thumb)

def main():
    outdir = ROOT / 'public/covers'; outdir.mkdir(parents=True, exist_ok=True)
    jobs, th = [], []
    for md in sorted((ROOT / 'src/content/posts').glob('*/*.md')):
        slug, lang = md.parent.name, md.stem
        if lang == 'th':  # the cover font has no Thai glyphs: reuse the English covers (copied after they are made)
            th.append(slug); continue
        for name, thumb in ((f'{slug}-{lang}.jpg', False), (f'{slug}-{lang}-card.jpg', True)):
            out = outdir / name
            if out.exists() and out.stat().st_mtime > max(md.stat().st_mtime, pathlib.Path(__file__).stat().st_mtime, (ROOT / 'src/data/thumb-photos.json').stat().st_mtime) and '--force' not in sys.argv: continue
            jobs.append((md, out, thumb))
    # Each image is independent, so they are drawn on all CPU cores; the files are the same as one by one.
    if len(jobs) > 50 and (os.cpu_count() or 1) > 1:
        with multiprocessing.Pool() as pool:
            for _ in pool.imap_unordered(make, jobs, chunksize=16): pass
    else:
        for job in jobs: make(job)
    for slug in th:
        for suffix in ('', '-card'):
            src = outdir / f'{slug}-en{suffix}.jpg'
            if src.exists(): shutil.copyfile(src, outdir / f'{slug}-th{suffix}.jpg')
    print(f'covers: {len(jobs)} made')

if __name__ == '__main__':
    main()
