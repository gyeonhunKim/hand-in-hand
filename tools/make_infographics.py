"""
Korean vocabulary infographics (1080x1350) for Facebook groups / Instagram, like a 3x3 word chart.

  python3 tools/make_infographics.py           -> public/infographics/<id>.png (+ social/infographics copies)

Every cell: emoji, pronunciation, Hangul, English. Data below is checked by a native speaker.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
BLACK, BOLD, SEMI = (str(FD / f'Pretendard-{w}.ttf') for w in ('Black', 'Bold', 'SemiBold'))
EMOJI = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
W, H = 1080, 1350
PINK, LILAC, INK, MUTED = (255, 79, 134), (139, 123, 255), (43, 34, 51), (120, 108, 130)

SETS = {
  'korean-feelings': ('Korean Feelings', 'How are you feeling today?', ((255, 224, 236), (236, 228, 255)), [
    ('😄', '기뻐요', 'gippeoyo', 'happy'), ('😢', '슬퍼요', 'seulpeoyo', 'sad'), ('😠', '화나요', 'hwanayo', 'angry'),
    ('😩', '피곤해요', 'pigonhaeyo', 'tired'), ('🤤', '배고파요', 'baegopayo', 'hungry'), ('😪', '졸려요', 'jollyeoyo', 'sleepy'),
    ('🥰', '설레요', 'seolleyo', 'butterflies / excited'), ('😲', '놀랐어요', 'nollasseoyo', 'surprised'), ('🥱', '심심해요', 'simsimhaeyo', 'bored')]),
  'kdrama-reactions': ('K-Drama Reactions', 'You hear these in every episode', ((255, 236, 214), (255, 224, 236)), [
    ('😱', '헐', 'heol', 'OMG / no way'), ('🤩', '대박', 'daebak', 'awesome!'), ('😩', '아이고', 'aigo', 'oh dear / oof'),
    ('🤨', '진짜?', 'jinjja?', 'really?'), ('😰', '어떡해', 'eotteokae', 'oh no, what do I do?!'), ('🤯', '미쳤다', 'michyeotda', 'insane! (good or bad)'),
    ('😤', '짜증나', 'jjajeungna', 'so annoying'), ('🙂', '괜찮아', 'gwaenchana', "it's okay"), ('✋', '잠깐만', 'jamkkanman', 'wait a moment!')]),
  'survival-korean': ('Survival Korean', '9 phrases for your first trip to Korea', ((224, 244, 236), (232, 236, 255)), [
    ('👋', '안녕하세요', 'annyeonghaseyo', 'hello'), ('🙏', '감사합니다', 'gamsahamnida', 'thank you'), ('🙇', '죄송합니다', 'joesonghamnida', "I'm sorry"),
    ('✅', '네 / 아니요', 'ne / aniyo', 'yes / no'), ('💰', '얼마예요?', 'eolmayeyo?', 'how much is it?'), ('👉', '이거 주세요', 'igeo juseyo', 'this one, please'),
    ('😋', '맛있어요', 'masisseoyo', "it's delicious"), ('🚻', '화장실 어디예요?', 'hwajangsil eodiyeyo?', 'where is the toilet?'), ('💖', '사랑해요', 'saranghaeyo', 'I love you')]),
  'korean-food': ('Korean Food Words', 'What to order in Korea', ((255, 230, 220), (255, 245, 214)), [
    ('🥬', '김치', 'gimchi', 'kimchi'), ('🍚', '비빔밥', 'bibimbap', 'mixed rice bowl'), ('🌶️', '떡볶이', 'tteokbokki', 'spicy rice cakes'),
    ('🍜', '라면', 'ramyeon', 'instant noodles'), ('🍗', '치킨', 'chikin', 'fried chicken'), ('🥓', '삼겹살', 'samgyeopsal', 'grilled pork belly'),
    ('🍙', '김밥', 'gimbap', 'seaweed rice rolls'), ('🥩', '불고기', 'bulgogi', 'marinated beef'), ('🥞', '호떡', 'hotteok', 'sweet filled pancake')]),
  'kpop-fan-words': ('K-pop Fan Words', 'Talk like a Korean fan', ((236, 228, 255), (255, 224, 236)), [
    ('💖', '최애', 'choeae', 'bias (favourite member)'), ('🥰', '입덕', 'ipdeok', 'becoming a fan'), ('📸', '덕질', 'deokjil', 'fan life'),
    ('🎥', '직캠', 'jikkaem', 'fancam'), ('🎤', '떼창', 'ttechang', 'crowd sing-along'), ('💡', '응원봉', 'eungwonbong', 'lightstick'),
    ('🃏', '포카', 'poka', 'photocard'), ('💿', '컴백', 'keombaek', 'comeback (new release)'), ('👶', '막내', 'mangnae', 'youngest member')]),
}

def font(p, s): return ImageFont.truetype(p, s)

def gradient(c1, c2):
    g = Image.new('RGB', (W, H)); px = g.load()
    for y in range(H):
        for x in range(0, W, 4):
            t = (x / W * .4 + y / H * .6)
            col = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
            for dx in range(4): px[x + dx, y] = col
    return g.convert('RGBA')

def emoji(ch, size):
    f = ImageFont.truetype(EMOJI, 109)               # Noto Color Emoji is a bitmap font: render at 109, then scale
    im = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((80, 80), ch, font=f, embedded_color=True, anchor='mm')
    im = im.crop(im.getbbox()); im.thumbnail((size, size), Image.LANCZOS)
    return im

def fit(draw, text, path, size, width):
    while size > 20 and draw.textlength(text, font=font(path, size)) > width: size -= 2
    return font(path, size)

def make(key):
    title, sub, bg, items = SETS[key]
    im = gradient(*bg); d = ImageDraw.Draw(im)
    # header
    d.rounded_rectangle((60, 56, 118, 114), radius=16, fill=PINK)
    d.text((89, 85), 'K', font=font(BLACK, 40), fill='white', anchor='mm')
    d.text((130, 85), 'chingu', font=font(BLACK, 40), fill=INK, anchor='lm')
    d.text((W - 60, 85), 'by a native Korean 🇰🇷'.replace(' 🇰🇷', ''), font=font(BOLD, 30), fill=MUTED, anchor='rm')
    tf = fit(d, title, BLACK, 92, W - 120)
    d.text((W // 2, 200), title, font=tf, fill=INK, anchor='mm')
    d.text((W // 2, 272), sub, font=font(SEMI, 38), fill=PINK, anchor='mm')
    # 3x3 grid
    gx, gy, gap = 60, 330, 20
    cw = (W - 2 * gx - 2 * gap) // 3; chh = 285
    for i, (emo, ko, rom, en) in enumerate(items):
        x = gx + (i % 3) * (cw + gap); y = gy + (i // 3) * (chh + gap)
        d.rounded_rectangle((x, y, x + cw, y + chh), radius=32, fill=(255, 255, 255, 240))
        e = emoji(emo, 84); im.alpha_composite(e, (x + (cw - e.width) // 2, y + 22))
        d.text((x + cw // 2, y + 136), rom, font=fit(d, rom, SEMI, 28, cw - 24), fill=LILAC, anchor='mm')
        d.text((x + cw // 2, y + 188), ko, font=fit(d, ko, BLACK, 58, cw - 24), fill=INK, anchor='mm')
        d.text((x + cw // 2, y + 245), en, font=fit(d, en, BOLD, 28, cw - 24), fill=MUTED, anchor='mm')
    # footer
    d.rounded_rectangle((W // 2 - 250, H - 112, W // 2 + 250, H - 52), radius=30, fill=PINK)
    d.text((W // 2, H - 82), 'Learn more at kchingu.net', font=font(BLACK, 32), fill='white', anchor='mm')
    out = ROOT / 'public/infographics'; out.mkdir(parents=True, exist_ok=True)
    im.convert('RGB').save(out / f'{key}.png', optimize=True)
    return out / f'{key}.png'

if __name__ == '__main__':
    import sys
    for k in (sys.argv[1:] or SETS):
        print(make(k))
