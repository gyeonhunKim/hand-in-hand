// Free printable PDFs (lane P, 12-07). Run locally: node tools/guide/make_fan_pdfs.cjs  (output committed; CI doesn't rebuild)
//  - public/guides/kpop-generations-chart(-ko).pdf   A4 poster from the kpop-generations-explained post
//  - public/guides/idol-birthday-calendar-2027.pdf   2 pages, from src/data/artist-members.json (official profiles)
//  - public/guides/kpop-concert-cheatsheet.pdf       1 page, from the kpop-concert-etiquette-fanchant post
//  - public/guides/seoul-winter-checklist(-ko).pdf   1 page, from korea-winter-travel-guide
// Each also gets a 600px .webp preview of page 1 (needs python3 + Pillow).
const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const OUT = path.join(ROOT, 'public/guides');
const U = (p, c) => `https://kchingu.net${p}?utm_source=pdf&utm_medium=printable&utm_campaign=${c}`;

const css = `
@font-face{font-family:P;src:url('file://${F}/Pretendard-Regular.ttf');font-weight:400}
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:P,sans-serif;color:#1c1a1f;font-size:10pt;line-height:1.45}
a{color:#4f55c9;font-weight:700;text-decoration:none}
.page{width:210mm;height:297mm;padding:12mm 13mm 11mm;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.top{display:flex;justify-content:space-between;align-items:center;font-size:8pt;color:#726c76;border-bottom:1px solid #e6e1dc;padding-bottom:2.5mm;margin-bottom:5mm}
.logo{font-weight:900;color:#1c1a1f;font-size:11pt}.logo i{font-style:normal;background:#e0344f;color:#fff;border-radius:5px;padding:0 5px;margin-right:2px}
.foot{position:absolute;left:13mm;right:13mm;bottom:7mm;font-size:7.3pt;color:#726c76;border-top:1px solid #e6e1dc;padding-top:2mm}
h1{font-weight:900;font-size:28pt;line-height:1.08;margin:0 0 2mm}
h2{font-weight:900;font-size:13pt;margin:0 0 2mm}
.sub{color:#e0344f;font-weight:700;font-size:11pt;margin:0 0 4mm}
.ko{font-weight:700}
i.r{color:#726c76;font-style:italic;font-size:.92em}
`;
const top = (right) => `<div class="top"><span class="logo"><i>K</i>chingu</span><span>${right}</span></div>`;

