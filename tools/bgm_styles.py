"""Own background music for shorts, made from scratch with numpy (so no one else owns it).
Several styles so the videos don't all sound the same:
dance, lofi, acoustic, synthwave, trap, pop, news.
  make(path, seconds, style, seed)   -> writes a mono 44.1 kHz wav
  python3 tools/bgm_styles.py        -> regenerate promo-video/public/bgm/*.wav (same lengths), styles rotated by name
"""
import wave, zlib, pathlib, sys
import numpy as np

SR = 44100
STYLES = ['dance', 'lofi', 'acoustic', 'synthwave', 'trap', 'pop']
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def lowpass(x, fc):
    if len(x) < 4: return x
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))


def highpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * (1 - 1 / (1 + (f / fc) ** 4)), len(x))


def osc(kind, f, tt):
    ph = 2 * np.pi * f * tt
    if kind == 'sine': return np.sin(ph)
    if kind == 'saw': return sum(np.sin(k * ph) / k for k in range(1, 14) if k * f < 15000) * 0.6
    if kind == 'square': return sum(np.sin(k * ph) / k for k in range(1, 14, 2) if k * f < 15000) * 0.8
    if kind == 'tri': return sum(((-1) ** (i)) * np.sin(k * ph) / k ** 2 for i, k in enumerate(range(1, 12, 2))) * 0.8
    if kind == 'epiano': return np.sin(ph) + 0.25 * np.sin(2 * ph) * np.exp(-tt * 3) + 0.12 * np.sin(7 * ph) * np.exp(-tt * 9)
    if kind == 'bell': return np.sin(ph) + 0.4 * np.sin(2.76 * ph) * np.exp(-tt * 4) + 0.2 * np.sin(5.4 * ph) * np.exp(-tt * 7)
    if kind == 'pluck': return sum(np.sin(k * ph) * np.exp(-tt * 3 * k) / k for k in range(1, 8))
    return np.sin(ph)


