// Paid PDF products for the /shop/ page. Run locally: node tools/products/make_products.cjs
// Output: products/<id>.pdf (sold through the shop link, NOT in public/).
// Shop previews (pages 1-2): pdftoppm -r 80 -png -f 1 -l 2 products/<id>.pdf /tmp/pv, then save as public/shop/<id>-cover.webp / -sample.webp (600px wide).
// Fonts: Pretendard from node_modules. Cover art: our own art-*.webp illustrations (tools/make_art.py).
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const ART = (n) => 'file://' + path.join(ROOT, 'public/photos', n);
const OUT = path.join(ROOT, 'products'); const PREV = path.join(ROOT, 'public/shop');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(PREV, { recursive: true });

// rows: [korean, romanisation, english, note?]
const PRODUCTS = [
  {
    id: 'fan-korean-phrasebook', art: 'art-lightstick-ocean.webp', accent: '#e0344f',
    title: 'Fan Korean Phrasebook', ko: '덕질 한국어', sub: 'Words and lines every K-pop fan needs: fandom slang, fansign lines, Weverse & Bubble messages, fan letters and birthday cafés',
    pills: ['Romanisation', 'Fill-in templates', 'By a native Korean'],
    sections: [
      { h: '1. Fandom words you see every day', intro: 'The words on every fan account, comment and banner.', rows: [
        ['최애', 'choe-ae', 'your favourite member, your bias'], ['차애', 'cha-ae', 'second favourite'], ['입덕', 'ip-deok', 'falling into a fandom'], ['탈덕', 'tal-deok', 'leaving a fandom'],
        ['덕질', 'deok-jil', 'fan activities (collecting, streaming, voting)'], ['덕후 / 덕', 'deok-hu / deok', 'a big fan, a geek'], ['본진', 'bon-jin', 'your main group'], ['팬덤', 'paen-deom', 'fandom'],
        ['컴백', 'keom-baek', 'comeback, a new release'], ['음방', 'eum-bang', 'music show (음악 방송)'], ['직캠', 'jik-kaem', 'fancam of one member'], ['티저', 'ti-jeo', 'teaser'],
        ['포카', 'po-ka', 'photocard'], ['앨포', 'ael-po', 'album photocard'], ['생카', 'saeng-ka', 'birthday café event'], ['응원봉', 'eung-won-bong', 'lightstick'],
        ['막내', 'mang-nae', 'youngest member'], ['리더', 'ri-deo', 'leader'], ['센터', 'sen-teo', 'centre position'], ['비주얼', 'bi-ju-eol', 'the "visual" of the group'],
        ['대박', 'dae-bak', 'amazing!'], ['미쳤다', 'mi-chyeot-da', 'insane (in a good way)'], ['레전드', 're-jeon-deu', 'legendary'], ['찢었다', 'jji-jeot-da', '"tore it up", killed it'],
      ]},
      { h: '2. What to call your idol', intro: 'Korean uses titles, not "you". Calling an idol 너 (you) sounds rude or too close.', rows: [
        ['오빠', 'o-ppa', 'older male, said by a woman', 'the classic fan word for an older male idol'], ['형', 'hyeong', 'older male, said by a man', ''], ['언니', 'eon-ni', 'older female, said by a woman', ''], ['누나', 'nu-na', 'older female, said by a man', ''],
        ['[이름] + 아/야', '[name] + a/ya', 'friendly, for someone younger or your age', '지민아, 민지야'], ['[이름] + 씨', '[name] + ssi', 'polite and neutral', 'safe if unsure'], ['우리 [이름]', 'u-ri [name]', '"our [name]", affectionate', '우리 막내'],
      ]},
      { h: '3. Polite or casual?', intro: 'Two speech levels you will meet in every fan message.', rows: [
        ['존댓말', 'jon-daen-mal', 'polite speech (-요, -니다)', 'letters, fansigns, first messages'], ['반말', 'ban-mal', 'casual speech', 'banners, birthday cafés, when the idol says "편하게 해!"'],
        ['사랑해요 / 사랑해', 'sa-rang-hae-yo / sa-rang-hae', 'I love you (polite / casual)', ''], ['고마워요 / 고마워', 'go-ma-wo-yo / go-ma-wo', 'thank you (polite / casual)', ''], ['보고 싶어요 / 보고 싶어', 'bo-go si-peo-yo / bo-go si-peo', 'I miss you', ''],
        ['수고했어요 / 수고했어', 'su-go-hae-sseo-yo / su-go-hae-sseo', 'you worked hard (after a show)', ''], ['푹 쉬어요 / 푹 쉬어', 'puk swi-eo-yo / puk swi-eo', 'rest well', ''],
      ]},
      { h: '4. Fansign & video-call lines (30 seconds)', intro: 'Short, warm and easy to say. Pick 2 or 3.', rows: [
        ['안녕하세요! [나라]에서 왔어요.', 'an-nyeong-ha-se-yo! [na-ra]-e-seo wa-sseo-yo', 'Hello! I came from [country].'], ['처음 왔어요. 너무 떨려요!', 'cheo-eum wa-sseo-yo. neo-mu tteol-lyeo-yo!', 'It’s my first time. I’m so nervous!'],
        ['노래 덕분에 힘이 났어요.', 'no-rae deok-bu-ne hi-mi na-sseo-yo', 'Your songs gave me strength.'], ['항상 응원해요!', 'hang-sang eung-won-hae-yo!', 'I always support you!'],
        ['제 이름 불러 주세요!', 'je i-reum bul-leo ju-se-yo!', 'Please call my name!'], ['하트 해 주세요!', 'ha-teu hae ju-se-yo!', 'Please make a heart!'],
        ['[이름](이)라고 써 주세요.', '[i-reum]-(i)ra-go sseo ju-se-yo', 'Please write "[name]".', '이라고 after a final consonant: 민준이라고, 소피아라고'], ['건강 잘 챙기세요!', 'geon-gang jal chaeng-gi-se-yo!', 'Take care of your health!'],
        ['다음에 또 올게요!', 'da-eu-me tto ol-ge-yo!', 'I’ll come again!'], ['오늘 진짜 멋있어요 / 예뻐요!', 'o-neul jin-jja meo-si-sseo-yo / ye-ppeo-yo!', 'You look so cool / pretty today!'],
      ]},
      { h: '5. Weverse & Bubble messages', intro: 'Comments and replies that sound like a Korean fan wrote them.', rows: [
        ['오늘도 수고했어요!', 'o-neul-do su-go-hae-sseo-yo!', 'You worked hard today too!'], ['밥 잘 챙겨 먹어요!', 'bap jal chaeng-gyeo meo-geo-yo!', 'Don’t skip meals!'], ['잘 자요, 좋은 꿈 꿔요 🌙', 'jal ja-yo, jo-eun kkum kkwo-yo', 'Good night, sweet dreams'],
        ['컴백 너무 기대돼요!', 'keom-baek neo-mu gi-dae-dwae-yo!', 'Can’t wait for the comeback!'], ['무대 찢었어요!', 'mu-dae jji-jeo-sseo-yo!', 'You killed that stage!'], ['답장 고마워요 ㅠㅠ', 'dap-jang go-ma-wo-yo', 'Thanks for replying (crying emoji)'],
        ['[나라]에도 와 주세요!', '[na-ra]-e-do wa ju-se-yo!', 'Please come to [country] too!'], ['ㅋㅋㅋ / ㅎㅎ', 'kkk / hh', 'lol / hehe'], ['ㅠㅠ', '(crying eyes)', 'touched, sad or overwhelmed'],
      ]},
      { h: '6. Fan letter template', intro: 'Fill in the brackets. Polite speech is safest in a letter.', rows: [
        ['[이름]에게', '[i-reum]-e-ge', 'To [name]', 'opening line'], ['안녕하세요, 저는 [나라]에 사는 [이름]이에요/예요.', 'an-nyeong-ha-se-yo, jeo-neun [na-ra]-e sa-neun [i-reum]-i-e-yo / -ye-yo', 'Hello, I’m [name] and I live in [country].', '이에요 after a final consonant (민준이에요), 예요 after a vowel (소피아예요)'],
        ['[연도]부터 팬이었어요.', '[yeon-do]-bu-teo pae-ni-eo-sseo-yo', 'I’ve been a fan since [year].'], ['[노래]을/를 처음 듣고 입덕했어요.', '[no-rae]-eul/reul cheo-eum deut-go ip-deo-kae-sseo-yo', 'I became a fan when I first heard [song].', '을 after a final consonant, 를 after a vowel'],
        ['힘들 때마다 큰 위로가 됐어요.', 'him-deul ttae-ma-da keun wi-ro-ga dwae-sseo-yo', 'You comforted me whenever things were hard.'], ['언젠가 꼭 직접 보고 싶어요.', 'eon-jen-ga kkok jik-jeop bo-go si-peo-yo', 'I really hope to see you in person one day.'],
        ['항상 건강하고 행복하세요.', 'hang-sang geon-gang-ha-go haeng-bo-ka-se-yo', 'Always be healthy and happy.'], ['[이름] 올림 / 드림', '[i-reum] ol-lim / deu-rim', 'From [name] (polite sign-off)', 'closing line'],
      ]},
      { h: '7. Birthday café & banner lines', intro: 'Banners, cup sleeves and slogans usually use friendly 반말.', rows: [
        ['[이름]아/야, 생일 축하해!', '[name]-a/ya, saeng-il chu-ka-hae!', 'Happy birthday, [name]!'], ['태어나 줘서 고마워', 'tae-eo-na jwo-seo go-ma-wo', 'Thank you for being born'], ['오늘의 주인공', 'o-neu-rui ju-in-gong', 'Today’s star'],
        ['우리의 햇살', 'u-ri-ui haet-sal', 'our sunshine'], ['영원히 함께해', 'yeong-won-hi ham-kke-hae', 'Stay with us forever'], ['언제나 네 편이야', 'eon-je-na ne pyeo-ni-ya', 'We’re always on your side'],
        ['꽃길만 걷자', 'kkot-gil-man geot-ja', 'Let’s only walk on flower paths (a bright future)'], ['[이름] 데뷔 [n]주년 축하해!', '[name] de-bwi [n]-ju-nyeon chu-ka-hae!', 'Happy [n]th debut anniversary!'],
      ]},
      { h: '8. Fan etiquette in Korean', intro: 'Words you will see in fandom rules and event notices.', rows: [
        ['사생', 'sa-saeng', 'a fan who invades an idol’s privacy', 'don’t be one'], ['선착순', 'seon-chak-sun', 'first come, first served'], ['굿즈', 'gut-jeu', 'merch'], ['나눔', 'na-num', 'free fan gifts handed out at events'],
        ['총공', 'chong-gong', 'a coordinated fandom push (streaming, voting)'], ['스밍', 'seu-ming', 'streaming for the charts'], ['역조공', 'yeok-jo-gong', 'gifts from the idol to fans'], ['공지', 'gong-ji', 'official notice'],
      ]},
    ],
  },
  {
    id: 'korea-trip-survival-korean', art: 'art-convenience-store-night.webp', accent: '#4f55c9',
    title: 'Korea Trip Survival Korean', ko: '여행 한국어', sub: 'The phrases you actually need in Korea: restaurants, cafés, shopping, transport, convenience stores, hotels and emergencies, plus show-the-phone cards',
    pills: ['Romanisation', 'Show-the-phone cards', 'By a native Korean'],
    sections: [
      { h: '1. The 12 phrases that do most of the work', intro: 'Learn these and you can get through almost any day.', rows: [
        ['안녕하세요', 'an-nyeong-ha-se-yo', 'hello'], ['감사합니다', 'gam-sa-ham-ni-da', 'thank you'], ['죄송합니다 / 저기요', 'joe-song-ham-ni-da / jeo-gi-yo', 'sorry / excuse me (to call someone)'], ['네 / 아니요', 'ne / a-ni-yo', 'yes / no'],
        ['이거 주세요', 'i-geo ju-se-yo', 'this one, please (point!)'], ['얼마예요?', 'eol-ma-ye-yo?', 'how much is it?'], ['어디예요?', 'eo-di-ye-yo?', 'where is it?'], ['화장실 어디예요?', 'hwa-jang-sil eo-di-ye-yo?', 'where is the toilet?'],
        ['괜찮아요', 'gwaen-cha-na-yo', 'it’s OK / no thanks'], ['잠깐만요', 'jam-kkan-man-yo', 'just a moment'], ['한국어 잘 못해요', 'han-gu-geo jal mo-tae-yo', 'I don’t speak Korean well'], ['영어 메뉴 있어요?', 'yeong-eo me-nyu i-sseo-yo?', 'do you have an English menu?'],
      ]},
      { h: '2. Restaurants', intro: 'Many places have a call button on the table. If not: 저기요!', rows: [
        ['몇 분이세요? — 두 명이요', 'myeot bu-ni-se-yo? — du myeong-i-yo', 'how many? — two people'], ['1인분 돼요?', 'il-in-bun dwae-yo?', 'can I order one portion?', 'BBQ places often need 2+'], ['이거 매워요?', 'i-geo mae-wo-yo?', 'is this spicy?'],
        ['덜 맵게 해 주세요', 'deol maep-ge hae ju-se-yo', 'less spicy, please'], ['고기 빼 주세요', 'go-gi ppae ju-se-yo', 'no meat, please'], ['물 좀 주세요', 'mul jom ju-se-yo', 'some water, please', 'often self-service'],
        ['이거 하나 더 주세요', 'i-geo ha-na deo ju-se-yo', 'one more of this, please', 'side dishes are usually free refills'], ['맛있어요!', 'ma-si-sseo-yo!', 'it’s delicious!'], ['계산해 주세요', 'gye-san-hae ju-se-yo', 'the bill, please', 'pay at the counter'],
        ['포장돼요?', 'po-jang-dwae-yo?', 'can I take it away?'], ['카드 돼요?', 'ka-deu dwae-yo?', 'can I pay by card?'],
      ]},
      { h: '3. Cafés', intro: 'Korea runs on iced Americano, even in winter.', rows: [
        ['아이스 아메리카노 주세요', 'a-i-seu a-me-ri-ka-no ju-se-yo', 'an iced Americano, please'], ['따뜻한 걸로 주세요', 'tta-tteu-tan geol-lo ju-se-yo', 'a hot one, please'], ['드시고 가세요? — 네 / 테이크아웃이요', 'deu-si-go ga-se-yo? — ne / te-i-keu-a-u-si-yo', 'eating in? — yes / take away'],
        ['큰 사이즈로 주세요', 'keun sa-i-jeu-ro ju-se-yo', 'large size, please'], ['샷 추가해 주세요', 'syat chu-ga-hae ju-se-yo', 'add a shot, please'], ['우유 대신 두유로 돼요?', 'u-yu dae-sin du-yu-ro dwae-yo?', 'can I have soy milk instead?'], ['와이파이 비밀번호 뭐예요?', 'wa-i-pa-i bi-mil-beon-ho mwo-ye-yo?', 'what’s the Wi-Fi password?'],
      ]},
      { h: '4. Shopping & tax refund', intro: 'Olive Young, Daiso, markets and department stores.', rows: [
        ['이거 있어요?', 'i-geo i-sseo-yo?', 'do you have this? (show a photo)'], ['다른 색 있어요?', 'da-reun saek i-sseo-yo?', 'is there another colour?'], ['입어 봐도 돼요?', 'i-beo bwa-do dwae-yo?', 'can I try it on?'],
        ['좀 깎아 주세요', 'jom kka-kka ju-se-yo', 'a little discount, please?', 'markets only, smile'], ['택스 리펀 돼요?', 'taek-seu ri-peon dwae-yo?', 'is tax refund available?'], ['봉투 필요해요', 'bong-tu pi-ryo-hae-yo', 'I need a bag', 'bags may cost extra'],
        ['영수증 주세요', 'yeong-su-jeung ju-se-yo', 'a receipt, please'], ['그냥 구경하는 거예요', 'geu-nyang gu-gyeong-ha-neun geo-ye-yo', 'I’m just looking'],
      ]},
      { h: '5. Getting around', intro: 'Subway, buses, taxis and trains.', rows: [
        ['[장소]에 어떻게 가요?', '[jang-so]-e eo-tteo-ke ga-yo?', 'how do I get to [place]?'], ['여기로 가 주세요', 'yeo-gi-ro ga ju-se-yo', 'please go here (show the address)', 'taxi'], ['여기서 내려 주세요', 'yeo-gi-seo nae-ryeo ju-se-yo', 'please let me out here'],
        ['이 버스 [장소] 가요?', 'i beo-seu [jang-so] ga-yo?', 'does this bus go to [place]?'], ['몇 번 출구예요?', 'myeot beon chul-gu-ye-yo?', 'which exit number?'], ['티머니 충전해 주세요', 'ti-meo-ni chung-jeon-hae ju-se-yo', 'please top up my T-money card'],
        ['환승', 'hwan-seung', 'transfer'], ['역', 'yeok', 'station'], ['출구 / 입구', 'chul-gu / ip-gu', 'exit / entrance'], ['왼쪽 / 오른쪽 / 직진', 'oen-jjok / o-reun-jjok / jik-jin', 'left / right / straight'],
      ]},
      { h: '6. Convenience stores', intro: 'GS25, CU, 7-Eleven: on every corner, most open 24 hours.', rows: [
        ['데워 주세요', 'de-wo ju-se-yo', 'please heat it up', 'or use the microwave yourself'], ['젓가락 주세요', 'jeot-ga-rak ju-se-yo', 'chopsticks, please'], ['봉투 주세요', 'bong-tu ju-se-yo', 'a bag, please'],
        ['1+1 / 2+1', 'won-peul-leo-won / tu-peul-leo-won', 'buy one get one / buy two get one'], ['뜨거운 물 어디 있어요?', 'tteu-geo-un mul eo-di i-sseo-yo?', 'where is the hot water? (for ramyeon)'], ['교통카드 충전돼요?', 'gyo-tong-ka-deu chung-jeon-dwae-yo?', 'can I top up a transport card here?'],
      ]},
      { h: '7. Hotels & stays', intro: '', rows: [
        ['체크인할게요. 예약했어요.', 'che-keu-in-hal-ge-yo. ye-ya-kae-sseo-yo', 'I’d like to check in. I have a booking.'], ['짐 맡길 수 있어요?', 'jim mat-gil su i-sseo-yo?', 'can I leave my luggage?'], ['수건 더 주세요', 'su-geon deo ju-se-yo', 'more towels, please'],
        ['에어컨 / 난방이 안 돼요', 'e-eo-keon / nan-bang-i an dwae-yo', 'the air con / heating doesn’t work'], ['체크아웃 몇 시예요?', 'che-keu-a-ut myeot si-ye-yo?', 'what time is check-out?'], ['문 앞에 놔 주세요', 'mun a-pe nwa ju-se-yo', 'please leave it at the door', 'delivery request'],
      ]},
      { h: '8. Emergencies & health', intro: 'Emergency numbers: 112 police, 119 fire & ambulance, 1330 tourist helpline (English, 24h).', rows: [
        ['도와주세요!', 'do-wa-ju-se-yo!', 'help!'], ['아파요', 'a-pa-yo', 'I’m sick / it hurts'], ['병원 / 약국 어디예요?', 'byeong-won / yak-guk eo-di-ye-yo?', 'where is a hospital / pharmacy?'],
        ['여기가 아파요', 'yeo-gi-ga a-pa-yo', 'it hurts here (point)'], ['지갑을 잃어버렸어요', 'ji-ga-beul i-reo-beo-ryeo-sseo-yo', 'I lost my wallet'], ['길을 잃었어요', 'gi-reul i-reo-sseo-yo', 'I’m lost'],
        ['알레르기가 있어요: 땅콩 / 갑각류', 'al-le-reu-gi-ga i-sseo-yo: ttang-kong / gap-gang-nyu', 'I have an allergy: peanuts / shellfish'],
      ]},
      { h: '9. Numbers & money', intro: 'Prices use Sino-Korean numbers. ₩10,000 = 만 원 (man won).', rows: [
        ['일, 이, 삼, 사, 오', 'il, i, sam, sa, o', '1, 2, 3, 4, 5'], ['육, 칠, 팔, 구, 십', 'yuk, chil, pal, gu, sip', '6, 7, 8, 9, 10'], ['백 / 천 / 만', 'baek / cheon / man', '100 / 1,000 / 10,000'],
        ['오천 원', 'o-cheon won', '₩5,000'], ['만 오천 원', 'man o-cheon won', '₩15,000'], ['하나, 둘, 셋', 'ha-na, dul, set', 'one, two, three (counting things)', 'used for "two people": 두 명'],
      ]},
    ],
    cards: [['덜 맵게 해 주세요', 'Less spicy, please'], ['고기 빼 주세요', 'No meat, please'], ['여기로 가 주세요', 'Please take me here'], ['알레르기가 있어요', 'I have an allergy'], ['화장실 어디예요?', 'Where is the toilet?'], ['카드 돼요?', 'Can I pay by card?']],
  },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const css = (accent) => `
@font-face{font-family:P;src:url('file://${F}/Pretendard-Regular.ttf');font-weight:400}
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
@page{size:A4;margin:14mm 14mm 16mm}
*{box-sizing:border-box} body{margin:0;font-family:P,sans-serif;color:#1c1a1f;font-size:10pt;line-height:1.45}
.cover{height:265mm;page-break-after:always;display:flex;flex-direction:column}
.cover .img{height:120mm;border-radius:6mm;background:center/cover}
.cover h1{font-weight:900;font-size:38pt;line-height:1.05;margin:10mm 0 2mm} .cover .ko{font-weight:900;font-size:22pt;color:${accent};margin:0 0 4mm}
.cover .sub{font-size:12pt;color:#555;margin:0 0 6mm} .pill{display:inline-block;border:1.5px solid ${accent};color:${accent};font-weight:700;border-radius:99px;padding:1mm 4mm;font-size:9pt;margin:0 2mm 2mm 0}
.cover .by{margin-top:auto;font-size:9pt;color:#726c76} .logo{font-weight:900;color:#1c1a1f;font-size:13pt}.logo i{font-style:normal;background:#e0344f;color:#fff;border-radius:5px;padding:0 5px;margin-right:2px}
h2{font-weight:900;font-size:16pt;margin:0 0 1mm;color:${accent}} .intro{color:#726c76;margin:0 0 3mm}
section{break-inside:auto;margin-bottom:7mm} .keep{break-inside:avoid}
table{width:100%;border-collapse:collapse} tr{break-inside:avoid} td{padding:1.7mm 2mm;border-bottom:1px solid #ece7e2;vertical-align:top}
td.k{font-weight:700;font-size:12pt;width:34%} td.r{color:${accent};font-size:9pt;width:27%} td.e{width:39%} .n{display:block;color:#8a838e;font-size:8pt}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:5mm;page-break-before:always} .card{border:2px solid ${accent};border-radius:5mm;height:58mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:4mm}
.card b{font-size:24pt;font-weight:900} .card span{color:#726c76;margin-top:2mm}
.end{page-break-before:always;padding-top:20mm} .end h2{font-size:20pt}
`;
const html = (p) => `<!doctype html><html><head><meta charset="utf-8"><style>${css(p.accent)}</style></head><body>
<div class="cover"><div class="img" style="background-image:url('${ART(p.art)}')"></div>
<h1>${esc(p.title)}</h1><p class="ko">${esc(p.ko)}</p><p class="sub">${esc(p.sub)}</p><div><span class="pill">${p.sections.reduce((n, x) => n + x.rows.length, 0)} words &amp; phrases</span>${p.pills.map((x) => `<span class="pill">${esc(x)}</span>`).join('')}</div>
<p class="by"><span class="logo"><i>K</i>chingu</span> · written and checked by a native Korean · kchingu.net<br>For your personal use. Please don’t share or resell this file. © ${new Date().getFullYear()} KChingu</p></div>
${p.sections.map((s) => { const tr = ([k, r, e, n]) => `<tr><td class="k" lang="ko">${esc(k)}</td><td class="r">${esc(r)}</td><td class="e">${esc(e)}${n ? `<span class="n">${esc(n)}</span>` : ''}</td></tr>`;
  return `<section><div class="keep"><h2>${esc(s.h)}</h2>${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ''}<table>${s.rows.slice(0, 3).map(tr).join('')}</table></div>${s.rows.length > 3 ? `<table>${s.rows.slice(3).map(tr).join('')}</table>` : ''}</section>`; }).join('')}
${p.cards ? `<div class="cards">${p.cards.map(([k, e]) => `<div class="card"><b lang="ko">${esc(k)}</b><span>${esc(e)}</span></div>`).join('')}</div><p class="intro" style="margin-top:4mm">Show-the-phone cards: open this page and turn your screen to the person you’re talking to.</p>` : ''}
<div class="end"><h2>감사합니다! Thank you!</h2><p>Questions or a phrase you couldn’t find? Free corrections at <b>kchingu.net/correct</b>. Writing to your idol? <b>kchingu.net/fan-korean</b>.</p>
<p class="intro">Romanisation follows how the words sound, split into syllables to make them easier to read aloud.</p></div>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  for (const p of PRODUCTS) {
    const page = await b.newPage();
    const tmp = path.join(OUT, `.${p.id}.html`); fs.writeFileSync(tmp, html(p));
    await page.goto('file://' + tmp, { waitUntil: 'networkidle' });
    await page.pdf({ path: path.join(OUT, `${p.id}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true,
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="font-size:7pt;color:#999;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>${esc(p.title)} · kchingu.net</span><span><span class="pageNumber"></span></span></div>` });
    fs.unlinkSync(tmp); console.log(p.id, 'ok');
  }
  await b.close();
})();
