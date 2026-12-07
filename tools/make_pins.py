"""Pinterest pin images (1000x1500, 2:3) for every English post: public/pins/<slug>.jpg.
Posts with a photo (travel guides) get the photo on the top half. Used by /pinterest.xml."""
import pathlib, re, sys
from PIL import Image, ImageDraw
from make_social_pack import card, wrap, f, BLACK, BOLD, PAL, LABEL, EMOJI
from social_common import front, ROOT
import json
KTO = json.loads((ROOT / 'src/data/kto-credits.json').read_text())

def photo_pin(fm, photo, dst, credit='', W=1000, H=1500):
    cat = 'top5' if fm.get('series') == 'top5' else fm.get('category', 'learn')
    c1, _ = PAL.get(cat, PAL['learn'])
    im = Image.new('RGB', (W, H), c1)
    ph = Image.open(photo).convert('RGB'); top = 820
    s = max(W / ph.width, top / ph.height); ph = ph.resize((int(ph.width * s) + 1, int(ph.height * s) + 1))
    im.paste(ph.crop(((ph.width - W) // 2, (ph.height - top) // 2, (ph.width - W) // 2 + W, (ph.height - top) // 2 + top)), (0, 0))
    d = ImageDraw.Draw(im); m = 70
    if credit:  # licence requires the photographer's credit wherever the photo is used
        t = f'Photo: {credit}'; ft = f(BOLD, 20); w = d.textlength(t, font=ft)
        d.rounded_rectangle((W - w - 34, top - 44, W - 12, top - 12), radius=8, fill=(0, 0, 0))
        d.text((W - w - 23, top - 28), t, font=ft, fill='white', anchor='lm')
    d.rounded_rectangle((m, m, m + 64, m + 64), radius=14, fill=(224, 52, 79)); d.text((m + 32, m + 32), 'K', font=f(BLACK, 44), fill='white', anchor='mm')
    d.text((m, top + 50), LABEL.get(cat, 'KCHINGU'), font=f(BOLD, 34), fill=(255, 190, 200))
    title = EMOJI.sub('', fm['title']).strip()
    for size in (76, 68, 60, 54, 48):
        lines = wrap(d, title, f(BLACK, size), W - 2 * m)
        if len(lines) <= 4: break
    y = top + 105
    for ln in lines[:4]: d.text((m, y), ln, font=f(BLACK, size), fill='white'); y += int(size * 1.2)
    d.rounded_rectangle((m, H - m - 86, W - m, H - m), radius=43, fill='white')
    d.text((W // 2, H - m - 43), 'Read the guide · kchingu.net', font=f(BLACK, 36), fill=c1, anchor='mm')
    im.save(dst, 'JPEG', quality=88)

out = ROOT / 'public/pins'; out.mkdir(parents=True, exist_ok=True); n = 0
for md in sorted((ROOT / 'src/content/posts').glob('*/en.md')):
    dst = out / f'{md.parent.name}.jpg'
    if dst.exists() and dst.stat().st_mtime > md.stat().st_mtime and '--force' not in sys.argv: continue
    fm = front(md.read_text()); img = fm.get('image', '')
    # Celebrity CC photos (cc-*) stay inside articles only: never on pins (promo use), so those posts get a text card.
    photo = ROOT / 'public' / img.lstrip('/') if img.startswith('/photos/') and not img.startswith('/photos/cc-') else None
    m_ = re.search(r'<p class="muted"[^>]*>(?:Photo|사진): (.*?)</p>', md.read_text())
    credit = re.sub(r'<[^>]+>', '', m_.group(1)).replace(', via Wikimedia Commons', ', Wikimedia Commons') if m_ else ''
    credit = re.sub(r'\s*\([^)]*\)\s*$', '', credit)
    if not credit and photo:  # KTO photos: "*Caption. Photo: Korea Tourism Organization / Name (KOGL Type 1).*" for the cover photo
        k = re.search(r'src="' + re.escape(img) + r'"[^\n]*\n\n\*[^*\n]*?Photo: (Korea Tourism Organization / [^(*]+?) \(KOGL Type 1\)', md.read_text())
        if k: credit = k.group(1).replace('Korea Tourism Organization', 'KTO') + ' (KOGL Type 1)'
    if not credit and photo and photo.stem.startswith('kto-'):  # cover credit not in the body: fall back to kto-credits.json
        by = KTO.get(photo.stem[4:], {}).get('by')
        if by: credit = f'KTO / {by} (KOGL Type 1)'
    if photo and photo.exists(): photo_pin(fm, photo, dst, credit)
    else: card(fm, 1000, 1500, dst)
    n += 1
print(f'pins: {n} made')
