"""SEO Pinterest pins (1000x1500) from a hand-written batch file: big keyword headline on the image,
photo (KTO KOGL Type 1 only, credited on the pin), text checklist cards and Korean word cards.
Usage: python3 tools/make_seo_pins.py docs/promo/pins/pins-dec.json  ->  public/promo-img/pins-dec/<id>.jpg
No celebrity photos: concert/fan pins are text cards."""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFilter
from make_social_pack import wrap, f, BLACK, BOLD, SEMI, PAL
from social_common import ROOT

W, H, M = 1000, 1500, 64
RED = (224, 52, 79)
WORDS = {w['id']: w for w in json.loads((ROOT / 'src/content/words.json').read_text())}


def fit(d, text, font_path, width, sizes, max_lines):
    for s in sizes:
        lines = wrap(d, text, f(font_path, s), width)
        if len(lines) <= max_lines: return s, lines
    return s, lines


def logo(d, x, y, dark=False):
    d.rounded_rectangle((x, y, x + 56, y + 56), radius=13, fill=RED)
    d.text((x + 28, y + 28), 'K', font=f(BLACK, 38), fill='white', anchor='mm')
    d.text((x + 72, y + 28), 'KChingu', font=f(BLACK, 32), fill=(20, 20, 30) if dark else 'white', anchor='lm')


