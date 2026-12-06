// Korean writing practice: free 3-page sheet (public/guides/) + 10-page paid workbook (products/).
// Run locally: node tools/products/make_writing.cjs   (needs Playwright's Chromium; output is committed)
// Stroke order: our own vector strokes in a 100x100 box, standard textbook order (top to bottom, left to right).
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// strokes: arrays of [x,y] points, or {c:[cx,cy,r]} for a circle drawn counter-clockwise from the top
const J = {
  'ㄱ': [[[20, 22], [78, 22], [78, 84]]],
  'ㄴ': [[[24, 16], [24, 80], [82, 80]]],
  'ㄷ': [[[22, 22], [78, 22]], [[22, 22], [22, 80], [80, 80]]],
  'ㄹ': [[[22, 16], [76, 16], [76, 48]], [[24, 48], [76, 48]], [[24, 48], [24, 84], [80, 84]]],
  'ㅁ': [[[24, 20], [24, 82]], [[24, 20], [76, 20], [76, 82]], [[24, 82], [76, 82]]],
  'ㅂ': [[[26, 14], [26, 84]], [[74, 14], [74, 84]], [[26, 48], [74, 48]], [[26, 84], [74, 84]]],
  'ㅅ': [[[50, 16], [18, 84]], [[45, 30], [82, 84]]],
  'ㅇ': [{ c: [50, 52, 30] }],
  'ㅈ': [[[22, 20], [76, 20], [20, 86]], [[48, 53], [82, 86]]],
  'ㅊ': [[[50, 4], [50, 16]], [[22, 26], [76, 26], [20, 90]], [[48, 58], [82, 90]]],
  'ㅋ': [[[20, 20], [78, 20], [78, 84]], [[22, 52], [78, 52]]],
  'ㅌ': [[[22, 16], [78, 16]], [[22, 48], [78, 48]], [[22, 16], [22, 82], [80, 82]]],
  'ㅍ': [[[18, 20], [82, 20]], [[36, 20], [36, 80]], [[64, 20], [64, 80]], [[14, 80], [86, 80]]],
  'ㅎ': [[[50, 4], [50, 16]], [[20, 28], [80, 28]], { c: [50, 63, 22] }],
  'ㅏ': [[[40, 8], [40, 92]], [[40, 50], [70, 50]]],
  'ㅑ': [[[38, 8], [38, 92]], [[38, 38], [68, 38]], [[38, 62], [68, 62]]],
  'ㅓ': [[[30, 50], [60, 50]], [[60, 8], [60, 92]]],
  'ㅕ': [[[30, 38], [60, 38]], [[30, 62], [60, 62]], [[62, 8], [62, 92]]],
  'ㅗ': [[[50, 38], [50, 68]], [[10, 68], [90, 68]]],
  'ㅛ': [[[37, 38], [37, 68]], [[63, 38], [63, 68]], [[10, 68], [90, 68]]],
  'ㅜ': [[[10, 34], [90, 34]], [[50, 34], [50, 66]]],
  'ㅠ': [[[10, 34], [90, 34]], [[37, 34], [37, 66]], [[63, 34], [63, 66]]],
  'ㅡ': [[[10, 52], [90, 52]]],
  'ㅣ': [[[50, 8], [50, 92]]],
};
const CONS = [['ㄱ', 'g / k', '가방', 'gabang', 'bag'], ['ㄴ', 'n', '나무', 'namu', 'tree'], ['ㄷ', 'd / t', '다리', 'dari', 'leg, bridge'], ['ㄹ', 'r / l', '라면', 'ramyeon', 'ramen'],
  ['ㅁ', 'm', '머리', 'meori', 'head, hair'], ['ㅂ', 'b / p', '바다', 'bada', 'sea'], ['ㅅ', 's', '사랑', 'sarang', 'love'], ['ㅇ', 'silent / ng', '우유', 'uyu', 'milk'],
  ['ㅈ', 'j', '지도', 'jido', 'map'], ['ㅊ', 'ch', '치마', 'chima', 'skirt'], ['ㅋ', 'k', '카메라', 'kamera', 'camera'], ['ㅌ', 't', '토마토', 'tomato', 'tomato'],
  ['ㅍ', 'p', '포도', 'podo', 'grapes'], ['ㅎ', 'h', '하늘', 'haneul', 'sky']];
