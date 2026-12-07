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
W, H, FPS, SLIDE, LAST, FADE = 1080, 1920, 30, 2.1, 3.0, 0.2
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

def word_img(w, hl, font):
    d = ImageDraw.Draw(Image.new('L', (1, 1))); ww = int(d.textlength(w, font=font)); th = int(font.size * 1.3); pad = 30
    im = Image.new('RGBA', (ww + pad * 2, th + pad * 2), (0, 0, 0, 0)); sh = im.copy()
    ImageDraw.Draw(sh).text((pad + 4, pad + 6), w, font=font, fill=(0, 0, 0, 220))
    ImageDraw.Draw(im).text((pad, pad), w, font=font, fill=ACCENT if hl else (255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0, 140))
    return Image.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)), im)

def build_text(text, big):
    """Lay out words; returns [(img, x, line_index)] with x as the word's left edge (centred lines), and the line height."""
    font = F('Black', 100 if big else 82)
    d = ImageDraw.Draw(Image.new('L', (1, 1))); sp = d.textlength(' ', font=font)
    out = []
    for li, line in enumerate(text_lines(parse(text), font, W - SAFE_L - SAFE_R, d)):
        widths = [d.textlength(w, font=font) for w, _, _ in line]
        total = sum(widths) + sum(0 if g else sp for (_, _, g) in line[1:])
        x = CX - total / 2
        for j, ((w, hl, g), ww) in enumerate(zip(line, widths)):
            if j and not g: x += sp
            out.append((word_img(w, hl, font), int(x) - 30, li)); x += ww
    return out, int(font.size * 1.3)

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
    """Own music in one of several styles (tools/bgm_styles.py), picked from the seed."""
    import bgm_styles
    return bgm_styles.make(path, seconds, bgm_styles.STYLES[seed % len(bgm_styles.STYLES)], seed)

def bgm_old(path, seconds, seed):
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

def load_bg(b):
    """A photo/illustration (public/photos/<b>.webp) or a video clip (public/promo-clips/<b>.mp4, cropped to 9:16)."""
    if b.endswith('.mp4'):
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / 'public/promo-clips' / b), '-vf',
                              f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}', '-t', '6',
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
        n = len(raw) // (W * H * 3)
        return [Image.frombuffer('RGB', (W, H), raw[i * W * H * 3:(i + 1) * W * H * 3]) for i in range(n)]
    im = Image.open(ROOT / f'public/photos/{b}.webp').convert('RGB')
    return im.filter(ImageFilter.GaussianBlur(2)) if b.startswith('art-') else im

MASCOTS = ['mina', 'jun', 'sora', 'minho']  # owner's AI-made mascot characters (public/stickers/mascot, labelled on screen)
def mascot(name):
    m = Image.open(ROOT / f'public/stickers/mascot/{name}.webp').convert('RGBA')
    h = 500; return m.resize((int(m.width * h / m.height), h), Image.LANCZOS)

def sticker(n):
    """Owner's AI-made item stickers (public/stickers/kc/<n>.webp), shown above the caption with an AI label."""
    m = Image.open(ROOT / f'public/stickers/kc/{n}.webp').convert('RGBA')
    sc = min(600 / m.width, 520 / m.height); return m.resize((int(m.width * sc), int(m.height * sc)), Image.LANCZOS)

