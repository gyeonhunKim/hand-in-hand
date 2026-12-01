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
  'korean-numbers-sino': ('Korean Numbers (1)', 'Sino-Korean: prices, dates, phone numbers', ((232, 236, 255), (255, 228, 236)), [
    ('1', '일', 'il', 'one'), ('2', '이', 'i', 'two'), ('3', '삼', 'sam', 'three'),
    ('4', '사', 'sa', 'four'), ('5', '오', 'o', 'five'), ('6', '육', 'yuk', 'six'),
    ('7', '칠', 'chil', 'seven'), ('8', '팔', 'pal', 'eight'), ('9', '구', 'gu', 'nine')]),
  'korean-numbers-native': ('Korean Numbers (2)', 'Native Korean: counting things & age', ((255, 236, 214), (232, 236, 255)), [
    ('1', '하나', 'hana', 'one'), ('2', '둘', 'dul', 'two'), ('3', '셋', 'set', 'three'),
    ('4', '넷', 'net', 'four'), ('5', '다섯', 'daseot', 'five'), ('6', '여섯', 'yeoseot', 'six'),
    ('7', '일곱', 'ilgop', 'seven'), ('8', '여덟', 'yeodeol', 'eight'), ('9', '아홉', 'ahop', 'nine')]),
  'korean-days-of-the-week': ('Days of the Week', 'Each day is named after an element!', ((224, 244, 236), (255, 241, 214)), [
    ('🌙', '월요일', 'woryoil', 'Monday (moon)'), ('🔥', '화요일', 'hwayoil', 'Tuesday (fire)'), ('💧', '수요일', 'suyoil', 'Wednesday (water)'),
    ('🌳', '목요일', 'mogyoil', 'Thursday (wood)'), ('💰', '금요일', 'geumyoil', 'Friday (metal/gold)'), ('🌏', '토요일', 'toyoil', 'Saturday (earth)'),
    ('☀️', '일요일', 'iryoil', 'Sunday (sun)'), ('📅', '오늘', 'oneul', 'today'), ('⏭️', '내일', 'naeil', 'tomorrow')]),
  'korean-family-words': ('Korean Family Words', 'Who is who in a Korean family', ((255, 228, 236), (255, 241, 214)), [
    ('👩', '엄마', 'eomma', 'mom'), ('👨', '아빠', 'appa', 'dad'), ('👵', '할머니', 'halmeoni', 'grandma'),
    ('👴', '할아버지', 'harabeoji', 'grandpa'), ('👧', '언니', 'eonni', 'older sister (said by a girl)'), ('👦', '오빠', 'oppa', 'older brother (said by a girl)'),
    ('👩', '누나', 'nuna', 'older sister (said by a boy)'), ('🧑', '형', 'hyeong', 'older brother (said by a boy)'), ('🧒', '동생', 'dongsaeng', 'younger sibling')]),
  'korean-colors': ('Korean Colours', 'What is your favourite colour?', ((255, 241, 214), (224, 244, 236)), [
    ('🔴', '빨간색', 'ppalgansaek', 'red'), ('🟠', '주황색', 'juhwangsaek', 'orange'), ('🟡', '노란색', 'noransaek', 'yellow'),
    ('🟢', '초록색', 'choroksaek', 'green'), ('🔵', '파란색', 'paransaek', 'blue'), ('🟣', '보라색', 'borasaek', 'purple'),
    ('🌸', '분홍색', 'bunhongsaek', 'pink'), ('⚫', '검은색', 'geomeunsaek', 'black'), ('⚪', '하얀색', 'hayansaek', 'white')]),
  'korean-weather': ('Korean Weather Words', "How's the weather where you are?", ((224, 238, 255), (236, 228, 255)), [
    ('☀️', '맑아요', 'malgayo', "it's sunny / clear"), ('☁️', '흐려요', 'heuryeoyo', "it's cloudy"), ('🌧️', '비가 와요', 'biga wayo', "it's raining"),
    ('❄️', '눈이 와요', 'nuni wayo', "it's snowing"), ('🥵', '더워요', 'deowoyo', "it's hot"), ('🥶', '추워요', 'chuwoyo', "it's cold"),
    ('💨', '바람이 불어요', 'barami bureoyo', "it's windy"), ('🌤️', '따뜻해요', 'ttatteutaeyo', "it's warm"), ('🍃', '시원해요', 'siwonhaeyo', "it's cool / refreshing")]),
  'korean-slang-2026': ('Korean Slang 2026', 'What young Koreans actually say', ((236, 228, 255), (255, 224, 236)), [
    ('😬', '밤티', 'bamti', 'ugly / tacky / meh'), ('🍀', '럭키비키', 'reokkibiki', 'lucky me!'), ('😤', '킹받네', 'kingbanne', 'sooo annoying'),
    ('🙏', '아자스', 'ajaseu', 'thanks! (friends only)'), ('🎮', 'ㅈㅈ', 'jiji', 'GG, I give up'), ('💞', '썸', 'sseom', 'the stage before dating'),
    ('📱', '읽씹', 'ikssip', 'left on read'), ('💘', '심쿵', 'simkung', 'heart-thump'), ('💪', '갓생', 'gatsaeng', 'a super productive life')]),
  'korean-body-parts': ('Body Parts in Korean', 'Point and say it in Korean!', ((255, 232, 222), (255, 244, 214)), [
    ('💆', '머리', 'meori', 'head / hair'), ('🙂', '얼굴', 'eolgul', 'face'), ('👀', '눈', 'nun', 'eyes'),
    ('👃', '코', 'ko', 'nose'), ('👄', '입', 'ip', 'mouth'), ('👂', '귀', 'gwi', 'ear'),
    ('✋', '손', 'son', 'hand'), ('🦵', '다리', 'dari', 'leg'), ('🦶', '발', 'bal', 'foot')]),
  'korean-animals': ('Animals in Korean', 'Which one is your favourite?', ((222, 245, 232), (232, 238, 255)), [
    ('🐶', '개 / 강아지', 'gae / gangaji', 'dog / puppy'), ('🐱', '고양이', 'goyangi', 'cat'), ('🐯', '호랑이', 'horangi', 'tiger'),
    ('🐰', '토끼', 'tokki', 'rabbit'), ('🐻', '곰', 'gom', 'bear'), ('🐷', '돼지', 'dwaeji', 'pig'),
    ('🐦', '새', 'sae', 'bird'), ('🐟', '물고기', 'mulgogi', 'fish'), ('🐴', '말', 'mal', 'horse')]),
  'korean-drinks': ('Drinks in Korean', 'Order your drink in Korean', ((255, 236, 222), (240, 230, 255)), [
    ('☕', '커피', 'keopi', 'coffee'), ('🍵', '차', 'cha', 'tea'), ('💧', '물', 'mul', 'water'),
    ('🥛', '우유', 'uyu', 'milk'), ('🧃', '주스', 'juseu', 'juice'), ('🧋', '버블티', 'beobeulti', 'bubble tea'),
    ('🥤', '콜라', 'kolla', 'cola'), ('🍺', '맥주', 'maekju', 'beer'), ('🍶', '소주', 'soju', 'soju')]),
  'korean-fruits': ('Fruits in Korean', 'Sweet words for sweet chingus', ((255, 228, 232), (255, 246, 214)), [
    ('🍎', '사과', 'sagwa', 'apple'), ('🍌', '바나나', 'banana', 'banana'), ('🍓', '딸기', 'ttalgi', 'strawberry'),
    ('🍇', '포도', 'podo', 'grapes'), ('🍉', '수박', 'subak', 'watermelon'), ('🍊', '귤', 'gyul', 'mandarin'),
    ('🍑', '복숭아', 'boksunga', 'peach'), ('🍐', '배', 'bae', 'pear'), ('🍋', '레몬', 'remon', 'lemon')]),
  'korean-places': ('Places in Korean', 'Where are you going?', ((226, 240, 255), (236, 255, 240)), [
    ('🏪', '편의점', 'pyeonuijeom', 'convenience store'), ('🏥', '병원', 'byeongwon', 'hospital'), ('🏫', '학교', 'hakgyo', 'school'),
    ('🏦', '은행', 'eunhaeng', 'bank'), ('🚇', '지하철역', 'jihacheollyeok', 'subway station'), ('☕', '카페', 'kape', 'café'),
    ('🍜', '식당', 'sikdang', 'restaurant'), ('🛫', '공항', 'gonghang', 'airport'), ('🏨', '호텔', 'hotel', 'hotel')]),
  'korean-love-words': ('Love Words in Korean', 'For your crush, your partner, your bias 💕', ((255, 226, 238), (246, 232, 255)), [
    ('💕', '사랑해', 'saranghae', 'I love you'), ('😊', '좋아해', 'joahae', 'I like you'), ('🥺', '보고 싶어', 'bogo sipeo', 'I miss you'),
    ('🍯', '자기야', 'jagiya', 'honey / babe'), ('👦', '남자친구', 'namja chingu', 'boyfriend'), ('👧', '여자친구', 'yeoja chingu', 'girlfriend'),
    ('🌹', '데이트', 'deiteu', 'date'), ('💌', '고백', 'gobaek', 'confession'), ('💍', '결혼', 'gyeolhon', 'marriage')]),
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

