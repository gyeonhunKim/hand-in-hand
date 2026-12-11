"""Hook-first voice-over shorts (lane P, 12-09 retention test).
Why: the w50/w51 card shorts lost 35-50% of TikTok viewers in second 1 (first frame was an empty
gradient / a card still sliding in, no voice). This format opens on a finished hook line + voice
from frame 0, cuts every ~2 s, uses big word-by-word captions and ends on a comment question.

  pip install kokoro-onnx soundfile pillow numpy ; Kokoro model files in $KOKORO_DIR (default /tmp/kokoro)
  python3 tools/make_hook_short.py <id> [--voice af_heart]   → social/videos/<id>.mp4
Specs: tools/hook_shorts.json. Beat keys: vo (spoken), cap (caption, *word* = yellow),
bg (public/photos file), big ({emoji} | {card:[ko, roman]} | {month:[MON, ko, roman, meaning]} | {grid:[[ko,roman],...]}),
hook (show the whole caption at once), min (minimum seconds),
vid (video clip instead of bg, path relative to the repo, e.g. promo-video/public/clips/grok-host-*.mp4 from the Grok
image-to-video API; plays from vid_at seconds, holds the last frame), static, blur, dark, cap_y, size.
Photos: only KTO KOGL Type 1 / kc-* / free-licence ones (credit them in the post caption). AI voice → AI label on.
"""
import json, os, sys, pathlib, subprocess, re
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
PV = ROOT / 'promo-video/public'
F_BLACK = str(PV / 'Pretendard-Black.ttf')
F_BOLD = str(PV / 'Pretendard-Bold.ttf')
EMOJI = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
YEL = (255, 214, 10)
SR = 24000

def font(path, size): return ImageFont.truetype(path, size)

def tts(beats, voice, speed):
    from kokoro_onnx import Kokoro
    kd = os.environ.get('KOKORO_DIR', '/tmp/kokoro')
    k = Kokoro(f'{kd}/kokoro-v1.0.onnx', f'{kd}/voices-v1.0.bin')
    out = []
    for b in beats:
        if not b.get('vo', '').strip():  # silent beat (text only): min seconds of silence
            out.append(np.zeros(int(b.get('min', 2.5) * SR), np.float32)); continue
        parts = re.split(r'\{(.+?)\}', b['vo'])  # {한국어} = said by the Korean voice
        segs = []
        for i, txt in enumerate(parts):
            if not txt.strip(): continue
            if i % 2:
                a = ko_tts(txt)
                segs += [np.zeros(int(0.06 * SR), np.float32), a, np.zeros(int(0.1 * SR), np.float32)]
            else:
                a, sr = k.create(txt.strip(), voice=voice, speed=speed, lang='en-us'); assert sr == SR
                segs.append(a.astype(np.float32))
        out.append(np.concatenate(segs))
    return out

_KO = None
def ko_tts(text):
    """Korean words: Microsoft Edge neural voice (free, needs speech.platform.bing.com; voice $KO_VOICE,
    default ko-KR-SunHiNeural), else the offline Mimic3 voice below."""
    try:
        import tempfile
        tmp = tempfile.mktemp(suffix='.mp3')
        cmd = ['edge-tts', '--voice', os.environ.get('KO_VOICE', 'ko-KR-SunHiNeural'), '--rate=-5%', '--text', text, '--write-media', tmp]
        if os.environ.get('HTTPS_PROXY'): cmd[1:1] = ['--proxy', os.environ['HTTPS_PROXY']]
        subprocess.run(cmd, check=True, capture_output=True, timeout=60)
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout
        a = np.frombuffer(raw, np.float32).copy()
        nz = np.where(np.abs(a) > np.abs(a).max() * 0.03)[0]
        if len(nz): a = a[max(0, nz[0] - 600):nz[-1] + 1500]
        return a / max(1e-6, np.abs(a).max()) * 0.8
    except Exception as e:
        print('edge-tts failed, offline Korean voice:', e)
    return ko_tts_offline(text)

