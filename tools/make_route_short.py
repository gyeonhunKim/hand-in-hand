"""Clean 1-day route shorts (lane P, 12-10): no people, real place photos + a timed itinerary.
Cream background, photo card with a slow zoom, time / place / two tips, "next stop" pill, recap list at the end.
Key text sits above y≈1560 so the Shorts/Reels UI doesn't cover it.

  python3 tools/make_route_short.py <id> [out.mp4]      specs: tools/route_shorts.json
Photos: KTO KOGL Type 1 only (public/photos/kto-*.webp, credits from src/data/kto-credits.json, shown on screen).
"""
import json, sys, pathlib, subprocess, math
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
W, H, FPS = 1080, 1920, 30
PV = ROOT / 'promo-video/public'
FB = {k: str(PV / f'Pretendard-{k}.ttf') for k in ('Black', 'Bold', 'SemiBold')}
CREAM, INK, GREY = (247, 243, 236), (28, 28, 30), (128, 124, 118)
CREDITS = json.load(open(ROOT / 'src/data/kto-credits.json'))
_fc = {}
def F(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(FB[w], s)
    return _fc[(w, s)]

def ease(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3

def photo(key):
    return Image.open(ROOT / f'public/photos/kto-{key}.webp').convert('RGB')

def cover(im, w, h, zoom=1.0, fx=0.5, fy=0.5):
    s = max(w / im.width, h / im.height) * zoom
    r = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    x = round((r.width - w) * fx); y = round((r.height - h) * fy)
    return r.crop((x, y, x + w, y + h))

def mask(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255); return m

def wrap(d, text, fnt, maxw):
    out, line = [], ''
    for wd in text.split(' '):
        t = (line + ' ' + wd).strip()
        if d.textlength(t, font=fnt) <= maxw: line = t
        else: out.append(line); line = wd
    out.append(line); return out

def credit(key):
    c = CREDITS[key]; return f"Photo: Korea Tourism Organization / {c['by']} (KOGL Type 1)"

CX, CY, CW, CH = 60, 196, 960, 860   # photo card

def card(img, key, t, dur, focus=(0.5, 0.5)):
    z = 1.0 + 0.07 * (t / dur)
    pic = cover(photo(key), CW, CH, z, *focus)
    img.paste(pic, (CX, CY), mask(CW, CH, 40))

def header(d, s, i, n, acc):
    d.text((64, 112), s['kicker'], font=F('Bold', 34), fill=acc)
    if i:
        lbl = f'{i}/{n}'; d.text((W - 64 - d.textlength(lbl, font=F('Bold', 34)), 112), lbl, font=F('Bold', 34), fill=GREY)
    # progress segments
    gap, x0, x1, y = 10, 64, W - 64, 166
    seg = (x1 - x0 - gap * (n - 1)) / n
    for k in range(n):
        a = x0 + k * (seg + gap)
        d.rounded_rectangle((a, y, a + seg, y + 8), 4, fill=acc if k < i else (222, 216, 207))

def frame_hook(s, t, dur):
    img = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(img); acc = tuple(s['accent'])
    header(d, s, 0, len(s['stops']), acc)
    if s.get('hook_grid'):  # 2x2 of four stops: shows the whole day at a glance
        z = 1.0 + 0.05 * (t / dur); g = 12; w2, h2 = (CW - g) // 2, (CH - g) // 2
        for k, key in enumerate(s['hook_grid']):
            st = next((x for x in s['stops'] if x['photo'] == key), {})
            pic = cover(photo(key), w2, h2, z, *st.get('focus', (0.5, 0.5)))
            img.paste(pic, (CX + (k % 2) * (w2 + g), CY + (k // 2) * (h2 + g)), mask(w2, h2, 30))
    else:
        card(img, s['hook_photo'], t, dur, tuple(s.get('hook_focus', (0.5, 0.5))))
    y = CY + CH + 56
    for ln in wrap(d, s['title'], F('Black', 104), W - 128):
        d.text((62, y), ln, font=F('Black', 104), fill=INK); y += 118
    d.text((64, y + 6), s['sub'], font=F('Black', 60), fill=acc); y += 92
    d.text((64, y + 6), s['meta'], font=F('SemiBold', 40), fill=GREY)
    d.text((64, H - 340 if H > 1500 else H - 52), 'Photos: Korea Tourism Organization (KOGL Type 1)' if s.get('hook_grid') else credit(s['hook_photo']), font=F('SemiBold', 24), fill=GREY)
    return img

def frame_stop(s, i, st, t, dur):
    img = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(img); acc = tuple(s['accent'])
    header(d, s, i, len(s['stops']), acc)
    card(img, st['photo'], t, dur, tuple(st.get('focus', (0.5, 0.5))))
    a = ease(t / 0.35); off = round(24 * (1 - a))
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L = ImageDraw.Draw(lay)
    al = round(255 * min(1, 0.35 + a))
    def col(c): return c + (al,)
    y = CY + CH + 44 + off
    L.text((64, y), st['time'], font=F('Black', 58), fill=col(acc))
    tw = L.textlength(st['time'], font=F('Black', 58))
    L.text((64 + tw + 22, y + 14), st['ko'], font=F('SemiBold', 40), fill=col(GREY))
    y += 82
    ns = 80 if L.textlength(st['name'], font=F('Black', 80)) <= W - 128 else 64
    for ln in wrap(L, st['name'], F('Black', ns), W - 128):
        L.text((62, y), ln, font=F('Black', ns), fill=col(INK)); y += ns + 12
    y += 14
    for tip in st['tips']:
        L.ellipse((66, y + 19, 80, y + 33), fill=col(acc))
        for ln in wrap(L, tip, F('Bold', 44), W - 180):
            L.text((100, y), ln, font=F('Bold', 44), fill=col(INK)); y += 58
        y += 6
    if st.get('next'):
        txt = '→  ' + st['next']; f = F('Bold', 36); w = L.textlength(txt, font=f)
        y += 16
        L.rounded_rectangle((64, y, 64 + w + 56, y + 66), 33, outline=col(acc), width=3)
        L.text((92, y + 13), txt, font=f, fill=col(acc))
    img.paste(lay, (0, 0), lay)
    d.text((64, H - 340 if H > 1500 else H - 52), credit(st['photo']), font=F('SemiBold', 24), fill=GREY)
    return img

_thumbs = {}
def frame_recap(s, t, dur):
    img = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(img); acc = tuple(s['accent'])
    d.text((64, 112), s['kicker'], font=F('Bold', 34), fill=acc)
    d.text((62, 176), s['recap_title'], font=F('Black', 88), fill=INK)
    y = 330; th, rh = (168, 196) if H > 1500 else (124, 148)
    for k, st in enumerate(s['stops']):
        a = ease((t - 0.12 * k) / 0.3)
        if a <= 0: y += rh; continue
        tk = (st['photo'], th)
        if tk not in _thumbs:
            _thumbs[tk] = cover(photo(st['photo']), th, th, 1.0, *st.get('focus', (0.5, 0.5)))
        x = 64 + round(30 * (1 - a)); ty = (th - 130) // 2
        img.paste(_thumbs[tk], (x, y), mask(th, th, 28))
        d.text((x + th + 32, y + ty + 4), st['time'], font=F('Black', 44), fill=acc)
        d.text((x + th + 32, y + ty + 62), st['short'], font=F('Black', 54), fill=INK)
        y += rh
    y += 24
    d.text((64, y), s['question'], font=F('Black', 54), fill=INK)
    d.text((64, y + 84), s['cta'], font=F('Bold', 42), fill=acc)
    return img

def main():
    sid = sys.argv[1]; out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / f'social/videos/{sid}.mp4')
    s = json.load(open(ROOT / 'tools/route_shorts.json'))[sid]
    beats = [('hook', None, s.get('hook_dur', 2.6))] + [('stop', st, s.get('stop_dur', 3.3)) for st in s['stops']] + [('recap', None, s.get('recap_dur', 5.0))]
    total = sum(b[2] for b in beats)
    out.parent.mkdir(parents=True, exist_ok=True)
    silent = out.with_suffix('.v.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', str(silent)], stdin=subprocess.PIPE)
    cuts, at = [], 0.0
    for i, (kind, st, dur) in enumerate(beats):
        cuts.append(at)
        for f in range(round(dur * FPS)):
            t = f / FPS
            if kind == 'hook': im = frame_hook(s, t, dur)
            elif kind == 'stop': im = frame_stop(s, i, st, t, dur)
            else: im = frame_recap(s, t, dur)
            p.stdin.write(im.tobytes())
        at += dur
    p.stdin.close(); p.wait()
    # audio: own BGM (tools/bgm_styles.py) + soft whoosh on each cut
    import bgm_styles
    SR = 44100; bgw = out.with_suffix('.bgm.wav')
    bgm_styles.make(str(bgw), total + 1, s.get('bgm', 'acoustic'), s.get('seed', 7))
    bg, _ = sf.read(bgw, dtype='float32'); bg = bg if bg.ndim == 1 else bg.mean(1)
    n = int(total * SR); mix = np.zeros(n, np.float32); mix[:] = bg[:n] * s.get('bgm_vol', 0.32)
    fade = int(1.2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
    fx, fsr = sf.read(PV / 'sfx/whoosh.wav', dtype='float32'); fx = fx if fx.ndim == 1 else fx.mean(1)
    if fsr != SR: fx = np.interp(np.arange(0, len(fx), fsr / SR), np.arange(len(fx)), fx).astype(np.float32)
    for c in cuts[1:]:
        a = int(c * SR) - int(0.12 * SR); seg = fx[: max(0, min(len(fx), n - a))] * 0.18; mix[a:a + len(seg)] += seg
    mix = np.clip(mix, -1, 1); aw = out.with_suffix('.a.wav'); sf.write(aw, mix, SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(silent), '-i', str(aw), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', str(out)], check=True)
    for f in (silent, aw, bgw): f.unlink(missing_ok=True)
    print(out, f'{total:.1f}s')



def carousel(sid, outdir):
    """IG carousel (1080x1350): cover, one slide per stop, recap. python3 tools/make_route_short.py --carousel <id> <dir>"""
    global H, CY, CH
    s = json.load(open(ROOT / 'tools/route_shorts.json'))[sid]
    H, CY, CH = 1350, 196, 600
    out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    def crop(im):  # drop the empty lower area / credit line position used by the 9:16 layout
        return im
    slides = [frame_hook(s, 0, 1)] + [frame_stop(s, i + 1, st, 1, 1) for i, st in enumerate(s['stops'])] + [frame_recap(s, 9, 1)]
    for k, im in enumerate(slides, 1):
        im.save(out / f'{k:02d}.jpg', quality=92)
    print(out, len(slides))

if __name__ == '__main__':
    carousel(sys.argv[2], sys.argv[3]) if sys.argv[1] == '--carousel' else main()
