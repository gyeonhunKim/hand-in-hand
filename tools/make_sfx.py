"""Synthesize our own short sound effects (no licence needed: generated here, CC0 by us).
  python3 tools/make_sfx.py  → promo-video/public/sfx/syn-{pop,ding,boom,boing,scratch,tick,sparkle,riser}.wav (24 kHz mono)
Used by tools/make_hook_short.py (beat key "sfx" plus automatic pop on card, ding on the last beat, boom on the hook)."""
import numpy as np, soundfile as sf, pathlib
SR = 24000; OUT = pathlib.Path(__file__).resolve().parents[1] / 'promo-video/public/sfx'
t = lambda d: np.arange(int(d * SR)) / SR
def env(x, a=0.003, r=None):
    n = len(x); e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return x * e
def norm(x, p=0.9): return (x / max(1e-9, np.abs(x).max()) * p).astype(np.float32)
rng = np.random.default_rng(7)
S = {}
tt = t(0.12); f = 900 - 500 * tt / 0.12
S['pop'] = env(np.sin(2 * np.pi * np.cumsum(f) / SR), 0.001, 0.025)
tt = t(1.0); S['ding'] = env(np.sin(2*np.pi*1568*tt) + 0.5*np.sin(2*np.pi*3136*tt) + 0.25*np.sin(2*np.pi*4704*tt), 0.002, 0.28)
tt = t(0.7); f = 120 * np.exp(-tt * 5) + 40
S['boom'] = env(np.tanh(2.5 * np.sin(2*np.pi*np.cumsum(f)/SR)), 0.002, 0.22) + env(rng.normal(0, 0.3, len(tt)), 0.001, 0.02)
tt = t(0.5); f = 220 + 160 * np.sin(2*np.pi*9*tt) * np.exp(-tt*4)
S['boing'] = env(np.sin(2*np.pi*np.cumsum(f)/SR), 0.002, 0.18)
tt = t(0.35); f = 300 + 1600 * np.abs(np.sin(2*np.pi*3*tt))
S['scratch'] = env(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * 0.4 + rng.normal(0, 0.4, len(tt)), 0.002, 0.12)
tt = t(0.04); S['tick'] = env(rng.normal(0, 1, len(tt)) * np.sin(2*np.pi*3000*tt), 0.0005, 0.006)
sp = np.zeros(int(0.8 * SR))
for i, fr in enumerate([2093, 2637, 3136, 4186]):
    k = int(i * 0.07 * SR); tt = t(0.5); sp[k:k+len(tt)] += env(np.sin(2*np.pi*fr*tt), 0.002, 0.12)
S['sparkle'] = sp
tt = t(1.0); f = 200 + 1800 * (tt / 1.0) ** 2
S['riser'] = np.sin(2*np.pi*np.cumsum(f)/SR) * (tt / 1.0) ** 2 * 0.6 + rng.normal(0, 0.15, len(tt)) * (tt / 1.0)
OUT.mkdir(parents=True, exist_ok=True)
for k, v in S.items(): sf.write(OUT / f'syn-{k}.wav', norm(v), SR)
print('wrote', sorted(S))
