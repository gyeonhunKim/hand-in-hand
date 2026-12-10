"""Bias cup live-ranking short (lane P, 12-10): "Is your bias losing right now?" + top 3 girls / boys podium
from the real /api/worldcup/stats numbers, names as text only (no idol photos, no music, no AI faces).
No vote counts or percentages on screen (owner 12-10: ranks only).

  pip install kokoro-onnx soundfile pillow numpy ; Kokoro model files in $KOKORO_DIR (default /tmp/kokoro)
  curl -s 'https://kchingu.net/api/worldcup/stats?period=month' > /tmp/wc-month.json
  python3 tools/make_rank_short.py /tmp/wc-month.json [--date "DEC 10"] [--out social/videos/bias-cup-rank.mp4]
Ranking = the home box rule: championships, ties by 1:1 wins (src/components/HomeWorldCup.astro).
"""
import json, os, sys, pathlib, subprocess, argparse, tempfile
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[1]
W, H, FPS, SR = 1080, 1920, 30, 24000
PV = ROOT / 'promo-video/public'
F_BLACK, F_BOLD = str(PV / 'Pretendard-Black.ttf'), str(PV / 'Pretendard-Bold.ttf')
EMOJI = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
YEL, WHITE, PINK = (255, 214, 10), (255, 255, 255), (255, 92, 168)
MEDAL = {1: (255, 205, 60), 2: (205, 214, 228), 3: (222, 150, 92)}

def font(p, s): return ImageFont.truetype(p, s)

def load_people():
    groups = json.load(open(ROOT / 'src/data/idol-groups.json'))
    members = json.load(open(ROOT / 'src/data/artist-members.json'))['groups']
    out = {}
    for kind, key in (('boy', 'boy-groups'), ('girl', 'girl-groups')):
        for g in groups[key]:
            for m in members.get(g['id'], []):
                mid = m['name'].lower().replace(' ', '-').replace("'", '')
                out[f"{g['id']}--{mid}"] = dict(name=m['name'], ko=m['ko'], group=g['name'], fandom=g.get('fandom', ''), kind=kind)
    return out

def top3(stats, people, kind):
    rows = [(i, n) for i, n in stats.get('wins', {}).items() if n > 0 and people.get(i, {}).get('kind') == kind]
    rows.sort(key=lambda x: (-x[1], -(stats.get('matches', {}).get(x[0], [0])[0])))
    return [people[i] for i, _ in rows[:3]]

# ---------- drawing ----------
def bg_frame():
    im = Image.open(ROOT / 'public/photos/art-ai-concert-lightsticks-purple.webp').convert('RGB').resize((W, H))
    im = im.filter(ImageFilter.GaussianBlur(6))
    return ImageEnhance.Brightness(im).enhance(0.42)

def text_c(d, y, s, f, fill=WHITE, stroke=8):
    w = d.textlength(s, font=f)
    d.text(((W - w) / 2, y), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0))

def emoji(img, ch, cx, cy, size):
    e = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(e).text((0, 0), ch, font=ImageFont.truetype(EMOJI, 109), embedded_color=True)
    e = e.crop(e.getbbox()).resize((size, size), Image.LANCZOS)
    img.paste(e, (int(cx - size / 2), int(cy - size / 2)), e)

def pill(d, y, s, f, fill=PINK, fg=WHITE):
    w = d.textlength(s, font=f); x = (W - w) / 2
    d.rounded_rectangle((x - 34, y - 14, x + w + 34, y + f.size + 22), radius=40, fill=fill)
    d.text((x, y), s, font=f, fill=fg)

def fit(d, s, path, size, maxw):
    while size > 30 and d.textlength(s, font=font(path, size)) > maxw: size -= 4
    return font(path, size)