const VOWS = [['ㅏ', 'a', '아빠', 'appa', 'dad'], ['ㅑ', 'ya', '야구', 'yagu', 'baseball'], ['ㅓ', 'eo', '어머니', 'eomeoni', 'mother'], ['ㅕ', 'yeo', '여름', 'yeoreum', 'summer'],
  ['ㅗ', 'o', '오이', 'oi', 'cucumber'], ['ㅛ', 'yo', '요리', 'yori', 'cooking'], ['ㅜ', 'u', '우산', 'usan', 'umbrella'], ['ㅠ', 'yu', '유리', 'yuri', 'glass'],
  ['ㅡ', 'eu', '크다', 'keuda', 'big'], ['ㅣ', 'i', '이름', 'ireum', 'name']];
const COLORS = ['#c8243f', '#4f55c9', '#1d9a6c', '#d9822b'];

const d = (s) => s.c ? `M ${s.c[0]} ${s.c[1] - s.c[2]} A ${s.c[2]} ${s.c[2]} 0 0 0 ${s.c[0]} ${s.c[1] + s.c[2]} A ${s.c[2]} ${s.c[2]} 0 0 0 ${s.c[0]} ${s.c[1] - s.c[2]}` : 'M ' + s.map((p) => p.join(' ')).join(' L ');
const guides = `<line x1="0" y1="50" x2="100" y2="50" class="g"/><line x1="50" y1="0" x2="50" y2="100" class="g"/>`;
// one cell: mode 'grey' (trace), 'step' (strokes up to n, the last in colour), 'ink', 'empty'
function cell(k, mode, n = 0) {
  const S = J[k]; let body = '';
  if (mode === 'grey') body = S.map((s) => `<path d="${d(s)}" class="t"/>`).join('');
  if (mode === 'ink') body = S.map((s) => `<path d="${d(s)}" class="i"/>`).join('');
  if (mode === 'step') body = S.slice(0, n).map((s, i) => `<path d="${d(s)}" class="${i === n - 1 ? 'c' : 'i'}"/>`).join('');
  return `<svg class="cell" viewBox="0 0 100 100">${guides}${body}</svg>`;
}
function model(k) {
  const S = J[k];
  const strokes = S.map((s, i) => {
    const col = COLORS[i % 4];
    const start = s.c ? [s.c[0], s.c[1] - s.c[2]] : s[0];
    let arrow = '';
    if (!s.c) {
      const [a, b] = [s[s.length - 2], s[s.length - 1]]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      arrow = `<path d="M -7 -5 L 0 0 L -7 5" transform="translate(${b[0]} ${b[1]}) rotate(${ang})" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else arrow = `<path d="M 4 -5 L -2 0 L 4 5" transform="translate(${start[0] - 10} ${start[1] + 2}) rotate(-30)" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;
    // number just before the start, against the first direction (above a downward stroke, left of a rightward one)
    let dx = -1, dy = 0;
    if (!s.c) { const [a, b] = s; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); dx = (b[0] - a[0]) / L; dy = (b[1] - a[1]) / L; }
    const nx = Math.min(Math.max(start[0] - dx * 11, 6), 94), ny = Math.min(Math.max(start[1] - dy * 11, 6), 94);
    return [`<path d="${d(s)}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`, `${arrow}<circle cx="${nx}" cy="${ny}" r="6.5" fill="${col}"/><text x="${nx}" y="${ny + 3.2}" class="n">${i + 1}</text>`];
  });
  return `<svg class="model" viewBox="-6 -6 112 112">${strokes.map((x) => x[0]).join('')}${strokes.map((x) => x[1]).join('')}</svg>`;
}
function strokeRow([k, rom, word, wr, we], total = 9) {
  const n = J[k].length; const steps = Array.from({ length: n }, (_, i) => cell(k, 'step', i + 1));
  const greys = Array(n >= 4 ? 2 : 3).fill(cell(k, 'grey'));
  const empty = Array(Math.max(total - steps.length - greys.length, 1)).fill(cell(k, 'empty'));
  return `<div class="row"><div class="mbox">${model(k)}<div class="meta"><b>${k}</b><span>${esc(rom)}</span><small>${n} stroke${n > 1 ? 's' : ''}</small></div></div>
  <div class="right"><div class="ex"><b lang="ko">${word}</b> ${wr} · ${we}</div><div class="cells">${[...steps, ...greys, ...empty].join('')}</div></div></div>`;
}
// font-based rows (syllables, words): ink once, grey copies, empty boxes
const fcell = (t, cls) => `<div class="fc ${cls}"><svg viewBox="0 0 100 100">${guides}</svg>${t ? `<span lang="ko">${esc(t)}</span>` : ''}</div>`;
function wordRow(word, label, total = 10, greyN) {
  const syl = [...word.replace(/ /g, '')];
  const g = greyN ?? (syl.length === 1 ? 4 : syl.length >= 3 ? 1 : 2);
  const cells = [...syl.map((s) => fcell(s, 'ink'))];
  for (let i = 0; i < g; i++) syl.forEach((s) => cells.push(fcell(s, 'grey')));
  while (cells.length < total) cells.push(fcell('', ''));
  return `<div class="wrow"><div class="wl">${label}</div><div class="fcells" style="--n:${total}">${cells.slice(0, total).join('')}</div></div>`;
}