def render(name, slides):
    path = OUT / f'{name}.mp4'
    durs = [s.get('d', SLIDE) for s in slides[:-1]] + [slides[-1].get('d', LAST)]
    music = ROOT / f'social/{name}-bgm.wav'; music.parent.mkdir(exist_ok=True)
    bgm(music, sum(durs), zlib.crc32(name.encode()))
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', str(music), '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '19',
           '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    prev = None; n = len(slides)
    bgs = {s['bg']: load_bg(s['bg']) for s in slides}
    black = Image.new('RGB', (W, H)); ai_font = F('Bold', 28)
    for k, s in enumerate(slides):
        big = k == 0; last = k == n - 1
        words, lh = build_text(s['t'], big)
        nlines = words[-1][2] + 1; block = lh * nlines
        top = int(H * (0.40 if big else 0.44 if last else 0.56)) - block // 2 + (180 if big and s.get('st') else 0)
        num = pill(str(s['n']), F('Black', 60), PINK, 'white') if 'n' in s else None
        cta = pill(s.get('cta', 'Full guide · link in bio'), F('Black', 46), ACCENT, (20, 20, 20)) if last else None
        url = pill('kchingu.net', F('Bold', 40), (255, 255, 255, 235), (20, 20, 20)) if last and 'kchingu.net' not in s.get('cta', '') else None
        ai = None  # owner 12-06: no per-image AI labels; AI use is disclosed on /about/
        credit = s.get('credit', '')
        mas = mascot(s.get('mascot', MASCOTS[zlib.crc32(name.encode()) % 4])) if last and s.get('mascot', 1) else None
        st = sticker(s['st']) if s.get('st') else None
        if st:  # keep it below the logo row
            avail = top - 60 - (110 if 'n' in s else 0) - 230
            if st.height > avail: st = st.resize((max(1, int(st.width * avail / st.height)), max(1, avail)), Image.LANCZOS)
        stl = pill('AI illustration', F('Bold', 24), (0, 0, 0, 150), (255, 255, 255))
        mlabel = pill('AI illustration', F('Bold', 24), (0, 0, 0, 150), (255, 255, 255)) if mas else None
        fx, fy = s.get('focus', (0.5, 0.5)); z0, z1 = s.get('zoom', (1.04, 1.16) if k % 2 == 0 else (1.16, 1.04))
        nfr = int(durs[k] * FPS); nf = int(FADE * FPS); bg = bgs[s['bg']]
        for i in range(nfr):
            t = i / FPS; pr = i / (nfr - 1)
            punch = 0.07 * (1 - ease(t / 0.35)) if k else 0  # quick zoom-in punch on each cut
            if isinstance(bg, list):
                frame = bg[min(i, len(bg) - 1)]
                if punch: frame = cover(frame, 1 + punch, 0.5, 0.5)
            else:
                frame = cover(bg, z0 + (z1 - z0) * pr + punch, fx, fy)
            fr = Image.composite(black, frame, shade()).convert('RGBA')
            chrome(fr, k, n, pr)
            if ai: fr.alpha_composite(ai, (W - ai.width - 50, 112))
            if credit:
                ImageDraw.Draw(fr).text((60, H - 60) if last else (W // 2, H - 60), credit, font=F('Bold', 24 if last else 30 if len(credit) < 50 else 26), fill=(235, 235, 235), anchor='lm' if last else 'mm')
            if num:
                a = 1 if big else ease((t - 0.02) / 0.22); sc = 0.6 + 0.4 * a
                nm = fade_alpha(num.resize((max(1, int(num.width * sc)), max(1, int(num.height * sc)))), a)
                fr.alpha_composite(nm, (CX - nm.width // 2, top - 130 + (num.height - nm.height) // 2))
            for j, (wi, x, li) in enumerate(words):
                # word-by-word pop; the first slide shows its text from frame 0 so the thumbnail has the hook
                a = 1 if big and i == 0 else ease((t - 0.06 - j * 0.055) / 0.22)
                if a <= 0: continue
                sc = 0.75 + 0.25 * a
                w2 = wi if sc >= 0.999 else wi.resize((max(1, int(wi.width * sc)), max(1, int(wi.height * sc))))
                fr.alpha_composite(fade_alpha(w2, a) if a < 1 else w2,
                                   (x + (wi.width - w2.width) // 2, top + li * lh - 20 + (wi.height - w2.height) // 2 + int(30 * (1 - a))))
            if cta:
                y = top + block
                a = ease((t - 0.4) / 0.35)
                if a > 0:
                    b = 1 + 0.04 * np.sin(t * 6)
                    c2 = fade_alpha(cta.resize((int(cta.width * b), int(cta.height * b))), a)
                    fr.alpha_composite(c2, (CX - c2.width // 2, y + 60))
                    if url: fr.alpha_composite(fade_alpha(url, a), (CX - url.width // 2, y + 60 + cta.height + 30))
            if st:
                a = ease((t - 0.05) / 0.3); sc = 0.7 + 0.3 * a; fl = int(10 * np.sin(t * 3))
                s2 = fade_alpha(st.resize((max(1, int(st.width * sc)), max(1, int(st.height * sc)))), a)
                sy = top - 60 - st.height - (110 if num else 0)
                fr.alpha_composite(s2, (CX - s2.width // 2, sy + (st.height - s2.height) // 2 + fl))
            if mas:
                a = ease((t - 0.25) / 0.45); bob = int(8 * np.sin(t * 5))
                mx = W - SAFE_R - mas.width + 60; my = H - mas.height - 30 + int(260 * (1 - a)) + bob
                fr.alpha_composite(fade_alpha(mas, min(1, a * 1.5)), (mx, my))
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
  dict(bg='art-lightstick-ocean', st='lightstick', t='New to [BTS?] Meet the 7 members'),
  dict(bg='art-music-stage', n=1, t='[RM]: the leader, with an art show at SFMOMA'),
  dict(bg='art-confetti-stage', n=2, t='[Jin] · [SUGA] (Agust D) · [j-hope]'),
  dict(bg='art-lightstick-ocean', n=3, focus=(0.3, 0.5), t='[Jimin] · [V] · [Jung Kook]'),
  dict(bg='art-photocards', st='photocards', t='Birthdays, solo songs and [where to start]'),
 ],
 'w50-kpop-demon-hunters-seoul': [
  dict(TOWER, t='[KPop Demon Hunters] places you can visit in Seoul'),
  dict(bg='art-seoul-rooftop-night', n=1, t='[Naksan Park]: the city-wall walk'),
  dict(TOWER, n=2, zoom=(1.1, 1.25), t='[N Seoul Tower] (the stadium is fictional!)'),
  dict(bg='kto-bukchon-roofs', credit=KTO('bukchon-roofs'), n=3, t='[Bukchon] hanok village'),
  dict(bg='art-photocards', n=4, t='National Museum: the [MU:DS] shop'),
  dict(bg='art-han-river-night', st='street-food', t='+ a [jjimjilbang] and [Myeongdong]. Map and tips:'),
 ],
 'w50-korean-flirting': [
  dict(bg='art-speech-bubbles', t="Koreans don't say ramen anymore. They say [cat]"),
  dict(bg='art-korean-table', n=2001, t='[라면 먹고 갈래?] "Want some ramen before you go?"'),
  dict(bg='art-hearts', n='Now', t='[우리 집 고양이 보러 갈래?] "Want to come see my cat?"'),
  dict(bg='art-speech-bubbles', focus=(0.7, 0.5), t='Plot twist: [there is no cat]'),
  dict(bg='art-hearts', focus=(0.3, 0.5), st='hangeul', t='More dating slang + a [10-question quiz]'),
 ],
 'w50-blackpink-places': [
  dict(bg='art-lightstick-ocean', focus=(0.7, 0.5), st='lightstick', t='BLINKs: save this before your [Korea] trip'),
  dict(bg='art-seoul-rooftop-night', n=1, t='[YG building] in Hapjeong (from outside)'),
  dict(bg='art-hearts', n=2, t='[BLACKPINK House] filming spots'),
  dict(bg='art-photocards', n=3, t='The museum that celebrated [DEADLINE]'),
  dict(bg='art-confetti-stage', t='Addresses + [what is still open]'),
 ],
 'w50-golden-korean': [
  dict(bg='art-music-stage', t='What does the Korean line in [Golden] mean?'),
  dict(bg='art-lightstick-ocean', n=1, t='[영원히] (yeong-won-hi) = forever'),
  dict(bg='art-confetti-stage', n=2, t="[깨질 수 없는] = that can't be broken"),
  dict(bg='art-music-stage', n=3, focus=(0.3, 0.5), t='[영원히 깨질 수 없는] = that can never be broken'),
  dict(bg='art-speech-bubbles', st='hangeul', t='[10 more words] from the film + a quiz'),
 ],
 'w50-christmas-seoul': [
  dict(RIVER, t='In Korea, Christmas is [not] a family day'),
  dict(bg='art-hearts', n=1, t="It's a [couples'] day: date night"),
  dict(bg='art-korean-table', n=2, t='[Christmas cake] from the bakery'),
  dict(RIVER, n=3, zoom=(1.15, 1.3), t='[City lights] and night walks'),
  dict(bg='art-seoul-rooftop-night', t='Seoul Christmas spots + [dates]'),
 ],
 'w50-bts-mv-locations': [
  dict(bg='art-lightstick-ocean', st='lightstick', t='Stand where [BTS] filmed these music videos'),
  dict(bg='art-subway-map', n=1, t='[Spring Day]: Iryeong Station. Trains run again since 2025'),
  dict(bg='art-film-reel', n=2, t='[Save Me]: Saemangeum, Buan'),
  dict(bg='art-tickets-blue', n=3, t='[Young Forever]: Mosan Airfield, Jecheon'),
  dict(bg='art-music-stage', n=4, t='[Daechwita]: Daejanggeum Park, Yongin'),
  dict(bg='art-suitcase-trip', t='How to get there + [ARMY etiquette]'),
 ],
 # Threads dev-log series (owner's own posts on @kchingu.official used as the script)
 'w51-bots-or-me': [
  dict(bg='art-study-desk', t='I built my website in [7 languages]'),
  dict(bg='art-calendar', t='Kept checking [Google Search Console]'),
  dict(bg='art-confetti-stage', t='Got excited every time the [visitor count] went up'),
  dict(bg='art-study-desk', focus=(0.3, 0.5), t='Then I realized most visitors were [bots]... or [me]'),
  dict(bg='kc-budapest-night', cta='Follow the journey · kchingu.net', t='Apparently even the bots are [interested in Korea]'),
 ],
 'w51-devlog-day7': [
  dict(bg='kc-budapest-castle-river-night', t='Day 7 of building a Korea travel site [alone] in Budapest'),
  dict(bg='art-calendar', t='Server, domain, 2 AI accounts, API: about [$100] spent'),
  dict(bg='art-study-desk', t='Revenue so far: [$0]'),
  dict(bg='art-subway-map', t='Building it was the [easy] part'),
  dict(bg='art-speech-bubbles', cta='Follow the journey · kchingu.net', t='Getting people to [find it] is way harder'),
 ],
 'w51-seoul-first-trip': [
  dict(bg='px-seoul-namsan-bridge-night', credit='Photo: Hyeok Jang / Pexels', focus=(0.74, 0.5), t='5 Seoul spots for your [first trip]'),
  dict(TOWER, n=1, t='[N Seoul Tower]: ride the cable car up at night'),
  dict(bg='px-bukchon-alley', credit='Photo: Jakob Jin / Pexels', n=2, t='[Bukchon]: hanok alleys. Keep it quiet, people live here'),
  dict(bg='kto-hongdae', credit=KTO('hongdae'), n=3, st='hongdae-busking', t='[Hongdae]: buskers, shops and late nights'),
  dict(bg='px-tteokbokki', credit='Photo: Anya Dunes / Pexels', n=4, t='[Tteokbokki] from a street stall'),
  dict(bg='px-han-river-sunset', credit='Photo: vignesh srivatsav / Pexels', n=5, cta='Seoul guide · link in bio', t='[Han River]: sunset picnics and night views'),
 ],
 'w51-isaac-toast': [
  dict(bg='kto-gwangjang-market', credit=KTO('gwangjang-market'), t='A video of someone [making toast] got 10M views in Korea'),
  dict(bg='art-korean-table', t='No idol. No drama. Just a part-timer at [Isaac Toast]'),
  dict(bg='art-speech-bubbles', st='hangeul', t='Koreans call it [일머리] = knowing the next step before anyone asks'),
  dict(bg='art-confetti-stage', t='Then the company gave the worker [₩5 million] and an award'),
  dict(bg='art-snack-table', cta='Full story + how to order · link in bio', t='Order like a local: [햄치즈 하나 주세요]'),
 ],
}

if __name__ == '__main__':
    for name in (sys.argv[1:] or V):
        print(render(name, V[name]))
