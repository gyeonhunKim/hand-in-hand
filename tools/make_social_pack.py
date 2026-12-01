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
    # 7 posts for the week: travel first (the site's focus), then the newest of the rest.
    import datetime as _dt
    now = _dt.datetime.now(_dt.timezone.utc); monday = (now - _dt.timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    allp = posts(monday)  # only posts published before this Monday, so the pack stays the same all week
    if len(allp) < 7: allp = posts(now)  # (the site's first week)
    allp = [p for p in allp if 'europe' not in p[0]]  # the audience is worldwide: keep Korea itself in focus
    travel = [p for p in allp if p[1].get('category') == 'travel'][:5]
    week = travel + [p for p in allp if p not in travel][:7 - len(travel)]; caps = []
    for i, (slug, fm, d) in enumerate(week, 1):
        card(fm, 1080, 1350, out / f'{i:02d}-{slug}-feed.jpg')
        card(fm, 1080, 1920, out / f'{i:02d}-{slug}-story.jpg')
        caps.append(f'=== {i:02d} · {slug} ===\n{caption(slug, fm, "instagram")}\n')
    (out / 'captions.txt').write_text('\n'.join(caps))
    with zipfile.ZipFile(out / 'kchingu-social-pack.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.glob('*')):
            if p.suffix != '.zip': z.write(p, p.name)
    write_index(out, week)
    print(f'social pack: {len(week)} posts')

def write_index(out, week):
    """/social/: a phone-friendly page to post the pack by hand (Meta Business Suite): image + caption + copy button."""
    import html, datetime as dt
    days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    cards = []
    for i, (slug, fm, d) in enumerate(week, 1):
        cap = html.escape(caption(slug, fm, 'instagram'))
        tt = html.escape(f"{fm['title']}\n\nFull guide: kchingu.net (link in bio) 🇰🇷\n\n#korea #koreatravel #seoul #learnkorean #kpop #kdrama #fyp")
        feed, story = f'{i:02d}-{slug}-feed.jpg', f'{i:02d}-{slug}-story.jpg'
        cards.append(f'''<div class="c"><p class="day">{days[i - 1]} · 13:00</p><img src="{feed}" alt="" loading="lazy">
<p class="lab">Instagram</p><textarea id="t{i}" readonly>{cap}</textarea>
<p class="lab">TikTok</p><textarea id="k{i}" readonly class="short">{tt}</textarea>
<div class="row"><button onclick="navigator.clipboard.writeText(document.getElementById('t{i}').value);this.textContent='✅ Copied'">📋 Insta caption</button>
<button class="tt" onclick="navigator.clipboard.writeText(document.getElementById('k{i}').value);this.textContent='✅ Copied'">📋 TikTok caption</button>
<a href="{feed}" download>⬇️ Feed 4:5</a><a href="{story}" download>⬇️ Story/TikTok 9:16</a></div></div>''')
    (out / 'index.html').write_text(f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>KChingu · Instagram pack</title><style>
body{{font-family:system-ui,sans-serif;max-width:980px;margin:20px auto;padding:0 14px;background:#f6f6f8;color:#191919}}
.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}}.c{{background:#fff;border:1px solid #e6e6ea;border-radius:14px;padding:12px}}
.c img{{width:100%;border-radius:10px}}textarea{{width:100%;box-sizing:border-box;height:130px;font:13px system-ui;margin:8px 0;border:1px solid #ddd;border-radius:8px;padding:6px}}
.row{{display:flex;gap:6px;flex-wrap:wrap}}button,.row a{{border:0;background:#e1306c;color:#fff;font-weight:700;padding:8px 12px;border-radius:999px;text-decoration:none;font-size:14px}}
.row a{{background:#191919}}button.tt{{background:#111;box-shadow:inset 0 0 0 2px #25f4ee}}.lab{{font-size:12px;font-weight:800;color:#666;margin:8px 0 0}}textarea.short{{height:84px}}.day{{font-weight:800;margin:0 0 6px}}.muted{{color:#666}}</style></head><body>
<h1>📸 이번 주 인스타 · 틱톡 묶음</h1>
<p class="muted">메타 비즈니스 스위트 → 게시물 만들기 → ⬇️ Feed 이미지 올리기 → 📋 캡션 붙여넣기 → <b>예약</b> (요일·시간은 추천). 틱톡은 ⬇️ Story/TikTok 이미지로 <b>사진 모드</b> 게시 + 📋 TikTok 캡션 (틱톡 캡션 링크는 안 눌려서 프로필 링크로 안내해요). 매주 월요일에 새 묶음으로 바뀌어요.
<a href="kchingu-social-pack.zip">전체 ZIP</a></p><div class="g">{"".join(cards)}</div></body></html>''')

if __name__ == '__main__':
    main()