const head = (title, sub, first) => `<div class="top"><span class="logo"><i>K</i>chingu</span><span class="site">kchingu.net</span></div>
${first ? `<h1>${first}</h1>` : ''}<h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}`;
const foot = (txt, n, of) => `<div class="foot"><span>${txt}</span><span>${n} / ${of}</span></div>`;

const RULES = 'Start each stroke at the number, follow the arrow. Strokes go top to bottom, left to right. Write the coloured stroke, then trace the grey letters, then write on your own.';
const pAlphabet = (first) => [
  `${head('Consonants 1: ㄱ ~ ㅇ', RULES, first)}${CONS.slice(0, 8).map((r) => strokeRow(r)).join('')}`,
  `${head('Consonants 2: ㅈ ~ ㅎ', 'ㅊ and ㅎ start with a short tick on top. ㅇ is one circle, drawn counter-clockwise from the top. Some books and fonts write ㅈ and ㅊ with a separate top line (3 and 4 strokes): both are correct.')}${CONS.slice(8).map((r) => strokeRow(r)).join('')}
   <div class="tip"><b>Good to know:</b> ㅇ is silent at the start of a syllable (아 = "a") and sounds "ng" at the bottom (강 = "gang").</div>`,
  `${head('Vowels', 'Long line first for ㅏ ㅑ, short lines first for ㅓ ㅕ. For ㅗ ㅛ the short line comes first, for ㅜ ㅠ the long one.')}<div class="tight">${VOWS.map((r) => strokeRow(r)).join('')}</div>`,
];

const DOUBLE = [['ㄲ', 'kk', 'ㄱ + ㄱ'], ['ㄸ', 'tt', 'ㄷ + ㄷ'], ['ㅃ', 'pp', 'ㅂ + ㅂ'], ['ㅆ', 'ss', 'ㅅ + ㅅ'], ['ㅉ', 'jj', 'ㅈ + ㅈ']];
const COMP = [['ㅐ', 'ae', 'ㅏ + ㅣ'], ['ㅒ', 'yae', 'ㅑ + ㅣ'], ['ㅔ', 'e', 'ㅓ + ㅣ'], ['ㅖ', 'ye', 'ㅕ + ㅣ'], ['ㅘ', 'wa', 'ㅗ + ㅏ'], ['ㅙ', 'wae', 'ㅗ + ㅐ'],
  ['ㅚ', 'oe', 'ㅗ + ㅣ'], ['ㅝ', 'wo', 'ㅜ + ㅓ'], ['ㅞ', 'we', 'ㅜ + ㅔ'], ['ㅟ', 'wi', 'ㅜ + ㅣ'], ['ㅢ', 'ui', 'ㅡ + ㅣ']];
const VSET = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'];
const syl = (c, v) => { const ci = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.indexOf(c), vi = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.indexOf(v); return String.fromCharCode(0xac00 + (ci * 21 + vi) * 28); };
const SINO = [['일', 'il', '1'], ['이', 'i', '2'], ['삼', 'sam', '3'], ['사', 'sa', '4'], ['오', 'o', '5'], ['육', 'yuk', '6'], ['칠', 'chil', '7'], ['팔', 'pal', '8'], ['구', 'gu', '9'], ['십', 'sip', '10']];
const NATIVE = [['하나', 'hana', '1'], ['둘', 'dul', '2'], ['셋', 'set', '3'], ['넷', 'net', '4'], ['다섯', 'daseot', '5'], ['여섯', 'yeoseot', '6'], ['일곱', 'ilgop', '7'], ['여덟', 'yeodeol', '8'], ['아홉', 'ahop', '9'], ['열', 'yeol', '10']];
const FAN = [['사랑해', 'saranghae', 'I love you'], ['고마워', 'gomawo', 'thank you'], ['화이팅', 'hwaiting', 'you can do it!'], ['보고 싶어', 'bogo sipeo', 'I miss you'],
  ['생일 축하해', 'saengil chukhahae', 'happy birthday'], ['최고', 'choego', 'the best'], ['오빠', 'oppa', 'older brother (said by girls)'], ['언니', 'eonni', 'older sister (said by girls)'],
  ['막내', 'maknae', 'the youngest member'], ['응원해', 'eungwonhae', 'I support you']];
