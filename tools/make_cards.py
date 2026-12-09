"""
Make Instagram carousel cards (1080x1350) for every Top 5 post.

  python3 tools/make_cards.py            -> social/<post-slug>/01.png … + caption.txt
  python3 tools/make_cards.py --site     -> public/ig/<post-slug>/01.jpg … + caption.txt (English, 1080 px,
                                            served on kchingu.net so Instagram's API can fetch them)
                                            + public/ig/<post-slug>/<lang>/01.webp … (600 px, shown on the post page
                                            in that language: en, ko, and ja when a Japanese font is installed)

Each carousel: cover slide, one slide per Korean word, closing slide with the site address.
"""
import json, re, sys, pathlib, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FONT_DIR / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
W, H = 1080, 1350
PINK, LILAC, INK, MUTED = (255, 79, 134), (139, 123, 255), (43, 34, 51), (110, 98, 120)
BGS = [((255, 217, 230), (233, 225, 255)), ((233, 225, 255), (217, 245, 238)), ((255, 241, 214), (255, 227, 236)), ((230, 247, 255), (239, 233, 255))]

def font(path, size): return ImageFont.truetype(path, size)

# Japanese text needs a CJK font (Pretendard has Korean and Latin only). Without one, no ja cards are made
# and the ja post page simply shows no card strip.
JP_FONTS = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
            '/usr/share/fonts/truetype/fonts-japanese-gothic.ttf', '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf']
JP = next((f for f in JP_FONTS if pathlib.Path(f).exists()), None)
UI = {
    'en': {'swipe': 'Swipe to learn  →', 'c1': 'Want more Korean', 'c2': 'from a real Korean?', 'foot': 'Follow for daily Korean words'},
    'ko': {'swipe': '넘겨서 배우기  →', 'c1': '더 많은 한국어 표현은', 'c2': 'KChingu에서', 'foot': '외국인 친구에게 공유해 보세요'},
    'ja': {'swipe': 'スワイプで学ぶ  →', 'c1': 'もっと韓国語を', 'c2': '韓国人から学ぼう', 'foot': '毎日ひとつ、韓国語'},
}
SITE_LANGS = ['en', 'ko'] + (['ja'] if JP else [])

_GRAD = {}
def gradient(c1, c2):
    # Only 4 backgrounds exist; drawing one pixel by pixel is slow, so each is made once and copied.
    if (c1, c2) not in _GRAD: _GRAD[(c1, c2)] = _gradient(c1, c2)
    return _GRAD[(c1, c2)].copy()

def _gradient(c1, c2):
    g = Image.new('RGB', (W, H)); px = g.load()
    for y in range(H):
        for x in range(0, W, 4):
            t = (x / W + y / H) / 2
            col = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
            for dx in range(4): px[x + dx, y] = col
    return g.convert('RGBA')

def sticker(name, height):
    s = Image.open(ROOT / 'public/stickers' / f'{name}.webp').convert('RGBA')
    return s.resize((int(s.width * height / s.height), height), Image.LANCZOS)

def wrap(draw, text, f, width, cjk=False):
    lines, line = [], ''
    if cjk:  # Korean/Japanese: break between characters when a word doesn't fit
        for ch in text:
            if draw.textlength(line + ch, font=f) <= width: line += ch
            else: lines.append(line.rstrip()); line = ch.lstrip()
        lines.append(line); return lines
    for word in text.split(' '):
        test = (line + ' ' + word).strip()
        if draw.textlength(test, font=f) <= width: line = test
        else: lines.append(line); line = word
    lines.append(line)
    return lines

def text_block(draw, xy, text, f, fill, width, gap=12, cjk=False):
    x, y = xy
    for ln in wrap(draw, text, f, width, cjk):
        draw.text((x, y), ln, font=f, fill=fill); y += f.size + gap
    return y

def brand(draw, n, total):
    draw.rounded_rectangle((70, 70, 128, 128), radius=16, fill=PINK)
    draw.text((99, 99), 'K', font=font(BLACK, 40), fill='white', anchor='mm')
    draw.text((140, 99), 'chingu', font=font(BLACK, 40), fill=INK, anchor='lm')
    draw.text((W - 70, 99), f'{n}/{total}', font=font(SEMI, 32), fill=MUTED, anchor='rm')

