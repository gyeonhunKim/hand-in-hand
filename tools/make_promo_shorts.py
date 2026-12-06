"""Weekly promo shorts (1080x1920, 30 fps) for TikTok / Instagram Reels / YouTube Shorts, scheduled via Metricool.
Look: full-screen photo or own art-* illustration with a slow zoom, story-style progress bars, big animated captions
with [highlighted] words, list numbers, and a "link in bio" end card. Background music is generated here
(no licence or Content ID issues). No celebrity photos and no AI images (promo rule).
Writes public/promo-videos/<name>.mp4 (committed, so Metricool can fetch https://kchingu.net/promo-videos/<name>.mp4).
Run: python3 tools/make_promo_shorts.py [name ...]"""
import sys, subprocess, wave, zlib, re, json, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
F = lambda w, s: ImageFont.truetype(str(FD / f'Pretendard-{w}.ttf'), s)
W, H, FPS, SLIDE, LAST, FADE = 1080, 1920, 30, 2.6, 3.2, 0.3
OUT = ROOT / 'public/promo-videos'; OUT.mkdir(parents=True, exist_ok=True)
META = json.loads((ROOT / 'src/data/kto-credits.json').read_text())
KTO = lambda n: f'Photo: Korea Tourism Organization / {META[n]["by"]} (KOGL Type 1)'
ACCENT, PINK = (255, 216, 77), (255, 92, 150)
SAFE_L, SAFE_R = 90, 170  # keep clear of TikTok/Reels buttons on the right
CX = (W - SAFE_R + SAFE_L) // 2

def ease(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3

def cover(im, zoom, fx, fy):
    iw, ih = im.size; r = W / H
    cw, ch = (ih * r, ih) if iw / ih > r else (iw, iw / r)
    cw, ch = cw / zoom, ch / zoom
    x = min(max(fx * iw - cw / 2, 0), iw - cw); y = min(max(fy * ih - ch / 2, 0), ih - ch)
    return im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.BICUBIC)

_shade = None
def shade():
    """Darkening mask: top (progress bars/logo) and lower half (captions)."""
    global _shade
    if _shade is None:
        y = np.arange(H)[:, None] / H
        a = np.clip(0.55 - y * 1.6, 0, 1) * 0.9 + np.clip((y - 0.30) * 1.4, 0, 1) * 0.75 + 0.15
        _shade = Image.fromarray((np.repeat(a, W, 1) * 255).clip(0, 255).astype(np.uint8), 'L')
    return _shade

def parse(text):
    """'Hello [big world]!' -> [(word, highlighted, glued_to_previous)]."""
    out = []
    for part in re.split(r'(\[[^\]]+\])', text):
        if not part: continue
        hl = part.startswith('['); body = part.strip('[]') if hl else part
        glue = bool(out) and not hl and not body[0].isspace()
        for i, w in enumerate(body.split(' ')):
            if w: out.append((w, hl, glue and i == 0))
    return out

def text_lines(tokens, font, maxw, d):
    lines, cur = [], []
    for tok in tokens:
        t = ''.join((w if g else ' ' + w) for w, _, g in cur + [tok])
        if cur and d.textlength(t, font=font) > maxw: lines.append(cur); cur = [tok]
        else: cur.append(tok)
    if cur: lines.append(cur)
    return lines

def line_img(line, font):
    d = ImageDraw.Draw(Image.new('L', (1, 1)))
    sp = d.textlength(' ', font=font); words = [(w, hl, d.textlength(w, font=font), g and j > 0) for j, (w, hl, g) in enumerate(line)]
    tw = int(sum(x for _, _, x, _ in words) + sum(0 if g else sp for _, _, _, g in words[1:])); th = int(font.size * 1.3); pad = 30
    im = Image.new('RGBA', (tw + pad * 2, th + pad * 2), (0, 0, 0, 0))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh); d = ImageDraw.Draw(im)
    x = pad
    for j, (w, hl, ww, g) in enumerate(words):
        if j and not g: x += sp
        sd.text((x + 4, pad + 6), w, font=font, fill=(0, 0, 0, 220))
        d.text((x, pad), w, font=font, fill=ACCENT if hl else (255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0, 140))
        x += ww
    return Image.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)), im)

