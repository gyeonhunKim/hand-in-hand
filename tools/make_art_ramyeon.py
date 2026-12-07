"""Ramyeon bowl illustrations drawn from scratch with Pillow (no packaging, no logos)."""
import math, random, sys
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; W, H = 1200, 800

def table(seed, base=(150, 98, 60)):
    r = random.Random(seed); im = Image.new('RGB', (W, H), base); d = ImageDraw.Draw(im)
    for y in range(0, H, 3):
        v = int(14 * math.sin(y / 23 + r.random()) + r.randint(-6, 6))
        d.line([(0, y), (W, y)], fill=tuple(max(0, min(255, c + v)) for c in base), width=3)
    for x in (300, 600, 900): d.line([(x, 0), (x, H)], fill=tuple(c - 35 for c in base), width=3)
    return im

def shadow(im, box, off=18, blur=22):
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).ellipse([box[0] + off, box[1] + off, box[2] + off, box[3] + off], fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(blur)); im.paste((30, 20, 12), (0, 0), sh)

def noodles(d, cx, cy, R, col, dark, seed, n=70, thick=7):
    r = random.Random(seed)
    for _ in range(n):
        a = r.uniform(0, 2 * math.pi); rad = r.uniform(0.05, 0.8) * R; ph = r.uniform(0, 6)
        pts = []
        for t in range(40):
            ang = a + t * 0.09
            rr = rad + 10 * math.sin(t * 0.9 + ph)
            x, y = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
            if math.hypot(x - cx, y - cy) < R * 0.92: pts.append((x, y))
        if len(pts) > 3:
            d.line(pts, fill=dark, width=thick + 2, joint='curve'); d.line(pts, fill=col, width=thick, joint='curve')

def bowl(im, cx, cy, R, rim=(235, 232, 225), inner=(205, 60, 35)):
    shadow(im, (cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20))
    d = ImageDraw.Draw(im)
    d.ellipse([cx - R - 22, cy - R - 22, cx + R + 22, cy + R + 22], fill=rim)
    d.ellipse([cx - R - 22, cy - R - 22, cx + R + 22, cy + R + 22], outline=tuple(c - 40 for c in rim), width=4)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=inner)
    return d

def egg(d, x, y, s=1.0):
    d.ellipse([x - 52 * s, y - 40 * s, x + 52 * s, y + 40 * s], fill=(250, 248, 240), outline=(220, 215, 200), width=3)
    d.ellipse([x - 24 * s, y - 20 * s, x + 24 * s, y + 20 * s], fill=(250, 160, 30))

def scallions(d, cx, cy, R, seed, col=(95, 170, 70)):
    r = random.Random(seed)
    for _ in range(40):
        a = r.uniform(0, 6.28); rr = r.uniform(0, R * 0.75); x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        d.ellipse([x - 9, y - 9, x + 9, y + 9], outline=col, width=4)

def chopsticks(d, x=1010):
    d.polygon([(x, 120), (x + 14, 120), (x + 26, 700), (x + 16, 700)], fill=(205, 205, 210))
    d.polygon([(x + 40, 110), (x + 54, 110), (x + 70, 690), (x + 60, 690)], fill=(190, 190, 196))

def red_ramyeon():
    im = table(1); d = bowl(im, 520, 400, 300, rim=(232, 228, 220), inner=(200, 55, 30))
    noodles(d, 520, 400, 300, (240, 200, 120), (200, 140, 60), 2)
    egg(d, 600, 330); scallions(d, 520, 420, 300, 3)
    for _ in range(14):
        r = random.Random(_); x, y = 520 + r.uniform(-200, 200), 400 + r.uniform(-200, 200)
        d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(255, 120, 70))
    chopsticks(d); return im