// ---------- 1. Generations chart ----------
const GEN = [
  { n: 1, c: '#8a6bd1', en: ['1st gen', '1996 – early 2000s', 'Trainee system, fan clubs, music shows, balloon colours'], ko: ['1세대', '1996 ~ 2000년대 초', '연습생 시스템, 팬클럽, 음악방송, 풍선 색'],
    g: [['H.O.T.', 'H.O.T.', 1996], ['Sechs Kies', '젝스키스', 1997], ['S.E.S.', 'S.E.S.', 1997], ['Fin.K.L', '핑클', 1998], ['Shinhwa', '신화', 1998], ['g.o.d', 'god', 1999], ['BoA', '보아', 2000]] },
  { n: 2, c: '#3d8bd9', en: ['2nd gen', 'mid-2000s – early 2010s', 'Hallyu, Japan & Asia, YouTube, Gangnam Style (2012)'], ko: ['2세대', '2000년대 중반 ~ 2010년대 초', '한류, 일본·아시아 진출, 유튜브, 강남스타일(2012)'],
    g: [['TVXQ', '동방신기', 2003], ['Super Junior', '슈퍼주니어', 2005], ['BIGBANG', '빅뱅', 2006], ['Wonder Girls', '원더걸스', 2007], ["Girls' Generation", '소녀시대', 2007], ['KARA', '카라', 2007], ['SHINee', '샤이니', 2008], ['2PM', '2PM', 2008], ['2NE1', '2NE1', 2009], ['f(x)', 'f(x)', 2009], ['Apink', '에이핑크', 2011]] },
  { n: 3, c: '#1fa67a', en: ['3rd gen', '2010s', 'Social media, V Live, fan voting, stadium world tours'], ko: ['3세대', '2010년대', 'SNS, 라이브 방송, 팬 투표, 스타디움 월드투어'],
    g: [['EXO', '엑소', 2012], ['BTS', '방탄소년단', 2013], ['Red Velvet', '레드벨벳', 2014], ['MAMAMOO', '마마무', 2014], ['GOT7', '갓세븐', 2014], ['SEVENTEEN', '세븐틴', 2015], ['TWICE', '트와이스', 2015], ['MONSTA X', '몬스타엑스', 2015], ['NCT', 'NCT', 2016], ['BLACKPINK', '블랙핑크', 2016]] },
  { n: 4, c: '#e8913a', en: ['4th gen', 'late 2010s – early 2020s', 'Global from debut, TikTok challenges, self-producing'], ko: ['4세대', '2010년대 말 ~ 2020년대 초', '데뷔부터 글로벌, 틱톡 챌린지, 자체 프로듀싱'],
    g: [['Stray Kids', '스트레이 키즈', 2018], ['ATEEZ', '에이티즈', 2018], ['ITZY', '있지', 2019], ['TXT', '투모로우바이투게더', 2019], ['aespa', '에스파', 2020], ['ENHYPEN', '엔하이픈', 2020], ['TREASURE', '트레저', 2020], ['STAYC', '스테이씨', 2020], ['IVE', '아이브', 2021], ['LE SSERAFIM', '르세라핌', 2022], ['NewJeans', '뉴진스', 2022], ['NMIXX', '엔믹스', 2022]] },
  { n: 5, c: '#e0344f', en: ['5th gen', '2023 –', 'Short-form first, multinational members'], ko: ['5세대', '2023 ~', '숏폼 우선, 다국적 멤버'],
    g: [['ZEROBASEONE', '제로베이스원', 2023], ['RIIZE', '라이즈', 2023], ['BOYNEXTDOOR', '보이넥스트도어', 2023], ['KISS OF LIFE', '키스오브라이프', 2023], ['BABYMONSTER', '베이비몬스터', 2024], ['TWS', '투어스', 2024], ['ILLIT', '아일릿', 2024], ['CORTIS', '코르티스', 2025]] },
];
function genHtml(ko) {
  const L = ko ? 'ko' : 'en'; const link = U(ko ? '/ko/posts/kpop-generations-explained/' : '/posts/kpop-generations-explained/', 'generations');
  const rows = GEN.map((x) => `<div class="gen" style="--c:${x.c}">
    <div class="lab"><b>${x[L][0]}</b><span>${x[L][1]}</span></div>
    <div class="body"><div class="what">${x[L][2]}</div><div class="chips">${x.g.map(([e, k, y]) => `<span>${ko ? k : e}<small>${y}</small></span>`).join('')}</div></div></div>`).join('');
  return `<section class="page">${top(ko ? 'K-pop 세대 차트 · 인쇄용 A4' : 'K-pop Generations Chart · printable A4')}
  <h1>${ko ? 'K-pop 세대 차트' : 'K-pop Generations Chart'}</h1>
  <p class="sub">${ko ? '1세대부터 5세대까지: 시기, 바뀐 것, 대표 그룹(데뷔 연도)' : '1st to 5th gen: years, what changed and key groups (debut year)'}</p>
  ${rows}
  <div class="note">${ko
    ? '<b>방탄소년단·트와이스</b> 3세대 · <b>빅뱅·소녀시대</b> 2세대 · <b>스트레이 키즈·엔하이픈</b> 4세대 · <b>제로베이스원·투어스</b> 5세대. 세대에 공식 기준은 없어요. 팬과 언론에서 흔히 쓰는 기준이고, 2012년이나 2018년처럼 경계에 데뷔한 그룹은 어느 쪽으로 보기도 해요.'
    : '<b>BTS & TWICE</b> 3rd gen · <b>BIGBANG & Girls\' Generation</b> 2nd · <b>Stray Kids & ENHYPEN</b> 4th · <b>ZEROBASEONE & TWS</b> 5th. There is no official definition: this is the common fan and media usage, and groups that debuted on a border year (2012, 2018) are sometimes put in either generation.'}</div>
  <div class="foot">${ko ? '전체 설명' : 'Full explanation'}: <a href="${link}">kchingu.net · ${ko ? 'K-pop 세대 정리' : 'K-pop generations explained'}</a> · ${ko ? '출처: 위키백과(K-pop, 한국 아이돌), 연합뉴스 팩트체크(2023), NYLON. 비상업적 용도로 자유롭게 인쇄·공유하세요.' : 'Sources: Wikipedia (K-pop, Korean idol), Yonhap fact check (2023), NYLON. Free to print and share for non-commercial use.'}</div>
  </section>`;
}
const genCss = `
.gen{display:grid;grid-template-columns:36mm 1fr;border:1.5px solid var(--c);border-radius:4mm;margin:0 0 3.6mm;overflow:hidden}
.lab{background:var(--c);color:#fff;padding:3mm;display:flex;flex-direction:column;justify-content:center}
.lab b{font-size:19pt;font-weight:900;line-height:1.1}.lab span{font-size:8.3pt;font-weight:600;opacity:.95}
.body{padding:2.6mm 3.4mm}
.what{font-size:9pt;color:#4b4650;margin-bottom:1.8mm}
.chips{display:flex;flex-wrap:wrap;gap:1.6mm}
.chips span{border:1px solid #e1dbe3;border-radius:99px;padding:.6mm 2.6mm;font-weight:700;font-size:9.6pt;background:#fff}
.chips small{font-weight:600;color:var(--c);margin-left:1.4mm;font-size:8pt}
.note{background:#f7f4f1;border-radius:3mm;padding:3mm 4mm;font-size:8.8pt;margin-top:4mm}`;

