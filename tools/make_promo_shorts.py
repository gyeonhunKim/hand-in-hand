"""Weekly promo shorts (1080x1920, no music) for TikTok / Reels / Shorts, scheduled via Metricool.
Reuses the look of make_shorts.py. A slide uses a photo file from public/photos (with its own credit line)
or a coloured card with a sticker. No celebrity photos (promo rule).
Writes public/promo-videos/<name>.mp4 (committed, so Metricool can fetch https://kchingu.net/promo-videos/<name>.mp4).
Run: python3 tools/make_promo_shorts.py [name ...]"""
import sys, subprocess
from PIL import Image
import make_shorts as ms

OUT = ms.ROOT / 'public/promo-videos'; OUT.mkdir(parents=True, exist_ok=True)
KTO = lambda n: f'Photo: Korea Tourism Organization / {ms.META[n]["by"]} (KOGL Type 1)'
PINK, BLACK, PURPLE, BLUE, GREEN, RED = (236, 72, 153), (30, 30, 40), (124, 58, 237), (30, 120, 200), (20, 150, 120), (224, 52, 79)

def overlay(base, text, credit, big):
    im = ms.overlay(base, text, 'en', None, big)
    if credit:
        from PIL import ImageDraw
        ImageDraw.Draw(im).text((ms.W // 2, ms.H - 70), credit, font=ms.F('SemiBold', 26), fill=(230, 230, 230), anchor='mm')
    return im

def render(name, slides):
    path = OUT / f'{name}.mp4'
    n = int(ms.SLIDE * ms.FPS); nf = int(ms.FADE * ms.FPS)
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{ms.W}x{ms.H}', '-r', str(ms.FPS), '-i', '-',
           '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '26', '-c:a', 'aac', '-movflags', '+faststart', str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    prev = None
    for si, s in enumerate(slides):
        big = si == 0; photo = s.get('photo')
        src = Image.open(ms.ROOT / f'public/photos/{photo}.webp').convert('RGB') if photo else None
        fx, fy = s.get('focus', (0.5, 0.5)); z0, z1 = s.get('zoom', (1.0, 1.12))
        static = None if src else overlay(ms.card_bg(s.get('bg', RED), s.get('sticker')), s['t'], '', big)
        for i in range(n):
            t = i / (n - 1)
            fr = overlay(ms.cover(src, z0 + (z1 - z0) * t, fx, fy), s['t'], s.get('credit', ''), big) if src else static
            if prev is not None and i < nf: fr = Image.blend(prev, fr, (i + 1) / (nf + 1))
            p.stdin.write(fr.tobytes())
            if i == n - 1: prev = fr
    p.stdin.close(); p.wait()
    return path

NAMSAN = 'Photo: Harry Angara / Unsplash'
V = {
 'w50-christmas-korea-hungary': [
  {'photo': 'kto-seoul-night-river', 'credit': KTO('seoul-night-river'), 't': 'Christmas in Korea vs Hungary'},
  {'photo': 'kto-seoul-night-river', 'credit': KTO('seoul-night-river'), 'zoom': (1.12, 1.25), 't': 'Korea: Christmas is date night. Only 25 Dec is off.'},
  {'photo': 'kc-budapest-night', 't': 'Hungary: Christmas is for family. Szenteste on the 24th.'},
  {'photo': 'kc-budapest-night', 'zoom': (1.15, 1.0), 't': 'New this year: 24 Dec is a public holiday in Hungary'},
  {'sticker': 'stickers/cat/party.webp', 'bg': RED, 't': 'How is it where you live? Tell us! kchingu.net'},
 ],
 'w50-bts-members': [
  {'sticker': 'stickers/v2/headphones.webp', 'bg': PURPLE, 't': 'New to BTS? Start here'},
  {'sticker': 'stickers/v2/drama-photo.webp', 'bg': PURPLE, 't': 'RM: the leader, with an art show at SFMOMA'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': BLUE, 't': 'Jin · SUGA (Agust D) · j-hope'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': PINK, 't': 'Jimin · V · Jung Kook'},
  {'sticker': 'stickers/cat/waving.webp', 'bg': PURPLE, 't': 'Birthdays, solo songs, where to start: kchingu.net'},
 ],
 'w50-kpop-demon-hunters-seoul': [
  {'photo': 'us-namsan-tower-cable-night', 'credit': NAMSAN, 'focus': (0.33, 0.5), 't': 'KPop Demon Hunters places you can visit in Seoul'},
  {'sticker': 'stickers/v2/signpost.webp', 'bg': GREEN, 't': '1. Naksan Park: the city-wall walk'},
  {'photo': 'us-namsan-tower-cable-night', 'credit': NAMSAN, 'focus': (0.33, 0.45), 'zoom': (1.1, 1.25), 't': '2. N Seoul Tower (the stadium is fictional!)'},
  {'photo': 'kto-bukchon-roofs', 'credit': KTO('bukchon-roofs'), 't': '3. Bukchon hanok village'},
  {'sticker': 'stickers/v2/palace.webp', 'bg': BLUE, 't': '4. National Museum of Korea: the MU:DS shop'},
  {'sticker': 'stickers/cat/sauna.webp', 'bg': RED, 't': '5. A jjimjilbang  6. Myeongdong. Map: kchingu.net'},
 ],
 'w50-korean-flirting': [
  {'sticker': 'stickers/v2/tteokbokki.webp', 'bg': RED, 't': 'Korean flirting in 2001: 라면 먹고 갈래?'},
  {'sticker': 'stickers/v2/tteokbokki.webp', 'bg': RED, 't': '"Want some ramen before you go?"'},
  {'sticker': 'stickers/cat/waving.webp', 'bg': PINK, 't': 'Korean flirting now: 우리 집 고양이 보러 갈래?'},
  {'sticker': 'stickers/cat/waving.webp', 'bg': PINK, 't': '"Want to come see my cat?"'},
  {'sticker': 'stickers/cat/confused.webp', 'bg': PURPLE, 't': 'There is no cat. More slang + quiz: kchingu.net'},
 ],
 'w50-blackpink-places': [
  {'sticker': 'stickers/v2/map.webp', 'bg': PINK, 't': 'BLACKPINK places in Korea for BLINKs'},
  {'sticker': 'stickers/v2/signpost.webp', 'bg': BLACK, 't': 'YG building in Hapjeong (from outside)'},
  {'sticker': 'stickers/v2/tv.webp', 'bg': PINK, 't': 'BLACKPINK House filming spots'},
  {'sticker': 'stickers/v2/palace.webp', 'bg': BLACK, 't': 'The museum that celebrated DEADLINE'},
  {'sticker': 'stickers/cat/camera.webp', 'bg': PINK, 't': 'Addresses + what is still open: kchingu.net'},
 ],
 'w50-golden-korean': [
  {'sticker': 'stickers/v2/headphones.webp', 'bg': PURPLE, 't': 'The Korean line in "Golden", explained'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': BLUE, 't': '영원히 (yeong-won-hi) = forever'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': GREEN, 't': '깨질 수 없는 (kkae-jil su eom-neun) = that can\'t be broken'},
  {'sticker': 'stickers/v2/headphones.webp', 'bg': PINK, 't': '영원히 깨질 수 없는 = that can never be broken'},
  {'sticker': 'stickers/cat/singing.webp', 'bg': PURPLE, 't': '10 more words + quiz: kchingu.net'},
 ],
 'w50-christmas-seoul': [
  {'photo': 'kto-seoul-night-river', 'credit': KTO('seoul-night-river'), 't': 'What Koreans actually do on Christmas'},
  {'sticker': 'stickers/cat/coffee.webp', 'bg': RED, 't': 'It is a couples\' day: date night'},
  {'sticker': 'stickers/cat/party.webp', 'bg': GREEN, 't': 'Christmas cake from the bakery'},
  {'photo': 'kto-seoul-night-river', 'credit': KTO('seoul-night-river'), 'zoom': (1.15, 1.3), 't': 'City lights and night walks'},
  {'sticker': 'stickers/v2/namsan-tower.webp', 'bg': RED, 't': 'Seoul Christmas spots: kchingu.net'},
 ],
}

if __name__ == '__main__':
    for name in (sys.argv[1:] or V):
        print(render(name, V[name]))
