"""Grok (xAI) image-to-video clip. Key from env XAI_API_KEY (never commit it).
  XAI_API_KEY=... python3 tools/grok_video.py out.mp4 start.jpg "motion prompt" [--duration 6] [--res 480p]
~$0.30 per 6 s 480p clip (12-09). Output has its own audio track. AI content → AI label when posting."""
import sys, os, json, base64, time, urllib.request, mimetypes
args = sys.argv[1:]; dur, res = 6, '480p'
if '--duration' in args: i = args.index('--duration'); dur = int(args[i + 1]); del args[i:i + 2]
if '--res' in args: i = args.index('--res'); res = args[i + 1]; del args[i:i + 2]
out, img, prompt = args
H = {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + os.environ['XAI_API_KEY']}
data_url = f"data:{mimetypes.guess_type(img)[0] or 'image/jpeg'};base64," + base64.b64encode(open(img, 'rb').read()).decode()
body = {'model': 'grok-imagine-video', 'prompt': prompt, 'image': {'url': data_url}, 'duration': dur, 'aspect_ratio': '9:16', 'resolution': res}
rq = urllib.request.Request('https://api.x.ai/v1/videos/generations', json.dumps(body).encode(), H)
rid = json.load(urllib.request.urlopen(rq, timeout=120))['request_id']; print('request', rid)
for _ in range(120):
    time.sleep(5)
    d = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.x.ai/v1/videos/{rid}', headers=H), timeout=60))
    url = (d.get('video') or {}).get('url')
    if url:
        urllib.request.urlretrieve(url, out); print(out); sys.exit(0)
    if d.get('status') in ('failed', 'expired', 'error'): print('failed:', json.dumps(d)[:400]); sys.exit(1)
print('timeout'); sys.exit(1)