// ---------- 2. Birthday calendar 2027 ----------
const GROUP = { 'stray-kids': 'Stray Kids', bts: 'BTS', blackpink: 'BLACKPINK', twice: 'TWICE', aespa: 'aespa', seventeen: 'SEVENTEEN', enhypen: 'ENHYPEN', txt: 'TXT', ive: 'IVE', 'le-sserafim': 'LE SSERAFIM', ateez: 'ATEEZ', itzy: 'ITZY', 'monsta-x': 'MONSTA X', illit: 'ILLIT', katseye: 'KATSEYE' };
function bdayHtml() {
  const g = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/artist-members.json'), 'utf8')).groups;
  const all = []; for (const [id, ms] of Object.entries(g)) for (const m of ms) { const [y, mo, d] = m.born.split('-').map(Number); all.push({ ...m, grp: GROUP[id] || id, y, mo, d }); }
  all.sort((a, b) => a.mo - b.mo || a.d - b.d || a.y - b.y);
  const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const WK = ['일', '월', '화', '수', '목', '금', '토'];
  const box = (i) => `<div class="mon"><h2>${M[i]} <span>${i + 1}월</span></h2><table>${all.filter((x) => x.mo === i + 1).map((x) => {
    const wd = new Date(Date.UTC(2027, x.mo - 1, x.d)).getUTCDay();
    return `<tr><td class="d">${x.d} <small>${W[wd]} ${WK[wd]}</small></td><td><b>${x.name}</b> <span class="ko">${x.ko}</span> <small>${x.grp} · turns ${2027 - x.y}</small></td></tr>`;
  }).join('')}</table></div>`;
  const pg = (from, n) => `<section class="page">${top(`2027 K-pop Idol Birthday Calendar · p.${n}`)}
    ${n === 1 ? `<h1>2027 K-pop Idol Birthday Calendar <span class="kh">아이돌 생일 캘린더</span></h1><p class="sub">${all.length} members of ${Object.keys(g).length} groups · with the 2027 weekday, so you can plan birthday cafés and posts</p>` : ''}
    <div class="grid">${[0, 1, 2, 3, 4, 5].map((k) => box(from + k)).join('')}</div>
    <div class="foot">Birthdays from official agency profiles (current members). Birthday cafés and events: check the fan organisers' official posts before you go. <a href="${U('/posts/kpop-birthday-cafe-guide/', 'birthdays2027')}">Birthday café guide</a> · <a href="${U('/kpop-korea-now/', 'birthdays2027')}">K-pop in Korea this week</a> · kchingu.net</div></section>`;
  return pg(0, 1) + pg(6, 2);
}
const bdayCss = `
h1 .kh{display:block;font-size:13pt;color:#726c76;font-weight:700;margin-top:1mm}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm 4mm}
.mon{border:1px solid #e6e1dc;border-radius:3mm;padding:2.6mm 3mm}
.mon h2{color:#e0344f;font-size:12pt;margin:0 0 1mm}.mon h2 span{color:#b3acb6;font-size:9pt;font-weight:700}
.mon table{width:100%;border-collapse:collapse}
.mon td{padding:.7mm 0;vertical-align:top;font-size:8.6pt;line-height:1.25;border-top:1px dotted #eee}
.mon td small{color:#726c76;font-size:7pt}
.mon td.d{width:15mm;font-weight:900;font-size:9.6pt;white-space:nowrap}.mon td.d small{font-weight:600;font-size:6.6pt}`;