class Track:
    def __init__(self, seconds, seed):
        self.n = int(seconds * SR); self.sec = seconds
        self.bus = {k: np.zeros(self.n) for k in ('drum', 'bass', 'chord', 'lead')}
        self.rng = np.random.default_rng(seed)

    def note(self, bus, kind, f, start, dur, amp, att=0.005, dec=0.0, rel=0.05, fc=None, vib=0.0):
        a = int(start * SR); L = int((dur + rel) * SR)
        if a >= self.n or L <= 0: return
        L = min(L, self.n - a); tt = np.arange(L) / SR
        ff = f * (1 + vib * np.sin(2 * np.pi * 5.5 * tt)) if vib else f
        w = osc(kind, ff, tt)
        env = np.minimum(1, tt / att) * (np.exp(-tt * dec) if dec else 1)
        env = env * np.clip((dur + rel - tt) / rel, 0, 1)
        w = w * env
        if fc: w = lowpass(w, fc)
        self.bus[bus][a:a + L] += amp * w

    def noise(self, bus, start, dur, amp, decay, hp=None, lp=None):
        a = int(start * SR); L = min(int(dur * SR), self.n - a)
        if L <= 0: return
        tt = np.arange(L) / SR; w = self.rng.standard_normal(L) * np.exp(-tt * decay)
        if hp: w = highpass(w, hp)
        if lp: w = lowpass(w, lp)
        self.bus[bus][a:a + L] += amp * w

    def kick(self, t, amp=0.9, punch=1.0):
        a = int(t * SR); L = min(int(0.35 * SR), self.n - a)
        if L <= 0: return
        tt = np.arange(L) / SR
        self.bus['drum'][a:a + L] += amp * np.sin(2 * np.pi * (45 * tt + 120 * punch * (1 - np.exp(-tt * 35)) / 35)) * np.exp(-tt * 9)

    def snare(self, t, amp=0.5, decay=18, tone=190):
        self.noise('drum', t, 0.25, amp * 0.7, decay, hp=1200)
        self.note('drum', 'sine', tone, t, 0.08, amp * 0.5, dec=30, rel=0.02)

    def clap(self, t, amp=0.45):
        for k, d in enumerate((0, 0.011, 0.022)): self.noise('drum', t + d, 0.18 if k == 2 else 0.012, amp, 25, hp=1000, lp=6000)

    def hat(self, t, amp=0.12, open_=False):
        self.noise('drum', t, 0.25 if open_ else 0.05, amp, 10 if open_ else 70, hp=7000)

    def b808(self, f, t, dur, amp=0.6, glide_from=None):
        a = int(t * SR); L = min(int((dur + 0.05) * SR), self.n - a)
        if L <= 0: return
        tt = np.arange(L) / SR
        fr = f if glide_from is None else f + (glide_from - f) * np.exp(-tt * 25)
        ph = 2 * np.pi * np.cumsum(fr) / SR
        w = np.tanh(1.8 * np.sin(ph)) * np.exp(-tt * 1.2) * np.clip((dur + 0.05 - tt) / 0.05, 0, 1)
        self.bus['bass'][a:a + L] += amp * w

    def render(self, path, mix, pump_beats=None, beat=0.5, master_lp=None, vinyl=False, verb=0.25):
        out = np.zeros(self.n)
        for k, g in mix.items():
            x = self.bus[k] * g
            if pump_beats and k in ('chord', 'bass'):
                ph = (np.arange(self.n) / SR) % beat
                x = x * (0.35 + 0.65 * np.minimum(1, ph / (beat * 0.6)))
            out += x
        # small room: a few feedback-free delays on chords/lead
        wet = self.bus['chord'] * mix.get('chord', 1) + self.bus['lead'] * mix.get('lead', 1)
        for d, g in ((0.031, 0.5), (0.047, 0.4), (0.071, 0.3), (0.113, 0.22), (0.167, 0.15)):
            s = int(d * SR); out[s:] += verb * g * wet[:-s]
        if vinyl:
            out += 0.004 * self.rng.standard_normal(self.n)
            pops = self.rng.integers(0, self.n, int(self.sec * 3))
            out[pops] += self.rng.uniform(-0.15, 0.15, len(pops))
        if master_lp: out = lowpass(out, master_lp)
        fade = int(1.5 * SR); out[-fade:] *= np.linspace(1, 0, fade); out[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
        out = np.tanh(out / (np.abs(out).max() + 1e-9) * 1.4)
        out = (out / np.abs(out).max() * 0.6 * 32767).astype(np.int16)
        with wave.open(str(path), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())


def motif(rng, scale, steps=8):
    """A short hook: scale degrees and which 8th-note slots are played."""
    deg = [int(rng.integers(0, len(scale)))]
    for _ in range(steps - 1): deg.append(int(np.clip(deg[-1] + rng.choice([-2, -1, 1, 1, 2, 0]), 0, len(scale) - 1)))
    hits = rng.random(steps) < 0.7; hits[0] = True
    return [(i, scale[d]) for i, d in enumerate(deg) if hits[i]]


MAJ_PENTA = [0, 2, 4, 7, 9, 12, 14, 16]
MIN_PENTA = [0, 3, 5, 7, 10, 12, 15, 17]


def make(path, seconds, style, seed):
    T = Track(seconds, seed); rng = T.rng
    key = 45 + int(rng.integers(0, 7))  # A2..D#3
    if style == 'dance':
        bpm = int(rng.choice([122, 124, 126, 128])); b = 60 / bpm; bar = 4 * b
        prog = [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]]  # vi IV I V
        hook = motif(rng, MIN_PENTA, 8); i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for m in ch: T.note('chord', 'saw', hz(key + 24 + m), t0, bar, 0.035, att=0.02, fc=2500)
            for k in range(8): T.note('bass', 'saw', hz(key + ch[0]), t0 + k * b / 2 + b / 2 * (k % 2 == 0) * 0, b / 2 * 0.8, 0.18 if k % 2 else 0.08, fc=600)
            for k in range(4):
                T.kick(t0 + k * b); T.hat(t0 + k * b + b / 2, 0.14, open_=True)
                if k in (1, 3): T.clap(t0 + k * b)
            if i >= 1:
                for s, m in hook: T.note('lead', 'pluck', hz(key + 36 + m - 9), t0 + s * b / 2, b / 2, 0.12, fc=5000)
            i += 1
        T.render(path, {'drum': 1, 'bass': 1, 'chord': 1, 'lead': 1}, pump_beats=True, beat=b)
    elif style == 'lofi':
        bpm = int(rng.choice([76, 80, 84, 88])); b = 60 / bpm; bar = 4 * b; sw = b * 0.58
        prog = [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]]  # Imaj7 vi7 ii7 V7
        hook = motif(rng, MAJ_PENTA, 8); i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for j, m in enumerate(ch): T.note('chord', 'epiano', hz(key + 12 + m), t0 + j * 0.02, bar * 0.95, 0.07, dec=0.8, rel=0.3, vib=0.004)
            T.note('bass', 'tri', hz(key - 12 + ch[0]), t0, b * 1.5, 0.3, rel=0.1); T.note('bass', 'tri', hz(key - 12 + ch[2]), t0 + 2.5 * b, b, 0.25, rel=0.1)
            for k in range(4):
                if k in (0, 2) or (k == 3 and i % 2): T.kick(t0 + k * b + (b * 0.5 if k == 3 else 0), 0.6, 0.5)
                if k in (1, 3): T.snare(t0 + k * b, 0.3, decay=25, tone=170)
                T.hat(t0 + k * b, 0.05); T.hat(t0 + k * b + sw, 0.04)
            if i % 2:
                for s, m in hook[:5]: T.note('lead', 'bell', hz(key + 24 + m), t0 + s * b / 2, b, 0.05, dec=2)
            i += 1
        T.render(path, {'drum': 0.8, 'bass': 1, 'chord': 1, 'lead': 1}, master_lp=3500, vinyl=True, verb=0.35)
    elif style == 'acoustic':
        bpm = int(rng.choice([96, 100, 104, 108])); b = 60 / bpm; bar = 4 * b
        prog = [[0, 4, 7, 12, 16], [7, 11, 14, 19, 23], [9, 12, 16, 21, 24], [5, 9, 12, 17, 21]]  # I V vi IV
        strum = [0, 1, 1.5, 2.5, 3, 3.5]; hook = motif(rng, MAJ_PENTA, 8); i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for k, s in enumerate(strum):
                down = k % 2 == 0; notes = ch if down else ch[::-1]
                for j, m in enumerate(notes): T.note('chord', 'pluck', hz(key + 12 + m), t0 + s * b + j * 0.012, b, 0.05 if down else 0.03, rel=0.1)
            T.note('bass', 'sine', hz(key - 12 + ch[0]), t0, b * 1.8, 0.3); T.note('bass', 'sine', hz(key - 12 + ch[2]), t0 + 2 * b, b * 1.8, 0.25)
            for k in range(16): T.noise('drum', t0 + k * b / 4, 0.06, 0.05 if k % 2 else 0.08, 50, hp=5000)
            for k in range(4):
                if k in (0, 2): T.kick(t0 + k * b, 0.5, 0.4)
                if k in (1, 3): T.clap(t0 + k * b, 0.25)
            if i >= 2:
                for s, m in hook: T.note('lead', 'sine', hz(key + 36 + m), t0 + s * b / 2, b / 2 * 0.9, 0.06, att=0.03, vib=0.006)
            i += 1
        T.render(path, {'drum': 0.9, 'bass': 1, 'chord': 1, 'lead': 1}, verb=0.3)
    elif style == 'synthwave':
        bpm = int(rng.choice([100, 104, 108])); b = 60 / bpm; bar = 4 * b
        prog = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]]  # i VI III VII
        i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for m in ch: T.note('chord', 'saw', hz(key + 12 + m), t0, bar, 0.04, att=0.3, rel=0.4, fc=1200 + 600 * (i % 4))
            arp = [ch[0], ch[1], ch[2], ch[1] + 12]
            for k in range(16): T.note('lead', 'square', hz(key + 24 + arp[k % 4]), t0 + k * b / 4, b / 4 * 0.7, 0.04, fc=3000)
            for k in range(8): T.note('bass', 'saw', hz(key - 12 + ch[0]), t0 + k * b / 2, b / 2 * 0.85, 0.15, fc=500)
            for k in range(4):
                if k in (0, 2): T.kick(t0 + k * b, 0.8)
                if k in (1, 3): T.snare(t0 + k * b, 0.55, decay=8, tone=200)
                T.hat(t0 + k * b + b / 2, 0.08)
            i += 1
        T.render(path, {'drum': 1, 'bass': 1, 'chord': 1, 'lead': 1}, verb=0.45)
    elif style == 'trap':
        bpm = int(rng.choice([136, 140, 144])); b = 60 / bpm; bar = 4 * b
        prog = [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]]  # i VI iv v
        hook = motif(rng, MIN_PENTA, 8); i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for m in ch: T.note('chord', 'sine', hz(key + 24 + m), t0, bar, 0.035, att=0.2, rel=0.3)
            for s, m in hook: T.note('lead', 'bell', hz(key + 36 + m), t0 + s * b / 2, b, 0.06, dec=3)
            T.b808(hz(key - 12 + ch[0]), t0, b * 1.5, glide_from=hz(key - 12 + prog[(i - 1) % 4][0]) if i else None)
            T.b808(hz(key - 12 + ch[0]), t0 + 2.5 * b, b * 1.2)
            T.kick(t0, 0.7); T.kick(t0 + 2.5 * b, 0.6); T.snare(t0 + 2 * b, 0.6, decay=14)
            for k in range(8):
                if k == 7 and i % 2:
                    for r in range(4): T.hat(t0 + k * b / 2 + r * b / 8, 0.08)
                else: T.hat(t0 + k * b / 2, 0.1)
            i += 1
        T.render(path, {'drum': 1, 'bass': 1, 'chord': 1, 'lead': 1}, verb=0.3)
    elif style == 'pop':
        bpm = int(rng.choice([112, 116, 120])); b = 60 / bpm; bar = 4 * b
        prog = [[0, 4, 7], [9, 12, 16], [2, 5, 9], [7, 11, 14]]  # I vi ii V
        hook = motif(rng, MAJ_PENTA, 8); i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for k in (0, 1.5, 2, 3.5):
                for m in ch: T.note('chord', 'square', hz(key + 24 + m), t0 + k * b, b * 0.3, 0.025, fc=3500)
            for k, d in ((0, 1), (1.5, 0.4), (2, 1), (3.5, 0.4)): T.note('bass', 'square', hz(key - 12 + ch[0]), t0 + k * b, b * d * 0.9, 0.14, fc=700)
            for s, m in hook: T.note('lead', 'bell', hz(key + 36 + m), t0 + s * b / 2, b / 2, 0.06, dec=5)
            for k in range(4):
                T.kick(t0 + k * b, 0.7) if k in (0, 2) else T.clap(t0 + k * b, 0.4)
                T.hat(t0 + k * b + b / 2, 0.1)
            i += 1
        T.render(path, {'drum': 1, 'bass': 1, 'chord': 1, 'lead': 1}, verb=0.25)
    elif style == 'news':
        bpm = int(rng.choice([112, 116, 120])); b = 60 / bpm; bar = 4 * b
        prog = [[0, 3, 7], [0, 3, 7], [8, 12, 15], [10, 14, 17]]
        i = 0
        while i * bar < seconds:
            t0 = i * bar; ch = prog[i % 4]
            for m in ch: T.note('chord', 'saw', hz(key + 12 + m), t0, bar, 0.03, att=0.4, rel=0.4, fc=1500)
            for m in ch: T.note('lead', 'square', hz(key + 24 + m), t0, b * 0.25, 0.05, fc=4000)  # stab
            for k in range(8): T.note('bass', 'saw', hz(key - 12 + ch[0]), t0 + k * b / 2, b / 2 * 0.6, 0.15, fc=450)
            for k in range(16): T.hat(t0 + k * b / 4, 0.07 if k % 4 else 0.11)
            T.kick(t0, 0.8); T.kick(t0 + 2 * b, 0.6)
            if i % 2: T.note('drum', 'sine', 80, t0 + 3.5 * b, 0.4, 0.4, dec=6)  # tom hit
            i += 1
        T.render(path, {'drum': 1, 'bass': 1, 'chord': 1, 'lead': 1}, verb=0.2)
    else:
        raise ValueError(style)


