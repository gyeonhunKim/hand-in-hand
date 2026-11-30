"""
Make Instagram carousel cards (1080x1350) for every Top 5 post.

  python3 tools/make_cards.py            -> social/<post-slug>/01.png … + caption.txt
  python3 tools/make_cards.py --site     -> public/ig/<post-slug>/01.jpg … + caption.txt
                                            (served on kchingu.net so Instagram's API can fetch them)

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

def gradient(c1, c2):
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

def wrap(draw, text, f, width):
    lines, line = [], ''
    for word in text.split(' '):
        test = (line + ' ' + word).strip()
        if draw.textlength(test, font=f) <= width: line = test
        else: lines.append(line); line = word
    lines.append(line)
    return lines

def text_block(draw, xy, text, f, fill, width, gap=12):
    x, y = xy
    for ln in wrap(draw, text, f, width):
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

def make(slug, out_root=None, ext='png'):
    post = frontmatter((ROOT / 'src/content/posts' / slug / 'en.md').read_text(encoding='utf-8'))
    words = {w['id']: w for w in json.loads((ROOT / 'src/content/words.json').read_text(encoding='utf-8'))}
    items = [words[w] for w in post['words'] if w in words]
    out = (out_root or ROOT / 'social') / slug; out.mkdir(parents=True, exist_ok=True)
    save = lambda im, name: (im.convert('RGB').save(out / f'{name}.jpg', 'JPEG', quality=90) if ext == 'jpg' else im.convert('RGB').save(out / f'{name}.png'))
    total = len(items) + 2

    # 1. cover
    im, d = card(BGS[0]); brand(d, 1, total)
    title = re.split(r'[:(]', post['title'])[0].strip()
    y = text_block(d, (110, 260), title, font(BLACK, 92), INK, W - 220, 16)
    d.text((110, y + 30), 'Swipe to learn  →', font=font(BOLD, 44), fill=PINK)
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
        y = text_block(d, (110, y), w['meaning']['en'], font(BLACK, 56), INK, W - 220, 10) + 30
        expl = textwrap.shorten(w['explanation']['en'], 110, placeholder='…')
        y = text_block(d, (110, y), expl, font(SEMI, 36), MUTED, W - 220, 10) + 24
        if w.get('example') and y + 190 <= H - 135:
            d.rounded_rectangle((100, y, W - 100, y + 190), radius=28, fill=(255, 227, 236))
            d.text((130, y + 30), w['example']['ko'], font=font(BOLD, 44), fill=INK)
            text_block(d, (130, y + 100), w['example']['en'], font(SEMI, 34), MUTED, W - 260, 8)
        save(im, f'{i:02d}')

    # 3. closing slide
    im, d = card(BGS[1]); brand(d, total, total)
    d.text((W // 2, 360), 'Want more Korean', font=font(BLACK, 76), fill=INK, anchor='mm')
    d.text((W // 2, 450), 'from a real Korean?', font=font(BLACK, 76), fill=INK, anchor='mm')
    d.rounded_rectangle((200, 560, W - 200, 680), radius=60, fill=PINK)
    d.text((W // 2, 620), 'kchingu.net', font=font(BLACK, 64), fill='white', anchor='mm')
    d.text((W // 2, 740), 'Follow for daily Korean words 💖'.replace(' 💖', ''), font=font(BOLD, 40), fill=MUTED, anchor='mm')
    s = sticker('tiger', 380); im.alpha_composite(s, ((W - s.width) // 2, H - 140 - s.height))
    save(im, f'{total:02d}')

    # caption
    tags = '#learnkorean #koreanlanguage #studykorean #koreanslang #한국어 #kpop #kdrama #korea #kchingu'
    lines = [f"{post['title']}", '', 'Save this for later and send it to your K-pop friend 💖', '']
    lines += [f"{n}. {w['korean']} ({w['romanization'].split(' (')[0]}): {w['meaning']['en']}" for n, w in enumerate(items, 1)]
    lines += ['', 'Which one will you use first? 👇', '', f'Full guide with pronunciation 🔊 → kchingu.net/posts/{slug}/ (link in bio)', '', tags]
    (out / 'caption.txt').write_text('\n'.join(lines), encoding='utf-8')
    return out, total

if __name__ == '__main__':
    args = sys.argv[1:]
    site = '--site' in args
    args = [a for a in args if a != '--site']
    has_words = lambda p: re.search(r'^words:\s*\[\s*"', (p / 'en.md').read_text(encoding='utf-8'), re.M)
    slugs = args or sorted(p.name for p in (ROOT / 'src/content/posts').iterdir() if (p / 'en.md').exists() and has_words(p))
    for slug in slugs:
        if site:
            # Only already-published posts: scheduled ones must not appear on the site early.
            from datetime import datetime, timezone
            fm = frontmatter((ROOT / 'src/content/posts' / slug / 'en.md').read_text(encoding='utf-8'))
            when = datetime.fromisoformat(fm['pubDate'].replace('Z', '+00:00'))
            if when.tzinfo is None: when = when.replace(tzinfo=timezone.utc)
            if fm['draft'] or when > datetime.now(timezone.utc): print(f'{slug}: not published yet, skipped'); continue
        out, n = make(slug, ROOT / 'public/ig', 'jpg') if site else make(slug); print(f'{slug}: {n} cards')