// ---------- 3. Concert cheat sheet ----------
const row = (k, r, m) => `<tr><td><span class="ko">${k}</span><br><i class="r">${r}</i></td><td>${m}</td></tr>`;
function concertHtml() {
  return `<section class="page">${top('K-pop Concert Cheat Sheet · printable A4')}
  <h1>K-pop Concert Cheat Sheet</h1>
  <p class="sub">Fan chants, the Korean you'll hear on stage, what to shout back and what to bring</p>
  <div class="cols">
  <div>
    <div class="box"><h2>✅ Before the show</h2><ul class="ck">
      <li>Ticket (QR or paper) + <b>ID / passport</b>: names are often checked</li>
      <li>Official lightstick <b>charged + paired</b> with your seat in the app</li>
      <li>Fan chant (<span class="ko">응원법</span>) for your <b>2–3 favourite songs</b> + member-name chant</li>
      <li>Power bank, small bag, light layers, eat before entry</li>
      <li>Read the official notice: <b>photo / video rules</b>, bag size, merch (MD) times</li></ul></div>
    <div class="box"><h2>📣 How a fan chant works</h2><ul>
      <li>Shout <b>members' names in order</b> in the intro, then the group name</li>
      <li>Shout <b>short lyrics back</b> between the idols' lines</li>
      <li>Sing the <b>last chorus together</b>: <span class="ko">떼창</span> <i class="r">ttaechang</i></li>
      <li>Learn it from the official <b>"[song] 응원법"</b> video on YouTube</li></ul></div>
    <div class="box"><h2>💛 Etiquette</h2><ul>
      <li>Slogans and phones <b>at chest height</b>, never on chairs</li>
      <li>Follow staff on photo rules, no big cameras</li>
      <li>No following cars, hotels or homes (<span class="ko">사생</span> <i class="r">sasaeng</i>)</li>
      <li>Be kind in queues and to other fandoms</li></ul></div>
    <div class="box"><h2>🗣️ Words you'll see</h2><table>
      ${row('응원봉', 'eungwonbong', 'lightstick')}
      ${row('슬로건', 'seulloggeon', 'slogan towel / banner')}
      ${row('굿즈 · MD', 'gutjeu', 'merch')}
      ${row('최애', 'choeae', 'your bias (favourite member)')}
      ${row('입덕', 'ipdeok', 'falling into a fandom')}</table></div>
  </div>
  <div>
    <div class="box"><h2>🎤 What idols say on stage</h2><table>
      ${row('보고 싶었어요', 'bogo sipeosseoyo', 'I missed you')}
      ${row('소리 질러!', 'sori jilleo!', 'Make some noise!')}
      ${row('같이 불러 주세요', 'gachi bulleo juseyo', 'Sing with us, please')}
      ${row('여러분', 'yeoreobun', 'Everyone (you all)')}
      ${row('사랑해요', 'saranghaeyo', 'I love you')}
      ${row('다음에 또 만나요', 'daeume tto mannayo', 'See you again next time')}</table></div>
    <div class="box"><h2>🙌 What fans shout back</h2><table>
      ${row('사랑해!', 'saranghae!', 'I love you!')}
      ${row('앵콜! 앵콜!', 'aengkol!', 'Encore!')}
      ${row('최고!', 'choego!', 'The best!')}
      ${row('고마워요', 'gomawoyo', 'Thank you')}
      ${row('예뻐요 / 멋있어요', 'yeppeoyo / meosisseoyo', 'You\'re pretty / so cool')}</table></div>
  </div></div>
  <div class="foot">Full guide: <a href="${U('/posts/kpop-concert-etiquette-fanchant/', 'concertsheet')}">K-pop concert guide for first-timers</a> · <a href="${U('/posts/kpop-lightstick-guide/', 'concertsheet')}">Lightstick guide</a> · <a href="${U('/concerts/', 'concertsheet')}">Upcoming concerts</a> · Rules differ by show: the official notice always wins. Free to print and share · kchingu.net</div></section>`;
}
const concertCss = `
.cols{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.box{border:1px solid #e6e1dc;border-radius:3mm;padding:2.6mm 3.2mm;margin-bottom:3mm}
.box ul{margin:0;padding-left:4.5mm}.box li{margin:.6mm 0;font-size:9.2pt}
ul.ck{list-style:none;padding-left:0}ul.ck li:before{content:'☐ ';font-size:11pt;color:#e0344f}
.box table{width:100%;border-collapse:collapse}
.box td{padding:.6mm 0;border-top:1px dotted #e6e1dc;vertical-align:top;font-size:9.2pt}
.box td:first-child{width:52%}.box td .ko{font-size:10.5pt}`;