def style_for(name, index):
    return 'news' if name.startswith('news-') else STYLES[index % len(STYLES)]


if __name__ == '__main__':
    d = pathlib.Path(__file__).resolve().parents[1] / 'promo-video/public/bgm'
    only = sys.argv[1:]
    files = sorted(p for p in d.glob('*.wav') if not p.name.startswith('news-'))
    for i, p in enumerate(files + sorted(d.glob('news-*.wav'))):
        if only and p.stem not in only: continue
        with wave.open(str(p)) as w: sec = w.getnframes() / w.getframerate()
        st = style_for(p.stem, i); make(p, sec, st, zlib.crc32(p.stem.encode()))
        print(f'{p.stem}: {st} {sec:.1f}s')


def sfx(outdir):
    """Transition sounds: whoosh (slide change), pop (hook), ding (end card)."""
    outdir = pathlib.Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(7)
    def save(name, x):
        x = x / (np.abs(x).max() + 1e-9) * 0.8
        with wave.open(str(outdir / f'{name}.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    L = int(0.45 * SR); tt = np.arange(L) / SR
    nz = rng.standard_normal(L); X = np.fft.rfft(nz); f = np.fft.rfftfreq(L, 1 / SR)
    # band sweeping up then down: filter in chunks
    out = np.zeros(L); seg = 512
    for a in range(0, L, seg):
        c = a / L; fc = 600 + 5000 * np.sin(np.pi * c) ** 2
        chunk = nz[max(0, a - seg):a + seg * 2]
        y = lowpass(chunk, fc) - lowpass(chunk, fc * 0.35)
        o = seg if a >= seg else 0
        out[a:a + seg] = y[o:o + min(seg, L - a)]
    save('whoosh', out * np.sin(np.pi * tt / tt[-1]) ** 1.5)
    L = int(0.18 * SR); tt = np.arange(L) / SR
    save('pop', np.sin(2 * np.pi * (300 + 900 * np.exp(-tt * 40)) * tt) * np.exp(-tt * 25))
    L = int(1.2 * SR); tt = np.arange(L) / SR
    save('ding', (np.sin(2 * np.pi * 1318.5 * tt) + 0.5 * np.sin(2 * np.pi * 1975.5 * tt) + 0.3 * np.sin(2 * np.pi * 2637 * tt)) * np.exp(-tt * 4) * np.minimum(1, tt / 0.003))