def ko_tts_offline(text):
    """Korean words: Mimic3 KSS voice (vits-mimic3-ko_KO-kss_low from the sherpa-onnx GitHub releases, dir $KO_TTS_DIR,
    default /tmp/ko/vits-mimic3-ko_KO-kss_low), phonemes from the espeak-ng that kokoro-onnx already ships."""
    global _KO
    import onnxruntime as ort, espeakng_loader
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    if _KO is None:
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        d = os.environ.get('KO_TTS_DIR', '/tmp/ko/vits-mimic3-ko_KO-kss_low')
        tok = {}
        for line in open(f'{d}/tokens.txt', encoding='utf-8'):
            p = line.rstrip('\n').rsplit(' ', 1)
            if len(p) == 2: tok[p[0] if p[0] else ' '] = int(p[1])
        _KO = (tok, ort.InferenceSession(f'{d}/ko_KO-kss_low.onnx'))
    tok, sess = _KO
    from phonemizer import phonemize
    ph = phonemize(text, language='ko', backend='espeak', preserve_punctuation=True, with_stress=True).strip()
    ids = [tok['^']]
    for c in ph:
        if c in tok: ids += [tok[c], tok['_']]
    ids.append(tok['$'])
    a = sess.run(None, {'input': np.array([ids], dtype=np.int64), 'input_lengths': np.array([len(ids)], dtype=np.int64),
                        'scales': np.array([0.667, 1.05, 0.8], dtype=np.float32)})[0].squeeze().astype(np.float32)
    nz = np.where(np.abs(a) > np.abs(a).max() * 0.03)[0]
    if len(nz): a = a[max(0, nz[0] - 600):nz[-1] + 1500]  # trim the model's long silences
    a = np.interp(np.arange(0, len(a), 22050 / SR), np.arange(len(a)), a).astype(np.float32)
    return a / max(1e-6, np.abs(a).max()) * 0.8

def load_bg(name):
    im = Image.open(ROOT / 'public/photos' / name).convert('RGB')
    s = max(W * 1.18 / im.width, H * 1.18 / im.height)
    return im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)

_VID = {}
def vid_frames(path):
    """Decode a clip once at 540x960 (cover-cropped, 30 fps); frames are upscaled per output frame."""
    if path not in _VID:
        w, h = W // 2, H // 2
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / path), '-vf',
                              f'fps={FPS},scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}',
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], check=True, capture_output=True).stdout
        _VID[path] = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    return _VID[path]

def emoji_img(ch, size):
    f = ImageFont.truetype(EMOJI, 109)
    im = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((80, 80), ch, font=f, embedded_color=True, anchor='mm')
    im = im.crop(im.getbbox())
    s = size / max(im.size)
    return im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)

def parse_words(cap):
    """'Hi *you* there' -> [('Hi',False),('you',True),('there',False)]"""
    out, hl = [], False
    for tok in cap.split():
        st = tok.startswith('*'); en = tok.rstrip('?!.,…').endswith('*')
        w = tok.replace('*', '')
        out.append((w, hl or st))
        if st and not en: hl = True
        if en: hl = False
    return out

def chunks(words, maxc=14):
    res, cur = [], []
    for w in words:
        if cur and (len(' '.join(x for x, _ in cur + [w])) > maxc or len(cur) == 3):
            res.append(cur); cur = []
        cur.append(w)
        if w[0][-1:] in '.?!…,': res.append(cur); cur = []
    if cur: res.append(cur)
    return res

def wrap(words, fnt, maxw, d):
    lines, cur = [], []
    for w in words:
        test = ' '.join(x for x, _ in cur + [w])
        if cur and d.textlength(test, font=fnt) > maxw:
            lines.append(cur); cur = []
        cur.append(w)
    if cur: lines.append(cur)
    return lines

def draw_words(img, words, cy, size, scale=1.0):
    d = ImageDraw.Draw(img)
    fnt = font(F_BLACK, int(size * scale))
    lines = wrap(words, fnt, W - 140, d)
    lh = int(size * scale * 1.18)
    y = cy - lh * len(lines) // 2
    for ln in lines:
        sp = d.textlength(' ', font=fnt)
        tot = sum(d.textlength(w, font=fnt) for w, _ in ln) + sp * (len(ln) - 1)
        x = (W - tot) / 2
        for w, hl in ln:
            d.text((x, y), w, font=fnt, fill=YEL if hl else 'white', stroke_width=max(6, int(size * scale / 9)), stroke_fill='black')
            x += d.textlength(w, font=fnt) + sp
        y += lh