// ---------- 4. Seoul winter checklist ----------
function winterHtml(ko) {
  const T = (e, k) => (ko ? k : e);
  const li = (e, k) => `<li>${T(e, k)}</li>`;
  const link = U(ko ? '/ko/posts/korea-winter-travel-guide/' : '/posts/korea-winter-travel-guide/', 'winterlist');
  return `<section class="page">${top(T('Seoul in Winter Checklist · printable A4', '겨울 서울 여행 체크리스트 · 인쇄용 A4'))}
  <h1>${T('Seoul in Winter: Trip Checklist', '겨울 서울 여행 체크리스트')} ❄️</h1>
  <p class="sub">${T('December–February · days around 0°C, nights −5 to −10°C, a few cold waves below −15°C', '12~2월 · 낮 0°C 안팎, 밤 −5~−10°C, 한파 때는 −15°C 아래')}</p>
  <div class="cols">
  <div>
    <div class="box"><h2>🧥 ${T('Pack', '짐 싸기')}</h2><ul class="ck">
      ${li('A long padded coat (<span class="ko">롱패딩</span>)', '무릎까지 오는 롱패딩')}
      ${li('Thin layers, not thick jumpers: indoors is <b>very warm</b>', '두꺼운 옷 여러 겹보다 얇게 여러 겹 (실내가 <b>아주 따뜻해요</b>)')}
      ${li('Gloves (touchscreen), hat or ear muffs, scarf', '장갑(터치 되는 것), 모자나 귀마개, 목도리')}
      ${li('Warm, non-slip shoes and thick socks', '미끄럽지 않은 따뜻한 신발, 두꺼운 양말')}
      ${li('Lip balm and a rich moisturiser (dry air)', '립밤, 보습 크림 (공기가 아주 건조해요)')}
      ${li('Power bank: phones die faster in the cold', '보조배터리 (추우면 배터리가 빨리 닳아요)')}</ul></div>
    <div class="box"><h2>📅 ${T('Before you go', '떠나기 전에')}</h2><ul class="ck">
      ${li('Check entry rules for your passport (K-ETA or visa)', '여권 국가별 입국 조건 확인 (K-ETA, 비자)')}
      ${li('<b>Seollal 2027: 7 Feb</b> (holiday 6–9 Feb): book trains early, some shops close', '<b>2027 설날: 2월 7일</b> (연휴 6~9일): 기차 미리 예매, 쉬는 가게 있음')}
      ${li('Festival dates (ice festivals need thick ice)', '겨울 축제 날짜 (얼음이 얼어야 열려요)')}
      ${li('Naver Map or Kakao Map, Papago, a T-money card', '네이버 지도·카카오맵, 파파고, 티머니 카드')}</ul></div>
  </div>
  <div>
    <div class="box"><h2>⛄ ${T('Do in winter', '겨울에 할 것')}</h2><ul class="ck">
      ${li('A palace on a clear, cold morning (go at once if it snows)', '맑고 추운 아침의 궁궐 (눈 오면 바로 가기)')}
      ${li('December lights: Myeongdong, Gwanghwamun, Cheonggyecheon', '12월 불빛: 명동, 광화문, 청계천')}
      ${li('A <b>jjimjilbang</b> (Korean sauna) evening', '<b>찜질방</b>에서 저녁 보내기')}
      ${li('Ski day trip to Gangwon (gear rental included tours)', '강원도 스키 당일치기 (장비 대여 포함 투어)')}
      ${li('Ice fishing at Hwacheon (usually January)', '화천 산천어축제 얼음낚시 (보통 1월)')}
      ${li('Underground shopping streets and big malls on the coldest days', '아주 추운 날엔 지하상가, 대형 몰')}</ul></div>
    <div class="box"><h2>🍠 ${T('Eat', '먹기')}</h2><ul class="ck">
      ${li('<span class="ko">붕어빵</span> fish-shaped bread · <span class="ko">호떡</span> syrup pancake', '붕어빵 · 호떡')}
      ${li('<span class="ko">군고구마</span> roasted sweet potato · <span class="ko">어묵</span> fish cake soup', '군고구마 · 어묵 국물')}
      ${li('Hot stews: <span class="ko">김치찌개, 순두부찌개, 설렁탕</span>', '뜨끈한 국물: 김치찌개, 순두부찌개, 설렁탕')}</ul></div>
    <div class="box"><h2>🗣️ ${T('Say it in Korean', '외국인 친구에게 알려 줄 말')}</h2><table>
      <tr><td><span class="ko">추워요</span> ${ko ? '' : '<i class="r">chuwoyo</i>'}</td><td>${T('It\'s cold', 'It\'s cold')}</td></tr>
      <tr><td><span class="ko">핫팩 있어요?</span> ${ko ? '' : '<i class="r">hatpaek isseoyo?</i>'}</td><td>${T('Do you have hand warmers?', 'hand warmer')}</td></tr>
      <tr><td><span class="ko">따뜻한 거 주세요</span> ${ko ? '' : '<i class="r">ttatteutan geo juseyo</i>'}</td><td>${T('A hot one, please', 'a hot one')}</td></tr>
      <tr><td><span class="ko">눈 와요!</span> ${ko ? '' : '<i class="r">nun wayo!</i>'}</td><td>${T('It\'s snowing!', 'It\'s snowing')}</td></tr></table></div>
  </div></div>
  <div class="tip">💡 ${T('Buy <b>hot packs</b> (<span class="ko">핫팩</span>) at any convenience store and keep one in each pocket. Every Korean does this.', '편의점 <b>핫팩</b>을 넉넉히 사서 주머니마다 하나씩. 한국 사람은 다 이렇게 해요.')}</div>
  <div class="foot">${T('Full guide', '전체 가이드')}: <a href="${link}">${T('Korea in winter: what to wear, where to go, what to eat', '겨울 한국 여행: 옷차림, 갈 곳, 먹을 것')}</a> · ${T('Hours, prices and festival dates change: check before you go. Free to print and share', '운영 시간, 가격, 축제 날짜는 바뀌니 가기 전에 확인하세요. 자유롭게 인쇄·공유하세요')} · kchingu.net</div></section>`;
}
const winterCss = concertCss + `.tip{background:#fdecef;border-radius:3mm;padding:3mm 4mm;font-size:9.4pt}`;

