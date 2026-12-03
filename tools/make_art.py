"""Original K-pop / K-drama mood illustrations (no people's faces, no logos, no stills): drawn from scratch with Pillow,
so KChingu owns them outright. Output: public/photos/art-*.webp (1200x800). Run: python3 tools/make_art.py"""
import math, random, pathlib
from PIL import Image, ImageDraw, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'photos'
W, H = 1200, 800


def grad(top, bottom, w=W, h=H):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / (h - 1); d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)))
    return im


def glow(base, draw_fn, blur, strength=1.0):
    """Draw on a black layer, blur it and add it on top (light that bleeds)."""
    layer = Image.new('RGB', base.size, (0, 0, 0)); draw_fn(ImageDraw.Draw(layer))
    soft = layer.filter(ImageFilter.GaussianBlur(blur))
    if strength != 1.0: soft = Image.eval(soft, lambda v: min(255, int(v * strength)))
    from PIL import ImageChops
    return ImageChops.add(ImageChops.add(base, soft), layer if blur > 0 else Image.new('RGB', base.size))


def save(im, name):
    im.save(OUT / f'{name}.webp', 'WEBP', quality=86, method=6); print('wrote', name)


def lightstick_ocean():
    r = random.Random(1); im = grad((8, 6, 26), (20, 10, 40))
    cols = [(255, 92, 170), (160, 110, 255), (90, 200, 255)]
    im = glow(im, lambda d: d.ellipse([350, -260, 850, 160], fill=(255, 120, 200)), 120, 1.4)   # stage glow
    def beams(d):
        for x, c in [(420, (255, 120, 220)), (600, (140, 120, 255)), (780, (90, 200, 255))]:
            d.polygon([(x - 6, 40), (x + 6, 40), (x + 260 * (1 if x > 600 else -1 if x < 600 else 0.2), 560), (x - 120 + (x - 600), 560)], fill=tuple(int(v * .35) for v in c))
    im = glow(im, beams, 18)
    def dots(d):
        for row in range(40):
            y = 330 + row ** 1.5 * 1.5
            if y > H + 10: break
            size = 1.0 + row * 0.16; n = int(70 - row * 0.9)
            for i in range(n):
                x = (i + r.random()) / n * (W + 200) - 100; c = tuple(int(v * (.45 + row / 70)) for v in cols[(i // 7 + row // 5) % 3])
                d.ellipse([x - size, y - size * 1.6, x + size, y + size * 1.6], fill=c)
    im = glow(im, dots, 5, .9)
    save(im, 'art-lightstick-ocean')


def music_stage():
    r = random.Random(2); im = grad((5, 5, 18), (18, 8, 30)); d = ImageDraw.Draw(im)
    for gx in range(14):              # LED wall
        for gy in range(6):
            v = r.random(); c = (int(40 + 180 * v), int(30 + 60 * v), int(120 + 120 * v))
            d.rectangle([150 + gx * 64, 70 + gy * 44, 150 + gx * 64 + 58, 70 + gy * 44 + 38], fill=c)
    im = glow(im, lambda d: d.rectangle([150, 70, 1046, 330], fill=(120, 60, 200)), 40, .8)
    def spots(d):
        for x, c in [(200, (255, 210, 120)), (450, (255, 120, 200)), (750, (120, 200, 255)), (1000, (255, 210, 120))]:
            d.polygon([(x - 10, 0), (x + 10, 0), (x + 170, 620), (x - 170, 620)], fill=tuple(int(v * .28) for v in c))
    im = glow(im, spots, 25)
    d = ImageDraw.Draw(im); d.rectangle([0, 600, W, H], fill=(10, 8, 20)); d.polygon([(80, 600), (1120, 600), (1200, 640), (0, 640)], fill=(40, 30, 70))
    for i in range(46):              # crowd silhouettes (round heads, no faces)
        x = i * 27 + r.randint(-6, 6); hr = r.randint(16, 22); y = 700 + r.randint(-12, 12)
        d.ellipse([x - hr, y - hr, x + hr, y + hr], fill=(4, 3, 10)); d.rectangle([x - hr - 8, y + hr - 4, x + hr + 8, H], fill=(4, 3, 10))
    save(im, 'art-music-stage')


def seoul_rooftop():
    r = random.Random(3); im = grad((14, 20, 54), (60, 40, 90)); d = ImageDraw.Draw(im)
    for _ in range(120): x, y = r.randint(0, W), r.randint(0, 380); d.point((x, y), fill=(255, 255, 230))
    im = glow(im, lambda d: d.ellipse([930, 80, 1010, 160], fill=(255, 240, 200)), 25, 1.2)
    d = ImageDraw.Draw(im); d.ellipse([900, 330, 1200, 560], fill=(22, 24, 48))           # hill
    d.rectangle([1046, 230, 1054, 400], fill=(22, 24, 48)); d.polygon([(1030, 260), (1070, 260), (1062, 236), (1038, 236)], fill=(22, 24, 48))   # tower
    def skyline(d, base, col, seed):
        rr = random.Random(seed); x = 0
        while x < W:
            w = rr.randint(40, 110); h = rr.randint(80, 300); d.rectangle([x, base - h, x + w, H], fill=col)
            for wy in range(base - h + 12, base - 10, 18):
                for wx in range(x + 8, x + w - 8, 14):
                    if rr.random() < .35: d.rectangle([wx, wy, wx + 6, wy + 9], fill=(255, 214, 140))
            x += w + rr.randint(2, 12)
    skyline(d, 600, (28, 28, 58), 7)
    im = glow(im, lambda dd: dd.point((0, 0)), 0)
    d = ImageDraw.Draw(im); d.rectangle([0, 600, W, H], fill=(36, 30, 52)); d.rectangle([0, 590, W, 604], fill=(60, 50, 80))   # rooftop + railing
    pts = [(x, 470 + 40 * math.sin(x / W * math.pi)) for x in range(0, W + 1, 20)]
    d.line(pts, fill=(40, 30, 40), width=2)
    im = glow(im, lambda dd: [dd.ellipse([x - 5, y + 6, x + 5, y + 16], fill=(255, 210, 120)) for x, y in pts[::3]], 8, 1.5)
    d = ImageDraw.Draw(im); d.rectangle([520, 680, 700, 692], fill=(20, 16, 30)); d.rectangle([530, 692, 540, 760], fill=(20, 16, 30)); d.rectangle([680, 692, 690, 760], fill=(20, 16, 30))
    d.rectangle([580, 650, 594, 680], fill=(60, 140, 90)); d.rectangle([610, 656, 622, 680], fill=(60, 140, 90))   # two green bottles
    save(im, 'art-seoul-rooftop-night')


def convenience_store():
    r = random.Random(4); im = grad((10, 12, 26), (24, 24, 40)); d = ImageDraw.Draw(im)
    d.rectangle([260, 200, 940, 560], fill=(30, 34, 50))
    im = glow(im, lambda dd: dd.rectangle([300, 300, 900, 540], fill=(200, 235, 255)), 30, .9)
    d = ImageDraw.Draw(im)
    for x in range(300, 901, 150): d.rectangle([x - 3, 300, x + 3, 540], fill=(40, 46, 60))
    for y in (360, 420, 480): d.line([(310, y), (890, y)], fill=(150, 180, 210), width=3)
    for _ in range(90): x, y = r.randint(310, 890), r.choice([340, 400, 460, 520]); d.rectangle([x, y, x + 8, y + 16], fill=r.choice([(255, 120, 120), (255, 200, 90), (120, 200, 255), (140, 220, 140)]))
    im = glow(im, lambda dd: dd.rectangle([280, 220, 920, 270], fill=(60, 140, 255)), 10, 1.3)
    d = ImageDraw.Draw(im); d.rectangle([0, 560, W, H], fill=(18, 18, 30))
    for x in range(0, W, 60): d.line([(x, 600 + (x % 120) / 6), (x + 30, 600 + (x % 120) / 6)], fill=(70, 90, 120), width=2)   # wet street
    im = glow(im, lambda dd: dd.rectangle([330, 600, 870, 740], fill=(40, 60, 90)), 30, .7)
    d = ImageDraw.Draw(im)
    for tx in (360, 760):           # plastic tables and chairs
        d.ellipse([tx, 620, tx + 120, 650], fill=(70, 160, 110)); d.rectangle([tx + 56, 650, tx + 64, 720], fill=(70, 160, 110))
        for cx in (tx - 50, tx + 140): d.rectangle([cx, 660, cx + 40, 668], fill=(220, 80, 80)); d.rectangle([cx + 4, 668, cx + 10, 720], fill=(220, 80, 80)); d.rectangle([cx + 30, 668, cx + 36, 720], fill=(220, 80, 80))
    save(im, 'art-convenience-store-night')


def han_river():
    r = random.Random(5); im = grad((18, 16, 50), (70, 40, 90)); d = ImageDraw.Draw(im)
    x = 0
    while x < W:
        w = r.randint(30, 90); h = r.randint(60, 230); d.rectangle([x, 430 - h, x + w, 430], fill=(26, 24, 54))
        for wy in range(430 - h + 10, 420, 16):
            for wx in range(x + 6, x + w - 6, 12):
                if r.random() < .3: d.rectangle([wx, wy, wx + 5, wy + 8], fill=(255, 210, 150))
        x += w + r.randint(2, 10)
    water = grad((20, 18, 50), (8, 8, 24), W, H - 430); im.paste(water, (0, 430)); d = ImageDraw.Draw(im)
    def bridge(dd):
        dd.rectangle([0, 470, W, 482], fill=(200, 160, 255))
        for i in range(0, W, 60): dd.rectangle([i, 482, i + 8, 560], fill=(80, 60, 140))
        for i in range(0, W, 30): dd.ellipse([i, 466, i + 6, 472], fill=(255, 230, 160))
    im = glow(im, bridge, 10, 1.2)
    d = ImageDraw.Draw(im)
    for i in range(0, W, 30):       # reflections
        for k in range(8): y = 580 + k * 22; d.line([(i + r.randint(-4, 4), y), (i + 10 + r.randint(-4, 4), y)], fill=(160, 130, 210) if k % 2 else (255, 220, 150), width=2)
    save(im.filter(ImageFilter.SMOOTH), 'art-han-river-night')


def noraebang():
    r = random.Random(6); im = grad((30, 8, 50), (12, 4, 24)); d = ImageDraw.Draw(im)
    d.rectangle([300, 140, 900, 480], fill=(10, 20, 60))
    for i, y in enumerate((300, 360, 410)):
        d.rounded_rectangle([360, y, 840 - i * 80, y + 26], 10, fill=(255, 255, 255) if i else (120, 220, 255))
    im = glow(im, lambda dd: dd.rectangle([300, 140, 900, 480], fill=(40, 80, 200)), 40, .8)
    def neon(dd):
        dd.arc([60, 80, 260, 280], 0, 360, fill=(255, 60, 180), width=8); dd.arc([940, 520, 1140, 720], 0, 360, fill=(80, 220, 255), width=8)
        for k in range(7): dd.line([(120 + k * 160, 760), (160 + k * 160, 700)], fill=(255, 220, 90), width=6)
    im = glow(im, neon, 12, 1.4)
    d = ImageDraw.Draw(im)           # microphone
    d.rounded_rectangle([560, 560, 640, 760], 30, fill=(30, 30, 40)); d.ellipse([545, 500, 655, 610], fill=(180, 180, 200))
    for k in range(6): d.line([(555 + k * 18, 510), (555 + k * 18, 600)], fill=(130, 130, 150), width=2)
    save(im, 'art-noraebang')


def photocards():
    r = random.Random(7); im = grad((255, 236, 244), (232, 226, 255)); d = ImageDraw.Draw(im)
    pal = [((255, 170, 200), (255, 220, 160)), ((170, 200, 255), (210, 170, 255)), ((170, 240, 210), (170, 210, 255)), ((255, 200, 170), (255, 160, 200))]
    for i in range(11):
        cw, ch = 170, 250; card = grad(*pal[i % 4], cw, ch); cd = ImageDraw.Draw(card)
        cd.rounded_rectangle([10, 10, cw - 10, ch - 10], 14, outline=(255, 255, 255), width=4)
        for _ in range(4):
            x, y, s = r.randint(25, cw - 25), r.randint(25, ch - 25), r.randint(5, 10)
            cd.polygon([(x, y - s), (x + s * .3, y - s * .3), (x + s, y), (x + s * .3, y + s * .3), (x, y + s), (x - s * .3, y + s * .3), (x - s, y), (x - s * .3, y - s * .3)], fill=(255, 255, 255))
        cd.ellipse([cw / 2 - 26, ch / 2 - 26, cw / 2 + 26, ch / 2 + 26], outline=(255, 255, 255), width=5)   # heart-ish badge
        mask = Image.new('L', (cw, ch), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw, ch], 18, fill=255)
        rot = card.rotate(r.randint(-25, 25), expand=True, fillcolor=(0, 0, 0)); m = mask.rotate(0, expand=False)
        m = Image.new('L', (cw, ch), 255).rotate(r.randint(-25, 25), expand=True)
        rm = mask.rotate(0); rcard = card.convert('RGBA'); rcard.putalpha(mask); rcard = rcard.rotate(r.randint(-28, 28), expand=True)
        sh = Image.new('RGBA', rcard.size, (0, 0, 0, 0)); sh.putalpha(rcard.split()[3].point(lambda v: v // 4)); sh = sh.filter(ImageFilter.GaussianBlur(8))
        x, y = 40 + (i % 6) * 190 + r.randint(-20, 20), 60 + (i // 6) * 330 + r.randint(-30, 30)
        im.paste(sh, (x + 8, y + 12), sh); im.paste(rcard, (x, y), rcard)
    save(im, 'art-photocards')


def rain_umbrella():
    r = random.Random(8); im = grad((26, 34, 52), (12, 16, 28)); d = ImageDraw.Draw(im)
    for x0 in (80, 1000):           # buildings
        d.rectangle([x0, 120, x0 + 160, 640], fill=(20, 24, 40))
        for wy in range(150, 620, 40):
            for wx in range(x0 + 20, x0 + 140, 40):
                if r.random() < .5: d.rectangle([wx, wy, wx + 18, wy + 24], fill=(255, 200, 130))
    im = glow(im, lambda dd: dd.polygon([(600, 140), (620, 140), (760, 660), (460, 660)], fill=(120, 110, 70)), 30)   # street lamp light cone
    d = ImageDraw.Draw(im); d.rectangle([606, 120, 614, 660], fill=(10, 12, 20)); d.rectangle([590, 120, 640, 136], fill=(10, 12, 20))
    im = glow(im, lambda dd: dd.ellipse([596, 128, 636, 152], fill=(255, 230, 160)), 14, 1.5)
    d = ImageDraw.Draw(im); d.rectangle([0, 640, W, H], fill=(14, 16, 26))
    d.pieslice([470, 520, 650, 640], 180, 360, fill=(250, 200, 40)); d.line([(560, 580), (560, 690)], fill=(30, 30, 30), width=5)   # yellow umbrella
    d.ellipse([536, 640, 584, 700], fill=(10, 10, 16)); d.rectangle([538, 690, 582, 760], fill=(10, 10, 16))   # figure from behind
    im = glow(im, lambda dd: dd.ellipse([440, 690, 690, 740], fill=(90, 80, 30)), 20)   # reflection
    d = ImageDraw.Draw(im)
    for _ in range(700): x, y = r.randint(0, W), r.randint(0, H); d.line([(x, y), (x - 4, y + 18)], fill=(150, 170, 200), width=1)
    save(im, 'art-rain-umbrella')


if __name__ == '__main__':
    for fn in (lightstick_ocean, music_stage, seoul_rooftop, convenience_store, han_river, noraebang, photocards, rain_umbrella): fn()