SLOTS = {1: (W // 2, 1230, 560), 2: (W // 2 - 345, 1360, 430), 3: (W // 2 + 345, 1440, 350)}  # cx, block top, block height

def podium(base, title, people, shown, pop, date):
    """shown = how many places are revealed (3 → #3 only, ... ), pop = 0..1 scale-in of the newest one."""
    img = base.copy(); d = ImageDraw.Draw(img)
    pill(d, 150, f'LIVE RANKING · {date}', font(F_BOLD, 40))
    text_c(d, 250, title, font(F_BLACK, 118), YEL, 10)
    text_c(d, 395, 'kchingu.net bias cup', font(F_BOLD, 46), WHITE, 5)
    revealed = {3: shown >= 1, 2: shown >= 2, 1: shown >= 3}
    newest = {1: 3, 2: 2, 3: 1}.get(shown)
    for place in (2, 3, 1):
        cx, top, hgt = SLOTS[place]; bw = 300
        d.rounded_rectangle((cx - bw / 2, top, cx + bw / 2, top + hgt), radius=26, fill=MEDAL[place] + (255,))
        num = font(F_BLACK, 150 if place == 1 else 120)
        nw = d.textlength(str(place), font=num)
        d.text((cx - nw / 2, top + 30), str(place), font=num, fill=(40, 20, 60))
        if not revealed[place]:
            q = font(F_BLACK, 130); d.text((cx - d.textlength('?', font=q) / 2, top - 175), '?', font=q, fill=WHITE, stroke_width=8, stroke_fill=(0, 0, 0))
            continue
        p = people[place - 1]
        layer = Image.new('RGBA', (W, 420), (0, 0, 0, 0)); ld = ImageDraw.Draw(layer)
        maxw = 400 if place == 1 else 320
        fn = fit(ld, p['name'], F_BLACK, 112 if place == 1 else 72, maxw)
        fg = font(F_BOLD, 44 if place == 1 else 38)
        sub = p['group']
        fg = fit(ld, sub, F_BOLD, fg.size, maxw)
        ko = font(F_BOLD, 48 if place == 1 else 40)
        y = 20
        for s, f, col, st in ((p['ko'], ko, YEL, 5), (p['name'], fn, WHITE, 9), (sub, fg, (235, 225, 255), 5)):
            w = ld.textlength(s, font=f); ld.text(((W - w) / 2, y), s, font=f, fill=col, stroke_width=st, stroke_fill=(0, 0, 0)); y += f.size + 14
        layer = layer.crop((0, 0, W, y + 10))
        s = 1.0
        if place == newest: s = 0.35 + 0.65 * min(1, pop) + 0.12 * np.sin(min(1, pop) * np.pi)
        lw, lh = int(W * s), int(layer.height * s)
        lay = layer.resize((max(1, lw), max(1, lh)), Image.LANCZOS)
        img.paste(lay, (int(cx - lw / 2), int(top - 30 - lh - (90 if place == 1 else 0))), lay)
        if place == 1 and place == newest and pop >= 1: emoji(img, '👑', cx, top - 120 - lh - 60, 110)
        elif place == 1 and place != newest: emoji(img, '👑', cx, top - 120 - lh - 60, 110)
    return img

def hook(base, date):
    img = base.copy(); d = ImageDraw.Draw(img)
    pill(d, 330, f'LIVE · K-POP BIAS CUP · {date}', font(F_BOLD, 42))
    f = font(F_BLACK, 150)
    for i, (s, c) in enumerate((('Is your', WHITE), ('bias', YEL), ('LOSING', PINK), ('right now?', WHITE))):
        text_c(d, 560 + i * 185, s, f, c, 12)
    emoji(img, '👀', W // 2, 1420, 190)
    return img

def cta(base, step):
    img = base.copy(); d = ImageDraw.Draw(img)
    text_c(d, 380, 'Not in the top 3?', font(F_BLACK, 104), WHITE, 9)
    emoji(img, '😳', W // 2, 600, 150)
    if step >= 1:
        text_c(d, 760, 'One game can', font(F_BLACK, 92), WHITE, 9)
        text_c(d, 870, 'change the ranking', font(F_BLACK, 92), YEL, 9)
    if step >= 2:
        pill(d, 1080, 'Play the bias cup', font(F_BLACK, 70), YEL, (30, 10, 50))
        text_c(d, 1230, 'kchingu.net', font(F_BLACK, 120), WHITE, 10)
    if step >= 3:
        text_c(d, 1480, "Who's your #1?", font(F_BLACK, 110), PINK, 10)
        emoji(img, '👇', W // 2, 1700, 130)
    return img

# ---------- audio ----------
def tts_all(lines, voice, speed):
    from kokoro_onnx import Kokoro
    kd = os.environ.get('KOKORO_DIR', '/tmp/kokoro')
    k = Kokoro(f'{kd}/kokoro-v1.0.onnx', f'{kd}/voices-v1.0.bin')
    out = []
    for s in lines:
        a, sr = k.create(s, voice=voice, speed=speed, lang='en-us'); assert sr == SR
        out.append(a.astype(np.float32))
    return out

def sfx(name):
    a, sr = sf.read(PV / 'sfx' / f'{name}.wav', dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != SR: a = np.interp(np.linspace(0, len(a), int(len(a) * SR / sr), endpoint=False), np.arange(len(a)), a).astype(np.float32)
    return a

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('stats'); ap.add_argument('--date', default='DEC 10')
    ap.add_argument('--out', default=str(ROOT / 'social/videos/bias-cup-rank.mp4')); ap.add_argument('--voice', default='af_heart')
    ap.add_argument('--bgm', default='w51-concert-korean.wav')
    a = ap.parse_args()
    stats = json.load(open(a.stats)); people = load_people()
    girls, boys = top3(stats, people, 'girl'), top3(stats, people, 'boy')
    assert len(girls) == 3 and len(boys) == 3, 'need 3 winners on each side'
    print('girls', [p['name'] for p in girls], 'boys', [p['name'] for p in boys])
    base = bg_frame()
    g3, g2, g1 = girls[2], girls[1], girls[0]; b3, b2, b1 = boys[2], boys[1], boys[0]
    # (vo line, frame function(t) , min seconds, sfx at start)
    segs = [
        ('Is your bias losing right now?', lambda t: hook(base, a.date), 1.9, 'syn-boom'),
        (f"Girls. Number three: {g3['name']}.", lambda t: podium(base, 'GIRLS TOP 3', girls, 1, t * 4, a.date), 0, 'syn-pop'),
        (f"Number two: {g2['name']}.", lambda t: podium(base, 'GIRLS TOP 3', girls, 2, t * 4, a.date), 0, 'syn-pop'),
        ('And number one...', lambda t: podium(base, 'GIRLS TOP 3', girls, 2, 1, a.date), 0, 'syn-riser'),
        (f"{g1['name']}!", lambda t: podium(base, 'GIRLS TOP 3', girls, 3, t * 4, a.date), 1.3, 'syn-sparkle'),
        (f"Boys. Number three: {b3['name']}.", lambda t: podium(base, 'BOYS TOP 3', boys, 1, t * 4, a.date), 0, 'syn-pop'),
        (f"Number two: {b2['name']}.", lambda t: podium(base, 'BOYS TOP 3', boys, 2, t * 4, a.date), 0, 'syn-pop'),
        ('And number one...', lambda t: podium(base, 'BOYS TOP 3', boys, 2, 1, a.date), 0, 'syn-riser'),
        (f"{b1['name']}!", lambda t: podium(base, 'BOYS TOP 3', boys, 3, t * 4, a.date), 1.3, 'syn-sparkle'),
        ('Your bias is not in the top three?', lambda t: cta(base, 0), 0, 'syn-scratch'),
        ('One game can change the ranking.', lambda t: cta(base, 1), 0, 'whoosh'),
        ('Play the bias cup on kchingu dot net.', lambda t: cta(base, 2), 0, 'syn-pop'),
        ("Who's your number one? Tell me in the comments!", lambda t: cta(base, 3), 2.2, 'syn-ding'),
    ]
    vo = tts_all([s[0] for s in segs], a.voice, 1.1)
    tmp = pathlib.Path(tempfile.mkdtemp()); n = 0
    durs = [max(len(v) / SR + 0.15, m) for v, (_, _, m, _) in zip(vo, segs)]
    total = sum(durs); mix = np.zeros(int((total + 0.5) * SR), np.float32); pos = 0.0
    for v, (line, fn, m, fx), dur in zip(vo, segs, durs):
        i = int(pos * SR); mix[i:i + len(v)] += v
        if fx: e = sfx(fx) * (0.35 if fx != 'syn-riser' else 0.25); mix[i:i + len(e)] += e[:len(mix) - i]
        frames = int(round(dur * FPS))
        for f in range(frames):
            fn(f / FPS).save(tmp / f'{n:05d}.png', compress_level=1) if f < 9 else os.link(tmp / f'{n - 1:05d}.png', tmp / f'{n:05d}.png')
            n += 1
        pos += dur
    bp = PV / 'bgm' / a.bgm
    if bp.exists():
        bg, bsr = sf.read(bp, dtype='float32'); bg = bg.mean(1) if bg.ndim > 1 else bg
        if bsr != SR: bg = np.interp(np.linspace(0, len(bg), int(len(bg) * SR / bsr), endpoint=False), np.arange(len(bg)), bg).astype(np.float32)
        bg = np.tile(bg, int(np.ceil(len(mix) / len(bg))))[:len(mix)]; mix += bg * 0.10
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    sf.write(tmp / 'a.wav', mix, SR)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(tmp / '%05d.png'), '-i', str(tmp / 'a.wav'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', a.out], check=True)
    print(a.out, f'{total:.1f}s')

if __name__ == '__main__':
    main()