const lab = (k, r, e) => `<b lang="ko">${k}</b> ${esc(r)}${e ? ` · ${esc(e)}` : ''}`;

const pMore = [
  `${head('Double consonants & combined vowels', 'Double consonants are a doubled letter, said tense and sharp. Combined vowels are two vowels written as one.')}
   <div class="two"><div>${DOUBLE.map(([k, r, c]) => wordRow(k, lab(k, r, c), 6, 3)).join('')}</div><div>${COMP.slice(0, 5).map(([k, r, c]) => wordRow(k, lab(k, r, c), 6, 3)).join('')}</div></div>
   <div class="two">${[COMP.slice(5, 8), COMP.slice(8)].map((g) => `<div>${g.map(([k, r, c]) => wordRow(k, lab(k, r, c), 6, 3)).join('')}</div>`).join('')}</div>
   <div class="tip"><b>Sound tip:</b> ㅐ and ㅔ sound almost the same in today's Seoul speech ("e" as in "bed"). You learn which one a word uses by reading it.</div>`,
  `${head('The syllable chart', 'Every syllable is a block: consonant + vowel. Trace the grey syllables row by row and read them out loud: 가 갸 거 겨 고 교 구 규 그 기.')}
   <table class="chart"><tr><th></th>${VSET.map((v) => `<th>${v}</th>`).join('')}</tr>
   ${CONS.map(([c]) => `<tr><th>${c}</th>${VSET.map((v) => `<td>${fcell(syl(c, v), 'grey')}</td>`).join('')}</tr>`).join('')}</table>`,
  `${head('How syllable blocks work', 'Where the vowel goes decides the shape of the block. A consonant at the bottom is called 받침 (batchim).')}
   <div class="blocks">
     <div class="blk"><div class="shape s1"><i>C</i><i>V</i></div><b>Tall vowel</b><span>ㅏ ㅑ ㅓ ㅕ ㅣ sit on the right</span><em lang="ko">가 · 너 · 미</em></div>
     <div class="blk"><div class="shape s2"><i>C</i><i>V</i></div><b>Flat vowel</b><span>ㅗ ㅛ ㅜ ㅠ ㅡ sit underneath</span><em lang="ko">고 · 누 · 므</em></div>
     <div class="blk"><div class="shape s3"><i>C</i><i>V</i><i>B</i></div><b>With batchim</b><span>a consonant at the bottom</span><em lang="ko">한 · 글 · 강</em></div>
   </div>
   <p class="sub">Practise whole words. Trace, then write them on your own.</p>
   ${[['한국', 'hanguk', 'Korea'], ['한글', 'hangeul', 'the Korean alphabet'], ['친구', 'chingu', 'friend'], ['사랑', 'sarang', 'love'], ['노래', 'norae', 'song'], ['서울', 'seoul', 'Seoul'], ['김치', 'gimchi', 'kimchi'], ['행복', 'haengbok', 'happiness']]
     .map(([k, r, e]) => wordRow(k, lab(k, r, e), 12)).join('')}`,
  `${head('Numbers', 'Korean has two sets of numbers. Sino-Korean for prices, dates, phone numbers and minutes; native Korean for counting things, age and hours.')}
   <div class="two"><div><h3>Sino-Korean</h3>${SINO.map(([k, r, e]) => wordRow(k, lab(k, r, e), 6, 2)).join('')}</div>
   <div><h3>Native Korean</h3>${NATIVE.map(([k, r, e]) => wordRow(k, lab(k, r, e), 6, 1)).join('')}</div></div>
   <div class="tip"><b>Example:</b> 세 시 삼십 분 (se si samsip bun) = 3:30. The hour is native (세 = 셋), the minutes are Sino-Korean (삼십).</div>`,
  `${head('K-pop fan words', 'Ten words for fan letters, banners and comments. Trace, then write on your own.')}${FAN.map(([k, r, e]) => wordRow(k, lab(k, r, e), 12)).join('')}`,
  `${head('Write your name in Hangul', 'Korean spells foreign names by sound. There is often more than one accepted spelling.')}
   <table class="snd"><tr><th>Sound</th>${['b', 'ch', 'd', 'f', 'g', 'h', 'j', 'k', 'l / r', 'm', 'n', 'p', 's', 't', 'v', 'z'].map((s) => `<td>${s}</td>`).join('')}</tr>
   <tr><th>Letter</th>${['ㅂ', 'ㅊ', 'ㄷ', 'ㅍ', 'ㄱ', 'ㅎ', 'ㅈ', 'ㅋ', 'ㄹ', 'ㅁ', 'ㄴ', 'ㅍ', 'ㅅ', 'ㅌ', 'ㅂ', 'ㅈ'].map((s) => `<td>${s}</td>`).join('')}</tr></table>
   <p class="sub">Examples: Maria → 마리아 · Sofia → 소피아 · Emma → 엠마 · Daniel → 대니얼 · Lucas → 루카스 · Anna → 안나</p>
   ${wordRow('마리아', lab('마리아', 'Maria', ''))}${wordRow('소피아', lab('소피아', 'Sofia', ''))}
   <div class="lines"><p>My name in Hangul:</p><div class="fcells" style="--n:10">${Array(10).fill(fcell('', '')).join('')}</div>
   <p>My favourite's name:</p><div class="fcells" style="--n:10">${Array(10).fill(fcell('', '')).join('')}</div>
   <p>A birthday message: <span lang="ko">생일 축하해, ______!</span> (Happy birthday, ___!)</p><div class="fcells" style="--n:10">${Array(10).fill(fcell('', '')).join('')}</div>
   <p>A cheer: <span lang="ko">______ 화이팅!</span></p><div class="fcells" style="--n:10">${Array(10).fill(fcell('', '')).join('')}</div></div>`,
  `${head('Free writing grid', 'Copy a song line, a drama quote or your own message. Korean leaves a space between words.')}
   <div class="grid">${Array(10 * 13).fill(fcell('', '')).join('')}</div>`,
];

