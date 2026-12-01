"""Weekly social media pack: for the 7 newest posts, an Instagram feed image (1080x1350),
a Stories/TikTok/Reels image (1080x1920) and a ready caption. Output: public/social/ (+ one ZIP).
Upload the images in Meta Business Suite / TikTok and schedule them: about 10 minutes a week."""
import pathlib, re, zipfile
from PIL import Image, ImageDraw, ImageFont
from social_common import posts, caption, ROOT

FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
PAL = {'dramas': ((24, 31, 56), (58, 44, 92)), 'beauty': ((92, 33, 50), (150, 62, 80)), 'idols': ((40, 24, 74), (92, 45, 120)),
       'music': ((14, 54, 62), (32, 96, 104)), 'learn': ((28, 40, 70), (46, 84, 120)), 'travel': ((22, 68, 54), (40, 110, 92)), 'top5': ((60, 22, 30), (150, 40, 60))}
LABEL = {'dramas': 'K-DRAMAS', 'beauty': 'K-BEAUTY', 'idols': 'K-POP', 'music': 'K-POP', 'learn': 'LEARN KOREAN', 'travel': 'KOREA TRAVEL', 'top5': 'TOP 5'}
EMOJI = re.compile('[\U0001F000-\U0001FAFF☀-➿️]')
f = lambda p, s: ImageFont.truetype(p, s)

def wrap(d, text, font, width):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + ([cur] if cur else [])

def card(fm, W, H, out):
    cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
    c1, c2 = PAL.get(cat, PAL['learn'])
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        col = tuple(int(c1[i] + (c2[i] - c1[i]) * y / H) for i in range(3))
        for x in range(W): px[x, y] = col
    d = ImageDraw.Draw(im); m = 80
    d.rounded_rectangle((m, m, m + 64, m + 64), radius=14, fill=(224, 52, 79)); d.text((m + 32, m + 32), 'K', font=f(BLACK, 44), fill='white', anchor='mm')
    d.text((m + 84, m + 32), 'chingu', font=f(BLACK, 44), fill='white', anchor='lm')
    d.text((m, m + 140), LABEL.get(cat, 'KCHINGU'), font=f(BOLD, 34), fill=(255, 190, 200))
    title = EMOJI.sub('', fm['title']).strip()
    for size in (92, 84, 76, 68, 60, 54):
        lines = wrap(d, title, f(BLACK, size), W - 2 * m)
        if len(lines) <= (6 if H > 1500 else 5): break
    y = m + 220
    for ln in lines: d.text((m, y), ln, font=f(BLACK, size), fill='white'); y += int(size * 1.2)
    full = wrap(d, fm['description'], f(SEMI, 36), W - 2 * m); n = 5 if H > 1500 else 3
    desc = full[:n]
    if len(full) > n: desc[-1] = desc[-1].rstrip(',:;') + '…'
    y += 30
    for ln in desc: d.text((m, y), ln, font=f(SEMI, 36), fill=(230, 225, 240)); y += 50
    d.rounded_rectangle((m, H - m - 90, W - m, H - m), radius=45, fill='white')
    d.text((W // 2, H - m - 45), 'Read more · kchingu.net', font=f(BLACK, 38), fill=c1, anchor='mm')
    im.save(out, 'JPEG', quality=88)

def main():
    out = ROOT / 'public/social'; out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*'): old.unlink()
    week = posts()[:7]; caps = []
    for i, (slug, fm, d) in enumerate(week, 1):
        card(fm, 1080, 1350, out / f'{i:02d}-{slug}-feed.jpg')
        card(fm, 1080, 1920, out / f'{i:02d}-{slug}-story.jpg')
        caps.append(f'=== {i:02d} · {slug} ===\n{caption(slug, fm, "instagram")}\n')
    (out / 'captions.txt').write_text('\n'.join(caps))
    with zipfile.ZipFile(out / 'kchingu-social-pack.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.glob('*')):
            if p.suffix != '.zip': z.write(p, p.name)
    print(f'social pack: {len(week)} posts')

if __name__ == '__main__':
    main()