def cta(d, y, text, bg, fg):
    d.rounded_rectangle((M, y, W - M, y + 92), radius=46, fill=bg)
    d.text((W // 2, y + 46), text, font=f(BLACK, 36), fill=fg, anchor='mm')


def label(d, x, y, text, bg, fg):
    ft = f(BOLD, 28); w = d.textlength(text, font=ft)
    d.rounded_rectangle((x, y, x + w + 40, y + 52), radius=26, fill=bg)
    d.text((x + 20, y + 26), text, font=ft, fill=fg, anchor='lm')


def photo_pin(p, dst):
    im = Image.new('RGB', (W, H), (16, 18, 28))
    ph = Image.open(ROOT / f"public/photos/{p['photo']}.webp").convert('RGB')
    top = 960
    s = max(W / ph.width, top / ph.height)
    ph = ph.resize((int(ph.width * s) + 1, int(ph.height * s) + 1), Image.LANCZOS)
    x0 = (ph.width - W) // 2
    y0 = int((ph.height - top) * p.get('anchor', 0))  # 0 = keep the top of the photo, 1 = keep the bottom
    im.paste(ph.crop((x0, y0, x0 + W, y0 + top)), (0, 0))
    # fade the photo into the dark text panel
    fade = Image.new('L', (1, 260)); fade.putdata([int(255 * (i / 259) ** 1.6) for i in range(260)])
    im.paste(Image.new('RGB', (W, 260), (16, 18, 28)), (0, top - 260), fade.resize((W, 260)))
    d = ImageDraw.Draw(im)
    logo(d, M, M)
    t = f"Photo: {p['credit']}"; ft = f(SEMI, 20); w = d.textlength(t, font=ft)
    d.rounded_rectangle((W - w - 36, top - 300, W - 14, top - 266), radius=8, fill=(0, 0, 0))
    d.text((W - w - 25, top - 283), t, font=ft, fill='white', anchor='lm')
    y = top - 170
    label(d, M, y, p['label'], RED, 'white'); y += 84
    size, lines = fit(d, p['head'], BLACK, W - 2 * M, (96, 88, 80, 72, 64), 3)
    for ln in lines: d.text((M, y), ln, font=f(BLACK, size), fill='white'); y += int(size * 1.12)
    y += 18
    for ln in wrap(d, p['sub'], f(SEMI, 38), W - 2 * M)[:3]:
        d.text((M, y), ln, font=f(SEMI, 38), fill=(255, 205, 212)); y += 52
    cta(d, H - M - 92, 'Free guide · kchingu.net', 'white', (16, 18, 28))
    im.save(dst, 'JPEG', quality=88)


def gradient(c1, c2):
    g = Image.new('RGB', (1, H)); g.putdata([tuple(int(a + (b - a) * i / (H - 1)) for a, b in zip(c1, c2)) for i in range(H)])
    return g.resize((W, H))


def text_pin(p, dst):
    c1, c2 = PAL.get(p.get('theme', 'music'), PAL['music'])
    im = gradient(c1, c2); d = ImageDraw.Draw(im)
    # soft decorative circles
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dd = ImageDraw.Draw(deco)
    dd.ellipse((560, -180, 1260, 520), fill=(255, 255, 255, 22)); dd.ellipse((-260, 1050, 420, 1730), fill=(255, 255, 255, 16))
    im = Image.alpha_composite(im.convert('RGBA'), deco.filter(ImageFilter.GaussianBlur(6))).convert('RGB'); d = ImageDraw.Draw(im)
    logo(d, M, M)
    y = 300
    label(d, M, y, p['label'], RED, 'white'); y += 96
    size, lines = fit(d, p['head'], BLACK, W - 2 * M, (118, 108, 98, 88, 80), 4)
    for ln in lines: d.text((M, y), ln, font=f(BLACK, size), fill='white'); y += int(size * 1.1)
    y += 60
    for b in p['bullets']:
        d.ellipse((M, y + 6, M + 44, y + 50), fill=RED)
        d.line((M + 12, y + 29, M + 20, y + 37, M + 33, y + 19), fill='white', width=6)
        for i, ln in enumerate(wrap(d, b, f(SEMI, 40), W - 2 * M - 70)[:2]):
            d.text((M + 70, y + 2 + i * 52), ln, font=f(SEMI, 40), fill='white')
        y += 52 * min(2, len(wrap(d, b, f(SEMI, 40), W - 2 * M - 70))) + 34
    d.text((M, H - M - 150), 'A Korean explains it simply', font=f(SEMI, 32), fill=(255, 205, 212))
    cta(d, H - M - 92, 'Read the guide · kchingu.net', 'white', c1)
    im.save(dst, 'JPEG', quality=88)


def word_pin(p, dst):
    w = WORDS[p['word']]
    bg, ink = (255, 247, 240), (24, 26, 40)
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 18), fill=RED)
    logo(d, M, M + 10, dark=True)
    label(d, M, 230, p['label'], RED, 'white')
    size, lines = fit(d, w['korean'], BLACK, W - 2 * M, (300, 260, 220, 190, 160), 1)
    d.text((W // 2, 470), w['korean'], font=f(BLACK, size), fill=ink, anchor='mm')
    d.text((W // 2, 660), f"[ {w['romanization']} ]", font=f(BOLD, 52), fill=RED, anchor='mm')
    y = 760
    for ln in wrap(d, f"= {w['meaning']['en']}", f(BLACK, 54), W - 2 * M)[:3]:
        d.text((W // 2, y), ln, font=f(BLACK, 54), fill=ink, anchor='mt'); y += 68
    ex = w.get('example')
    if ex:
        y += 50
        d.rounded_rectangle((M, y, W - M, y + 250), radius=28, fill=(255, 231, 224))
        d.text((M + 36, y + 30), 'Example', font=f(BOLD, 26), fill=RED)
        yy = y + 72
        for ln in wrap(d, ex['ko'], f(BOLD, 40), W - 2 * M - 72)[:1]: d.text((M + 36, yy), ln, font=f(BOLD, 40), fill=ink); yy += 54
        for ln in wrap(d, ex['en'], f(SEMI, 32), W - 2 * M - 72)[:2]: d.text((M + 36, yy), ln, font=f(SEMI, 32), fill=(90, 90, 105)); yy += 42
    d.text((W // 2, H - M - 140), 'Pronunciation, when to use it & more', font=f(SEMI, 32), fill=(90, 90, 105), anchor='mm')
    cta(d, H - M - 92, 'Learn it free · kchingu.net', ink, 'white')
    im.save(dst, 'JPEG', quality=88)


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1]); out = ROOT / 'public/promo-img' / src.stem; out.mkdir(parents=True, exist_ok=True)
    for p in json.loads(src.read_text()):
        {'photo': photo_pin, 'text': text_pin, 'word': word_pin}[p['kind']](p, out / f"{p['id']}.jpg")
    print('pins:', out)
