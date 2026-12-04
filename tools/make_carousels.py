"""Instagram carousels (1080x1350, 4:5): cover slide, tip slides on KTO photos (credited) or colour cards, and an end slide.
Writes social/carousels/<name>-<lang>/01.jpg … Run: python3 tools/make_carousels.py"""
import json, pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
F = lambda w, s: ImageFont.truetype(str(FD / f'Pretendard-{w}.ttf'), s)
W, H = 1080, 1350
META = json.loads((ROOT / 'src/data/kto-credits.json').read_text())
OUT = ROOT / 'social/carousels'

def wrap(d, text, font, maxw):
    out = []
    for para in text.split('\n'):
        cur = ''
        for w in para.split(' '):
            t = (cur + ' ' + w).strip()
            if d.textlength(t, font=font) <= maxw: cur = t
            else: out.append(cur); cur = w
        out.append(cur)
    return out

def cover_crop(im):
    iw, ih = im.size; r = W / H
    cw, ch = (ih * r, ih) if iw / ih > r else (iw, iw / r)
    x, y = (iw - cw) / 2, (ih - ch) / 2
    return im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.LANCZOS)

def badge(d, n=None, total=None):
    d.rounded_rectangle((56, 56, 128, 128), 18, fill=(224, 52, 79)); d.text((92, 92), 'K', font=F('Black', 50), fill='white', anchor='mm')
    d.text((144, 92), 'chingu', font=F('Black', 44), fill='white', anchor='lm')
    if n: d.text((W - 60, 92), f'{n}/{total}', font=F('Bold', 34), fill=(255, 255, 255), anchor='rm')

