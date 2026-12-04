// Free PDF guide: "Seoul in 3 Days for K-Drama & K-Pop Fans" → public/guides/seoul-kdrama-kpop-3-days.pdf
// Run locally (needs Playwright + Chromium): node tools/guide/make_guide_pdf.cjs   (the PDF is committed; CI doesn't rebuild it)
// Cover preview: convert the .png to .webp (600px wide) and delete the .png.
// Links go to kchingu.net pages (with utm tags), where the booking boxes are; affiliate links don't convert inside a PDF.
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const P = (n) => 'file://' + path.join(ROOT, 'public/photos', n);
const U = (p) => `https://kchingu.net${p}?utm_source=pdf&utm_medium=guide&utm_campaign=seoul3days`;
const a = (p, t) => `<a href="${U(p)}">${t}</a>`;

const spot = (time, name, ko, what, stn, link) => `<div class="spot"><div class="t">${time}</div><div><b>${name}</b> <span class="ko">${ko}</span><br><span class="what">${what}</span><br><span class="stn">🚇 ${stn}</span>${link ? ` · ${link}` : ''}</div></div>`;
const head = (n) => `<div class="top"><span class="logo"><i>K</i>chingu</span><span>Seoul in 3 Days · K-Drama & K-Pop · p.${n}</span></div>`;
const foot = `<div class="foot">Free guide by <a href="${U('/')}">kchingu.net</a> · Hours, pop-ups and ticket rules change often: check official accounts before you go.</div>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url('file://${F}/Pretendard-Regular.ttf');font-weight:400}
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:P,sans-serif;color:#1c1a1f;font-size:10.5pt;line-height:1.5}
a{color:#4f55c9;font-weight:700;text-decoration:none}
.page{width:210mm;height:297mm;padding:14mm 16mm 12mm;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.top{display:flex;justify-content:space-between;align-items:center;font-size:8.5pt;color:#726c76;border-bottom:1px solid #e6e1dc;padding-bottom:3mm;margin-bottom:6mm}
.logo{font-weight:900;color:#1c1a1f;font-size:11pt}.logo i{font-style:normal;background:#e0344f;color:#fff;border-radius:5px;padding:0 5px;margin-right:2px}
.foot{position:absolute;left:16mm;right:16mm;bottom:8mm;font-size:7.5pt;color:#726c76;border-top:1px solid #e6e1dc;padding-top:2mm}
h1{font-weight:900;font-size:34pt;line-height:1.08;margin:0 0 4mm}
h2{font-weight:900;font-size:20pt;margin:0 0 2mm}
h3{font-weight:800;font-size:12.5pt;margin:5mm 0 2mm}
.sub{color:#e0344f;font-weight:700;font-size:12pt;margin:0 0 4mm}
.lead{color:#726c76;margin:0 0 4mm}
.cover{padding:0}
.cover .img{height:150mm;background:url('${P('kto-hongdae.webp')}') center/cover}
.cover .in{padding:12mm 16mm}
.pill{display:inline-block;background:#fdecef;color:#e0344f;font-weight:700;border-radius:99px;padding:1mm 4mm;font-size:9pt;margin:0 2mm 2mm 0}
.credit{font-size:7pt;color:#726c76}
table{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:9.5pt}
td,th{border-bottom:1px solid #e6e1dc;padding:2mm 2mm;text-align:left;vertical-align:top}
th{background:#f7f4f1;font-weight:800}
.day{display:flex;gap:6mm;align-items:stretch;margin-bottom:4mm}
.day .ph{width:62mm;height:42mm;border-radius:4mm;background-size:cover;background-position:center;flex:none}
.spot{display:grid;grid-template-columns:20mm 1fr;gap:3mm;padding:2.6mm 0;border-bottom:1px dashed #e6e1dc}
.spot .t{font-weight:800;color:#e0344f;font-size:9pt}
.ko{font-weight:700;color:#4f55c9}
.what{color:#3d3940}.stn{font-size:9pt;color:#726c76}
.tip{background:#f2f7ff;border:1px solid #cfe0ff;border-radius:3mm;padding:3mm 4mm;margin:4mm 0;font-size:9.5pt}
ul.check{list-style:none;padding:0;margin:0}ul.check li{padding:1.6mm 0;border-bottom:1px solid #f0ece8}ul.check li:before{content:'☐  ';color:#e0344f;font-weight:900}
.taxi{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.taxi div{border:1.5px solid #1c1a1f;border-radius:3mm;padding:3mm 4mm}
.taxi b{display:block;font-size:15pt;font-weight:900}
.taxi small{color:#726c76}
.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
</style></head><body>

<section class="page cover">
  <div class="img"></div>
  <div class="in">
    <span class="pill">FREE GUIDE</span><span class="pill">2027 edition</span>
    <h1>Seoul in 3 Days for<br>K-Drama &amp; K-Pop Fans</h1>
    <p class="sub">A route planned by a Korean: filming locations, agency stops, concert venues and taxi cards</p>
    <p class="lead">One area per day so you don't waste hours crossing the city. Goblin, Vincenzo, Itaewon Class and Parasite spots on the same days as Hongdae busking, KWANGYA, COEX and Olympic Park.</p>
    <p class="credit">Cover: Hongdae. Photo: Korea Tourism Organization / 라이브스튜디오 김학리 (KOGL Type 1) · Free to print and share for personal use · <a href="${U('/')}">kchingu.net</a></p>
  </div>
</section>

<section class="page">${head(2)}
  <h2>The plan at a glance</h2>
  <p class="lead">Three days, three sides of Seoul. Add a 4th day if you have concert tickets or want a music show.</p>
  <table>
    <tr><th></th><th>Area</th><th>K-pop</th><th>K-drama</th></tr>
    <tr><td><b>Day 1</b></td><td>West: Ahyeon, Hapjeong, Hongdae</td><td>YG, album shops, busking, noraebang</td><td>Parasite (Ahyeon stairs, Dwaeji Ssal Super)</td></tr>
    <tr><td><b>Day 2</b></td><td>Centre + East: City Hall, Euljiro, Seongsu</td><td>SM's KWANGYA@SEOUL, pop-ups, dance class</td><td>Goblin (Deoksugung wall), Vincenzo (Sewoon Sangga)</td></tr>
    <tr><td><b>Day 3</b></td><td>South: Itaewon, Yongsan, Gangnam, Olympic Park</td><td>HYBE photo stop, COEX, JYP, KSPO Dome</td><td>Itaewon Class (Noksapyeong bridge)</td></tr>
  </table>
  <div class="two">
    <div>
      <h3>✅ Before you go</h3>
      <ul class="check">
        <li>K-ETA or visa checked · ${a('/posts/korea-travel-k-eta-2027/', 'K-ETA guide')}</li>
        <li>eSIM or SIM for data · ${a('/posts/korea-travel-apps/', 'apps &amp; data')}</li>
        <li>T-money or WOWPASS card · ${a('/posts/getting-around-korea/', 'getting around')}</li>
        <li>Naver Map / Kakao Map installed · ${a('/posts/naver-map-kakao-map-guide/', 'how to use')}</li>
        <li>Hotel booked near your Day 1 or 2 area · ${a('/posts/where-to-stay-in-seoul/', 'where to stay')}</li>
        <li>Concert / dance class booked ahead</li>
        <li>Power bank + space in your suitcase for albums</li>
      </ul>
    </div>
    <div>
      <h3>🏨 Where to stay</h3>
      <table>
        <tr><td><b>Hongdae</b></td><td>Busking, nightlife, direct AREX train from Incheon Airport</td></tr>
        <tr><td><b>Myeongdong / City Hall</b></td><td>Walk to Deoksugung, central for everything</td></tr>
        <tr><td><b>Seongsu</b></td><td>KWANGYA, pop-ups, cafés</td></tr>
        <tr><td><b>Jamsil</b></td><td>Concerts at KSPO Dome / Olympic Park</td></tr>
      </table>
      <p>${a('/posts/where-to-stay-in-seoul/', 'Compare hotels by area →')}<br>${a('/posts/seoul-kpop-concert-venues-where-to-stay/', 'Concert venues + nearby hotels →')}</p>
    </div>
  </div>
  <div class="tip">💡 <b>Rewatch the scene on your phone</b> before you reach a filming spot: it's much more fun when you know the exact angle. Go early or on weekdays; the bridge and the stairs are narrow.</div>
${foot}</section>

<section class="page">${head(3)}
  <div class="day"><div class="ph" style="background-image:url('${P('kto-hongdae.webp')}')"></div><div><h2>Day 1 · West Seoul</h2><p class="lead">Parasite's hillside neighbourhood in the morning, then YG and the Hongdae streets until late.</p></div></div>
  ${spot('09:30', 'Parasite stairs &amp; Dwaeji Ssal Super', '아현동 · 돼지쌀슈퍼', 'The Kim family\'s neighbourhood: the corner shop and the steep stairs. A quiet residential area, so keep your voice down.', 'Ahyeon (Line 2)', a('/posts/parasite-filming-locations/', 'Parasite guide'))}
  ${spot('11:00', 'YG Entertainment', 'YG엔터테인먼트 (합정)', 'Photo from the street (it\'s an office), then the fan cafés nearby.', 'Hapjeong (Line 2, 6)', a('/posts/seoul-kpop-places-guide/', 'K-pop places'))}
  ${spot('12:30', 'Lunch in Hongdae', '홍대', 'Korean fried chicken or a BBQ lunch set.', 'Hongik Univ. (Line 2, AREX)', a('/posts/korean-fried-chicken-chimaek-guide/', 'chimaek guide'))}
  ${spot('14:00', 'Album &amp; photocard shops', '앨범 · 포토카드 샵', 'Albums, photocards and a photo booth with idol frames.', 'Hongik Univ.', a('/posts/kpop-merch-shopping-guide/', 'merch guide'))}
  ${spot('18:00', 'Hongdae busking', '홍대 버스킹', 'Weekend evenings: dance crews cover the newest songs on the street.', 'Hongik Univ.', '')}
  ${spot('21:00', 'Noraebang', '노래방', 'Sing your bias\'s songs in a private room. Coin noraebang if you\'re on a budget.', 'Anywhere in Hongdae', a('/posts/noraebang-coin-noraebang-guide/', 'noraebang guide'))}
  <div class="tip">🗺️ Want the drama spots on a map with your own day-by-day plan? Try the free ${a('/trip-planner/', 'KChingu trip planner')} and ${a('/filming-locations/', 'filming locations map')}.</div>
  <p class="credit">Photo: Korea Tourism Organization / 라이브스튜디오 김학리 (KOGL Type 1)</p>
${foot}</section>

<section class="page">${head(4)}
  <div class="day"><div class="ph" style="background-image:url('${P('kto-deoksugung-wall.webp')}')"></div><div><h2>Day 2 · Centre &amp; East</h2><p class="lead">Goblin's palace wall and Vincenzo's old arcade in the morning, then Seongsu, Seoul's pop-up capital.</p></div></div>
  ${spot('09:30', 'Deoksugung stone wall road', '덕수궁 돌담길', 'Goblin\'s walk along the palace wall. Go inside Deoksugung too.', 'City Hall (Line 1, 2)', a('/posts/goblin-filming-locations/', 'Goblin guide'))}
  ${spot('11:00', 'Sewoon Sangga &amp; Euljiro alleys', '세운상가 · 을지로', 'Geumga Plaza\'s neighbourhood in Vincenzo. Walk the deck, then the print-shop alleys.', 'Euljiro 3-ga / Jongno 3-ga', a('/posts/vincenzo-filming-locations/', 'Vincenzo guide'))}
  ${spot('12:30', 'Lunch in Euljiro', '을지로', 'Old-school restaurants and retro cafés.', 'Euljiro 3-ga', a('/posts/euljiro-seoul-guide/', 'Euljiro guide'))}
  ${spot('14:00', 'KWANGYA@SEOUL (SM)', '광야@서울 (성수동 SM)', 'SM\'s official goods store and rotating exhibits: the most fan-friendly agency stop. Check opening hours.', 'Seoul Forest (Suin-Bundang Line)', a('/posts/seongsu-seoul-guide/', 'Seongsu guide'))}
  ${spot('15:30', 'Pop-up stores', '성수 팝업스토어', 'Popular ones need online reservations; limited goods sell out on the first days.', 'Seongsu (Line 2)', '')}
  ${spot('17:00', 'K-pop dance class', 'K-pop 댄스 클래스', 'One-time classes for visitors: learn one song\'s choreography in 1 to 2 hours. Book ahead.', 'Varies', a('/posts/kpop-choreography-words/', 'dance words'))}
  <div class="tip">🎂 Idol birthday during your trip? Search the idol's name + <b>생일카페</b> for birthday cafés.</div>
  <p class="credit">Photo: Korea Tourism Organization / 이범수 (KOGL Type 1)</p>
${foot}</section>

<section class="page">${head(5)}
  <div class="day"><div class="ph" style="background-image:url('${P('kto-coex-library.webp')}')"></div><div><h2>Day 3 · South Seoul</h2><p class="lead">Itaewon Class's bridge, a HYBE photo stop, COEX and an evening at Olympic Park.</p></div></div>
  ${spot('09:30', 'Noksapyeong pedestrian bridge', '녹사평 육교', 'Itaewon Class\'s bridge with Namsan Tower behind it. Also lovely at sunset.', 'Noksapyeong exit 3 (Line 6)', a('/posts/itaewon-class-filming-locations/', 'Itaewon Class guide'))}
  ${spot('11:00', 'HYBE headquarters', '하이브 용산 사옥', 'Outside only, 10 minutes: a photo and done.', 'Sinyongsan (Line 4)', '')}
  ${spot('12:30', 'COEX &amp; Starfield Library', '코엑스 별마당도서관', 'Big K-pop screens, album shops and the famous library photo spot.', 'Samseong (Line 2)', '')}
  ${spot('15:30', 'JYP Entertainment', 'JYP엔터테인먼트 (강동구)', 'Outside only. Pair it with Olympic Park nearby.', 'Gangdong-gu', '')}
  ${spot('17:00', 'Olympic Park &amp; KSPO Dome', '올림픽공원 KSPO DOME', 'Home of many concerts. Even without a ticket, the concert-day atmosphere outside is fun.', 'Olympic Park (Line 5, 9)', a('/posts/seoul-kpop-concert-venues-where-to-stay/', 'concert venues'))}
  <div class="tip">🎤 Concert night? Learn the fanchant first: ${a('/posts/kpop-concert-etiquette-fanchant/', 'concert etiquette &amp; fanchants')} · Tickets: ${a('/posts/how-to-buy-kpop-concert-tickets-korea/', 'how to buy K-pop concert tickets')}</div>
  <h3>Bonus day: a music show</h3>
  <p>Watching a live music show recording is the memory fans keep forever. Spots usually go to official fan-club members first; some shows take foreigner applications. ${a('/posts/korean-music-shows-explained/', 'Music shows explained →')}</p>
  <p class="credit">Photo: Korea Tourism Organization / 이범수 (KOGL Type 1)</p>
${foot}</section>

<section class="page">${head(6)}
  <h2>🚕 Taxi cards</h2>
  <p class="lead">Show this page to the driver: <b>"기사님, 여기로 가 주세요."</b> (<i>gisanim, yeogiro ga juseyo</i>: "Please take me here.")</p>
  <div class="taxi">
    <div><b>아현역</b><small>Ahyeon Station (Parasite)</small></div>
    <div><b>홍대입구역</b><small>Hongik Univ. Station (Hongdae)</small></div>
    <div><b>덕수궁 대한문</b><small>Deoksugung main gate (Goblin)</small></div>
    <div><b>세운상가</b><small>Sewoon Sangga (Vincenzo)</small></div>
    <div><b>서울숲역</b><small>Seoul Forest Station (Seongsu, KWANGYA)</small></div>
    <div><b>녹사평역</b><small>Noksapyeong Station (Itaewon Class)</small></div>
    <div><b>코엑스</b><small>COEX (Starfield Library)</small></div>
    <div><b>올림픽공원 KSPO DOME</b><small>Olympic Park concert hall</small></div>
  </div>
  <h3>💛 Fan etiquette Korean fans expect</h3>
  <ul>
    <li>Agency buildings are workplaces: photos from the street, don't wait at the doors.</li>
    <li><b>Never follow idols</b> or go to their homes. Korean fans call that <b>사생</b> (<i>sasaeng</i>) behaviour.</li>
    <li>Filming spots are often in residential streets: keep your voice down and don't block doors.</li>
  </ul>
  <h3>🗣️ Words for the trip</h3>
  <table>
    <tr><td><b>성지순례</b> <i>seongji sullye</i></td><td>fan "pilgrimage" to a place</td><td><b>굿즈</b> <i>gutjeu</i></td><td>goods, merch</td></tr>
    <tr><td><b>품절</b> <i>pumjeol</i></td><td>sold out 😭</td><td><b>최애</b> <i>choeae</i></td><td>your bias</td></tr>
    <tr><td><b>얼마예요?</b> <i>eolmayeyo</i></td><td>How much is it?</td><td><b>감사합니다</b> <i>gamsahamnida</i></td><td>Thank you</td></tr>
  </table>
  <div class="tip">📚 More free stuff: ${a('/free/', 'printable Hangul chart &amp; word charts')} · ${a('/learn/', 'K-drama &amp; K-pop word dictionary')} · ${a('/vote/', 'vote for your favourite idol')}</div>
  <p class="credit">Made by KChingu (kchingu.net), a Korea travel and K-culture site written by Koreans. Opening hours, pop-ups, classes and ticket rules change often; check official accounts before you go. Photos: Korea Tourism Organization (KOGL Type 1), credited on each page.</p>
${foot}</section>
</body></html>`;

(async () => {
  const tmp = path.join(__dirname, '.guide.html'); fs.writeFileSync(tmp, html);
  const out = path.join(ROOT, 'public/guides'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + tmp, { waitUntil: 'networkidle' });
  await p.pdf({ path: path.join(out, 'seoul-kdrama-kpop-3-days.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.setViewportSize({ width: 794, height: 1123 }); await p.screenshot({ path: path.join(out, 'seoul-kdrama-kpop-3-days.png'), clip: { x: 0, y: 0, width: 794, height: 1123 } });
  await b.close(); fs.unlinkSync(tmp);
})();
