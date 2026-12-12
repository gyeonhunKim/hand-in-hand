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


def tickets(name, top, bottom, accent, seed):
    """Concert tickets scattered on a table (no names, no logos)."""
    r = random.Random(seed); im = grad(top, bottom)
    im = glow(im, lambda d: d.ellipse([200, 100, 1000, 700], fill=tuple(int(v * .5) for v in accent)), 160, 1.0)
    for i in range(9):
        tw, th = 360, 150; t = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
        base = [(255, 250, 240), accent, (255, 255, 255)][i % 3]
        td.rounded_rectangle([0, 0, tw, th], 16, fill=base)
        td.line([(tw - 100, 12), (tw - 100, th - 12)], fill=(200, 190, 180), width=3)
        for k in range(5): td.rectangle([24, 30 + k * 20, 24 + r.randint(80, 200), 38 + k * 20], fill=tuple(max(0, v - 90) for v in base))
        for k in range(10): td.rectangle([tw - 80 + (k % 2) * 30, 22 + k * 11, tw - 60 + (k % 2) * 30, 28 + k * 11], fill=(40, 40, 50))
        t = t.rotate(r.randint(-35, 35), expand=True)
        sh = Image.new('RGBA', t.size, (0, 0, 0, 0)); sh.putalpha(t.split()[3].point(lambda v: v // 3)); sh = sh.filter(ImageFilter.GaussianBlur(10))
        x, y = r.randint(-60, W - 260), r.randint(-40, H - 160)
        im.paste(sh, (x + 10, y + 14), sh); im.paste(t, (x, y), t)
    save(im, name)


def confetti_stage():
    r = random.Random(11); im = grad((40, 10, 30), (12, 6, 24))
    im = glow(im, lambda d: d.ellipse([300, 380, 900, 900], fill=(255, 190, 90)), 120, 1.3)
    d = ImageDraw.Draw(im); d.polygon([(380, 640), (820, 640), (760, 560), (440, 560)], fill=(60, 30, 50))
    im = glow(im, lambda dd: dd.polygon([(580, 330), (620, 330), (650, 560), (550, 560)], fill=(255, 210, 110)), 6, 1.4)   # trophy-ish beam
    d = ImageDraw.Draw(im)
    cols = [(255, 210, 90), (255, 110, 160), (140, 200, 255), (255, 255, 255)]
    for _ in range(420):
        x, y, s = r.randint(0, W), r.randint(0, H), r.randint(4, 11); c = r.choice(cols); a = r.random() * 3
        d.polygon([(x, y), (x + s * 2, y + a), (x + s * 2 - a, y + s), (x - a, y + s)], fill=c)
    save(im, 'art-confetti-stage')


def album_stack():
    r = random.Random(12); im = grad((250, 240, 230), (236, 222, 214)); d = ImageDraw.Draw(im)
    pal = [(255, 120, 150), (120, 140, 255), (110, 210, 180), (255, 200, 90), (190, 130, 255), (60, 60, 80)]
    for i in range(7):                # album cases leaning in a row
        x = 90 + i * 150; h = r.randint(380, 470); c = pal[i % len(pal)]
        d.rectangle([x, 700 - h, x + 130, 700], fill=c); d.rectangle([x + 8, 700 - h + 8, x + 122, 700 - 8], outline=(255, 255, 255), width=3)
        d.ellipse([x + 35, 700 - h // 2 - 30, x + 95, 700 - h // 2 + 30], outline=(255, 255, 255), width=4)
    d.rectangle([0, 700, W, H], fill=(200, 180, 168))
    d.ellipse([820, 520, 1160, 860], fill=(25, 25, 30)); d.ellipse([960, 660, 1020, 720], fill=(255, 120, 150))   # vinyl
    for k in range(6): d.ellipse([840 + k * 12, 540 + k * 12, 1140 - k * 12, 840 - k * 12], outline=(50, 50, 58), width=2)
    save(im, 'art-album-stack')


def hearts():
    r = random.Random(13); im = grad((255, 228, 238), (255, 204, 222)); d = ImageDraw.Draw(im)
    def heart(x, y, s, c):
        d.ellipse([x - s, y - s, x, y], fill=c); d.ellipse([x, y - s, x + s, y], fill=c); d.polygon([(x - s, y - s / 2 + 2), (x + s, y - s / 2 + 2), (x, y + s)], fill=c)
    for _ in range(60): heart(r.randint(0, W), r.randint(0, H), r.randint(14, 60), r.choice([(255, 150, 185), (255, 255, 255), (255, 110, 150), (255, 190, 210)]))
    heart(600, 420, 170, (240, 60, 110))
    save(im, 'art-hearts')


def calendar():
    r = random.Random(14); im = grad((230, 238, 255), (210, 222, 250)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([250, 110, 950, 720], 30, fill=(255, 255, 255)); d.rounded_rectangle([250, 110, 950, 220], 30, fill=(90, 100, 230)); d.rectangle([250, 180, 950, 220], fill=(90, 100, 230))
    for k in (380, 820): d.rounded_rectangle([k - 12, 80, k + 12, 150], 10, fill=(60, 60, 80))
    marks = [(255, 110, 150), (255, 200, 80), (110, 200, 170)]
    for row in range(5):
        for col in range(7):
            x, y = 285 + col * 92, 250 + row * 92
            d.rounded_rectangle([x, y, x + 78, y + 78], 12, fill=(240, 242, 250))
            if r.random() < .22: d.ellipse([x + 20, y + 20, x + 58, y + 58], fill=r.choice(marks))
    save(im, 'art-calendar')


def dance_floor():
    r = random.Random(15); im = grad((16, 10, 36), (6, 4, 16)); d = ImageDraw.Draw(im)
    for gx in range(-6, 20):          # perspective LED floor
        for gy in range(8):
            y0 = 380 + gy ** 1.6 * 14; y1 = 380 + (gy + 1) ** 1.6 * 14; sc0 = .3 + gy * .12; sc1 = .3 + (gy + 1) * .12
            x0 = 600 + (gx * 90 - 600) * sc0; x1 = 600 + ((gx + 1) * 90 - 600) * sc0; x2 = 600 + ((gx + 1) * 90 - 600) * sc1; x3 = 600 + (gx * 90 - 600) * sc1
            v = r.random(); c = (int(60 + 190 * v), int(40 + 60 * (1 - v)), int(150 + 100 * (1 - v))) if (gx + gy) % 2 else (20, 16, 40)
            d.polygon([(x0, y0), (x1, y0), (x2, y1), (x3, y1)], fill=c)
    im = glow(im, lambda dd: [dd.line([(x, 0), (600 + (x - 600) * 2, 380)], fill=(160, 120, 255), width=8) for x in (300, 600, 900)], 20)
    save(im, 'art-dance-floor')


def talk_show():
    r = random.Random(16); im = grad((255, 238, 214), (250, 214, 190)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([140, 140, 640, 420], 40, fill=(255, 255, 255)); d.polygon([(260, 410), (330, 410), (230, 500)], fill=(255, 255, 255))
    d.rounded_rectangle([560, 300, 1060, 560], 40, fill=(255, 120, 140)); d.polygon([(930, 550), (990, 550), (1020, 640)], fill=(255, 120, 140))
    for k in range(3): d.ellipse([290 + k * 80, 255, 330 + k * 80, 295], fill=(60, 60, 80))
    for k in range(3): d.ellipse([720 + k * 80, 410, 760 + k * 80, 450], fill=(255, 255, 255))
    d.rounded_rectangle([90, 520, 150, 700], 28, fill=(50, 50, 60)); d.rectangle([115, 700, 125, H], fill=(50, 50, 60))   # microphone
    save(im, 'art-talk-show')


def film_reel():
    r = random.Random(17); im = grad((14, 14, 22), (34, 24, 44)); d = ImageDraw.Draw(im)
    im = glow(im, lambda dd: dd.polygon([(1200, 0), (1200, 120), (0, 800), (0, 560)], fill=(255, 230, 170)), 60, .6)   # projector light
    d = ImageDraw.Draw(im)
    for cx, cy, rad in ((380, 380, 230), (860, 300, 160)):
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(70, 70, 82)); d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=(30, 30, 38))
        for k in range(6):
            import math as m; a = k * m.pi / 3; ox, oy = cx + m.cos(a) * rad * .55, cy + m.sin(a) * rad * .55
            d.ellipse([ox - rad * .2, oy - rad * .2, ox + rad * .2, oy + rad * .2], fill=(30, 30, 38))
    d.rectangle([0, 640, W, 720], fill=(20, 20, 26))
    for x in range(0, W, 46): d.rectangle([x + 8, 652, x + 30, 668], fill=(200, 200, 210)); d.rectangle([x + 8, 692, x + 30, 708], fill=(200, 200, 210))
    save(im, 'art-film-reel')


def snack_shelf():
    """A Korean convenience-store snack aisle: rows of colourful bags and boxes (no brands, no text)."""
    r = random.Random(31); im = grad((250, 246, 238), (232, 226, 214)); d = ImageDraw.Draw(im)
    pal = [(232, 70, 60), (255, 196, 40), (60, 150, 230), (250, 130, 40), (120, 190, 90), (200, 80, 160), (250, 220, 120), (110, 80, 60), (240, 240, 245), (40, 60, 120)]
    for row, (y0, y1) in enumerate([(60, 250), (300, 490), (540, 730)]):
        d.rectangle([0, y1, W, y1 + 22], fill=(200, 196, 188)); d.rectangle([0, y1 + 22, W, y1 + 30], fill=(170, 165, 156))
        d.rectangle([0, y1 + 4, W, y1 + 16], fill=(255, 230, 90))                      # price rail
        for k in range(0, W, 150): d.rectangle([k + 20, y1 + 5, k + 70, y1 + 15], fill=(255, 255, 255))
        x = 14
        while x < W - 40:
            w = r.randint(70, 120); h = r.randint(int((y1 - y0) * .62), y1 - y0 - 6); c = r.choice(pal); top = y1 - h
            if r.random() < .65:   # chip bag: puffy, crimped top
                d.rounded_rectangle([x, top, x + w, y1], radius=18, fill=c)
                for zx in range(x + 4, x + w - 4, 10): d.polygon([(zx, top + 2), (zx + 5, top - 6), (zx + 10, top + 2)], fill=c)
                d.ellipse([x + w * .2, top + h * .3, x + w * .8, top + h * .3 + w * .6], fill=tuple(min(255, v + 70) for v in c))
                d.rounded_rectangle([x + 8, top + 12, x + w - 8, top + 26], radius=6, fill=(255, 255, 255))
            else:                  # box
                d.rectangle([x, top + 10, x + w, y1], fill=c); d.rectangle([x, top + 10, x + w, top + 30], fill=tuple(max(0, v - 40) for v in c))
                for k in range(3): d.rectangle([x + 14 + k * (w - 28) / 3, top + 50, x + 10 + (k + 1) * (w - 28) / 3, top + 50 + (h - 60) * .4], fill=(110, 70, 40))
            x += w + r.randint(6, 14)
    im = im.filter(ImageFilter.GaussianBlur(.6))
    save(im, 'art-snack-shelf')


def snack_table():
    """Snacks spread on a table, seen from above: sticks, choux puffs, corn cones, chips, a cake round (no brands)."""
    r = random.Random(32); im = grad((246, 236, 222), (236, 222, 204)); d = ImageDraw.Draw(im)
    for y in range(0, H, 60): d.line([(0, y), (W, y)], fill=(232, 216, 196), width=2)
    d.ellipse([60, 80, 460, 480], fill=(255, 255, 255)); d.ellipse([80, 100, 440, 460], fill=(248, 244, 238))      # plate of sticks
    for i in range(12):
        a = -0.95 + i * 0.075; x0, y0 = 140, 400
        x1, y1 = x0 + 260 * math.cos(a), y0 + 260 * math.sin(a)
        d.line([(x0, y0), (x1, y1)], fill=(222, 190, 130), width=12); d.line([(x0 + (x1 - x0) * .35, y0 + (y1 - y0) * .35), (x1, y1)], fill=(92, 56, 34), width=14)
    d.ellipse([560, 60, 940, 440], fill=(255, 255, 255)); d.ellipse([580, 80, 920, 420], fill=(250, 246, 240))    # bowl of choux puffs
    for i in range(18):
        aa, rr = r.uniform(0, math.tau), 125 * math.sqrt(r.random()); cx, cy = 750 + rr * math.cos(aa), 250 + rr * math.sin(aa); rad = r.uniform(26, 32)
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(214, 160, 90)); d.ellipse([cx - rad * .6, cy - rad * .7, cx + rad * .2, cy - rad * .1], fill=(236, 196, 130))
    for i in range(16):                                                                                            # corn cones
        cx, cy = 120 + (i % 4) * 95 + r.uniform(-15, 15), 560 + (i // 4) * 50 + r.uniform(-10, 10); a = r.uniform(0, math.tau); L = 52
        tip = (cx + math.cos(a) * L, cy + math.sin(a) * L); b1 = (cx + math.cos(a + math.pi / 2) * 22, cy + math.sin(a + math.pi / 2) * 22); b2 = (cx - math.cos(a + math.pi / 2) * 22, cy - math.sin(a + math.pi / 2) * 22)
        d.polygon([tip, b1, b2], fill=(240, 176, 60)); d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=(206, 140, 40)); d.ellipse([cx - 13, cy - 13, cx + 13, cy + 13], fill=(170, 110, 30))
    for i in range(22):                                                                                            # chips
        cx, cy = r.uniform(560, 900), r.uniform(520, 770); rw, rh = r.uniform(30, 44), r.uniform(20, 30)
        d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], fill=(250, 214, 110)); d.ellipse([cx - rw * .5, cy - rh * .5, cx + rw * .2, cy], fill=(255, 232, 160))
    d.ellipse([960, 500, 1160, 700], fill=(70, 40, 26)); d.ellipse([975, 515, 1145, 685], fill=(92, 56, 34))        # chocolate cake round
    d.arc([1000, 540, 1120, 660], 200, 340, fill=(120, 80, 50), width=6)
    d.rounded_rectangle([980, 120, 1150, 420], radius=20, fill=(255, 205, 60)); d.rounded_rectangle([1000, 140, 1130, 180], radius=10, fill=(255, 255, 255))  # a snack bag
    d.ellipse([1010, 220, 1120, 330], fill=(255, 232, 140))
    save(im, 'art-snack-table')


def study_desk():
    """Top-down study desk: open notebook with neat lines, pencil, mug, phone, sticky notes (no text)."""
    im = grad((236, 228, 214), (224, 212, 194)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([250, 150, 950, 650], radius=14, fill=(255, 255, 255)); d.line([(600, 150), (600, 650)], fill=(220, 214, 206), width=4)
    for y in range(220, 620, 40):
        d.line([(290, y), (570, y)], fill=(200, 210, 230), width=2); d.line([(630, y), (910, y)], fill=(200, 210, 230), width=2)
    for i, y in enumerate(range(212, 600, 80)):   # little "letters" as simple strokes
        for k in range(5):
            x = 300 + k * 50; d.line([(x, y), (x + 26, y)], fill=(60, 60, 80), width=5); d.line([(x + 13, y), (x + 13, y + 24)], fill=(60, 60, 80), width=5)
    d.ellipse([660, 300, 760, 400], outline=(230, 80, 90), width=8); d.rectangle([800, 300, 880, 400], outline=(60, 130, 220), width=8)
    d.polygon([(700, 560), (1000, 430), (1010, 450), (710, 580)], fill=(255, 200, 60)); d.polygon([(700, 560), (710, 580), (680, 585)], fill=(240, 200, 160))
    d.ellipse([1000, 120, 1150, 270], fill=(250, 250, 250)); d.ellipse([1020, 140, 1130, 250], fill=(140, 90, 60)); d.rounded_rectangle([1130, 170, 1170, 220], radius=12, outline=(250, 250, 250), width=10)
    d.rounded_rectangle([60, 200, 180, 430], radius=18, fill=(40, 40, 50)); d.rounded_rectangle([70, 215, 170, 415], radius=10, fill=(120, 170, 255))
    for x, y, c in [(70, 520, (255, 236, 120)), (120, 600, (255, 170, 200)), (980, 520, (170, 230, 190))]:
        d.rectangle([x, y, x + 110, y + 110], fill=c)
    save(im, 'art-study-desk')


def speech_bubbles():
    """Colourful chat bubbles with typing dots (no text)."""
    r = random.Random(41); im = grad((246, 240, 255), (232, 236, 252)); d = ImageDraw.Draw(im)
    bubbles = [(90, 90, 560, 250, (255, 120, 160), 'l'), (640, 170, 1110, 330, (110, 160, 255), 'r'), (140, 370, 640, 520, (255, 196, 60), 'l'), (560, 560, 1100, 720, (120, 200, 150), 'r')]
    for x0, y0, x1, y1, c, side in bubbles:
        d.rounded_rectangle([x0 + 8, y0 + 10, x1 + 8, y1 + 10], radius=50, fill=(210, 206, 226))
        d.rounded_rectangle([x0, y0, x1, y1], radius=50, fill=c)
        tx = x0 + 40 if side == 'l' else x1 - 40
        d.polygon([(tx - 20, y1 - 10), (tx + 20, y1 - 10), (tx - 30 if side == 'l' else tx + 30, y1 + 40)], fill=c)
        for k in range(3):
            cx = (x0 + x1) / 2 + (k - 1) * 60; cy = (y0 + y1) / 2
            d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(255, 255, 255))
    for i in range(14):
        x, y = r.randint(40, 1160), r.randint(20, 780); d.text((x, y), '♥', fill=(255, 150, 190))
    save(im, 'art-speech-bubbles')


def skincare_shelf():
    """Pastel skincare bottles, jars and tubes on a shelf (no brands, no text)."""
    im = grad((252, 238, 240), (240, 226, 236)); d = ImageDraw.Draw(im)
    d.rectangle([0, 600, W, 640], fill=(255, 255, 255)); d.rectangle([0, 640, W, 660], fill=(226, 210, 220))
    items = [(120, 'bottle', (255, 200, 210)), (270, 'jar', (220, 236, 255)), (420, 'tube', (255, 236, 200)), (560, 'bottle', (210, 240, 220)), (720, 'dropper', (240, 220, 255)), (870, 'jar', (255, 220, 200)), (1010, 'tube', (220, 230, 250))]
    for x, kind, c in items:
        if kind == 'bottle':
            d.rounded_rectangle([x, 330, x + 110, 600], radius=26, fill=c); d.rectangle([x + 35, 270, x + 75, 335], fill=(250, 250, 250)); d.rectangle([x + 30, 250, x + 80, 275], fill=(200, 190, 200))
        elif kind == 'jar':
            d.rounded_rectangle([x - 10, 470, x + 130, 600], radius=22, fill=c); d.rounded_rectangle([x - 16, 440, x + 136, 480], radius=14, fill=(250, 250, 250))
        elif kind == 'tube':
            d.polygon([(x + 10, 300), (x + 100, 300), (x + 90, 560), (x + 20, 560)], fill=c); d.rounded_rectangle([x + 22, 555, x + 88, 600], radius=8, fill=(250, 250, 250))
        else:
            d.rounded_rectangle([x, 380, x + 100, 600], radius=20, fill=c); d.rectangle([x + 38, 320, x + 62, 385], fill=(250, 250, 250)); d.ellipse([x + 28, 270, x + 72, 330], fill=(60, 60, 70))
        d.rounded_rectangle([x + 20, 470 if kind != 'jar' else 510, x + 90, 500 if kind != 'jar' else 530], radius=6, fill=(255, 255, 255))
    for i in range(30):
        r = random.Random(i); x, y = r.randint(0, W), r.randint(0, 240); d.ellipse([x, y, x + 8, y + 8], fill=(255, 255, 255))
    save(im, 'art-skincare-shelf')


def subway_map():
    """A simple subway-map style network: coloured lines and white station dots (not a real map)."""
    im = Image.new('RGB', (W, H), (248, 248, 250)); d = ImageDraw.Draw(im)
    lines = [((60, 400), (380, 400), (520, 260), (900, 260), (1140, 260), (60, 30, 230)), ((200, 80), (200, 300), (420, 520), (800, 520), (1000, 720), (40, 170, 90)),
             ((80, 700), (360, 700), (600, 460), (600, 120), (1100, 120), (240, 120, 40)), ((700, 760), (700, 600), (1000, 400), (1140, 400), (1140, 400), (230, 60, 140))]
    for *pts, c in lines: d.line(pts, fill=c, width=18, joint='curve')
    for *pts, c in lines:
        for (x, y) in pts: d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=(255, 255, 255), outline=(40, 40, 50), width=5)
    for x, y in [(520, 260), (600, 460), (420, 520), (900, 260)]: d.ellipse([x - 24, y - 24, x + 24, y + 24], fill=(255, 255, 255), outline=(40, 40, 50), width=7)
    save(im, 'art-subway-map')


