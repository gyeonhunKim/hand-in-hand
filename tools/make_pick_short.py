"""'Keep ONE' bias-cup short (lane P, 12-10): a play-along 1:1 game that promotes /kpop-bias-game/ without looking
like an ad. Hook "You can only keep ONE", 8 rapid matchups with a shrinking timer (viewer picks in their head),
final = the two current #1s from /api/worldcup/stats, then "the real one has 16 rounds" → kchingu.net.
Names as text only (no idol photos, clips, music, AI faces); no vote counts or % (owner 12-10).

  python3 tools/make_pick_short.py <stats-month.json> [--out social/videos/bias-cup-pick.mp4]
Reuses drawing/audio helpers from tools/make_rank_short.py (same Kokoro setup).
"""
import os, sys, json, pathlib, subprocess, argparse, tempfile
import numpy as np, soundfile as sf
from PIL import ImageDraw
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from make_rank_short import (ROOT, W, H, FPS, SR, PV, F_BLACK, F_BOLD, YEL, WHITE, PINK, font, load_people, top3,
                             bg_frame, text_c, emoji, pill, fit, tts_all, sfx)

PAIRS = [('blackpink--jennie', 'blackpink--lisa'), ('stray-kids--felix', 'stray-kids--hyunjin'), ('aespa--karina', 'aespa--winter'),
         ('bts--jung-kook', 'bts--v'), ('ive--an-yujin', 'ive--jang-wonyoung'), ('ateez--san', 'ateez--jongho'),
         ('txt--yeonjun', 'txt--soobin')]
TOP, BOT = (255, 92, 168), (150, 110, 255)

def name_block(img, p, cy, col):
    d = ImageDraw.Draw(img)
    fk = font(F_BOLD, 58); fn = fit(d, p['name'], F_BLACK, 150, 900); fg = font(F_BOLD, 54)
    text_c(d, cy - 150, p['ko'], fk, YEL, 6)
    text_c(d, cy - 80, p['name'], fn, WHITE, 11)
    text_c(d, cy - 80 + fn.size + 20, p['group'], fg, col, 6)

def matchup(base, a, b, t, dur, rnd, final=False):
    img = base.copy(); d = ImageDraw.Draw(img)
    pill(d, 120, 'FINAL ROUND · both #1 right now' if final else f'ROUND {rnd} / 8 · keep ONE', font(F_BOLD, 44), YEL if final else PINK, (30, 10, 50) if final else WHITE)
    name_block(img, a, 640, TOP)
    vs = font(F_BLACK, 140); text_c(d, 890, 'VS', vs, YEL, 10)
    name_block(img, b, 1330, BOT)
    left = max(0.0, 1 - t / dur); x0, x1, y = 140, W - 140, 1680   # timer bar
    d.rounded_rectangle((x0, y, x1, y + 34), radius=17, fill=(255, 255, 255, 60), outline=WHITE, width=3)
    if left > 0: d.rounded_rectangle((x0, y, x0 + (x1 - x0) * left, y + 34), radius=17, fill=PINK if left < 0.35 else YEL)
    emoji(img, '⏱️', x0 - 70, y + 17, 80)
    return img

