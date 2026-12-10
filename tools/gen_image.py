"""Nano Banana (Gemini image) generator for promo art. Key from env GEMINI_API_KEY (never commit it).
  GEMINI_API_KEY=... python3 tools/gen_image.py out.png "prompt" [ref.jpg ...] [--model gemini-3.1-flash-image]
Output is AI: AI label on social posts; never real idols/people; crop nothing (API images have no visible watermark, SynthID only)."""
import sys, os, json, base64, urllib.request, mimetypes
args = sys.argv[1:]; model = 'gemini-3.1-flash-image'
if '--model' in args: i = args.index('--model'); model = args[i + 1]; del args[i:i + 2]
out, prompt, refs = args[0], args[1], args[2:]
parts = [{'text': prompt}]
for r in refs:
    parts.append({'inline_data': {'mime_type': mimetypes.guess_type(r)[0] or 'image/jpeg', 'data': base64.b64encode(open(r, 'rb').read()).decode()}})
body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '9:16'}}}
req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
                             headers={'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
d = json.load(urllib.request.urlopen(req, timeout=180))
for c in d.get('candidates', []):
    for p in c.get('content', {}).get('parts', []):
        if 'inlineData' in p or 'inline_data' in p:
            open(out, 'wb').write(base64.b64decode((p.get('inlineData') or p.get('inline_data'))['data'])); print(out); sys.exit(0)
print('no image:', json.dumps(d)[:500]); sys.exit(1)