def jjajang():
    im = table(4, (120, 85, 60)); d = bowl(im, 520, 400, 300, rim=(245, 245, 245), inner=(240, 220, 170))
    noodles(d, 520, 400, 300, (232, 196, 120), (190, 150, 80), 5, n=60)
    r = random.Random(6)
    for _ in range(90):
        x, y = 520 + r.uniform(-180, 180), 400 + r.uniform(-170, 170)
        if math.hypot(x - 520, y - 400) < 210:
            s = r.uniform(12, 30); d.ellipse([x - s, y - s, x + s, y + s], fill=(40 + r.randint(0, 15), 28, 18))
    for _ in range(10):
        x, y = 520 + r.uniform(-120, 120), 400 + r.uniform(-120, 120); d.rectangle([x, y, x + 50, y + 8], fill=(120, 185, 90))
    chopsticks(d); return im

def bibim():
    im = table(7, (170, 120, 80)); d = bowl(im, 520, 400, 300, rim=(200, 205, 212), inner=(225, 228, 232))
    noodles(d, 520, 400, 280, (235, 120, 70), (190, 70, 40), 8, n=90, thick=6)
    r = random.Random(9)
    for _ in range(18):
        x, y = 470 + r.uniform(-60, 60), 330 + r.uniform(-50, 50); d.rectangle([x, y, x + 70, y + 9], fill=(120, 190, 95))
    egg(d, 620, 470, 0.9)
    for _ in range(60):
        x, y = 520 + r.uniform(-230, 230), 400 + r.uniform(-230, 230)
        if math.hypot(x - 520, y - 400) < 250: d.ellipse([x - 3, y - 2, x + 3, y + 2], fill=(250, 240, 210))
    chopsticks(d); return im

def carbo():
    im = table(10, (110, 80, 62)); d = bowl(im, 520, 400, 300, rim=(40, 40, 45), inner=(250, 210, 150))
    noodles(d, 520, 400, 300, (245, 150, 70), (210, 100, 40), 11, n=80)
    r = random.Random(12)
    for _ in range(30):
        x, y = 520 + r.uniform(-200, 200), 400 + r.uniform(-200, 200)
        if math.hypot(x - 520, y - 400) < 240: d.polygon([(x, y), (x + 22, y + 4), (x + 8, y + 20)], fill=(255, 235, 170))
    for _ in range(80):
        x, y = 520 + r.uniform(-220, 220), 400 + r.uniform(-220, 220)
        if math.hypot(x - 520, y - 400) < 250: d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(30, 30, 30))
    chopsticks(d); return im

def jjamppong():
    im = table(13, (95, 70, 55)); d = bowl(im, 520, 400, 300, rim=(30, 30, 34), inner=(185, 45, 25))
    noodles(d, 520, 400, 300, (240, 205, 140), (200, 150, 80), 14, n=55, thick=9)
    r = random.Random(15)
    for _ in range(7):
        x, y = 520 + r.uniform(-180, 180), 400 + r.uniform(-180, 180)
        d.ellipse([x - 34, y - 34, x + 34, y + 34], outline=(250, 240, 230), width=13)
    for _ in range(5):
        x, y = 520 + r.uniform(-200, 200), 400 + r.uniform(-200, 200)
        d.ellipse([x - 40, y - 22, x + 40, y + 22], fill=(35, 30, 45)); d.ellipse([x - 26, y - 12, x + 26, y + 12], fill=(240, 150, 80))
    for _ in range(25):
        x, y = 520 + r.uniform(-220, 220), 400 + r.uniform(-220, 220)
        if math.hypot(x - 520, y - 400) < 250: d.rectangle([x, y, x + 40, y + 12], fill=(110, 170, 80))
    chopsticks(d); return im

for name, fn in [('art-ramyeon-red', red_ramyeon), ('art-ramyeon-jjajang', jjajang), ('art-ramyeon-bibim', bibim), ('art-ramyeon-carbo', carbo), ('art-ramyeon-jjamppong', jjamppong)]:
    fn().save(f'{OUT}/{name}.webp', 'WEBP', quality=86, method=6); print(name)