def hook(base):
    img = base.copy(); d = ImageDraw.Draw(img)
    f = font(F_BLACK, 150)
    for i, (s, c) in enumerate((('You can', WHITE), ('only keep', WHITE), ('ONE', YEL), ('bias.', WHITE))):
        text_c(d, 470 + i * 185, s, f, c, 12)
    text_c(d, 1260, '1 second each. Go!', font(F_BLACK, 90), PINK, 9)
    emoji(img, '⏱️', W // 2, 1500, 170)
    return img

SHOTS = ROOT / 'promo-video/public/screens'   # bias-cup-{play,rank,setup}.jpg: kchingu.net captured with Playwright,
                                               # idol photos blurred (34px) and win/% columns hidden (see make_pick_short docstring)
def phone(img, name, t, y=520, w=640):
    from PIL import Image
    sh = Image.open(SHOTS / f'bias-cup-{name}.jpg').convert('RGB')
    z = 1 + 0.05 * min(1, t / 3)                       # slow push-in
    ww = int(w * z); hh = int(sh.height * ww / sh.width)
    sh = sh.resize((ww, hh), Image.LANCZOS)
    hh = min(hh, H - y - 40)
    sh = sh.crop((0, 0, ww, hh))
    m = Image.new('L', (ww, hh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, ww - 1, hh - 1), radius=48, fill=255)
    x = (W - ww) // 2
    ImageDraw.Draw(img).rounded_rectangle((x - 14, y - 14, x + ww + 14, y + hh + 14), radius=60, fill=(20, 12, 30))
    img.paste(sh, (x, y), m)

def cta(base, step, t=0):
    img = base.copy(); d = ImageDraw.Draw(img)
    if step == 0:
        text_c(d, 760, 'That was 8 rounds.', font(F_BLACK, 104), WHITE, 9)
        emoji(img, '😮‍💨', W // 2, 1020, 150) if False else emoji(img, '😵', W // 2, 1020, 150)
        return img
    if step == 1:
        text_c(d, 200, 'The real one:', font(F_BLACK, 96), WHITE, 9)
        text_c(d, 320, '16 rounds', font(F_BLACK, 110), YEL, 10)
        phone(img, 'play', t)
    elif step == 2:
        text_c(d, 200, '+ a live', font(F_BLACK, 96), WHITE, 9)
        text_c(d, 320, 'fan ranking', font(F_BLACK, 110), YEL, 10)
        phone(img, 'rank', t)
    else:
        text_c(d, 200, 'Who did you', font(F_BLACK, 96), WHITE, 9)
        text_c(d, 320, 'keep? 👇'.replace(' 👇', ''), font(F_BLACK, 110), PINK, 10)
        phone(img, 'setup', t)
        d = ImageDraw.Draw(img)
        pill(d, 1700, 'kchingu.net · bias cup', font(F_BLACK, 66), YEL, (30, 10, 50))
    return img

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('stats')
    ap.add_argument('--out', default=str(ROOT / 'social/videos/bias-cup-pick.mp4')); ap.add_argument('--voice', default='af_heart')
    ap.add_argument('--bgm', default='w51-concert-korean.wav')
    a = ap.parse_args()
    people = load_people(); stats = json.load(open(a.stats))
    g1, b1 = top3(stats, people, 'girl')[0], top3(stats, people, 'boy')[0]
    print('final:', g1['name'], 'vs', b1['name'])
    base = bg_frame()
    segs = [('You can only keep one bias. One second each. Go!', lambda t, d: hook(base), 0, 'syn-boom', False)]
    for i, (x, y) in enumerate(PAIRS, 1):
        A, B = people[x], people[y]
        segs.append((f"{A['name']}, or {B['name']}?", (lambda A, B, i: lambda t, d: matchup(base, A, B, t, d, i))(A, B, i), 1.6, 'syn-tick', True))
    segs.append((f"Final round. Both number one right now. {g1['name']}, or {b1['name']}?",
                 lambda t, d: matchup(base, g1, b1, t, d, 8, True), 0, 'syn-riser', True))
    segs += [("That was eight rounds.", lambda t, d: cta(base, 0), 0, 'syn-scratch', False),
             ("The real one has sixteen rounds.", lambda t, d: cta(base, 1, t), 1.8, 'whoosh', True),
             ("Plus a live fan ranking. It's the K-pop bias cup on kchingu dot net.", lambda t, d: cta(base, 2, t), 0, 'syn-pop', True),
             ("So, who did you keep? Comment below!", lambda t, d: cta(base, 3, t), 2.2, 'syn-ding', True)]
    vo = tts_all([s[0] for s in segs], a.voice, 1.2)
    tmp = pathlib.Path(tempfile.mkdtemp()); n = 0
    durs = [max(len(v) / SR + 0.12, m) for v, (_, _, m, _, _) in zip(vo, segs)]
    total = sum(durs); mix = np.zeros(int((total + 0.5) * SR), np.float32); pos = 0.0
    for v, (line, fn, m, fx, anim), dur in zip(vo, segs, durs):
        i = int(pos * SR); mix[i:i + len(v)] += v
        if fx: e = sfx(fx) * 0.3; mix[i:i + len(e)] += e[:len(mix) - i]
        frames = int(round(dur * FPS))
        for f in range(frames):
            if anim or f == 0: fn(f / FPS, dur).save(tmp / f'{n:05d}.png', compress_level=1)
            else: os.link(tmp / f'{n - 1:05d}.png', tmp / f'{n:05d}.png')
            n += 1
        pos += dur
    bp = PV / 'bgm' / a.bgm
    if bp.exists():
        bg, bsr = sf.read(bp, dtype='float32'); bg = bg.mean(1) if bg.ndim > 1 else bg
        if bsr != SR: bg = np.interp(np.linspace(0, len(bg), int(len(bg) * SR / bsr), endpoint=False), np.arange(len(bg)), bg).astype(np.float32)
        bg = np.tile(bg, int(np.ceil(len(mix) / len(bg))))[:len(mix)]; mix += bg * 0.12
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    sf.write(tmp / 'a.wav', mix, SR)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(tmp / '%05d.png'), '-i', str(tmp / 'a.wav'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', a.out], check=True)
    print(a.out, f'{total:.1f}s')

if __name__ == '__main__':
    main()
