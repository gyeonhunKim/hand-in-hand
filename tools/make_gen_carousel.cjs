// Instagram carousel (1080x1350) from the K-pop generations chart (same data as tools/guide/make_fan_pdfs.cjs).
// Run: node tools/make_gen_carousel.cjs  → social/carousels/kpop-generations-{en,ko}/01.jpg … 07.jpg (gitignored)
// Text-only slides: no celebrity photos, no AI images.
const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const { GEN } = require('./guide/make_fan_pdfs.cjs');
const ROOT = path.resolve(__dirname, '..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const css = `
@font-face{font-family:P;src:url('file://${F}/Pretendard-Regular.ttf');font-weight:400}
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
*{box-sizing:border-box}html,body{margin:0}
.s{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:P,sans-serif;color:#1c1a1f;background:#fbf8f5;padding:90px 80px}
.logo{position:absolute;left:80px;bottom:60px;font-weight:900;font-size:34px}.logo i{font-style:normal;background:#e0344f;color:#fff;border-radius:8px;padding:0 9px;margin-right:3px}
.num{position:absolute;right:80px;bottom:64px;font-size:28px;font-weight:700;color:#9b949e}
.swipe{position:absolute;right:80px;bottom:60px;font-size:32px;font-weight:800;color:#e0344f}
h1{font-size:104px;font-weight:900;line-height:1.05;margin:40px 0 30px;letter-spacing:-2px}
.lead{font-size:40px;color:#4b4650;font-weight:600;line-height:1.35}
.bars{display:flex;flex-direction:column;gap:20px;margin-top:80px}
.bars div{height:74px;border-radius:37px;color:#fff;font-size:34px;font-weight:800;display:flex;align-items:center;padding:0 34px;justify-content:space-between}
.gen .band{position:absolute;left:0;top:0;right:0;height:440px;background:var(--c);padding:90px 80px;color:#fff}
.gen .band b{display:block;font-size:150px;font-weight:900;line-height:1;letter-spacing:-3px}
.gen .band span{font-size:42px;font-weight:700;opacity:.95}
.gen .what{margin-top:400px;font-size:40px;font-weight:700;line-height:1.35;color:#3a3540}
.chips{display:flex;flex-wrap:wrap;gap:20px;margin-top:50px}
.chips span{background:#fff;border:2px solid #e6e1dc;border-radius:99px;padding:14px 30px;font-size:42px;font-weight:800}
.chips small{color:var(--c);font-size:28px;font-weight:700;margin-left:10px}
.qa{display:flex;flex-direction:column;gap:16px;margin-top:10px}
.qa div{background:#fff;border:2px solid #e6e1dc;border-radius:24px;padding:18px 30px;font-size:38px;font-weight:700;display:flex;justify-content:space-between}
.qa div em{font-style:normal;color:#e0344f;font-weight:900}
.cta{margin-top:30px;background:#1c1a1f;color:#fff;border-radius:28px;padding:36px 40px;font-size:38px;font-weight:700;line-height:1.4}
.cta b{color:#ffb3c0}`;

const T = {
  en: {
    h: 'Which K-pop<br>generation is<br>your group?', lead: '1st to 5th gen: the years, what changed and the key groups. Swipe →',
    swipe: 'Swipe →', qa: 'Quick answers', note: 'No official definition: this is the common fan and media usage.',
    q: [['BTS', '3rd gen'], ['TWICE', '3rd gen'], ['BIGBANG', '2nd gen'], ["Girls' Generation", '2nd gen'], ['Stray Kids', '4th gen'], ['ZEROBASEONE · TWS', '5th gen']],
    cta: '📌 Save this, and comment your group\'s gen!<br>Free printable chart (PDF): <b>kchingu.net/free</b><br>Full guide: link in bio',
  },
  ko: {
    h: '우리 그룹은<br>K-pop<br>몇 세대?', lead: '1세대부터 5세대까지: 시기, 바뀐 것, 대표 그룹. 넘겨 보세요 →',
    swipe: '넘기기 →', qa: '한눈에 정리', note: '세대에 공식 기준은 없어요. 팬과 언론에서 흔히 쓰는 기준이에요.',
    q: [['방탄소년단', '3세대'], ['트와이스', '3세대'], ['빅뱅', '2세대'], ['소녀시대', '2세대'], ['스트레이 키즈', '4세대'], ['제로베이스원 · 투어스', '5세대']],
    cta: '📌 저장해 두고, 최애 그룹 세대를 댓글로!<br>무료 인쇄용 차트(PDF): <b>kchingu.net/free</b><br>전체 글: 프로필 링크',
  },
};
const logo = '<div class="logo"><i>K</i>chingu</div>';
function slides(L) {
  const t = T[L]; const ko = L === 'ko'; const n = GEN.length + 2;
  const out = [];
  out.push(`<div class="s">${logo}<div class="swipe">${t.swipe}</div><h1>${t.h}</h1><div class="lead">${t.lead}</div>
    <div class="bars">${GEN.map((g) => `<div style="background:${g.c}"><span>${g[L][0]}</span><span style="font-size:28px;font-weight:600">${g[L][1]}</span></div>`).join('')}</div></div>`);
  GEN.forEach((g, i) => out.push(`<div class="s gen" style="--c:${g.c}"><div class="band"><b>${g[L][0]}</b><span>${g[L][1]}</span></div>
    <div class="what">${g[L][2]}</div><div class="chips">${g.g.map(([e, k, y]) => `<span>${ko ? k : e}<small>${y}</small></span>`).join('')}</div>${logo}<div class="num">${i + 2} / ${n}</div></div>`));
  out.push(`<div class="s">${logo}<div class="num">${n} / ${n}</div><h1 style="font-size:84px;margin:0 0 24px">${t.qa}</h1>
    <div class="qa">${t.q.map(([a, b]) => `<div><span>${a}</span><em>${b}</em></div>`).join('')}</div>
    <div class="lead" style="font-size:30px;margin-top:24px">${t.note}</div><div class="cta">${t.cta}</div></div>`);
  return out;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const L of ['en', 'ko']) {
    const dir = path.join(ROOT, 'social/carousels', `kpop-generations-${L}`); fs.mkdirSync(dir, { recursive: true });
    const ss = slides(L);
    for (let i = 0; i < ss.length; i++) {
      const tmp = path.join(__dirname, '.carousel.html');
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${ss[i]}</body></html>`);
      await p.goto('file://' + tmp, { waitUntil: 'networkidle' }); fs.unlinkSync(tmp);
      const png = path.join(dir, `${String(i + 1).padStart(2, '0')}.png`);
      await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=92)', png, png.replace(/\.png$/, '.jpg')]);
      fs.unlinkSync(png);
    }
    console.log('ok', L, ss.length);
  }
  await b.close();
})();
