"""Voice-over for CardShorts (promo-video/src/shorts-v3.json): slides with a "vo" text get narration.
Uses Kokoro TTS (Apache-2.0 model, runs offline; no API cost). AI voice → keep the AI label on.
  pip install kokoro-onnx soundfile; model files: github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 tools/make_voiceover.py <short-id> [voice]   (default voice af_heart; model dir $KOKORO_DIR or /tmp/kokoro)
Writes promo-video/public/vo/<id>-<k>.wav and sets each slide's "d" so the voice fits (+ pause).
Korean words in vo: write them as English sounds (e.g. "chimaek"), the model reads English.
"""
import json, os, sys, pathlib
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parents[1]
J = ROOT / 'promo-video/src/shorts-v3.json'
DEF = {'first': 2.5, 'mid': 2.7, 'last': 3.4}
sid = sys.argv[1]; voice = sys.argv[2] if len(sys.argv) > 2 else 'af_heart'
kd = os.environ.get('KOKORO_DIR', '/tmp/kokoro')
k = Kokoro(f'{kd}/kokoro-v1.0.onnx', f'{kd}/voices-v1.0.bin')
data = json.loads(J.read_text()); slides = data[sid]
out = ROOT / 'promo-video/public/vo'; out.mkdir(parents=True, exist_ok=True)
for i, s in enumerate(slides):
    if not s.get('vo'): continue
    audio, sr = k.create(s['vo'], voice=voice, speed=1.05, lang='en-us')
    f = out / f'{sid}-{i}.wav'; sf.write(f, audio, sr)
    sec = len(audio) / sr
    base = DEF['first'] if i == 0 else DEF['last'] if i == len(slides) - 1 else DEF['mid']
    s['d'] = round(max(base, sec + 0.55 + (0.6 if i == len(slides) - 1 else 0)), 2)
    print(f'{i}: {sec:.2f}s → d={s["d"]}')
J.write_text(json.dumps(data, ensure_ascii=False))