const CSS = `
@font-face{font-family:P;src:url('file://${F}/Pretendard-Regular.ttf');font-weight:400}
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
@page{size:A4;margin:0} *{box-sizing:border-box} body{margin:0;font-family:P;color:#1c1a1f}
.page{width:210mm;height:297mm;padding:11mm 13mm 0;position:relative;page-break-after:always;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:13pt}.logo i{font-style:normal;background:#c8243f;color:#fff;border-radius:2mm;padding:0 1.6mm;margin-right:1mm}.site{color:#726c76;font-weight:700;font-size:10pt}
h1{font-size:25pt;font-weight:900;margin:4mm 0 0;letter-spacing:-.02em} h2{font-size:16pt;font-weight:900;margin:3mm 0 1mm} h3{font-size:11pt;margin:1mm 0}
.sub{color:#c8243f;font-weight:600;font-size:9.5pt;margin:0 0 3mm;line-height:1.4}
.row{display:flex;gap:3mm;align-items:center;padding:2.6mm 0;border-bottom:1px solid #eee8ef}
.mbox{display:flex;align-items:center;gap:1.5mm;width:40mm;flex:none}.model{width:21mm;height:21mm;background:#faf8fb;border-radius:2mm}
.meta{display:flex;flex-direction:column;line-height:1.15}.meta b{font-size:17pt}.meta span{font-weight:700;color:#4f55c9;font-size:9pt}.meta small{color:#726c76;font-size:7.5pt}
.right{flex:1}.ex{font-size:8pt;color:#726c76;margin-bottom:.8mm}.ex b{color:#1c1a1f}
.cells{display:grid;grid-template-columns:repeat(9,1fr);border-left:1px solid #d9d3dc;border-top:1px solid #d9d3dc}.cell{width:100%;aspect-ratio:1;border-right:1px solid #d9d3dc;border-bottom:1px solid #d9d3dc;display:block}
.g{stroke:#e6e1e8;stroke-width:1;stroke-dasharray:4 4} .t{fill:none;stroke:#cfc9d3;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.i{fill:none;stroke:#1c1a1f;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}.c{fill:none;stroke:#c8243f;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.n{font:700 9px P;fill:#fff;text-anchor:middle}
.wrow{margin:1.2mm 0 2mm}.wl{font-size:8.5pt;color:#4f55c9;font-weight:700;margin-bottom:.6mm}.wl b{color:#1c1a1f;font-size:10pt}
.fcells,.grid{border-left:1px solid #d9d3dc;border-top:1px solid #d9d3dc}.fcells{display:grid;grid-template-columns:repeat(var(--n),1fr)}.fc{position:relative;aspect-ratio:1;border-right:1px solid #d9d3dc;border-bottom:1px solid #d9d3dc}
.fc svg{position:absolute;inset:0;width:100%;height:100%}.fc span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:var(--fs,20pt);line-height:1}
.fc.grey span{color:#c9c3cd}.fc.ink span{color:#1c1a1f}
.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm}.two .fc{--fs:17pt}
.chart{border-collapse:collapse;width:100%}.chart th{font-size:11pt;padding:.5mm 1mm;color:#4f55c9}.chart td{padding:0;width:9.4%}.chart .fc{--fs:15pt;border:1px solid #d9d3dc}.chart{border-spacing:0}
.blocks{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin:2mm 0 4mm}.blk{border:1.5px solid #e6e1e8;border-radius:3mm;padding:3mm;display:flex;flex-direction:column;gap:1mm;font-size:9pt}.blk em{font-style:normal;font-size:14pt}
.shape{width:22mm;height:22mm;display:grid;gap:1mm}.shape i{background:#f1eef8;border-radius:1mm;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;color:#4f55c9}
.s1{grid-template-columns:1fr 1fr}.s2{grid-template-rows:1fr 1fr}.s3{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}.s3 i:last-child{grid-column:1/3;background:#fde8ec;color:#c8243f}
.snd{border-collapse:collapse;margin:2mm 0;font-size:9.5pt}.snd td,.snd th{border:1px solid #e6e1e8;padding:1.2mm 1.6mm;text-align:center}.snd tr:last-child td{font-size:13pt}
.lines p{font-weight:700;font-size:9.5pt;margin:3mm 0 1mm}
.grid{display:grid;grid-template-columns:repeat(13,1fr);margin-top:4mm}.grid .fc{border-color:#e0d9e3}
.tight .row{padding:1.1mm 0}.tight .model{width:18mm;height:18mm}.tight .cells{width:92%}
.tip{margin-top:3mm;background:#f6f4fb;border-radius:2.5mm;padding:2.5mm 3.5mm;font-size:9pt;line-height:1.45}
.up{margin-top:3mm;border:2px solid #c8243f;border-radius:3mm;padding:3mm 4mm;font-size:9.5pt;line-height:1.45}.up b{color:#c8243f}
.foot{position:absolute;left:13mm;right:13mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8pt;color:#726c76;font-weight:600}
`;
const UPSELL = `<div class="up"><b>Want the full workbook?</b> 10 pages: these 3, plus double consonants and combined vowels, the full syllable chart, syllable blocks and batchim, numbers, K-pop fan words, writing your name, and a free writing grid. <b>kchingu.net/shop</b></div>`;

