"""Vertical short videos (1080x1920, ~15 s, no music) for TikTok / Reels / Shorts.
Each slide: a KTO photo (KOGL Type 1, credited on screen) slowly zooming, or a coloured card with a sticker,
plus a big caption and the KChingu badge. Writes social/videos/<name>-<lang>.mp4 and social/videos/captions.md.
Run: python3 tools/make_shorts.py"""
import json, subprocess, textwrap, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'node_modules/pretendard/dist/public/static/alternative'
F = lambda w, s: ImageFont.truetype(str(FD / f'Pretendard-{w}.ttf'), s)
W, H, FPS, SLIDE, FADE = 1080, 1920, 24, 3.2, 0.35
OUT = ROOT / 'social/videos'; OUT.mkdir(parents=True, exist_ok=True)
META = json.loads((ROOT / 'src/data/kto-credits.json').read_text())  # photo name -> KTO title & photographer

def credit(photo, lang):
    by = META.get(photo, {}).get('by', '')
    return (f'사진: 한국관광공사 / {by} (공공누리 제1유형)' if lang == 'ko' else f'Photo: Korea Tourism Organization / {by} (KOGL Type 1)') if by else ''

def cover(im, zoom, fx, fy):
    """Crop the photo to 9:16 at the given zoom, centred on (fx, fy) in 0..1."""
    iw, ih = im.size; r = W / H
    cw, ch = (ih * r, ih) if iw / ih > r else (iw, iw / r)
    cw, ch = cw / zoom, ch / zoom
    x = min(max(fx * iw - cw / 2, 0), iw - cw); y = min(max(fy * ih - ch / 2, 0), ih - ch)
    return im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.BILINEAR)

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else:
            if cur: lines.append(cur)
            cur = w
    if cur: lines.append(cur)
    return lines