def suitcase_trip():
    """Trip-planning flat lay: suitcase, passport, boarding pass, camera, map (no text)."""
    im = grad((210, 232, 246), (190, 216, 236)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([110, 180, 530, 700], radius=40, fill=(250, 110, 90)); d.rounded_rectangle([250, 120, 390, 190], radius=20, outline=(60, 60, 70), width=14)
    for x in (200, 440): d.rectangle([x - 8, 200, x + 8, 680], fill=(220, 80, 70))
    d.rounded_rectangle([600, 160, 820, 460], radius=16, fill=(40, 70, 140)); d.ellipse([665, 250, 755, 340], outline=(230, 200, 120), width=6)
    d.rounded_rectangle([860, 170, 1140, 300], radius=12, fill=(255, 255, 255)); d.line([(1050, 180), (1050, 290)], fill=(200, 200, 210), width=3)
    for y in (205, 235, 265): d.line([(885, y), (1020, y)], fill=(170, 180, 200), width=8)
    d.rounded_rectangle([620, 520, 900, 700], radius=24, fill=(50, 50, 60)); d.ellipse([700, 560, 820, 680], fill=(90, 90, 110)); d.ellipse([730, 590, 790, 650], fill=(150, 200, 240))
    d.polygon([(940, 380), (1150, 350), (1170, 700), (960, 730)], fill=(250, 244, 220))
    d.line([(960, 450), (1060, 520), (1100, 620), (1160, 640)], fill=(240, 120, 100), width=6); d.ellipse([1050, 510, 1074, 534], fill=(240, 120, 100))
    save(im, 'art-suitcase-trip')


def korean_table():
    """Korean meal from above: rice, soup, side dishes (banchan), spoon and chopsticks."""
    im = grad((150, 104, 72), (128, 88, 60)); d = ImageDraw.Draw(im)
    for y in range(0, H, 90): d.line([(0, y), (W, y + 20)], fill=(140, 96, 66), width=3)
    d.ellipse([260, 430, 520, 690], fill=(250, 250, 250)); d.ellipse([285, 455, 495, 665], fill=(255, 255, 250))       # rice
    for i in range(60):
        r = random.Random(i); x, y = r.randint(310, 470), r.randint(480, 640); d.ellipse([x, y, x + 10, y + 6], fill=(240, 240, 232))
    d.ellipse([580, 420, 880, 720], fill=(60, 60, 64)); d.ellipse([605, 445, 855, 695], fill=(214, 70, 40))              # stew
    for x, y in [(680, 520), (760, 600), (720, 640), (800, 520)]: d.rectangle([x, y, x + 34, y + 34], fill=(250, 246, 230))
    dishes = [(160, 130, (220, 60, 40)), (400, 110, (90, 160, 70)), (640, 120, (250, 200, 80)), (880, 140, (150, 90, 60)), (1000, 380, (230, 120, 60))]
    for x, y, c in dishes:
        d.ellipse([x, y, x + 180, y + 180], fill=(250, 250, 250)); d.ellipse([x + 40, y + 40, x + 140, y + 140], fill=c)
    d.rounded_rectangle([960, 600, 990, 790], radius=10, fill=(200, 200, 210)); d.ellipse([940, 560, 1010, 640], fill=(200, 200, 210))
    d.line([(1050, 560), (1080, 790)], fill=(200, 200, 210), width=10); d.line([(1080, 555), (1110, 790)], fill=(200, 200, 210), width=10)
    save(im, 'art-korean-table')


def gadget_desk():
    """Gadget flat lay: foldable phone, earbuds case, fitness band, 3-in-1 charger stand, suction mount (no logos, no text)."""
    im = grad((236, 232, 246), (214, 208, 232)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([90, 150, 470, 650], radius=36, fill=(40, 42, 54)); d.line([(280, 160), (280, 640)], fill=(70, 72, 88), width=6)   # open foldable
    d.rounded_rectangle([110, 170, 450, 630], radius=26, fill=(120, 150, 230)); d.line([(280, 170), (280, 630)], fill=(150, 175, 240), width=4)
    for i, c in enumerate([(255, 140, 180), (255, 210, 110), (130, 220, 190), (190, 150, 255)]):
        x, y = 140 + (i % 2) * 160, 210 + (i // 2) * 120; d.rounded_rectangle([x, y, x + 120, y + 90], radius=18, fill=c)
    d.rounded_rectangle([560, 450, 760, 620], radius=60, fill=(250, 250, 252)); d.line([(570, 510), (750, 510)], fill=(215, 215, 225), width=4)   # earbuds case
    d.ellipse([650, 560, 670, 580], fill=(120, 220, 150))
    d.rounded_rectangle([830, 520, 1130, 600], radius=40, fill=(255, 170, 200)); d.rounded_rectangle([930, 500, 1030, 620], radius=26, fill=(40, 42, 54))   # band
    d.rounded_rectangle([945, 515, 1015, 605], radius=16, fill=(90, 200, 240))
    d.rounded_rectangle([600, 360, 1120, 400], radius=20, fill=(250, 250, 252)); d.rectangle([840, 140, 880, 370], fill=(250, 250, 252))   # 3-in-1 stand
    d.ellipse([780, 110, 940, 270], fill=(250, 250, 252)); d.ellipse([805, 135, 915, 245], outline=(200, 200, 215), width=6)
    d.ellipse([640, 300, 720, 360], fill=(230, 230, 238)); d.ellipse([1010, 300, 1090, 360], fill=(230, 230, 238))
    d.ellipse([560, 700, 720, 780], fill=(60, 60, 72)); d.rectangle([625, 670, 655, 720], fill=(60, 60, 72)); d.ellipse([595, 650, 685, 690], fill=(90, 90, 105))   # suction mount
    save(im, 'art-gadget-desk')


def phone_battery():
    """Phone with a big battery symbol and a small screwdriver (repair mood, no logos, no text)."""
    im = grad((214, 240, 228), (186, 224, 206)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([420, 90, 780, 730], radius=56, fill=(36, 38, 48)); d.rounded_rectangle([440, 110, 760, 710], radius=42, fill=(250, 250, 252))
    d.rounded_rectangle([555, 130, 645, 158], radius=14, fill=(36, 38, 48))
    d.rounded_rectangle([500, 280, 700, 560], radius=22, outline=(36, 38, 48), width=14); d.rounded_rectangle([565, 250, 635, 284], radius=8, fill=(36, 38, 48))
    d.rounded_rectangle([522, 470, 678, 540], radius=10, fill=(250, 90, 80))
    d.polygon([(610, 310), (560, 420), (600, 420), (585, 500), (645, 380), (605, 380)], fill=(255, 200, 60))
    d.rounded_rectangle([850, 520, 1080, 556], radius=18, fill=(240, 120, 100)); d.rectangle([1080, 530, 1180, 546], fill=(170, 175, 190))
    for x, y, c in [(150, 200, (255, 236, 120)), (230, 560, (255, 170, 200)), (980, 220, (170, 200, 250))]: d.ellipse([x, y, x + 60, y + 60], fill=c)
    save(im, 'art-phone-battery')


# ---- 12-12: more card illustrations, so every post card has a picture (learn / beauty / travel topics) ----
FONT = pathlib.Path(__file__).resolve().parent.parent / 'node_modules/pretendard/dist/public/static/alternative/Pretendard-Black.ttf'
def kfont(size):
    from PIL import ImageFont
    return ImageFont.truetype(str(FONT), size)


def shadow_box(d, box, radius, fill, off=10, sh=(0, 0, 0, 0)):
    x0, y0, x1, y1 = box
    d.rounded_rectangle([x0 + off, y0 + off, x1 + off, y1 + off], radius=radius, fill=sh)
    d.rounded_rectangle(box, radius=radius, fill=fill)


def hangul_tiles():
    """Wooden letter tiles spelling Korean letters and syllables (our own drawing)."""
    r = random.Random(51); im = grad((255, 244, 230), (250, 228, 206)); d = ImageDraw.Draw(im)
    tiles = [('ㄱ', 150, 140), ('ㄴ', 330, 110), ('ㄷ', 510, 150), ('ㅏ', 700, 120), ('ㅗ', 880, 160),
             ('한', 250, 360), ('글', 450, 380), ('사', 690, 360), ('랑', 890, 390), ('ㅎ', 120, 580), ('ㅣ', 390, 600), ('안', 620, 590), ('녕', 830, 610)]
    cols = [(255, 214, 160), (250, 200, 140), (255, 224, 180)]
    for ch, x, y in tiles:
        a = r.uniform(-8, 8); t = Image.new('RGBA', (190, 190), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
        td.rounded_rectangle([12, 16, 182, 186], 26, fill=(200, 150, 100, 255)); td.rounded_rectangle([6, 6, 176, 176], 26, fill=r.choice(cols) + (255,))
        td.text((91, 88), ch, font=kfont(104), fill=(90, 50, 30), anchor='mm')
        t = t.rotate(a, resample=Image.BICUBIC, expand=True); im.paste(t, (x, y), t)
    save(im, 'art-hangul-tiles')


def number_blocks():
    """Toy blocks with numbers and their Korean words (하나 둘 셋 / 일 이 삼)."""
    im = grad((228, 242, 255), (206, 228, 250)); d = ImageDraw.Draw(im)
    blocks = [('1', '하나', 130, (255, 120, 150)), ('2', '둘', 470, (255, 196, 70)), ('3', '셋', 810, (110, 200, 160))]
    for n, w, x, c in blocks:
        d.polygon([(x, 300), (x + 260, 300), (x + 320, 240), (x + 60, 240)], fill=tuple(min(255, v + 40) for v in c))
        d.polygon([(x + 260, 300), (x + 320, 240), (x + 320, 500), (x + 260, 560)], fill=tuple(int(v * .78) for v in c))
        d.rectangle([x, 300, x + 260, 560], fill=c); d.text((x + 130, 420), n, font=kfont(190), fill=(255, 255, 255), anchor='mm')
        d.rounded_rectangle([x + 20, 610, x + 240, 720], 30, fill=(255, 255, 255)); d.text((x + 130, 664), w, font=kfont(66), fill=(60, 60, 80), anchor='mm')
    for x, y, ch in [(80, 90, '일'), (560, 70, '이'), (1060, 110, '삼')]:
        d.text((x, y), ch, font=kfont(80), fill=(150, 180, 230))
    save(im, 'art-number-blocks')


def birthday_cake():
    """Birthday cake with candles, balloons and confetti."""
    r = random.Random(52); im = grad((255, 236, 244), (250, 218, 232)); d = ImageDraw.Draw(im)
    for _ in range(80):
        x, y = r.randint(0, W), r.randint(0, H); d.rectangle([x, y, x + 12, y + 6], fill=r.choice([(255, 150, 180), (255, 210, 90), (130, 200, 255), (150, 220, 170)]))
    for bx, by, c in [(170, 170, (255, 120, 150)), (1010, 140, (130, 170, 255)), (1090, 300, (255, 200, 80))]:
        d.line([(bx, by + 110), (bx + 20, by + 330)], fill=(180, 160, 170), width=3); d.ellipse([bx - 75, by - 95, bx + 75, by + 110], fill=c)
    d.ellipse([300, 600, 900, 700], fill=(255, 255, 255))
    d.rounded_rectangle([360, 470, 840, 650], 30, fill=(255, 170, 190)); d.rounded_rectangle([420, 330, 780, 490], 30, fill=(255, 240, 230))
    for x in range(380, 830, 60): d.ellipse([x, 455, x + 50, 505], fill=(255, 255, 255))
    for x in range(440, 770, 55): d.ellipse([x, 318, x + 40, 352], fill=(255, 150, 170))
    for i, x in enumerate((480, 560, 640, 720)):
        d.rounded_rectangle([x, 230, x + 22, 330], 6, fill=[(130, 170, 255), (255, 200, 80), (150, 220, 170), (255, 130, 160)][i])
        d.ellipse([x - 4, 186, x + 26, 236], fill=(255, 180, 60)); d.ellipse([x + 4, 200, x + 18, 228], fill=(255, 240, 160))
    save(im, 'art-birthday-cake')


def love_letter():
    """An envelope with a heart seal, a folded letter and small flowers."""
    r = random.Random(53); im = grad((255, 240, 236), (250, 222, 220)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([330, 150, 870, 470], 14, fill=(255, 255, 255))
    for y in range(210, 440, 44): d.line([(380, y), (820, y)], fill=(240, 200, 210), width=6)
    d.polygon([(260, 330), (940, 330), (940, 700), (260, 700)], fill=(255, 196, 200))
    d.polygon([(260, 330), (600, 560), (940, 330), (940, 700), (260, 700)], fill=(255, 176, 186))
    d.polygon([(260, 700), (600, 480), (940, 700)], fill=(255, 160, 172))
    def heart(x, y, s, c):
        d.ellipse([x - s, y - s, x, y], fill=c); d.ellipse([x, y - s, x + s, y], fill=c); d.polygon([(x - s, y - s / 2 + 2), (x + s, y - s / 2 + 2), (x, y + s)], fill=c)
    heart(600, 560, 60, (220, 50, 80))
    for x, y in [(120, 160), (1080, 220), (140, 600), (1060, 620), (1000, 90)]:
        for k in range(5):
            a = k * 2 * math.pi / 5; d.ellipse([x + 34 * math.cos(a) - 26, y + 34 * math.sin(a) - 26, x + 34 * math.cos(a) + 26, y + 34 * math.sin(a) + 26], fill=(255, 255, 255))
        d.ellipse([x - 18, y - 18, x + 18, y + 18], fill=(255, 200, 80))
    for _ in range(14): heart(r.randint(60, 1140), r.randint(40, 760), r.randint(10, 22), (255, 140, 170))
    save(im, 'art-love-letter')


def wedding_envelope():
    """A white cash-gift envelope with a red seal circle, two rings and petals (wedding guest mood)."""
    r = random.Random(54); im = grad((246, 242, 236), (232, 226, 218)); d = ImageDraw.Draw(im)
    for _ in range(40):
        x, y = r.randint(0, W), r.randint(0, H); d.ellipse([x, y, x + 22, y + 14], fill=(255, 200, 210))
    d.rounded_rectangle([180, 200, 640, 680], 10, fill=(214, 206, 196)); d.rounded_rectangle([170, 190, 630, 670], 10, fill=(255, 255, 255))
    d.polygon([(170, 190), (630, 190), (400, 330)], fill=(244, 240, 234))
    d.ellipse([340, 400, 460, 520], fill=(210, 40, 50)); d.text((400, 458), '축', font=kfont(72), fill=(255, 255, 255), anchor='mm')
    for cx, cy in [(800, 420), (900, 470)]:
        d.ellipse([cx - 110, cy - 110, cx + 110, cy + 110], outline=(220, 180, 90), width=26)
    d.polygon([(800, 290), (770, 320), (800, 350), (830, 320)], fill=(200, 230, 255))
    save(im, 'art-wedding-envelope')


def christmas_tree():
    """A Christmas tree with ornaments, presents and falling snow over a night street glow."""
    r = random.Random(55); im = grad((24, 40, 80), (40, 60, 110)); d = ImageDraw.Draw(im)
    d.rectangle([0, 640, W, H], fill=(236, 240, 250))
    for i, (y0, y1, w) in enumerate([(140, 340, 170), (260, 480, 240), (380, 640, 320)]):
        d.polygon([(600, y0), (600 - w, y1), (600 + w, y1)], fill=(40, 140, 90) if i % 2 == 0 else (30, 120, 80))
    d.rectangle([570, 640, 630, 700], fill=(120, 80, 50))
    sx, sy = 600, 120
    d.polygon([(sx + 50 * math.cos(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45), sy - 50 * math.sin(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45)) for k in range(10)], fill=(255, 210, 70))
    for _ in range(26):
        y = r.randint(220, 620); half = (y - 140) * .5; x = r.randint(int(600 - half * .9), int(600 + half * .9))
        d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=r.choice([(255, 90, 100), (255, 210, 70), (120, 180, 255), (255, 255, 255)]))
    for x, w, c, rib in [(330, 160, (240, 80, 90), (255, 220, 120)), (790, 140, (110, 160, 255), (255, 255, 255)), (930, 110, (255, 200, 70), (230, 70, 80))]:
        d.rectangle([x, 700 - w * .8, x + w, 760], fill=c); d.rectangle([x + w / 2 - 10, 700 - w * .8, x + w / 2 + 10, 760], fill=rib)
    for _ in range(120):
        x, y, s = r.randint(0, W), r.randint(0, 640), r.randint(3, 8); d.ellipse([x, y, x + s, y + s], fill=(255, 255, 255))
    save(im, 'art-christmas-tree')


def moon_night():
    """A crescent moon over sleeping rooftops, stars and one warm window (good-night mood)."""
    r = random.Random(56); im = grad((20, 24, 60), (60, 50, 110)); d = ImageDraw.Draw(im)
    for _ in range(90):
        x, y, s = r.randint(0, W), r.randint(0, 520), r.choice([2, 3, 4, 6]); d.ellipse([x, y, x + s, y + s], fill=(255, 250, 220))
    im = glow(im, lambda g: g.ellipse([760, 90, 1000, 330], fill=(120, 110, 70)), 60)
    d = ImageDraw.Draw(im); d.ellipse([780, 110, 980, 310], fill=(255, 240, 180)); d.ellipse([840, 80, 1040, 280], fill=(34, 34, 76))
    for x, w, h in [(0, 260, 220), (240, 220, 300), (440, 260, 240), (680, 240, 330), (900, 300, 260)]:
        d.rectangle([x, H - h, x + w, H], fill=(28, 30, 64))
        for wx in range(x + 30, x + w - 40, 70):
            for wy in range(H - h + 40, H - 40, 80): d.rectangle([wx, wy, wx + 30, wy + 40], fill=(44, 48, 90))
    d.rectangle([520, 620, 560, 670], fill=(255, 210, 110))
    d.text((300, 160), 'Z', font=kfont(60), fill=(200, 200, 255)); d.text((350, 110), 'z', font=kfont(44), fill=(200, 200, 255)); d.text((390, 70), 'z', font=kfont(32), fill=(200, 200, 255))
    save(im, 'art-moon-night')


def bullet_train():
    """A sleek high-speed train (generic, no livery or logo) running past mountains."""
    im = grad((200, 230, 255), (236, 246, 255)); d = ImageDraw.Draw(im)
    d.polygon([(0, 520), (220, 300), (420, 480), (640, 260), (900, 470), (1060, 330), (1200, 450), (1200, 560), (0, 560)], fill=(150, 200, 170))
    d.polygon([(560, 330), (640, 260), (720, 330)], fill=(255, 255, 255))
    d.rectangle([0, 560, W, H], fill=(200, 210, 200)); d.rectangle([0, 640, W, 660], fill=(110, 110, 120))
    for x in range(0, W, 60): d.rectangle([x, 660, x + 30, 680], fill=(150, 130, 110))
    d.rounded_rectangle([60, 480, 980, 640], 40, fill=(250, 250, 252))
    d.polygon([(980, 480), (1150, 600), (1150, 640), (980, 640)], fill=(250, 250, 252)); d.polygon([(980, 480), (1080, 540), (980, 540)], fill=(60, 80, 120))
    d.rectangle([60, 590, 1150, 610], fill=(40, 90, 200))
    for x in range(110, 940, 110): d.rounded_rectangle([x, 510, x + 80, 560], 12, fill=(60, 80, 120))
    for x, l in [(30, 300), (10, 180), (40, 240)]: d.line([(x - l, 520 + l % 7 * 10), (x, 520 + l % 7 * 10)], fill=(255, 255, 255), width=6)
    save(im, 'art-bullet-train')


def sauna_eggs():
    """Jjimjilbang snack set: baked eggs in a basket, a cup of rice punch, a towel rolled into a 'sheep hat'."""
    im = grad((255, 236, 210), (246, 214, 180)); d = ImageDraw.Draw(im)
    for y in range(80, H, 120): d.line([(0, y), (W, y)], fill=(236, 200, 160), width=6)
    d.ellipse([140, 330, 620, 700], fill=(180, 120, 70)); d.ellipse([170, 340, 590, 520], fill=(140, 90, 50))
    for x, y in [(230, 380), (330, 350), (430, 370), (280, 440), (390, 450), (490, 420)]:
        d.ellipse([x, y, x + 90, y + 115], fill=(170, 110, 70)); d.ellipse([x + 15, y + 12, x + 45, y + 45], fill=(200, 140, 95))
    d.polygon([(700, 360), (860, 360), (840, 650), (720, 650)], fill=(255, 255, 255)); d.polygon([(708, 420), (852, 420), (838, 640), (722, 640)], fill=(240, 220, 170))
    for x, y in [(740, 520), (780, 560), (810, 500)]: d.ellipse([x, y, x + 16, y + 10], fill=(255, 250, 230))
    d.ellipse([880, 160, 1120, 330], fill=(255, 190, 200))
    d.ellipse([860, 200, 960, 300], fill=(255, 210, 215)); d.ellipse([1040, 200, 1140, 300], fill=(255, 210, 215))
    for k in range(3): d.arc([890 + k * 20, 140, 1110 - k * 20, 300], 200, 340, fill=(255, 255, 255), width=6)
    for x in (300, 380, 460):
        d.arc([x - 30, 160, x + 30, 260], 90, 270, fill=(255, 255, 255), width=8); d.arc([x - 30, 60, x + 30, 160], 270, 90, fill=(255, 255, 255), width=8)
    save(im, 'art-sauna-eggs')


def pc_gaming():
    """A gaming desk at night: glowing monitor, RGB keyboard, headset and a cup of instant noodles."""
    r = random.Random(57); im = grad((18, 16, 40), (30, 24, 60))
    im = glow(im, lambda g: g.rectangle([330, 110, 870, 450], fill=(70, 90, 200)), 60)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([320, 100, 880, 460], 18, fill=(20, 20, 30)); d.rectangle([340, 120, 860, 440], fill=(40, 60, 140))
    for _ in range(18):
        x, y = r.randint(360, 820), r.randint(140, 410); d.rectangle([x, y, x + r.randint(30, 90), y + 14], fill=r.choice([(255, 120, 200), (120, 220, 255), (255, 220, 100), (140, 255, 170)]))
    d.rectangle([570, 460, 630, 540], fill=(30, 30, 40)); d.rounded_rectangle([480, 530, 720, 560], 10, fill=(30, 30, 40))
    d.rectangle([0, 580, W, H], fill=(40, 34, 70))
    d.rounded_rectangle([250, 620, 850, 730], 16, fill=(24, 24, 34))
    for i in range(14):
        for j in range(3):
            c = [(255, 90, 160), (255, 180, 80), (120, 230, 140), (90, 180, 255), (180, 120, 255)][(i + j) % 5]
            d.rounded_rectangle([270 + i * 41, 636 + j * 30, 300 + i * 41, 660 + j * 30], 5, fill=c)
    d.ellipse([890, 600, 1020, 720], fill=(240, 240, 248)); d.rectangle([900, 640, 1010, 760], fill=(240, 240, 248)); d.ellipse([900, 610, 1010, 670], fill=(230, 80, 60))
    d.arc([60, 420, 240, 620], 180, 360, fill=(60, 60, 80), width=22); d.ellipse([50, 520, 110, 640], fill=(255, 90, 160)); d.ellipse([190, 520, 250, 640], fill=(255, 90, 160))
    save(im, 'art-pc-gaming')


def cafe_cups():
    """Café counter: iced americano, a latte with heart art, and a slice of cake (no logos)."""
    im = grad((240, 228, 214), (226, 208, 190)); d = ImageDraw.Draw(im)
    d.rectangle([0, 600, W, H], fill=(170, 120, 84))
    d.polygon([(200, 200), (420, 200), (395, 640), (225, 640)], fill=(235, 240, 248)); d.polygon([(212, 300), (408, 300), (395, 630), (225, 630)], fill=(80, 46, 26))
    for x, y in [(240, 330), (310, 360), (260, 420), (340, 300)]: d.rounded_rectangle([x, y, x + 50, y + 50], 8, fill=(200, 220, 240))
    d.rectangle([330, 90, 350, 330], fill=(255, 120, 150))
    d.ellipse([540, 520, 880, 650], fill=(255, 255, 255)); d.polygon([(560, 380), (860, 380), (830, 600), (590, 600)], fill=(255, 255, 255))
    d.ellipse([570, 360, 850, 420], fill=(200, 150, 100))
    d.ellipse([672, 372, 712, 404], fill=(250, 240, 228)); d.ellipse([706, 372, 746, 404], fill=(250, 240, 228)); d.polygon([(674, 392), (744, 392), (709, 414)], fill=(250, 240, 228))
    d.arc([840, 420, 920, 520], 270, 90, fill=(255, 255, 255), width=16)
    d.polygon([(940, 640), (1140, 640), (1140, 520)], fill=(255, 240, 220)); d.polygon([(940, 640), (1140, 520), (1140, 490), (940, 610)], fill=(255, 180, 200))
    d.ellipse([1100, 470, 1140, 510], fill=(220, 40, 60))
    save(im, 'art-cafe-cups')


def ski_slope():
    """Snowy mountains, a ski lift and ski tracks (generic, not a real resort)."""
    r = random.Random(58); im = grad((150, 200, 250), (220, 238, 255)); d = ImageDraw.Draw(im)
    d.polygon([(0, 500), (300, 180), (520, 420), (780, 120), (1200, 520), (1200, H), (0, H)], fill=(250, 252, 255))
    d.polygon([(300, 180), (240, 250), (300, 240), (360, 260)], fill=(220, 230, 245)); d.polygon([(780, 120), (700, 210), (790, 190), (870, 220)], fill=(220, 230, 245))
    for x in range(40, 1200, 90):
        y = 560 + (x % 180) / 3
        d.polygon([(x, y - 70), (x - 30, y), (x + 30, y)], fill=(40, 120, 90)); d.rectangle([x - 5, y, x + 5, y + 16], fill=(110, 80, 60))
    d.line([(120, 700), (1080, 160)], fill=(60, 60, 70), width=5)
    for t in (.25, .5, .75):
        x, y = 120 + 960 * t, 700 - 540 * t
        d.line([(x, y), (x, y + 50)], fill=(60, 60, 70), width=4); d.rounded_rectangle([x - 34, y + 50, x + 34, y + 90], 8, fill=(240, 80, 80))
    for k in range(3): d.arc([300 + k * 30, 420, 900 + k * 30, 900], 200, 280, fill=(200, 215, 235), width=5)
    save(im, 'art-ski-slope')


def makeup_palette():
    """Eyeshadow palette, lipsticks and a brush (no brands)."""
    im = grad((255, 234, 236), (246, 214, 222)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([150, 180, 700, 620], 30, fill=(50, 44, 50)); d.rounded_rectangle([170, 200, 680, 600], 22, fill=(70, 62, 70))
    shades = [(250, 210, 200), (240, 170, 160), (210, 120, 120), (180, 90, 100), (250, 200, 170), (230, 150, 120), (200, 110, 90), (150, 80, 70), (255, 220, 230)]
    for i, c in enumerate(shades):
        x, y = 200 + (i % 3) * 160, 225 + (i // 3) * 122; d.rounded_rectangle([x, y, x + 140, y + 100], 18, fill=c)
    for i, (x, c) in enumerate([(780, (220, 40, 70)), (880, (240, 120, 130)), (980, (200, 80, 90))]):
        d.rectangle([x, 420, x + 70, 640], fill=(40, 40, 46)); d.rectangle([x + 8, 330, x + 62, 425], fill=(220, 200, 150))
        d.polygon([(x + 14, 330), (x + 56, 330), (x + 56, 250 + i * 10), (x + 14, 290 + i * 10)], fill=c)
    d.polygon([(230, 690), (640, 650), (645, 672), (232, 712)], fill=(60, 50, 60)); d.ellipse([620, 630, 720, 690], fill=(240, 200, 190))
    save(im, 'art-makeup-palette')


def sun_cream():
    """A sunscreen tube and a bright sun over a soft sky (no brands, no text)."""
    im = grad((190, 230, 255), (255, 236, 210))
    im = glow(im, lambda g: g.ellipse([780, 60, 1060, 340], fill=(140, 110, 20)), 70)
    d = ImageDraw.Draw(im); d.ellipse([830, 110, 1010, 290], fill=(255, 210, 70))
    for k in range(12):
        a = k * math.pi / 6; d.line([(920 + 120 * math.cos(a), 200 + 120 * math.sin(a)), (920 + 160 * math.cos(a), 200 + 160 * math.sin(a))], fill=(255, 200, 70), width=12)
    d.polygon([(330, 200), (590, 200), (560, 610), (360, 610)], fill=(255, 255, 255)); d.rounded_rectangle([370, 600, 550, 700], 18, fill=(255, 150, 120))
    d.rounded_rectangle([370, 300, 550, 420], 20, fill=(255, 200, 80)); d.ellipse([425, 325, 495, 395], fill=(255, 255, 255))
    d.ellipse([620, 560, 760, 640], fill=(255, 255, 255)); d.ellipse([700, 590, 840, 660], fill=(255, 250, 245))
    save(im, 'art-sun-cream')


def pharmacy_shelf():
    """Pharmacy mood: a green cross sign, medicine boxes, patches and a bottle (no brands)."""
    im = grad((232, 248, 240), (210, 236, 224)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([510, 60, 690, 240], 30, fill=(40, 170, 110)); d.rectangle([570, 90, 630, 210], fill=(255, 255, 255)); d.rectangle([540, 120, 660, 180], fill=(255, 255, 255))
    for y in (420, 650): d.rectangle([60, y, 1140, y + 20], fill=(255, 255, 255))
    for i, (x, w, h, c) in enumerate([(100, 160, 120, (255, 160, 150)), (290, 120, 160, (130, 180, 255)), (440, 180, 110, (255, 210, 110)), (660, 140, 150, (170, 220, 180)), (830, 200, 120, (240, 170, 220)), (1060, 60, 140, (255, 255, 255))]):
        d.rectangle([x, 420 - h, x + w, 420], fill=c); d.rectangle([x + 10, 420 - h + 20, x + w - 10, 420 - h + 46], fill=(255, 255, 255))
    for x in (120, 280, 440):
        d.rounded_rectangle([x, 560, x + 130, 650], 30, fill=(250, 220, 190))
        for k in range(3): d.ellipse([x + 30 + k * 30, 595, x + 42 + k * 30, 607], fill=(230, 190, 160))
    d.rounded_rectangle([660, 470, 780, 650], 20, fill=(200, 120, 70)); d.rectangle([680, 440, 760, 480], fill=(255, 255, 255))
    for x, y, c in [(860, 600, (255, 255, 255)), (930, 610, (255, 120, 120)), (1000, 600, (255, 255, 255))]: d.ellipse([x, y, x + 50, y + 30], fill=c)
    save(im, 'art-pharmacy-shelf')


def money_cards():
    """Payment flat lay: a transit card, a bank card, coins and notes (no numbers, no logos)."""
    r = random.Random(59); im = grad((236, 240, 255), (214, 222, 248)); d = ImageDraw.Draw(im)
    for i, c in enumerate([(150, 200, 160), (130, 180, 140)]):
        d.rotated = None; d.polygon([(140 + i * 40, 420 + i * 40), (640 + i * 40, 360 + i * 40), (680 + i * 40, 620 + i * 40), (180 + i * 40, 680 + i * 40)], fill=c)
    d.ellipse([360, 470, 480, 590], outline=(100, 150, 110), width=8)
    d.rounded_rectangle([600, 140, 1000, 390], 26, fill=(90, 110, 230)); d.rectangle([600, 200, 1000, 240], fill=(40, 40, 60)); d.rounded_rectangle([640, 280, 720, 340], 8, fill=(240, 200, 100))
    d.rounded_rectangle([140, 120, 520, 360], 26, fill=(255, 140, 170)); d.ellipse([420, 160, 490, 230], fill=(255, 255, 255)); d.rounded_rectangle([170, 290, 360, 320], 10, fill=(255, 255, 255))
    for _ in range(9):
        x, y, s = r.randint(760, 1100), r.randint(470, 700), r.randint(46, 70); d.ellipse([x - s, y - s, x + s, y + s], fill=(200, 160, 80)); d.ellipse([x - s + 10, y - s + 10, x + s - 10, y + s - 10], outline=(230, 200, 120), width=5)
    save(im, 'art-money-cards')


def sim_signal():
    """A phone, a SIM card and wifi / signal waves (getting online)."""
    im = grad((226, 236, 255), (204, 220, 250)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([200, 140, 520, 720], 50, fill=(40, 42, 56)); d.rounded_rectangle([222, 162, 498, 698], 36, fill=(250, 250, 252))
    for k, h in enumerate((40, 80, 120, 160)): d.rounded_rectangle([270 + k * 50, 450 - h, 300 + k * 50, 450], 6, fill=(60, 130, 240))
    d.polygon([(640, 260), (900, 260), (960, 320), (960, 620), (640, 620)], fill=(255, 210, 100)); d.rounded_rectangle([700, 340, 900, 540], 16, fill=(230, 180, 70))
    for x in (750, 800, 850): d.line([(x, 340), (x, 540)], fill=(210, 160, 60), width=5)
    for y in (410, 470): d.line([(700, y), (900, y)], fill=(210, 160, 60), width=5)
    for k in range(3): d.arc([980 - k * 70 - 60, 180 - k * 70 - 60, 1080 + k * 70 + 60, 280 + k * 70 + 60], 200, 340, fill=(90, 160, 250), width=18)
    save(im, 'art-sim-signal')


def versus_split():
    """Two halves, pink and blue, with a big 'VS' badge in the middle (food debate posts)."""
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    d.polygon([(0, 0), (680, 0), (520, H), (0, H)], fill=(255, 140, 170)); d.polygon([(680, 0), (W, 0), (W, H), (520, H)], fill=(110, 170, 255))
    r = random.Random(60)
    for _ in range(26):
        x, y = r.randint(0, 520), r.randint(0, H); d.ellipse([x, y, x + 26, y + 26], fill=(255, 190, 210))
        x, y = r.randint(680, W), r.randint(0, H); d.ellipse([x, y, x + 26, y + 26], fill=(170, 210, 255))
    d.ellipse([460, 260, 740, 540], fill=(255, 255, 255)); d.text((600, 400), 'VS', font=kfont(150), fill=(40, 40, 60), anchor='mm')
    d.text((250, 400), '찬성', font=kfont(110), fill=(255, 255, 255), anchor='mm'); d.text((950, 400), '반대', font=kfont(110), fill=(255, 255, 255), anchor='mm')
    save(im, 'art-versus-split')


def color_swatches():
    """A fan of colour swatches and a round mirror (personal colour analysis mood)."""
    im = grad((252, 244, 238), (240, 228, 222)); d = ImageDraw.Draw(im)
    cols = [(255, 190, 160), (250, 150, 120), (220, 110, 90), (250, 214, 120), (190, 210, 140), (150, 190, 230), (170, 150, 220), (230, 150, 200), (240, 120, 150)]
    for i, c in enumerate(cols):
        a = math.radians(200 + i * 16); x1, y1 = 420 + 360 * math.cos(a), 640 + 360 * math.sin(a); x2, y2 = 420 + 360 * math.cos(a + .25), 640 + 360 * math.sin(a + .25)
        d.polygon([(420, 640), (x1, y1), (x2, y2)], fill=c)
    d.ellipse([380, 600, 460, 680], fill=(255, 255, 255))
    d.ellipse([760, 170, 1100, 510], fill=(220, 200, 190)); d.ellipse([785, 195, 1075, 485], fill=(236, 246, 252)); d.rectangle([905, 500, 955, 680], fill=(220, 200, 190))
    d.line([(840, 260), (900, 220)], fill=(255, 255, 255), width=12)
    save(im, 'art-color-swatches')


def tree_lane():
    """A straight lane between tall trees towards a river (island day-trip mood, not a real place)."""
    im = grad((210, 236, 255), (240, 248, 236)); d = ImageDraw.Draw(im)
    d.rectangle([0, 470, W, 520], fill=(150, 200, 230))
    d.polygon([(520, 480), (680, 480), (1000, H), (200, H)], fill=(220, 190, 150)); d.rectangle([0, 520, W, H], fill=(140, 190, 120)); d.polygon([(520, 520), (680, 520), (1000, H), (200, H)], fill=(225, 196, 156))
    for k in range(7):
        t = k / 6; sc = .35 + t * 1.2; y = 470 + t * 300
        for side in (-1, 1):
            x = 600 + side * (110 + 330 * t ** 1.2)
            d.rectangle([x - 8 * sc, y - 60 * sc, x + 8 * sc, y], fill=(120, 80, 50))
            d.polygon([(x, y - 330 * sc), (x - 55 * sc, y - 50 * sc), (x + 55 * sc, y - 50 * sc)], fill=(60, 140, 80) if k % 2 else (80, 160, 90))
    save(im, 'art-tree-lane')


NEW_1212 = (hangul_tiles, number_blocks, birthday_cake, love_letter, wedding_envelope, christmas_tree, moon_night, bullet_train, sauna_eggs, pc_gaming,
            cafe_cups, ski_slope, makeup_palette, sun_cream, pharmacy_shelf, money_cards, sim_signal, versus_split, color_swatches, tree_lane)


if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1:  # draw only the named ones: python3 tools/make_art.py hangul_tiles birthday_cake (or: new)
        for fn in (NEW_1212 if sys.argv[1:] == ['new'] else [globals()[n] for n in sys.argv[1:]]): fn()
        raise SystemExit
    for fn in (lightstick_ocean, music_stage, seoul_rooftop, convenience_store, han_river, noraebang, photocards, rain_umbrella,
               confetti_stage, album_stack, hearts, calendar, dance_floor, talk_show, film_reel, snack_shelf, snack_table, study_desk, speech_bubbles, skincare_shelf, subway_map, suitcase_trip, korean_table, gadget_desk, phone_battery): fn()
    tickets('art-tickets-blue', (16, 24, 60), (30, 50, 110), (120, 170, 255), 21)
    tickets('art-tickets-orange', (60, 24, 16), (110, 50, 30), (255, 170, 90), 22)
    tickets('art-tickets-green', (14, 50, 40), (30, 96, 80), (130, 230, 180), 23)