async function render(pages, out, previews) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.map((p) => `<section class="page">${p}</section>`).join('')}</body></html>`;
  const tmp = path.join(require('os').tmpdir(), 'kc-writing.html'); fs.writeFileSync(tmp, html);
  const b = await chromium.launch(); const page = await b.newPage();
  await page.goto('file://' + tmp, { waitUntil: 'networkidle' });
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
  // previews: screenshot single pages at 600 px wide
  await page.setViewportSize({ width: 794, height: 1123 });
  const secs = await page.$$('section.page');
  for (const [i, file] of previews) await secs[i].screenshot({ path: file, type: 'png' });
  await b.close(); console.log('wrote', path.relative(ROOT, out), pages.length, 'pages');
}

(async () => {
  const tmpd = require('os').tmpdir();
  const free = pAlphabet('Korean Writing Practice');
  const freePages = free.map((p, i) => p + (i === 2 ? UPSELL : '') + foot('Free to print and share · kchingu.net/free', i + 1, 3));
  await render(freePages, path.join(ROOT, 'public/guides/korean-writing-practice.pdf'), [[0, path.join(tmpd, 'kcw-free-1.png')]]);
  const all = [...pAlphabet('Hangul Writing Workbook'), ...pMore];
  const paid = all.map((p, i) => p + foot('Hangul Writing Workbook · kchingu.net · for personal use', i + 1, all.length));
  await render(paid, path.join(ROOT, 'products/hangul-writing-workbook.pdf'), [[0, path.join(tmpd, 'kcw-paid-1.png')], [4, path.join(tmpd, 'kcw-paid-5.png')]]);
})();
