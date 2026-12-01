"""Free downloads for /free/: a printable Hangul chart (PNG + PDF) and, per language,
all word charts as one PDF and one ZIP. Output: public/downloads/ (generated at build time)."""
import pathlib, zipfile
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/downloads'
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
INK, MUTED, ACCENT, LILAC, LINE = (28, 26, 31), (114, 108, 118), (224, 52, 79), (79, 85, 201), (230, 225, 220)
LANGS = ['en', 'es', 'pt', 'fr', 'de', 'hu', 'id']

def f(p, s): return ImageFont.truetype(p, s)

CONS = [('ㄱ', 'g/k'), ('ㄴ', 'n'), ('ㄷ', 'd/t'), ('ㄹ', 'r/l'), ('ㅁ', 'm'), ('ㅂ', 'b/p'), ('ㅅ', 's'),
        ('ㅇ', 'silent / ng'), ('ㅈ', 'j'), ('ㅊ', 'ch'), ('ㅋ', 'k'), ('ㅌ', 't'), ('ㅍ', 'p'), ('ㅎ', 'h')]
DOUBLE = [('ㄲ', 'kk'), ('ㄸ', 'tt'), ('ㅃ', 'pp'), ('ㅆ', 'ss'), ('ㅉ', 'jj')]
VOW = [('ㅏ', 'a'), ('ㅑ', 'ya'), ('ㅓ', 'eo'), ('ㅕ', 'yeo'), ('ㅗ', 'o'), ('ㅛ', 'yo'), ('ㅜ', 'u'), ('ㅠ', 'yu'), ('ㅡ', 'eu'), ('ㅣ', 'i')]
COMP = [('ㅐ', 'ae'), ('ㅒ', 'yae'), ('ㅔ', 'e'), ('ㅖ', 'ye'), ('ㅘ', 'wa'), ('ㅙ', 'wae'), ('ㅚ', 'oe'), ('ㅝ', 'wo'), ('ㅞ', 'we'), ('ㅟ', 'wi'), ('ㅢ', 'ui')]

def hangul_chart():
    W, H = 2480, 3508  # A4 at 300 dpi
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    d.rounded_rectangle((150, 150, 250, 250), radius=22, fill=ACCENT)
    d.text((200, 200), 'K', font=f(BLACK, 70), fill='white', anchor='mm')
    d.text((275, 200), 'chingu', font=f(BLACK, 70), fill=INK, anchor='lm')
    d.text((W - 150, 200), 'kchingu.net', font=f(BOLD, 52), fill=MUTED, anchor='rm')
    d.text((150, 330), 'The Korean Alphabet (한글)', font=f(BLACK, 130), fill=INK)
    d.text((150, 500), 'Hangul chart with pronunciation · Free to print and share', font=f(SEMI, 56), fill=ACCENT)

    def grid(title, items, y, cols):
        d.text((150, y), title, font=f(BLACK, 72), fill=INK); y += 110
        cw = (W - 300 - (cols - 1) * 24) // cols; ch = 250
        for i, (k, r) in enumerate(items):
            x = 150 + (i % cols) * (cw + 24); yy = y + (i // cols) * (ch + 24)
            d.rounded_rectangle((x, yy, x + cw, yy + ch), radius=28, outline=LINE, width=4, fill=(250, 248, 246))
            d.text((x + cw // 2, yy + 105), k, font=f(BLACK, 130), fill=INK, anchor='mm')
            d.text((x + cw // 2, yy + 205), r, font=f(BOLD, 44 if len(r) < 8 else 34), fill=LILAC, anchor='mm')
        return y + ((len(items) + cols - 1) // cols) * (ch + 24) + 50

    y = grid('Consonants (자음)', CONS, 640, 7)
    y = grid('Double consonants (쌍자음)', DOUBLE, y, 7)
    y = grid('Vowels (모음)', VOW, y, 7)
    y = grid('Combined vowels', COMP, y, 7)
    d.text((150, y + 10), 'How a syllable works:  ㅎ + ㅏ + ㄴ = 한    ㄱ + ㅡ + ㄹ = 글    →  한글 (Hangul)', font=f(BOLD, 56), fill=INK)
    d.text((150, H - 170), 'Learn Korean the way Koreans really speak, made by a Korean · kchingu.net', font=f(SEMI, 46), fill=MUTED)
    im.save(OUT / 'hangul-chart.png', optimize=True)
    im.save(OUT / 'hangul-chart.pdf', 'PDF', resolution=300)

def chart_packs():
    base = ROOT / 'public/infographics'
    for lang in LANGS:
        folder = base if lang == 'en' else base / lang
        files = sorted(p for p in folder.glob('*.png'))
        if not files: continue
        pages = [Image.open(p).convert('RGB') for p in files]
        pages[0].save(OUT / f'korean-word-charts-{lang}.pdf', 'PDF', save_all=True, append_images=pages[1:], resolution=150)
        with zipfile.ZipFile(OUT / f'korean-word-charts-{lang}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
            for p in files: z.write(p, p.name)
            z.write(OUT / 'hangul-chart.png', 'hangul-chart.png')
        print(f'downloads: {lang} ({len(files)} charts)')

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    hangul_chart(); chart_packs()