def slide(path, title, body, lang, photo=None, bg=(224, 52, 79), n=None, total=None, kicker=None):
    if photo:
        im = cover_crop(Image.open(ROOT / f'public/photos/kto-{photo}.webp').convert('RGB')).convert('RGBA')
        sh = Image.new('RGBA', (W, H)); sd = ImageDraw.Draw(sh)
        for i in range(H): sd.line([(0, i), (W, i)], fill=(0, 0, 0, int(40 + 175 * max(0, (i / H - .3) / .7))))
        for i in range(260): sd.line([(0, i), (W, i)], fill=(0, 0, 0, int(120 * (1 - i / 260))))
        im = Image.alpha_composite(im, sh)
    else:
        top = Image.new('RGB', (W, H), bg); g = Image.new('RGB', (W, H), (12, 12, 18))
        im = Image.composite(g, top, Image.linear_gradient('L').resize((W, H))).convert('RGBA')
    d = ImageDraw.Draw(im); badge(d, n, total)
    y = H - 140
    bl = wrap(d, body, F('SemiBold', 40), W - 140) if body else []
    tf = F('Black', 84 if n is None else 66); tl = wrap(d, title, tf, W - 140)
    block = len(tl) * int(tf.size * 1.2) + (24 + len(bl) * 54 if bl else 0)
    y = H - 150 - block
    if kicker: d.text((70, y - 60), kicker, font=F('Bold', 36), fill=(255, 216, 77), anchor='ls')
    for ln in tl: d.text((70, y), ln, font=tf, fill='white', anchor='lt'); y += int(tf.size * 1.2)
    y += 24
    for ln in bl: d.text((70, y), ln, font=F('SemiBold', 40), fill=(235, 235, 235), anchor='lt'); y += 54
    if photo:
        by = META.get(photo, {}).get('by', '')
        c = f'사진: 한국관광공사 / {by} (공공누리 제1유형)' if lang == 'ko' else f'Photo: Korea Tourism Organization / {by} (KOGL Type 1)'
        d.text((W // 2, H - 50), c, font=F('SemiBold', 24), fill=(220, 220, 220), anchor='mm')
    im.convert('RGB').save(path, 'JPEG', quality=90)

C = {
 'korea-things-nobody-tells-you': {
  'cover': {'photo': 'gyeongbokgung', 'kicker': {'en': 'SAVE FOR YOUR TRIP', 'ko': '여행 전에 저장'}, 'en': '5 things nobody tells you before your Korea trip', 'ko': '한국 여행 전에 아무도 안 알려 주는 5가지'},
  'tips': [
   {'bg': (30, 120, 200), 'en': ('Google Maps won’t guide you', 'Use Naver Map or KakaoMap for walking and transit directions.'), 'ko': ('구글 지도로는 길 안내가 안 돼요', '걷기·대중교통 길 찾기는 네이버 지도나 카카오맵.')},
   {'bg': (120, 60, 200), 'en': ('You can’t book a noraebang', 'Or a PC bang. Just walk in, sit down and pay.'), 'ko': ('노래방은 예약이 없어요', 'PC방도요. 그냥 들어가서 앉고 결제하면 끝.')},
   {'photo': 'samgyeopsal', 'en': ('BBQ is often “2 portions minimum”', 'Alone? Ask 1인분 돼요? (il-inbun dwaeyo?) or just order two.'), 'ko': ('고기는 보통 2인분부터', '혼자라면 "1인분 돼요?" 물어보거나 그냥 2인분.')},
   {'bg': (20, 150, 120), 'en': ('Tap your card when you get OFF the bus', 'Or you lose the transfer discount on your next ride.'), 'ko': ('버스 내릴 때도 카드 찍기', '안 찍으면 다음 환승 할인이 없어요.')},
   {'bg': (224, 52, 79), 'en': ('Europeans: no plug adapter needed', 'Korea uses type C/F, 220 V. (Sorry UK and Ireland.)'), 'ko': ('유럽 사람은 어댑터 필요 없어요', '한국도 C/F 타입 220V. 영국·아일랜드만 예외.')},
  ],
  'end': {'en': 'More tips from a Korean living in Europe', 'ko': '유럽 사는 한국인의 한국 여행 꿀팁 더 보기'},
 },
 'suwon-kdrama-day': {
  'cover': {'photo': 'banghwasuryujeong-night', 'kicker': {'en': 'K-DRAMA DAY TRIP', 'ko': 'K-드라마 당일치기'}, 'en': 'Two K-dramas, one neighbourhood, 1 hour from Seoul', 'ko': '서울에서 1시간, 한 동네에 드라마 두 편'},
  'tips': [
   {'photo': 'hwaseong-night', 'en': ('Haenggung-dong, Suwon', 'Line 1 or Sinbundang Line to Suwon, then a short taxi. Everything is walkable.'), 'ko': ('수원 행궁동', '1호선이나 신분당선으로 수원역, 택시 잠깐. 다 걸어서 돌아요.')},
   {'photo': 'hwahongmun', 'en': ('Lovely Runner: Hwahongmun', 'The floodgate where Sun-jae confesses to Sol.'), 'ko': ('선재 업고 튀어: 화홍문', '선재가 솔이에게 고백한 수문.')},
   {'photo': 'banghwasuryujeong-night', 'en': ('Lovely Runner: Banghwasuryujeong', 'The bike lesson by the pond. Come at sunset.'), 'ko': ('선재 업고 튀어: 방화수류정', '자전거 가르쳐 준 연못. 해 질 녘에.')},
   {'photo': 'hwaseong-night', 'en': ('Attorney Woo: the “kimbap shop”', 'Plot twist: it’s a Japanese restaurant. Photos from outside only.'), 'ko': ('우영우: "김밥집"', '반전: 실제로는 일식집. 사진은 밖에서만.')},
   {'photo': 'chicken', 'en': ('Finish with fried chicken', 'Suwon’s chicken street by Paldalmun: half plain, half spicy.'), 'ko': ('마무리는 통닭', '팔달문 통닭거리에서 후라이드 반 양념 반.')},
  ],
  'end': {'en': 'Full route + taxi cards in Korean', 'ko': '전체 코스 + 한국어 택시 카드'},
 },
 'solo-korea-best-places': {
  'cover': {'photo': 'gangneung-coast', 'kicker': {'en': 'TRAVELLING ALONE?', 'ko': '혼자 여행이라면'}, 'en': 'The 5 best places in Korea to travel solo', 'ko': '혼자 가기 좋은 한국 여행지 5곳'},
  'tips': [
   {'photo': 'bukchon-alley', 'en': ('1. Seoul', 'Everything works for one. Stay in Hongdae to meet people.'), 'ko': ('1. 서울', '모든 게 1인 기준으로 돼요. 사람 만나려면 홍대.')},
   {'photo': 'gwangalli', 'en': ('2. Busan', 'Long seaside walks. Dwaeji gukbap is the perfect solo meal.'), 'ko': ('2. 부산', '바다 따라 오래 걷기. 혼밥은 돼지국밥.')},
   {'photo': 'jeonju-hanok', 'en': ('3. Jeonju', 'Small, walkable, and hanok guesthouses full of travellers.'), 'ko': ('3. 전주', '작고 걷기 좋고, 여행자 많은 한옥 게스트하우스.')},
   {'photo': 'gangneung-coast', 'en': ('4. Gangneung', 'One KTX ride, one sea, one coffee by the window.'), 'ko': ('4. 강릉', 'KTX 한 번, 바다 하나, 창가 커피 한 잔.')},
   {'photo': 'olle-songaksan', 'en': ('5. Jeju', 'The Olle trail is full of solo walkers. Walk it in daylight.'), 'ko': ('5. 제주', '올레길엔 혼자 걷는 사람이 많아요. 해 있을 때.')},
  ],
  'end': {'en': 'Solo traps and how to beat them', 'ko': '혼행 함정과 피하는 법'},
 },
}

if __name__ == '__main__':
    for name, c in C.items():
        for lang in ('en', 'ko'):
            d = OUT / f'{name}-{lang}'; d.mkdir(parents=True, exist_ok=True)
            total = len(c['tips'])
            slide(d / '01.jpg', c['cover'][lang], '', lang, photo=c['cover'].get('photo'), kicker=c['cover']['kicker'][lang])
            for i, t in enumerate(c['tips'], 1):
                ti, bo = t[lang]; slide(d / f'{i + 1:02d}.jpg', ti, bo, lang, photo=t.get('photo'), bg=t.get('bg', (224, 52, 79)), n=i, total=total)
            slide(d / f'{total + 2:02d}.jpg', c['end'][lang], 'kchingu.net' + ('  ·  링크는 프로필에' if lang == 'ko' else '  ·  link in bio'), lang, bg=(224, 52, 79))
            print(d)
