"""Wordless clip shorts (lane P, 12-10): Grok video clips back to back, big captions, own SFX + own BGM.
Made for the "Joseon scholar in modern Seoul" series: motion from frame 0, reaction comedy, no voice-over.
  python3 tools/make_clip_short.py <id> [--out path.mp4]     spec: tools/clip_shorts.json
Spec: {bgm: style from bgm_styles.STYLES, seed, bgm_vol, clip_vol, tag (small top label),
  clips: [{vid (repo-relative or absolute), from, to, caps: [{t, to, text (*word* = yellow), y}], sfx: [[t, name]]}],
  end: {sec, text, sub}}   times in caps/sfx are relative to the clip start.
SFX names: promo-video/public/sfx/syn-<name>.wav (tools/make_sfx.py) or whoosh/pop/ding. AI clips → AI label on."""
import json, sys, pathlib, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bgm_styles

ROOT = pathlib.Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
PV = ROOT / 'promo-video/public'
F_BLACK, F_BOLD = str(PV / 'Pretendard-Black.ttf'), str(PV / 'Pretendard-Bold.ttf')
YEL = (255, 214, 10)


def wrap(text, fnt, maxw, d):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if cur and d.textlength(t.replace('*', ''), font=fnt) > maxw: lines.append(cur); cur = w
        else: cur = t
    return lines + [cur]


def cap_png(path, text, y=300, size=92, tag=None, dark=False, sub=None):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 150 if dark else 0)); d = ImageDraw.Draw(im)
    if tag:
        f = ImageFont.truetype(F_BOLD, 38); tw = d.textlength(tag, font=f)
        d.rounded_rectangle((W / 2 - tw / 2 - 26, 120, W / 2 + tw / 2 + 26, 182), 31, fill=(0, 0, 0, 170))
        d.text((W / 2, 151), tag, font=f, fill='white', anchor='mm')
    if text:
        fnt = ImageFont.truetype(F_BLACK, size); lh = int(size * 1.18)
        for i, line in enumerate(wrap(text, fnt, W - 140, d)):
            words = line.split(); x = (W - d.textlength(line.replace('*', ''), font=fnt)) / 2
            hl = False
            for w in words:
                s = w.strip('*'); on = hl or w.startswith('*'); hl = on and not w.endswith('*') or (w.startswith('*') and not w.endswith('*') and len(w) > 1)
                d.text((x, y + i * lh), s, font=fnt, fill=YEL if on else 'white', stroke_width=max(6, size // 9), stroke_fill='black')
                x += d.textlength(s + ' ', font=fnt)
                if w.endswith('*') and len(w) > 1: hl = False
    if sub:
        f = ImageFont.truetype(F_BOLD, 54)
        for i, line in enumerate(wrap(sub, f, W - 160, d)):
            d.text((W / 2, y + 260 + i * 70), line, font=f, fill='white', anchor='mm', stroke_width=5, stroke_fill='black')
    im.save(path)


def probe_dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)]).decode())


def main():
    sid = sys.argv[1]; out = ROOT / f'social/videos/{sid}.mp4'
    if '--out' in sys.argv: out = pathlib.Path(sys.argv[sys.argv.index('--out') + 1])
    spec = json.load(open(ROOT / 'tools/clip_shorts.json'))[sid]
    tmp = pathlib.Path(tempfile.mkdtemp()); out.parent.mkdir(parents=True, exist_ok=True)
    inputs, vf, af, overlays, sfx, t0 = [], [], [], [], [], 0.0
    for ci, c in enumerate(spec['clips']):
        p = pathlib.Path(c['vid']); p = p if p.is_absolute() else ROOT / p
        a, b = c.get('from', 0), c.get('to', probe_dur(p)); dur = b - a
        inputs += ['-i', str(p)]
        vf.append(f'[{ci}:v]trim={a}:{b},setpts=PTS-STARTPTS,fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,'
                  f'crop={W}:{H},unsharp=5:5:0.6,setsar=1[v{ci}]')
        af.append(f'[{ci}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono[a{ci}]')
        for k, cp in enumerate(c.get('caps', [])):
            png = tmp / f'c{ci}_{k}.png'
            cap_png(png, cp['text'], cp.get('y', 300), cp.get('size', 92), tag=spec.get('tag') if ci == 0 and k == 0 else None)
            overlays.append((png, t0 + cp['t'], t0 + min(cp.get('to', dur), dur)))
        for st, name in c.get('sfx', []): sfx.append((t0 + st, name))
        t0 += dur
    n = len(spec['clips']); end = spec.get('end'); total = t0 + (end['sec'] if end else 0)
    chain = ';'.join(vf + af) + ';' + ''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[vc];' + ''.join(f'[a{i}]' for i in range(n)) + f'concat=n={n}:v=0:a=1[ac]'
    last = 'vc'
    if end:
        chain += f';[vc]tpad=stop_mode=clone:stop_duration={end["sec"]}[vt]'; last = 'vt'
        png = tmp / 'end.png'; cap_png(png, end['text'], end.get('y', 700), 104, dark=True, sub=end.get('sub'))
        overlays.append((png, t0, total + 1))
    idx = n
    for png, s, e in overlays:
        inputs += ['-i', str(png)]
        chain += f';[{last}][{idx}:v]overlay=0:0:enable=\'between(t,{s:.2f},{e:.2f})\'[o{idx}]'; last = f'o{idx}'; idx += 1
    bgm = tmp / 'bgm.wav'; bgm_styles.make(bgm, total + 0.5, spec.get('bgm', 'pop'), spec.get('seed', 1))
    inputs += ['-i', str(bgm)]
    chain += f';[ac]volume={spec.get("clip_vol", 0.7)},apad=whole_dur={total}[ag];[{idx}:a]volume={spec.get("bgm_vol", 0.22)}[ab]'
    mix = ['[ag]', '[ab]']; idx += 1
    for k, (st, name) in enumerate(sfx):
        f = PV / 'sfx' / (f'syn-{name}.wav' if (PV / 'sfx' / f'syn-{name}.wav').exists() else f'{name}.wav')
        inputs += ['-i', str(f)]; ms = int(st * 1000)
        chain += f';[{idx}:a]aresample=44100,volume=0.8,adelay={ms}|{ms}[s{k}]'; mix.append(f'[s{k}]'); idx += 1
    chain += f';{"".join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{total},alimiter=limit=0.9[aout]'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', chain, '-map', f'[{last}]', '-map', '[aout]',
                    '-t', f'{total:.2f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(out)], check=True)
    print(out, f'{total:.1f}s')


if __name__ == '__main__':
    main()