def card(bg):
    im = gradient(*bg); d = ImageDraw.Draw(im)
    d.rounded_rectangle((50, 170, W - 50, H - 120), radius=56, fill=(255, 255, 255, 235))
    return im, d

def frontmatter(md):
    fm = md.split('---')[1]
    get = lambda k: (re.search(rf'^{k}:\s*"?(.*?)"?\s*$', fm, re.M) or [None, ''])[1]
    words = re.search(r'^words:\s*\[(.*)\]', fm, re.M)
    return {'title': get('title').replace('\\"', '"'), 'sticker': get('sticker') or 'hanguk', 'series': get('series'), 'pubDate': get('pubDate'), 'draft': get('draft') == 'true',
            'words': [w.strip().strip('"') for w in words.group(1).split(',')] if words else []}

def make(slug, out_root=None, ext='png', lang='en', width=None, out_dir=None):
    src = ROOT / 'src/content/posts' / slug / f'{lang}.md'
    if not src.exists(): return None, 0
    post = frontmatter(src.read_text(encoding='utf-8'))
    en_post = frontmatter((ROOT / 'src/content/posts' / slug / 'en.md').read_text(encoding='utf-8'))
    post['words'] = en_post['words']; post['sticker'] = en_post['sticker']
    ui = UI[lang]
    # Fonts for this language's own text (the Korean word itself always uses Pretendard).
    TB, TS = (JP, JP) if lang == 'ja' else (BLACK, SEMI)
    words = {w['id']: w for w in json.loads((ROOT / 'src/content/words.json').read_text(encoding='utf-8'))}
    items = [words[w] for w in post['words'] if w in words]
    out = out_dir or (out_root or ROOT / 'social') / slug; out.mkdir(parents=True, exist_ok=True)
    def save(im, name):
        im = im.convert('RGB')
        if width: im = im.resize((width, H * width // W), Image.LANCZOS)
        if ext == 'webp': im.save(out / f'{name}.webp', 'WEBP', quality=82)
        elif ext == 'jpg': im.save(out / f'{name}.jpg', 'JPEG', quality=90)
        else: im.save(out / f'{name}.png')
    total = len(items) + 2

    # 1. cover
    im, d = card(BGS[0]); brand(d, 1, total)
    title = re.split(r'[:(：（]', post['title'])[0].strip()
    if lang == 'ja': y = text_block(d, (110, 260), title, font(TB, 80), INK, W - 220, 16, cjk=True)
    else: y = text_block(d, (110, 260), title, font(TB, 92), INK, W - 220, 16)
    d.text((110, y + 30), ui['swipe'], font=font(JP if lang == 'ja' else BOLD, 44), fill=PINK)
    s = sticker(post['sticker'], 420); im.alpha_composite(s, ((W - s.width) // 2, H - 150 - s.height))
    save(im, '01')

    # 2. one slide per word
    for i, w in enumerate(items, start=2):
        im, d = card(BGS[(i - 1) % len(BGS)]); brand(d, i, total)
        d.text((110, 250), f'{i - 1}', font=font(BLACK, 60), fill=PINK)
        kfont = font(BLACK, 190 if len(w['korean']) <= 4 else 120 if len(w['korean']) <= 8 else 84)
        d.text((110, 330), w['korean'], font=kfont, fill=INK)
        y = 330 + kfont.size + 40
        d.text((110, y), w['romanization'].split(' (')[0], font=font(BOLD, 46), fill=LILAC); y += 90
        cjk = lang == 'ja'
        mean = w['meaning'].get(lang) or w['meaning']['en']
        if lang == 'ko' and mean.strip() == w['korean'].strip(): mean = ''  # "오빠 / oppa / 오빠" says nothing
        if mean: y = text_block(d, (110, y), mean, font(TB, 56 if not cjk else 50), INK, W - 220, 10, cjk=cjk) + 30
        expl_src = (w.get('explanation') or {}).get(lang)
        if expl_src:
            expl = textwrap.shorten(expl_src, 110, placeholder='…') if lang == 'en' else (expl_src if len(expl_src) <= 70 else expl_src[:68] + '…')
            y = text_block(d, (110, y), expl, font(TS, 36), MUTED, W - 220, 10, cjk=lang != 'en') + 24
        if w.get('example') and y + 190 <= H - 135:
            d.rounded_rectangle((100, y, W - 100, y + 190), radius=28, fill=(255, 227, 236))
            d.text((130, y + 30), w['example']['ko'], font=font(BOLD, 44), fill=INK)
            # The example has only an English translation; Japanese readers get the romanization instead.
            under = w['example']['romanization'] if lang == 'ja' else w['example']['en']
            text_block(d, (130, y + 100), under, font(SEMI, 34), MUTED, W - 260, 8)
        save(im, f'{i:02d}')

    # 3. closing slide
    im, d = card(BGS[1]); brand(d, total, total)
    d.text((W // 2, 360), ui['c1'], font=font(TB, 76 if lang == 'en' else 68), fill=INK, anchor='mm')
    d.text((W // 2, 450), ui['c2'], font=font(TB, 76 if lang == 'en' else 68), fill=INK, anchor='mm')
    d.rounded_rectangle((200, 560, W - 200, 680), radius=60, fill=PINK)
    d.text((W // 2, 620), 'kchingu.net', font=font(BLACK, 64), fill='white', anchor='mm')
    d.text((W // 2, 740), ui['foot'], font=font(JP if lang == 'ja' else BOLD, 40), fill=MUTED, anchor='mm')
    s = sticker('tiger', 380); im.alpha_composite(s, ((W - s.width) // 2, H - 140 - s.height))
    save(im, f'{total:02d}')

    if lang != 'en': return out, total
    # caption
    tags = '#learnkorean #koreanlanguage #studykorean #koreanslang #한국어 #kpop #kdrama #korea #kchingu'
    lines = [f"{post['title']}", '', 'Save this for later and send it to your K-pop friend 💖', '']
    lines += [f"{n}. {w['korean']} ({w['romanization'].split(' (')[0]}): {w['meaning']['en']}" for n, w in enumerate(items, 1)]
    lines += ['', 'Which one will you use first? 👇', '', f'Full guide with pronunciation 🔊 → kchingu.net/posts/{slug}/ (link in bio)', '', tags]
    (out / 'caption.txt').write_text('\n'.join(lines), encoding='utf-8')
    return out, total

def site_cards(slug):
    """Cards for the site (one post): returns the log line."""
    # Only already-published posts: scheduled ones must not appear on the site early.
    from datetime import datetime, timezone
    fm = frontmatter((ROOT / 'src/content/posts' / slug / 'en.md').read_text(encoding='utf-8'))
    when = datetime.fromisoformat(fm['pubDate'].replace('Z', '+00:00'))
    if when.tzinfo is None: when = when.replace(tzinfo=timezone.utc)
    if fm['draft'] or when > datetime.now(timezone.utc): return f'{slug}: not published yet, skipped'
    out, n = make(slug, ROOT / 'public/ig', 'jpg')  # English 1080 px JPEG for Instagram
    done = []
    for lang in SITE_LANGS:  # 600 px WebP for the post page: public/ig/<slug>/<lang>/NN.webp
        o, k = make(slug, ext='webp', lang=lang, width=600, out_dir=ROOT / 'public/ig' / slug / lang)
        if k: done.append(lang)
    return f'{slug}: {n} cards; site: {", ".join(done)}'

if __name__ == '__main__':
    args = sys.argv[1:]
    site = '--site' in args
    args = [a for a in args if a != '--site']
    has_words = lambda p: re.search(r'^words:\s*\[\s*"', (p / 'en.md').read_text(encoding='utf-8'), re.M)
    slugs = args or sorted(p.name for p in (ROOT / 'src/content/posts').iterdir() if (p / 'en.md').exists() and has_words(p))
    if site:
        # Each post's cards are independent: draw them on all CPU cores (same files, same log order).
        import multiprocessing
        with multiprocessing.Pool() as pool:
            for line in pool.imap(site_cards, slugs): print(line)
    else:
        for slug in slugs:
            out, n = make(slug); print(f'{slug}: {n} cards')