def rounded(img, box, r, fill):
    ImageDraw.Draw(img).rounded_rectangle(box, r, fill=fill)

CALM = False  # spec "calm": true → no pop-in, no punch zoom at cuts (owner 12-11: popping feels off-putting)
def draw_big(img, big, t, cache):
    pop = 1.0 if CALM else (min(1.0, 0.82 + t * 1.8) if t < 0.1 else 1.0)  # quick pop-in
    if 'emoji' in big:
        key = ('e', big['emoji'])
        if key not in cache: cache[key] = emoji_img(big['emoji'], 420)
        e = cache[key]
        if pop != 1: e = e.resize((int(e.width * pop), int(e.height * pop)))
        bob = 0 if CALM else int(10 * np.sin(t * 5))
        img.paste(e, ((W - e.width) // 2, 640 - e.height // 2 + bob), e)
    if 'card' in big:
        ko, ro = big['card']
        cw, ch = int(800 * pop), int(400 * pop)
        x0, y0 = (W - cw) // 2, 640 - ch // 2
        rounded(img, (x0, y0, x0 + cw, y0 + ch), 48, (255, 255, 255))
        d = ImageDraw.Draw(img)
        def fit(txt, path, size):
            while size > 20 and d.textlength(txt, font=font(path, size)) > cw - 70: size -= 4
            return font(path, size)
        d.text((W // 2, y0 + ch * 0.42), ko, font=fit(ko, F_BLACK, int(170 * pop)), fill=(20, 20, 30), anchor='mm')
        d.text((W // 2, y0 + ch * 0.8), ro, font=fit(ro, F_BOLD, int(64 * pop)), fill=(110, 60, 200), anchor='mm')
    if 'month' in big:
        mon, ko, ro, mean = big['month']
        d = ImageDraw.Draw(img)
        d.text((W // 2, 330), mon, font=font(F_BLACK, 120), fill=YEL, anchor='mm', stroke_width=8, stroke_fill='black')
        cw, ch = int(820 * pop), int(470 * pop)
        x0, y0 = (W - cw) // 2, 700 - ch // 2
        rounded(img, (x0, y0, x0 + cw, y0 + ch), 48, (255, 255, 255))
        d.text((W // 2, y0 + ch * 0.36), ko, font=font(F_BLACK, int(180 * pop)), fill=(20, 20, 30), anchor='mm')
        d.text((W // 2, y0 + ch * 0.66), ro, font=font(F_BLACK, int(70 * pop)), fill=(110, 60, 200), anchor='mm')
        if mean: d.text((W // 2, y0 + ch * 0.86), mean, font=font(F_BOLD, int(46 * pop)), fill=(120, 120, 130), anchor='mm')
    if 'oncard' in big:  # text "printed" on a card inside the photo (static beat): box = card rect in frame px
        x0, y0, x1, y1 = big['box']; cx = (x0 + x1) // 2; d = ImageDraw.Draw(img)
        mon, ko, ro = big['oncard']; h = y1 - y0
        if mon: d.text((cx, y0 + h * 0.15), mon, font=font(F_BLACK, int(h * 0.12)), fill=(230, 60, 120), anchor='mm')
        d.text((cx, y0 + h * 0.47), ko, font=font(F_BLACK, int(h * 0.36 * pop)), fill=(30, 28, 40), anchor='mm')
        if ro: d.text((cx, y0 + h * 0.76), ro, font=font(F_BOLD, int(h * 0.13)), fill=(110, 60, 200), anchor='mm')
    if 'grid' in big:
        d = ImageDraw.Draw(img)
        mons = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
        for i, (ko, ro) in enumerate(big['grid']):
            c, r = i % 3, i // 3
            x0, y0 = 60 + c * 330, 300 + r * 250
            rounded(img, (x0, y0, x0 + 300, y0 + 225), 32, (255, 255, 255))
            d.text((x0 + 150, y0 + 38), mons[i], font=font(F_BLACK, 40), fill=(230, 60, 120), anchor='mm')
            d.text((x0 + 150, y0 + 115), ko, font=font(F_BLACK, 84), fill=(20, 20, 30), anchor='mm')
            d.text((x0 + 150, y0 + 188), ro, font=font(F_BOLD, 40), fill=(110, 60, 200), anchor='mm')

def main():
    sid = sys.argv[1]
    voice = sys.argv[sys.argv.index('--voice') + 1] if '--voice' in sys.argv else 'af_heart'
    spec = json.loads((ROOT / 'tools/hook_shorts.json').read_text())[sid]
    beats = spec['beats']
    global CALM; CALM = bool(spec.get('calm'))
    vos = tts(beats, voice, spec.get('speed', 1.1))
    gap = 0.12
    durs = [max(b.get('min', 0), len(v) / SR + gap) for b, v in zip(beats, vos)]
    starts = np.concatenate([[0], np.cumsum(durs)[:-1]])
    total = float(sum(durs)) + 0.3
    n = int(total * FPS)

    # audio
    mix = np.zeros(int(total * SR) + SR, np.float32)
    for s, v in zip(starts, vos):
        i = int(s * SR); mix[i:i + len(v)] += v
    bgm_p = PV / 'bgm' / spec.get('bgm', 'w50-korean-flirting.wav')
    if bgm_p.exists():
        bg, bsr = sf.read(bgm_p, dtype='float32')
        if bg.ndim > 1: bg = bg.mean(1)
        if bsr != SR: bg = np.interp(np.arange(0, len(bg), bsr / SR), np.arange(len(bg)), bg).astype(np.float32)
        reps = int(np.ceil(len(mix) / len(bg))); bgl = np.tile(bg, reps)[:len(mix)]
        mix += bgl * spec.get('bgm_vol', 0.11)
    sfx_p = PV / 'sfx/whoosh.wav'
    if sfx_p.exists():
        fx, fsr = sf.read(sfx_p, dtype='float32')
        if fx.ndim > 1: fx = fx.mean(1)
        if fsr != SR: fx = np.interp(np.arange(0, len(fx), fsr / SR), np.arange(len(fx)), fx).astype(np.float32)
        for s in starts[1:]:
            i = max(0, int((s - 0.05) * SR)); mix[i:i + len(fx)] += fx[:len(mix) - i] * 0.18
    # sound effects (synth ones from tools/make_sfx.py): boom on the hook, pop when a card pops in,
    # ding on the closing question; beat key "sfx": "name" | [name, offset_s, vol] | list of those
    def load_fx(name):
        q = PV / 'sfx' / f'{name}.wav'
        if not q.exists(): return None
        a, r = sf.read(q, dtype='float32')
        if a.ndim > 1: a = a.mean(1)
        if r != SR: a = np.interp(np.arange(0, len(a), r / SR), np.arange(len(a)), a).astype(np.float32)
        return a
    def put(name, at, vol):
        a = load_fx(name)
        if a is None: return
        i = max(0, int(at * SR)); a = a[:len(mix) - i]; mix[i:i + len(a)] += a * vol
    if not spec.get('no_auto_sfx'):
        for bi, (b, s) in enumerate(zip(beats, starts)):
            if b.get('hook') and bi == 0: put('syn-boom', 0.0, 0.35)
            if b.get('big', {}).get('card') or b.get('big', {}).get('emoji'): put('syn-pop', s + 0.02, 0.4)
            if bi == len(beats) - 1: put('syn-ding', s + 0.05, 0.3)
    for b, s in zip(beats, starts):
        fx = b.get('sfx')
        if not fx: continue
        if isinstance(fx, str) or (isinstance(fx, list) and fx and isinstance(fx[0], str) and len(fx) == 3 and not isinstance(fx[1], str)): fx = [fx]
        for e in fx:
            if isinstance(e, str): e = [e, 0, 0.4]
            put(e[0], s + e[1], e[2])
    mix = mix / max(1.0, np.abs(mix).max() / 0.95)
    tmp = ROOT / 'social/videos'; tmp.mkdir(parents=True, exist_ok=True)
    wav = tmp / f'{sid}.wav'; sf.write(wav, mix[:int(total * SR)], SR)

    # caption timing per beat (proportional to characters)
    cap_t = []
    for b, s, dur, v in zip(beats, starts, durs, vos):
        ws = parse_words(b['cap'])
        if b.get('hook'): cap_t.append([(s, s + dur, ws)]); continue
        cs = chunks(ws); speak = len(v) / SR
        L = [sum(len(w) + 1 for w, _ in c) for c in cs]; tot = sum(L)
        t0, row = s, []
        for c, l in zip(cs, L):
            t1 = t0 + speak * l / tot
            row.append((t0, t1, c)); t0 = t1
        row[-1] = (row[-1][0], s + dur, row[-1][2])
        cap_t.append(row)

    bgs = {}
    for b in beats:
        if b.get('bg') and b['bg'] not in bgs: bgs[b['bg']] = load_bg(b['bg'])
    cache = {}
    out = tmp / f'{sid}.mp4'
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-i', str(wav), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
                           '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(out)], stdin=subprocess.PIPE)
    last_bg = None
    for b in beats:
        if b.get('vid'): vid_frames(b['vid'])
    for f in range(n):
        t = f / FPS
        bi = int(np.searchsorted(starts, t, side='right') - 1)
        b = beats[bi]; tb = t - starts[bi]; dur = durs[bi]
        if b.get('vid'):
            fr = vid_frames(b['vid']); k = min(len(fr) - 1, int((b.get('vid_at', 0) + tb) * FPS))
            frame = Image.fromarray(fr[k]).resize((W, H), Image.BICUBIC)
        else:
            frame = None
            bgname = b.get('bg') or last_bg; last_bg = bgname
            src = bgs[bgname]
        # ken burns + punch-in at each cut
        z = 1.0 + 0.10 * (tb / dur) + (0 if CALM else 0.06 * max(0, 1 - tb / 0.18))
        if b.get('static'): z = 1.0  # whole photo, 1:1 (frame-sized source) so drawn overlays line up
        if frame is None:
            cw, chh = int(W * 1.18 / z), int(H * 1.18 / z)
            cx = (src.width - cw) // 2 + (0 if b.get('static') else int((bi % 2 * 2 - 1) * 30 * tb / dur))
            cy = (src.height - chh) // 2
            frame = src.crop((cx, cy, cx + cw, cy + chh)).resize((W, H), Image.BILINEAR)
        if b.get('blur'): frame = frame.filter(ImageFilter.GaussianBlur(14))
        dark = Image.new('RGB', (W, H), (10, 8, 20))
        frame = Image.blend(frame, dark, b.get('dark', 0.42))
        if b.get('shot'):  # phone screenshot card over the (blurred) background
            key = ('shot', b['shot'])
            if key not in cache:
                sh = Image.open(ROOT / b['shot']).convert('RGB'); hh = b.get('shot_h', 1250)
                sh = sh.resize((int(sh.width * hh / sh.height), hh), Image.LANCZOS)
                m = Image.new('L', sh.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, sh.width, sh.height), 48, fill=255)
                cache[key] = (sh, m)
            sh, m = cache[key]
            frame.paste(sh, ((W - sh.width) // 2, b.get('shot_y', 150)), m)
        if b.get('big'): draw_big(frame, b['big'], tb, cache)
        for (c0, c1, ws) in cap_t[bi]:
            if c0 <= t < c1:
                sc = 1.0 if (b.get('hook') or CALM) else (1.12 - 0.12 * min(1, (t - c0) / 0.08))
                size = b.get('size', 100 if b.get('hook') else 92)
                cyy = b.get('cap_y', 1180 if b.get('big') else 860)
                draw_words(frame, ws, cyy, size, sc)
                break
        ff.stdin.write(frame.tobytes())
    ff.stdin.close(); ff.wait()
    print(out, f'{total:.1f}s')

if __name__ == '__main__':
    main()
