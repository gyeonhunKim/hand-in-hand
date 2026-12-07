// Text-only Instagram carousels (1080x1350) for idol profile posts. No celebrity photos, no AI images.
// Run: node tools/make_text_carousel.cjs <name>   → social/carousels/<name>/01.jpg …  (also copied to public/promo-img/<name>/ for Metricool)
// Facts must come from the published post (which cites its sources).
const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');

const SETS = {
  'wonyoung-en': {
    c: '#d6336c', slides: [
      { type: 'cover', kicker: 'IVE · 아이브', h: 'Who is<br>Jang Wonyoung?', ko: '장원영', lead: 'IVE\'s centre, explained by a Korean in 6 slides →' },
      { h: 'Quick profile', rows: [['Name', 'Jang Won-young (장원영)'], ['Born', '31 August 2004, Seoul'], ['Group', 'IVE · Starship Entertainment'], ['Debut', '1 Dec 2021, "ELEVEN"'], ['Fandom', 'DIVE (다이브)']] },
      { h: 'Her story', rows: [['2018', '1st place on Produce 48 at 14 → IZ*ONE\'s centre'], ['2021', 'IZ*ONE ends (April), IVE debuts (December)'], ['2026', 'Co-wrote the lyrics of "BANG BANG": Song of the Year at the Melon Music Awards'], ['Sep 2026', 'Her first Dior show in Paris']] },
      { h: 'IVE songs to start with', chips: ['ELEVEN', 'LOVE DIVE', 'After LIKE', 'I AM', 'Kitsch', 'BANG BANG'] },
      { h: 'Say it in Korean', rows: [['원영아 생일 축하해!', 'Happy birthday, Wonyoung! (31 Aug)'], ['럭키비키', '"Lucky Vicky": always seeing the bright side'], ['최애', 'your bias']] },
      { type: 'end', h: 'Your favourite<br>IVE song? 👇', cta: '📌 Save this for 31 August 🎂<br>Full profile, timeline & FAQ: <b>link in bio</b> · kchingu.net' },
    ],
  },
};

const css = (c) => `
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
*{box-sizing:border-box}html,body{margin:0}
.s{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:P,sans-serif;color:#1c1a1f;background:#fbf8f5;padding:110px 80px}
.cover{background:${c};color:#fff}
.logo{position:absolute;left:80px;bottom:60px;font-weight:900;font-size:34px}.logo i{font-style:normal;background:#e0344f;color:#fff;border-radius:8px;padding:0 9px;margin-right:3px}
.cover .logo i{background:#fff;color:${c}}
.num{position:absolute;right:80px;bottom:64px;font-size:28px;font-weight:700;color:#9b949e}
.cover .num{color:#fff}
.kicker{font-size:40px;font-weight:800;opacity:.9}
h1{font-size:120px;font-weight:900;line-height:1.02;margin:50px 0 20px;letter-spacing:-3px}
.ko{font-size:90px;font-weight:900;opacity:.85}
.lead{font-size:42px;font-weight:700;margin-top:70px;line-height:1.35}
h2{font-size:80px;font-weight:900;margin:0 0 50px;letter-spacing:-2px;color:${c}}
.row{display:grid;grid-template-columns:380px 1fr;gap:30px;padding:34px 0;border-top:2px solid #ece6e0;font-size:42px;line-height:1.3}
.row b{font-weight:900}
.row span{font-weight:600;color:#3a3540}
.chips{display:flex;flex-wrap:wrap;gap:24px}
.chips span{background:#fff;border:3px solid ${c};color:${c};border-radius:99px;padding:22px 40px;font-size:52px;font-weight:900}
.cta{margin-top:80px;background:#1c1a1f;color:#fff;border-radius:28px;padding:40px 44px;font-size:40px;font-weight:700;line-height:1.45}
.cta b{color:#ffb3c0}`;

function render(set) {
  const n = set.slides.length; const logo = '<div class="logo"><i>K</i>chingu</div>';
  return set.slides.map((s, i) => {
    const num = `<div class="num">${i + 1} / ${n}</div>`;
    if (s.type === 'cover') return `<div class="s cover">${logo}${num}<div class="kicker">${s.kicker}</div><h1>${s.h}</h1><div class="ko">${s.ko}</div><div class="lead">${s.lead}</div></div>`;
    if (s.type === 'end') return `<div class="s">${logo}${num}<h1 style="color:${set.c}">${s.h}</h1><div class="cta">${s.cta}</div></div>`;
    const body = s.rows ? s.rows.map(([a, b]) => `<div class="row"><b>${a}</b><span>${b}</span></div>`).join('') : `<div class="chips">${s.chips.map((x) => `<span>${x}</span>`).join('')}</div>`;
    return `<div class="s">${logo}${num}<h2>${s.h}</h2>${body}</div>`;
  });
}

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SETS);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const name of names) {
    const set = SETS[name]; const out = path.join(ROOT, 'social/carousels', name); const pub = path.join(ROOT, 'public/promo-img', name);
    fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(pub, { recursive: true });
    const ss = render(set);
    for (let i = 0; i < ss.length; i++) {
      const tmp = path.join(__dirname, '.text-carousel.html');
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css(set.c)}</style></head><body>${ss[i]}</body></html>`);
      await p.goto('file://' + tmp, { waitUntil: 'networkidle' }); fs.unlinkSync(tmp);
      const f = `${String(i + 1).padStart(2, '0')}`; const png = path.join(out, f + '.png');
      await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=90)', png, path.join(out, f + '.jpg')]);
      fs.copyFileSync(path.join(out, f + '.jpg'), path.join(pub, f + '.jpg')); fs.unlinkSync(png);
    }
    console.log('ok', name, ss.length);
  }
  await b.close();
})();