def build_text(text, big):
    font = F('Black', 100 if big else 82)
    d = ImageDraw.Draw(Image.new('L', (1, 1)))
    return [line_img(l, font) for l in text_lines(parse(text), font, W - SAFE_L - SAFE_R, d)]

def pill(text, font, fill, fg):
    d = ImageDraw.Draw(Image.new('L', (1, 1))); tw = d.textlength(text, font=font)
    im = Image.new('RGBA', (int(tw + 80), int(font.size * 1.9)), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
    dd.rounded_rectangle((0, 0, im.width - 1, im.height - 1), im.height // 2, fill=fill)
    dd.text((im.width // 2, im.height // 2), text, font=font, fill=fg, anchor='mm')
    return im

def fade_alpha(im, a):
    im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: int(v * a))); return im

def chrome(im, k, n, p):
    """Story-style progress bars + logo."""
    d = ImageDraw.Draw(im); gap = 10; bw = (W - 120 - gap * (n - 1)) / n
    for i in range(n):
        x0 = 60 + i * (bw + gap); f = 1 if i < k else (p if i == k else 0)
        d.rounded_rectangle((x0, 70, x0 + bw, 78), 4, fill=(255, 255, 255, 90))
        if f > 0: d.rounded_rectangle((x0, 70, x0 + max(8, bw * f), 78), 4, fill=(255, 255, 255, 255))
    d.rounded_rectangle((60, 112, 136, 188), 20, fill=(224, 52, 79)); d.text((98, 150), 'K', font=F('Black', 54), fill='white', anchor='mm')
    d.text((152, 150), 'chingu', font=F('Black', 48), fill='white', anchor='lm')

SR = 44100
def bgm(path, seconds, seed):
    """Light pop loop made from scratch (pad + arpeggio + bass + soft beat), so no one else owns it."""
    rng = np.random.default_rng(seed)
    bpm = [100, 108, 116, 124][seed % 4]; beat = 60 / bpm; root = 48 + [0, 2, 5, 7, 9][seed % 5]
    prog = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]  # I V vi IV
    if seed % 2: prog = [prog[2], prog[3], prog[0], prog[1]]
    n = int(seconds * SR); out = np.zeros(n)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def tone(f, start, dur, amp, shape):
        a, b = int(start * SR), min(n, int((start + dur) * SR))
        if a >= n: return
        tt = np.arange(b - a) / SR
        w = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt) if shape == 'pluck' else np.sin(2 * np.pi * f * tt) + 0.15 * np.sin(6 * np.pi * f * tt)
        env = np.exp(-tt * (7 if shape == 'pluck' else 0.6)) * np.minimum(1, tt / 0.01)
        out[a:b] += amp * w * env
    bar = beat * 4; i = 0
    while i * bar < seconds:
        ch = prog[i % 4]
        for m in ch: tone(hz(root + 12 + m), i * bar, bar, 0.05, 'pad')
        tone(hz(root - 12 + ch[0]), i * bar, bar / 2, 0.16, 'pad'); tone(hz(root - 12 + ch[0]), i * bar + bar / 2, bar / 2, 0.14, 'pad')
        arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
        for k, m in enumerate(arp): tone(hz(root + 24 + m), i * bar + k * beat / 2, beat / 2, 0.07, 'pluck')
        for k in range(4):
            a = int((i * bar + k * beat) * SR); kl = min(n - a, int(0.15 * SR))
            if kl > 0:
                kt = np.arange(kl) / SR; out[a:a + kl] += 0.35 * np.sin(2 * np.pi * (50 + 80 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 18)
            h = int((i * bar + k * beat + beat / 2) * SR); hl = min(n - h, int(0.05 * SR))
            if hl > 0: out[h:h + hl] += 0.04 * rng.standard_normal(hl) * np.exp(-np.arange(hl) / SR * 80)
        i += 1
    d = int(0.18 * SR); out[d:] += 0.25 * out[:-d].copy()  # simple echo for space
    fade = int(1.5 * SR); out[-fade:] *= np.linspace(1, 0, fade); out[:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    out = (out / (np.abs(out).max() + 1e-9) * 0.6 * 32767).astype(np.int16)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())

def render(name, slides):
    path = OUT / f'{name}.mp4'
    durs = [SLIDE] * (len(slides) - 1) + [LAST]
    music = ROOT / f'social/{name}-bgm.wav'; music.parent.mkdir(exist_ok=True)
    bgm(music, sum(durs), zlib.crc32(name.encode()))
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', str(music), '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '19',
           '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    prev = None; n = len(slides)
    imgs = {s['bg']: Image.open(ROOT / f'public/photos/{s["bg"]}.webp').convert('RGB') for s in slides}
    imgs = {b: (im.filter(ImageFilter.GaussianBlur(2)) if b.startswith('art-') else im) for b, im in imgs.items()}
    black = Image.new('RGB', (W, H))
    for k, s in enumerate(slides):
        big = k == 0; last = k == n - 1
        lines = build_text(s['t'], big)
        lh = lines[0].height - 40; block = lh * len(lines)
        top = int(H * (0.40 if big else 0.56)) - block // 2
        num = pill(str(s['n']), F('Black', 60), PINK, 'white') if 'n' in s else None
        cta = pill('Full guide · link in bio', F('Black', 46), ACCENT, (20, 20, 20)) if last else None
        url = pill('kchingu.net', F('Bold', 40), (255, 255, 255, 235), (20, 20, 20)) if last else None
        credit = s.get('credit', '')
        fx, fy = s.get('focus', (0.5, 0.5)); z0, z1 = s.get('zoom', (1.04, 1.16) if k % 2 == 0 else (1.16, 1.04))
        nfr = int(durs[k] * FPS); nf = int(FADE * FPS)
        for i in range(nfr):
            t = i / FPS; pr = i / (nfr - 1)
            fr = Image.composite(black, cover(imgs[s['bg']], z0 + (z1 - z0) * pr, fx, fy), shade()).convert('RGBA')
            chrome(fr, k, n, pr)
            if credit:
                ImageDraw.Draw(fr).text((W // 2, H - 60), credit, font=F('Bold', 30 if len(credit) < 50 else 26), fill=(235, 235, 235), anchor='mm')
            y = top
            if num:
                a = ease((t - 0.05) / 0.3); sc = 0.6 + 0.4 * a
                nm = fade_alpha(num.resize((max(1, int(num.width * sc)), max(1, int(num.height * sc)))), a)
                fr.alpha_composite(nm, (CX - nm.width // 2, y - 130 + (num.height - nm.height) // 2))
            for j, li in enumerate(lines):
                a = ease((t - 0.12 - j * 0.09) / 0.35)
                if a > 0: fr.alpha_composite(fade_alpha(li, a), (CX - li.width // 2, int(y - 20 + 50 * (1 - a))))
                y += lh
            if cta:
                a = ease((t - 0.5) / 0.4)
                if a > 0:
                    b = 1 + 0.04 * np.sin(t * 6)
                    c2 = fade_alpha(cta.resize((int(cta.width * b), int(cta.height * b))), a)
                    fr.alpha_composite(c2, (CX - c2.width // 2, y + 60))
                    fr.alpha_composite(fade_alpha(url, a), (CX - url.width // 2, y + 60 + cta.height + 30))
            fr = fr.convert('RGB')
            if prev is not None and i < nf: fr = Image.blend(prev, fr, (i + 1) / (nf + 1))
            p.stdin.write(fr.tobytes())
            if i == nfr - 1: prev = fr
    p.stdin.close(); p.wait()
    return path

NAMSAN = 'Photo: Harry Angara / Unsplash'
RIVER = dict(bg='kto-seoul-night-river', credit=KTO('seoul-night-river'))
TOWER = dict(bg='us-namsan-tower-cable-night', credit=NAMSAN, focus=(0.33, 0.45))
BUDA = dict(bg='kc-budapest-night')
V = {
 'w50-christmas-korea-hungary': [
  dict(RIVER, t='Christmas in [Korea] vs [Hungary]'),
  dict(RIVER, t='Korea: Christmas is [date night]. Only 25 Dec is off.'),
  dict(BUDA, t='Hungary: Christmas is for [family]. Szenteste on the 24th.'),
  dict(BUDA, t='New this year: 24 Dec is a [public holiday] in Hungary'),
  dict(bg='art-hearts', t='How is Christmas [where you live?] Tell us in the comments'),
 ],
 'w50-bts-members': [
  dict(bg='art-lightstick-ocean', t='New to [BTS?] Start here'),
  dict(bg='art-music-stage', n=1, t='[RM]: the leader, with an art show at SFMOMA'),
  dict(bg='art-confetti-stage', n=2, t='[Jin] · [SUGA] (Agust D) · [j-hope]'),
  dict(bg='art-lightstick-ocean', n=3, focus=(0.3, 0.5), t='[Jimin] · [V] · [Jung Kook]'),
  dict(bg='art-photocards', t='Birthdays, solo songs and [where to start]'),
 ],
 'w50-kpop-demon-hunters-seoul': [
  dict(TOWER, t='[KPop Demon Hunters] places you can visit in Seoul'),
  dict(bg='art-seoul-rooftop-night', n=1, t='[Naksan Park]: the city-wall walk'),
  dict(TOWER, n=2, zoom=(1.1, 1.25), t='[N Seoul Tower] (the stadium is fictional!)'),
  dict(bg='kto-bukchon-roofs', credit=KTO('bukchon-roofs'), n=3, t='[Bukchon] hanok village'),
  dict(bg='art-photocards', n=4, t='National Museum: the [MU:DS] shop'),
  dict(bg='art-han-river-night', t='+ a [jjimjilbang] and [Myeongdong]. Map and tips:'),
 ],
 'w50-korean-flirting': [
  dict(bg='art-speech-bubbles', t='How Koreans [flirt]: then vs now'),
  dict(bg='art-korean-table', n=2001, t='[라면 먹고 갈래?] "Want some ramen before you go?"'),
  dict(bg='art-hearts', n='Now', t='[우리 집 고양이 보러 갈래?] "Want to come see my cat?"'),
  dict(bg='art-speech-bubbles', focus=(0.7, 0.5), t='Plot twist: [there is no cat]'),
  dict(bg='art-hearts', focus=(0.3, 0.5), t='More dating slang + a [10-question quiz]'),
 ],
 'w50-blackpink-places': [
  dict(bg='art-lightstick-ocean', focus=(0.7, 0.5), t='[BLACKPINK] places in Korea for BLINKs'),
  dict(bg='art-seoul-rooftop-night', n=1, t='[YG building] in Hapjeong (from outside)'),
  dict(bg='art-hearts', n=2, t='[BLACKPINK House] filming spots'),
  dict(bg='art-photocards', n=3, t='The museum that celebrated [DEADLINE]'),
  dict(bg='art-confetti-stage', t='Addresses + [what is still open]'),
 ],
 'w50-golden-korean': [
  dict(bg='art-music-stage', t='The Korean line in [Golden], explained'),
  dict(bg='art-lightstick-ocean', n=1, t='[영원히] (yeong-won-hi) = forever'),
  dict(bg='art-confetti-stage', n=2, t="[깨질 수 없는] = that can't be broken"),
  dict(bg='art-music-stage', n=3, focus=(0.3, 0.5), t='[영원히 깨질 수 없는] = that can never be broken'),
  dict(bg='art-speech-bubbles', t='[10 more words] from the film + a quiz'),
 ],
 'w50-christmas-seoul': [
  dict(RIVER, t='What Koreans [actually do] on Christmas'),
  dict(bg='art-hearts', n=1, t="It's a [couples'] day: date night"),
  dict(bg='art-korean-table', n=2, t='[Christmas cake] from the bakery'),
  dict(RIVER, n=3, zoom=(1.15, 1.3), t='[City lights] and night walks'),
  dict(bg='art-seoul-rooftop-night', t='Seoul Christmas spots + [dates]'),
 ],
 'w50-bts-mv-locations': [
  dict(bg='art-lightstick-ocean', t='[BTS] music video places you can actually visit'),
  dict(bg='art-subway-map', n=1, t='[Spring Day]: Iryeong Station. Trains run again since 2025'),
  dict(bg='art-film-reel', n=2, t='[Save Me]: Saemangeum, Buan'),
  dict(bg='art-tickets-blue', n=3, t='[Young Forever]: Mosan Airfield, Jecheon'),
  dict(bg='art-music-stage', n=4, t='[Daechwita]: Daejanggeum Park, Yongin'),
  dict(bg='art-suitcase-trip', t='How to get there + [ARMY etiquette]'),
 ],
}

if __name__ == '__main__':
    for name in (sys.argv[1:] or V):
        print(render(name, V[name]))