// ---------- render ----------
const DOCS = [
  ['kpop-generations-chart', genCss, genHtml(false)], ['kpop-generations-chart-ko', genCss, genHtml(true)],
  ['idol-birthday-calendar-2027', bdayCss, bdayHtml()],
  ['kpop-concert-cheatsheet', concertCss, concertHtml()],
  ['seoul-winter-checklist', winterCss, winterHtml(false)], ['seoul-winter-checklist-ko', winterCss, winterHtml(true)],
];
module.exports = { GEN };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [name, extra, body] of DOCS) {
    const tmp = path.join(__dirname, `.${name}.html`);
    fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css}${extra}</style></head><body>${body}</body></html>`);
    await p.goto('file://' + tmp, { waitUntil: 'networkidle' });
    await p.pdf({ path: path.join(OUT, `${name}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
    await p.setViewportSize({ width: 794, height: 1123 });
    const png = path.join(OUT, `${name}.png`);
    await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 794, height: 1123 } });
    // overflow check: anything below the footer line?
    const over = await p.evaluate(() => [...document.querySelectorAll('.page')].map((pg) => { const f = pg.querySelector('.foot').getBoundingClientRect().top; return [...pg.querySelectorAll('.box,.gen,.mon,.note,.tip')].some((e) => e.getBoundingClientRect().bottom > f + 1); }));
    if (over.some(Boolean)) console.warn('OVERFLOW', name, over);
    execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");i=i.resize((600,round(i.height*600/i.width)));i.save(sys.argv[2],quality=82)', png, png.replace(/\.png$/, '.webp')]);
    fs.unlinkSync(png); fs.unlinkSync(tmp);
    console.log('ok', name);
  }
  await b.close();
})();
