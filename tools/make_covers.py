"""Editorial cover image for every post and language: public/covers/<slug>-<lang>.jpg (1200x675).
Used on post cards and as the social-share image. Run before `npm run build`."""
import pathlib, re, shutil, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
W, H = 1200, 675
# deep, calm colours per section (top-left -> bottom-right)
PAL = {
    'dramas': ((24, 31, 56), (58, 44, 92)), 'beauty': ((92, 33, 50), (150, 62, 80)), 'idols': ((40, 24, 74), (92, 45, 120)),
    'music': ((14, 54, 62), (32, 96, 104)), 'learn': ((28, 40, 70), (46, 84, 120)), 'travel': ((22, 68, 54), (40, 110, 92)),
    'top5': ((60, 22, 30), (150, 40, 60)),
}
LABEL = {'en': {'dramas': 'K-DRAMAS', 'beauty': 'K-BEAUTY', 'idols': 'IDOLS', 'music': 'MUSIC', 'learn': 'LEARN KOREAN', 'travel': 'KOREA TRAVEL', 'top5': 'TOP 5'},
         'ko': {'dramas': 'K-드라마', 'beauty': 'K-뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '한국 여행', 'top5': 'TOP 5'}}
EMOJI_RE = re.compile('[\U0001F000-\U0001FAFF☀-➿️]')

def font(p, s): return ImageFont.truetype(p, s)

def front(md):
    m = re.match(r'---\n(.*?)\n---', md, re.S); out = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(':'); v = v.strip()
        if v.startswith('"') and v.endswith('"'): v = v[1:-1].replace('\\"', '"')
        out[k.strip()] = v
    return out

def wrap(d, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def cover(fm, lang, out, thumb=False):
    cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
    lang = lang if lang in LABEL else 'en'  # extra languages use the English section labels
    c1, c2 = PAL.get(cat, PAL['learn'])
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        for x in range(0, W, 4):
            t = (x / W * 0.6 + y / H * 0.4)
            col = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
            for dx in range(4): px[x + dx, y] = col
    d = ImageDraw.Draw(im)
    # big faint Korean characters from the title as texture on the right
    ko = {'dramas': '드라마', 'beauty': '뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '여행', 'top5': '5'}.get(cat, '한')
    d.text((W + 30, H // 2 - 20), ko, font=font(BLACK, 360), fill=tuple(min(255, v + 12) for v in c2), anchor='rm')
    # header
    d.rectangle((70, 70, 76, 108), fill=(255, 92, 120))
    d.text((92, 89), f"KCHINGU  ·  {LABEL[lang][cat]}", font=font(BOLD, 26), fill=(255, 255, 255), anchor='lm')
    if thumb:  # card image: the Korean words of the title, big (the card shows the title text itself)
        kws = [w for w in re.findall(r'[\uAC00-\uD7A3]+', fm['title']) if len(w) > 1][:3] if lang == 'en' else []
        big = ' · '.join(kws) if kws else {'dramas': 'K-드라마', 'beauty': 'K-뷰티', 'idols': '아이돌', 'music': '음악', 'learn': '한국어', 'travel': '한국 여행', 'top5': 'TOP 5'}.get(cat, '한국')
        for size in (120, 104, 92, 80, 68, 58):
            f = font(BLACK, size)
            if d.textlength(big, font=f) <= W - 140: break
        d.text((70, H - 120), big, font=f, fill=(255, 255, 255), anchor='ls')
        d.text((70, H - 62), 'kchingu.net', font=font(SEMI, 24), fill=(255, 200, 210))
        im.save(out, 'JPEG', quality=84, optimize=True); return
    # title
    title = EMOJI_RE.sub('', fm['title']).strip()
    for size in (74, 66, 58, 52, 46, 40):
        f = font(BLACK, size); lines = wrap(d, title, f, W - 160)
        if len(lines) <= 4: break
    lines = lines[:4]
    lh = int(size * 1.22); y = H - 90 - lh * len(lines)
    for ln in lines:
        d.text((70, y), ln, font=f, fill=(255, 255, 255)); y += lh
    d.text((70, H - 62), 'kchingu.net', font=font(SEMI, 24), fill=(255, 200, 210))
    im.save(out, 'JPEG', quality=86, optimize=True)

def main():
    outdir = ROOT / 'public/covers'; outdir.mkdir(parents=True, exist_ok=True)
    n = 0
    for md in sorted((ROOT / 'src/content/posts').glob('*/*.md')):
        slug, lang = md.parent.name, md.stem
        if lang == 'th':  # the cover font has no Thai glyphs: reuse the English covers
            for suffix in ('', '-card'):
                src = outdir / f'{slug}-en{suffix}.jpg'
                if src.exists(): shutil.copyfile(src, outdir / f'{slug}-th{suffix}.jpg')
            continue
        for name, thumb in ((f'{slug}-{lang}.jpg', False), (f'{slug}-{lang}-card.jpg', True)):
            out = outdir / name
            if out.exists() and out.stat().st_mtime > md.stat().st_mtime and '--force' not in sys.argv: continue
            cover(front(md.read_text()), lang, out, thumb); n += 1
    print(f'covers: {n} made')

if __name__ == '__main__':
    main()