def make(key, lang='en'):
    title, sub, bg, items = SETS[key]
    by, more = 'by a native Korean', 'Learn more at kchingu.net'
    if lang != 'en':
        from infographics_i18n import I18N
        tr = I18N[lang]; title, sub, means = tr['sets'][key]; by, more = tr['by'], tr['more']
        items = [(e, ko, rom, means[i]) for i, (e, ko, rom, _) in enumerate(items)]
    im = gradient(*bg); d = ImageDraw.Draw(im)
    # header
    d.rounded_rectangle((60, 56, 118, 114), radius=16, fill=PINK)
    d.text((89, 85), 'K', font=font(BLACK, 40), fill='white', anchor='mm')
    d.text((130, 85), 'chingu', font=font(BLACK, 40), fill=INK, anchor='lm')
    d.text((W - 60, 85), by, font=fit(d, by, BOLD, 30, 520), fill=MUTED, anchor='rm')
    tf = fit(d, title, BLACK, 92, W - 120)
    d.text((W // 2, 200), title, font=tf, fill=INK, anchor='mm')
    sub = ''.join(c for c in sub if ord(c) < 0x2600).strip()  # the text font has no emoji
    d.text((W // 2, 272), sub, font=fit(d, sub, SEMI, 38, W - 120), fill=PINK, anchor='mm')
    # 3x3 grid
    gx, gy, gap = 60, 330, 20
    cw = (W - 2 * gx - 2 * gap) // 3; chh = 285
    for i, (emo, ko, rom, en) in enumerate(items):
        x = gx + (i % 3) * (cw + gap); y = gy + (i // 3) * (chh + gap)
        d.rounded_rectangle((x, y, x + cw, y + chh), radius=32, fill=(255, 255, 255, 240))
        if emo.isdigit():
            d.text((x + cw // 2, y + 66), emo, font=font(BLACK, 84), fill=PINK, anchor='mm')
        else:
            e = emoji(emo, 84); im.alpha_composite(e, (x + (cw - e.width) // 2, y + 22))
        d.text((x + cw // 2, y + 136), rom, font=fit(d, rom, SEMI, 28, cw - 24), fill=LILAC, anchor='mm')
        d.text((x + cw // 2, y + 188), ko, font=fit(d, ko, BLACK, 58, cw - 24), fill=INK, anchor='mm')
        f = fit(d, en, BOLD, 28, cw - 24)
        if f.size >= 24 or ' ' not in en:
            d.text((x + cw // 2, y + 245), en, font=f, fill=MUTED, anchor='mm')
        else:  # long meaning: wrap onto two lines at the space closest to the middle
            sp = min((i for i, c in enumerate(en) if c == ' '), key=lambda i: abs(i - len(en) / 2))
            l1, l2 = en[:sp], en[sp + 1:]
            f = font(BOLD, min(fit(d, l1, BOLD, 26, cw - 24).size, fit(d, l2, BOLD, 26, cw - 24).size))
            d.text((x + cw // 2, y + 232), l1, font=f, fill=MUTED, anchor='mm')
            d.text((x + cw // 2, y + 262), l2, font=f, fill=MUTED, anchor='mm')
    # footer
    bw = max(500, int(d.textlength(more, font=font(BLACK, 32))) + 80)
    d.rounded_rectangle((W // 2 - bw // 2, H - 112, W // 2 + bw // 2, H - 52), radius=30, fill=PINK)
    d.text((W // 2, H - 82), more, font=font(BLACK, 32), fill='white', anchor='mm')
    out = ROOT / 'public/infographics' / ('' if lang == 'en' else lang); out.mkdir(parents=True, exist_ok=True)
    im.convert('RGB').save(out / f'{key}.png', optimize=True)
    return out / f'{key}.png'

if __name__ == '__main__':
    import sys
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    args = sys.argv[1:]
    langs = ['en', 'es', 'id', 'pt', 'hu', 'de', 'fr'] if '--all-langs' in args else ['en']
    keys = [a for a in args if not a.startswith('--')] or list(SETS)
    for lang in langs:
        for k in keys:
            print(make(k, lang))