def overlay(base, text, lang, photo, big):
    im = base.convert('RGBA'); d = ImageDraw.Draw(im)
    # top/bottom shade
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    for i in range(360): sd.line([(0, i), (W, i)], fill=(0, 0, 0, int(150 * (1 - i / 360))))
    for i in range(700): sd.line([(0, H - i), (W, H - i)], fill=(0, 0, 0, int(190 * (1 - i / 700))))
    im = Image.alpha_composite(im, sh); d = ImageDraw.Draw(im)
    # badge
    d.rounded_rectangle((60, 90, 150, 180), 22, fill=(224, 52, 79)); d.text((105, 135), 'K', font=F('Black', 64), fill='white', anchor='mm')
    d.text((170, 135), 'chingu', font=F('Black', 56), fill='white', anchor='lm')
    # caption box
    font = F('Black', 80 if big else 66); lines = wrap(d, text, font, W - 280)
    lh = int(font.size * 1.28); bh = lh * len(lines) + 70; top = H - 520 - bh // 2
    box = Image.new('RGBA', (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(box)
    bd.rounded_rectangle((50, top, W - 150, top + bh), 36, fill=(10, 10, 15, 200))
    im = Image.alpha_composite(im, box); d = ImageDraw.Draw(im)
    y = top + 35 + lh // 2
    for ln in lines:
        d.text(((W - 100) // 2, y), ln, font=font, fill='white', anchor='mm'); y += lh
    c = credit(photo, lang) if photo else ''
    if c: d.text((W // 2, H - 70), c, font=F('SemiBold', 26), fill=(230, 230, 230), anchor='mm')
    return im.convert('RGB')

def card_bg(hue_rgb, sticker):
    bg = Image.new('RGB', (W, H), hue_rgb)
    g = Image.new('RGB', (W, H), (10, 10, 15)); mask = Image.linear_gradient('L').resize((W, H))
    bg = Image.composite(g, bg, mask)
    if sticker:
        st = Image.open(ROOT / 'public' / sticker).convert('RGBA'); st.thumbnail((560, 560))
        bg.paste(st, ((W - st.width) // 2, 430), st)
    return bg

def render(name, lang, slides):
    path = OUT / f'{name}-{lang}.mp4'
    n = int(SLIDE * FPS); nf = int(FADE * FPS)
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '23', '-movflags', '+faststart', str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    prev_last = None
    for si, s in enumerate(slides):
        text = s[lang]; photo = s.get('photo'); big = si == 0
        src = Image.open(ROOT / f'public/photos/kto-{photo}.webp').convert('RGB') if photo else None
        fx, fy = s.get('focus', (0.5, 0.5)); z0, z1 = s.get('zoom', (1.0, 1.12))
        static = None if src else overlay(card_bg(s.get('bg', (224, 52, 79)), s.get('sticker')), text, lang, None, big)
        for i in range(n):
            t = i / (n - 1)
            fr = overlay(cover(src, z0 + (z1 - z0) * t, fx, fy), text, lang, photo, big) if src else static
            if prev_last is not None and i < nf: fr = Image.blend(prev_last, fr, (i + 1) / (nf + 1))
            p.stdin.write(fr.tobytes())
            if i == n - 1: prev_last = fr
    p.stdin.close(); p.wait()
    return path

V = {
 'goblin-wrong-beach': [
  {'photo': 'goblin-breakwater', 'zoom': (1.0, 1.15), 'en': 'Everyone goes to the wrong beach for this Goblin scene', 'ko': '도깨비 방파제, 다들 엉뚱한 해변으로 가요'},
  {'photo': 'goblin-breakwater', 'focus': (0.3, 0.5), 'zoom': (1.15, 1.3), 'en': 'It’s NOT Jumunjin Beach', 'ko': '주문진 해수욕장 아니에요'},
  {'photo': 'goblin-breakwater', 'focus': (0.6, 0.6), 'zoom': (1.1, 1.0), 'en': 'It’s the breakwater at Yeongjin Beach, just before Jumunjin Port', 'ko': '주문진항 가기 전, 영진해변 방파제예요'},
  {'photo': 'gangneung-coast', 'en': 'KTX Seoul to Gangneung (2 h), then a 30-min taxi', 'ko': '서울에서 KTX 2시간, 택시 30분'},
  {'photo': 'anmok-cafe', 'en': 'Then coffee by the sea. Full guide: kchingu.net', 'ko': '끝나면 바다 보며 커피 한 잔. 가이드: kchingu.net'},
 ],
 'suwon-two-dramas': [
  {'photo': 'banghwasuryujeong-night', 'en': 'Lovely Runner AND Attorney Woo were filmed in the same neighbourhood', 'ko': '선재 업고 튀어랑 우영우, 같은 동네에서 찍었어요'},
  {'photo': 'hwaseong-night', 'en': 'Haenggung-dong, Suwon: 1 hour from Seoul by subway', 'ko': '수원 행궁동, 서울에서 지하철 1시간'},
  {'photo': 'hwahongmun', 'en': 'Hwahongmun: where Sun-jae confesses to Sol', 'ko': '화홍문: 선재가 솔이에게 고백한 곳'},
  {'photo': 'banghwasuryujeong-night', 'focus': (0.5, 0.4), 'zoom': (1.2, 1.05), 'en': 'Banghwasuryujeong: the bike lesson by the pond', 'ko': '방화수류정: 자전거 가르쳐 준 연못'},
  {'photo': 'hwaseong-night', 'focus': (0.4, 0.6), 'en': 'Plot twist: Woo’s “kimbap shop” is a Japanese restaurant. Route: kchingu.net', 'ko': '반전: 우영우 김밥집은 일식집이에요. 코스: kchingu.net'},
 ],
 'noraebang-no-booking': [
  {'sticker': 'stickers/cat/singing.webp', 'bg': (224, 52, 79), 'en': 'You can’t book a noraebang in Korea', 'ko': '한국 노래방은 예약이 없어요'},
  {'sticker': 'stickers/cat/singing.webp', 'bg': (120, 60, 200), 'en': 'Just walk in. Any time, day or night.', 'ko': '그냥 들어가면 돼요. 밤이든 낮이든.'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': (30, 120, 200), 'en': 'Classic room: pay per hour at the counter', 'ko': '일반 노래방: 카운터에서 시간당 결제'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': (20, 150, 120), 'en': 'Coin noraebang: a booth for 1–2, pay per song', 'ko': '코인노래방: 1~2명 부스, 곡당 결제'},
  {'sticker': 'stickers/cat/party.webp', 'bg': (224, 52, 79), 'en': 'Alone at 11 p.m.? Coin noraebang. Guide: kchingu.net', 'ko': '밤 11시 혼자라면? 코인노래방. 가이드: kchingu.net'},
 ],
 'solo-two-portions': [
  {'photo': 'samgyeopsal', 'en': 'Travelling Korea alone? This will happen to you', 'ko': '혼자 한국 여행 오면 꼭 겪는 일'},
  {'photo': 'samgyeopsal', 'focus': (0.4, 0.5), 'zoom': (1.15, 1.3), 'en': '“One portion of BBQ, please.”', 'ko': '"삼겹살 1인분이요."'},
  {'photo': 'samgyeopsal', 'focus': (0.6, 0.5), 'zoom': (1.3, 1.15), 'en': '“Sorry, two portions minimum.”', 'ko': '"2인분부터예요."'},
  {'photo': 'samgyeopsal', 'en': 'Ask first: 1인분 돼요? (il-inbun dwaeyo?)', 'ko': '먼저 물어보세요: 1인분 돼요?'},
  {'photo': 'samgyeopsal', 'zoom': (1.05, 1.2), 'en': 'Or just order two and be happy. Solo tips: kchingu.net', 'ko': '아니면 2인분 시키고 행복하기. 혼행 팁: kchingu.net'},
 ],
 'jeonju-2521': [
  {'photo': 'hanbyeokdang', 'en': 'The Twenty-Five Twenty-One tunnel is real', 'ko': '스물다섯 스물하나 그 터널, 진짜 있어요'},
  {'photo': 'hanbyeokdang', 'focus': (0.5, 0.6), 'zoom': (1.15, 1.0), 'en': 'Hanbyeok Tunnel in Jeonju, right below this pavilion', 'ko': '전주 한벽굴, 바로 이 정자 아래예요'},
  {'photo': 'jeonju-hanok', 'en': 'Jeonju: 1 h 40 from Seoul by KTX', 'ko': '전주: 서울에서 KTX 1시간 40분'},
  {'photo': 'jeonju-bibimbap', 'en': 'Stay for the original bibimbap. Route: kchingu.net', 'ko': '원조 전주비빔밥까지. 코스: kchingu.net'},
 ],
}
if __name__ == '__main__':
    for name, slides in V.items():
        for lang in ('en', 'ko'):
            print(render(name, lang, slides))
