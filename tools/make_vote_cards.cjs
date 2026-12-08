// Monthly fan vote result cards (/vote/) for Instagram, TikTok, X, Threads. Text only: no celebrity photos, no AI images.
//
// Run (on the 1st, after the season resets at 00:00 UTC):
//   node tools/make_vote_cards.cjs --fetch                       → reads last month's top 3 from https://kchingu.net/api/votes
//   node tools/make_vote_cards.cjs --data docs/promo/vote-results/2026-12.json   → from a saved snapshot
//   node tools/make_vote_cards.cjs --data docs/promo/vote-results/sample.json    → design preview (cards get a SAMPLE stamp)
// Output: public/promo-img/vote-<month>/{en,ko}/story-<board>.png (1080x1920), square-<board>.png (1080x1080),
//         story-all.png / square-all.png (the four winners), and docs/promo/vote-results/<month>.md (captions with
//         fandom hashtags and UTM links) + <month>.json (the snapshot used). Monthly steps: docs/promo/vote-results/README.md.
//
// Facts on a card: names, fandom names (src/data/idol-groups.json), vote share. It is a fun fan poll, never "official".
// Colours are design accents only (inspired by fan colours); never caption them as a group's official colour.
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const F = path.join(ROOT, 'node_modules/pretendard/dist/public/static/alternative');
const groups = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/idol-groups.json'), 'utf8'));
const stars = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/stars.json'), 'utf8'));

const BOARDS = ['boy-groups', 'girl-groups', 'male-stars', 'female-stars'];
const LABEL = {
  en: { 'boy-groups': 'Boy group of the month', 'girl-groups': 'Girl group of the month', 'male-stars': 'Male star of the month', 'female-stars': 'Female star of the month' },
  ko: { 'boy-groups': '이달의 보이그룹', 'girl-groups': '이달의 걸그룹', 'male-stars': '이달의 남자 스타', 'female-stars': '이달의 여자 스타' },
};
const SHORT = { en: { 'boy-groups': 'Boy group', 'girl-groups': 'Girl group', 'male-stars': 'Male star', 'female-stars': 'Female star' }, ko: { 'boy-groups': '보이그룹', 'girl-groups': '걸그룹', 'male-stars': '남자 스타', 'female-stars': '여자 스타' } };
// Design accents per group id (stars use their group's accent; actors and unknowns use the board default).
const ACCENT = {
  bts: '#7a4fc4', seventeen: '#e8a0b4', 'stray-kids': '#c8102e', enhypen: '#2f3557', txt: '#5aa9e6', ateez: '#f26b38',
  'nct-127': '#b6e63e', 'nct-dream': '#b6e63e', treasure: '#4aa3df', riize: '#ff8a3d', boynextdoor: '#2d6cdf', tws: '#8fd3fe',
  'monsta-x': '#5b2a86', exo: '#c0c0c8', shinee: '#5fd3c4', bigbang: '#f5c518', p1harmony: '#e23b3b',
  blackpink: '#f7a7c0', twice: '#ff5fa2', aespa: '#a78bfa', ive: '#e0344f', 'le-sserafim': '#1f2a44', newjeans: '#3b82f6',
  itzy: '#ff4d8d', 'i-dle': '#d63384', illit: '#ffb3c7', babymonster: '#d71e3c', 'kiss-of-life': '#c81d4e', nmixx: '#2563eb',
  'red-velvet': '#ff6b6b', stayc: '#ff9ec7', mamamoo: '#4caf50', katseye: '#111827', 'girls-generation': '#e8559a',
};
const BOARD_ACCENT = { 'boy-groups': '#3b5bdb', 'girl-groups': '#e64980', 'male-stars': '#1c7ed6', 'female-stars': '#d6336c' };

// ---------- data ----------
const args = process.argv.slice(2); const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const findItem = (board, id) => {
  const list = board.endsWith('groups') ? groups[board] : stars[board];
  const it = list.find((x) => x.id === id);
  if (!it) return { id, name: id, ko: id, fandom: null, group: null };
  if (board.endsWith('groups')) return { ...it, group: it };
  const group = it.type === 'idol' ? [...groups['boy-groups'], ...groups['girl-groups']].find((g) => g.name === it.en_known) : null;
  return { ...it, fandom: group ? group.fandom : null, group };
};
async function fetchSnapshot() {
  const base = arg('--base') || 'https://kchingu.net';
  const snap = { month: null, boards: {} };
  for (const b of BOARDS) {
    const r = await fetch(`${base}/api/votes?board=${b}`, { headers: { 'User-Agent': 'kchingu-vote-cards', 'Accept-Language': 'en' } });
    if (!r.ok) throw new Error(`${b}: HTTP ${r.status}`);
    const j = await r.json();
    snap.month = j.prevMonth;
    snap.boards[b] = { total: typeof j.prevTotal === 'number' ? j.prevTotal : null, top: j.prev };
  }
  return snap;
}

// ---------- look ----------
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ink = (hex) => (lum(hex) > 0.36 ? '#1c1a1f' : '#ffffff');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const monthName = (m, lang) => { const [y, mo] = m.split('-').map(Number); return lang === 'ko' ? `${y}년 ${mo}월` : new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const nextMonthName = (m, lang) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo, 1)); return lang === 'ko' ? `${d.getUTCMonth() + 1}월` : d.toLocaleDateString('en', { month: 'long', timeZone: 'UTC' }); };
const share = (votes, total) => (total ? `${(Math.round((votes / total) * 1000) / 10).toFixed(1)}%` : null);
const nm = (it, lang) => (lang === 'ko' ? it.ko : it.name);
const sub = (it, lang) => (lang === 'ko' ? it.name : it.ko);

const css = `
@font-face{font-family:P;src:url('file://${F}/Pretendard-SemiBold.ttf');font-weight:600}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Bold.ttf');font-weight:700}
@font-face{font-family:P;src:url('file://${F}/Pretendard-ExtraBold.ttf');font-weight:800}
@font-face{font-family:P;src:url('file://${F}/Pretendard-Black.ttf');font-weight:900}
*{box-sizing:border-box;word-break:keep-all}html,body{margin:0}
.c{position:relative;overflow:hidden;font-family:P,sans-serif;background:var(--a);color:var(--i)}
.c:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 85% 8%,rgba(255,255,255,.28),transparent 45%),radial-gradient(circle at 0% 100%,rgba(0,0,0,.18),transparent 55%)}
.in{position:relative;height:100%;display:flex;flex-direction:column}
.kick{display:flex;align-items:center;gap:16px;font-weight:800;letter-spacing:.5px;opacity:.92}
.kick .dot{width:14px;height:14px;border-radius:50%;background:var(--i)}
.crown{font-weight:900;letter-spacing:-2px;line-height:1}
.panel{background:#fffdfb;color:#1c1a1f;border-radius:44px;box-shadow:0 30px 70px rgba(0,0,0,.18)}
.r1 .ko{font-weight:800;color:#8a8290}
.pct{font-weight:900;color:var(--a2);font-variant-numeric:tabular-nums;letter-spacing:-2px;line-height:1}
.fan{display:inline-block;background:var(--a);color:var(--i);font-weight:800;border-radius:999px}
.bar{height:22px;border-radius:99px;background:#efe9e4;overflow:hidden}.bar i{display:block;height:100%;background:var(--a2);border-radius:99px}
.row{display:grid;align-items:center;border-top:3px solid #efe9e4}
.row .n{font-weight:900;color:#b3abb6}.row b{font-weight:900}.row small{font-weight:700;color:#8a8290}
.row .p{font-weight:900;text-align:right;font-variant-numeric:tabular-nums}
.foot{font-weight:700}
.logo{font-weight:900}.logo i{font-style:normal;background:var(--i);color:var(--a);border-radius:10px;padding:0 10px;margin-right:4px}
.note{font-weight:600;opacity:.8}
.stamp{position:absolute;top:44%;left:-10%;width:120%;text-align:center;transform:rotate(-18deg);font:900 190px P;color:rgba(255,0,0,.33);letter-spacing:20px;z-index:9;pointer-events:none}
/* story 1080x1920 */
.story{width:1080px;height:1920px}.story .in{padding:120px 80px 90px}
.story .kick{font-size:38px}.story .crown{font-size:104px;margin:40px 0 14px}.story .mon{font-size:46px;font-weight:800;opacity:.9}
.story .panel{margin-top:80px;padding:68px 60px 44px}
.story .r1 .rk{font-size:40px;font-weight:900;color:var(--a2)}.story .r1 .name{font-size:112px;font-weight:900;letter-spacing:-3px;line-height:1.02;margin:10px 0 6px}
.story .r1 .ko{font-size:50px}.story .r1 .meta{display:flex;justify-content:space-between;align-items:flex-end;margin:36px 0 22px}
.story .pct{font-size:136px}.story .fan{font-size:36px;padding:12px 26px}
.story .row{grid-template-columns:70px 1fr 170px;gap:16px;padding:40px 0 34px;font-size:48px}.story .row:first-of-type{margin-top:40px}
.story .row .bar{grid-column:2/4;height:14px;margin-top:-6px}
.story .foot{margin-top:auto;font-size:44px;line-height:1.35}.story .foot .cta{font-size:52px;font-weight:900}
.story .bot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:36px}.story .logo{font-size:44px}.story .note{font-size:26px;text-align:right}
/* square 1080x1080 */
.square{width:1080px;height:1080px}.square .in{padding:72px 72px 60px}
.square .kick{font-size:30px}.square .crown{font-size:70px;margin:22px 0 0}
.square .panel{margin:auto 0;padding:44px 46px 20px}
.square .r1{display:grid;grid-template-columns:1fr auto;align-items:end;gap:20px;padding-bottom:18px}.square .r1 .name{font-size:82px;font-weight:900;letter-spacing:-2px;line-height:1.02}
.square .r1 .ko{font-size:36px;margin-top:6px}.square .pct{font-size:96px;text-align:right}.square .fan{font-size:28px;padding:8px 20px;margin-top:16px}
.square .row{grid-template-columns:54px 1fr 140px;gap:12px;padding:20px 0;font-size:36px}.square .row:first-of-type{margin-top:26px}
.square .bot{display:flex;justify-content:space-between;align-items:flex-end}.square .logo{font-size:36px}.square .foot{font-size:32px;text-align:right;line-height:1.3}
/* all four winners */
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.tile{border-radius:36px;background:var(--t);color:var(--ti);position:relative;overflow:hidden}
.tile .lb{font-weight:800;opacity:.9}.tile .nm{font-weight:900;letter-spacing:-1.5px;line-height:1.02}.tile .ko{font-weight:800;opacity:.75}.tile .tp{font-weight:900;font-variant-numeric:tabular-nums;position:absolute}
.story .grid{margin-top:70px}.story .tile{padding:40px 36px;height:480px}.story .tile .lb{font-size:32px}.story .tile .nm{font-size:66px;margin-top:26px}.story .tile .ko{font-size:34px;margin-top:8px}.story .tile .tp{font-size:66px;left:36px;bottom:34px}.story .tile .fd{position:absolute;right:30px;bottom:44px;font-size:28px;font-weight:800;opacity:.85}
.square .grid{margin:auto 0;gap:22px}.square .tile{padding:28px 28px;height:330px}.square .tile .lb{font-size:24px}.square .tile .nm{font-size:48px;margin-top:16px}.square .tile .ko{font-size:26px;margin-top:4px}.square .tile .tp{font-size:46px;left:28px;bottom:22px}.square .tile .fd{display:none}
`;

function T(lang) {
  return lang === 'ko'
    ? { kick: 'KChingu 팬 투표 결과', winner: '1위', thanks: (f) => (f ? `${f} 여러분 축하해요! 🎉` : '팬 여러분 축하해요! 🎉'), open: (m) => `${m} 시즌 투표 시작!`, how: '하루 한 표 · kchingu.net/vote', note: '재미로 하는 팬 투표 · 공식 차트 아님', votes: (n) => `${n.toLocaleString('ko')}표`, all: '이달의 1위' }
    : { kick: 'KChingu FAN VOTE RESULTS', winner: '#1', thanks: (f) => (f ? `Congrats, ${f}! 🎉` : 'Congrats, fans! 🎉'), open: (m) => `${m} season is open!`, how: 'Vote daily · kchingu.net/vote', note: 'A fun fan poll · not an official chart', votes: (n) => `${n.toLocaleString('en')} votes`, all: 'Winners' };
}
const accentOf = (board, it) => ACCENT[it.group?.id] || BOARD_ACCENT[board];
const vars = (a) => `--a:${a};--i:${ink(a)};--a2:${lum(a) > 0.36 ? '#1c1a1f' : a}`;

function boardCard(fmt, lang, month, board, data, sample) {
  const t = T(lang); const top = data.top.map((x) => ({ ...x, it: findItem(board, x.item) })); const w = top[0];
  if (!w) return null;
  const a = accentOf(board, w.it); const val = (x) => share(x.votes, data.total) || t.votes(x.votes);
  const rows = top.slice(1).map((x, i) => `<div class="row"><span class="n">${i + 2}</span><span><b>${esc(nm(x.it, lang))}</b> <small>${esc(sub(x.it, lang))}</small></span><span class="p">${esc(val(x))}</span>${fmt === 'story' && data.total ? `<span class="bar"><i style="width:${Math.max(3, (x.votes / data.total) * 100)}%"></i></span>` : ''}</div>`).join('');
  const fan = w.it.fandom ? `<span class="fan">${esc(lang === 'ko' ? `팬덤 ${w.it.fandom}` : `Fandom: ${w.it.fandom}`)}</span>` : '';
  const head = `<div class="kick"><span class="dot"></span>${esc(t.kick)}</div><div class="crown">👑 ${esc(LABEL[lang][board])}</div>`;
  const stamp = sample ? '<div class="stamp">SAMPLE</div>' : '';
  if (fmt === 'story') {
    return `<div class="c story" style="${vars(a)}">${stamp}<div class="in">${head}<div class="mon">${esc(monthName(month, lang))}</div>
      <div class="panel"><div class="r1"><div class="rk">${t.winner}</div><div class="name">${esc(nm(w.it, lang))}</div><div class="ko">${esc(sub(w.it, lang))}</div>
      <div class="meta">${fan || '<span></span>'}<span class="pct">${esc(val(w))}</span></div>${data.total ? `<div class="bar"><i style="width:${(w.votes / data.total) * 100}%"></i></div>` : ''}</div>${rows}</div>
      <div class="foot">${esc(t.thanks(w.it.fandom))}<br><span class="cta">${esc(t.open(nextMonthName(month, lang)))}</span><br>${esc(t.how)}</div>
      <div class="bot"><span class="logo"><i>K</i>Chingu</span><span class="note">${esc(t.note)}</span></div></div></div>`;
  }
  return `<div class="c square" style="${vars(a)}">${stamp}<div class="in">${head}
    <div class="panel"><div class="r1"><div><div class="name">${esc(nm(w.it, lang))}</div><div class="ko">${esc(sub(w.it, lang))}</div>${fan}</div><span class="pct">${esc(val(w))}</span></div>${rows}</div>
    <div class="bot"><span class="logo"><i>K</i>Chingu</span><span class="foot">${esc(monthName(month, lang))} · ${esc(t.how)}<br><span class="note">${esc(t.note)}</span></span></div></div></div>`;
}

function allCard(fmt, lang, month, snap, sample) {
  const t = T(lang); const a = '#1c1a1f';
  const tiles = BOARDS.map((b) => { const d = snap.boards[b]; const x = d?.top?.[0]; if (!x) return ''; const it = findItem(b, x.item); const c = accentOf(b, it);
    return `<div class="tile" style="--t:${c};--ti:${ink(c)}"><div class="lb">${esc(SHORT[lang][b])}</div><div class="nm">${esc(nm(it, lang))}</div><div class="ko">${esc(sub(it, lang))}</div><div class="tp">${esc(share(x.votes, d.total) || t.votes(x.votes))}</div>${it.fandom ? `<div class="fd">${esc(it.fandom)}</div>` : ''}</div>`; }).join('');
  const stamp = sample ? '<div class="stamp">SAMPLE</div>' : '';
  const head = `<div class="kick"><span class="dot"></span>${esc(t.kick)}</div><div class="crown">👑 ${esc(monthName(month, lang))}</div>`;
  return fmt === 'story'
    ? `<div class="c story" style="${vars(a)}">${stamp}<div class="in">${head}<div class="mon">${esc(t.all)}</div><div class="grid">${tiles}</div>
       <div class="foot"><span class="cta">${esc(t.open(nextMonthName(month, lang)))}</span><br>${esc(t.how)}</div>
       <div class="bot"><span class="logo"><i>K</i>Chingu</span><span class="note">${esc(t.note)}</span></div></div></div>`
    : `<div class="c square" style="${vars(a)}">${stamp}<div class="in">${head}<div class="grid">${tiles}</div>
       <div class="bot"><span class="logo"><i>K</i>Chingu</span><span class="foot">${esc(t.how)}<br><span class="note">${esc(t.note)}</span></span></div></div></div>`;
}

// ---------- captions ----------
const tag = (s) => { const t = String(s || '').replace(/[^\p{L}\p{N}_]/gu, ''); return t.length >= 3 && !/^\d+$/.test(t) ? `#${t}` : null; };
const utm = (src, month, content) => `https://kchingu.net/vote/?utm_source=${src}&utm_medium=social&utm_campaign=vote-${month}&utm_content=${content}`;
function captions(month, snap, sample) {
  const out = [`# Fan vote result cards: ${monthName(month, 'en')}${sample ? ' (SAMPLE, do not post)' : ''}`, '',
    `Images: \`public/promo-img/vote-${month}/{en,ko}/\` → after deploy https://kchingu.net/promo-img/vote-${month}/en/story-all.png etc.`,
    'Story = 9:16 (IG/TikTok/YT Shorts still, Stories). Square = 1:1 (IG feed carousel, X, Threads). Post order suggestion: square-all first, then one card per board.',
    'Rules: fun fan poll, never "official"; no celebrity photos; colours are design accents (do not call them official colours). IG/TikTok: link in bio = the ig/tiktok UTM link.', ''];
  const winners = BOARDS.map((b) => ({ b, d: snap.boards[b], x: snap.boards[b]?.top?.[0] })).filter((w) => w.x);
  const line = (lang, w) => { const it = findItem(w.b, w.x.item); const s = share(w.x.votes, w.d.total); return lang === 'ko' ? `${SHORT.ko[w.b]}: ${it.ko}${s ? ` (${s})` : ''}` : `${SHORT.en[w.b]}: ${it.name}${s ? ` (${s})` : ''}`; };
  const tagsFor = (list) => [...new Set(list.flatMap(({ b, x }) => { const it = findItem(b, x.item); return [tag(it.name), tag(it.fandom), it.group && it.group !== it ? tag(it.group.name) : null]; }).filter(Boolean))];
  const base = ['#kpop', '#kpopvote', '#fanvote', '#kchingu'];
  const nx = { en: nextMonthName(month, 'en'), ko: nextMonthName(month, 'ko') };
  // all four
  const allTags = [...tagsFor(winners), ...base].join(' ');
  out.push('## All four winners (square-all / story-all)', '', '**EN (Instagram / TikTok)**', '```',
    `👑 Your ${monthName(month, 'en')} winners on the KChingu fan vote!`, '', ...winners.map((w) => line('en', w)), '',
    `Thank you to every fandom that voted every day 💜 The ${nx.en} season is open now: one vote per name, every day.`, `Who are you voting for? 👇`, '', `🗳️ Vote: link in bio · kchingu.net/vote`, '(A fun fan poll, not an official chart.)', '', allTags, '```', '',
    `IG link in bio: ${utm('instagram', month, 'all')}`, `TikTok link in bio: ${utm('tiktok', month, 'all')}`, '',
    '**EN (X / Threads, ≤280 chars)**', '```', `👑 ${monthName(month, 'en')} fan vote winners:`, ...winners.map((w) => line('en', w)), '', `${nx.en} voting is open 🗳️ ${utm('x', month, 'all')}`, tagsFor(winners).slice(0, 3).join(' ') + ' #kpop', '```', '',
    '**KO (Instagram)**', '```', `👑 KChingu 팬 투표 ${monthName(month, 'ko')} 결과!`, '', ...winners.map((w) => line('ko', w)), '', `매일 투표해 준 모든 팬덤 고마워요 💜 ${nx.ko} 시즌 투표가 지금 시작됐어요. 이름마다 하루 한 표!`, '', '🗳️ 투표: 프로필 링크 · kchingu.net/vote', '(재미로 하는 팬 투표이며 공식 차트가 아니에요.)', '', allTags, '```', '');
  // per board
  for (const w of winners) {
    const it = findItem(w.b, w.x.item); const s = share(w.x.votes, w.d.total); const tags = [...tagsFor([w]), ...base].join(' ');
    const r23 = w.d.top.slice(1).map((x, i) => { const o = findItem(w.b, x.item); const p = share(x.votes, w.d.total); return `${i + 2}. ${o.name}${p ? ` (${p})` : ''}`; });
    out.push(`## ${LABEL.en[w.b]}: ${it.name} (story-${w.b} / square-${w.b})`, '', '**EN**', '```',
      `👑 ${LABEL.en[w.b]}, ${monthName(month, 'en')}: ${it.name}${s ? ` with ${s} of the votes` : ''}!`, ...r23, '',
      `${it.fandom ? `Congrats, ${it.fandom}! You showed up every day 🎉` : 'Congrats to every fan who voted 🎉'} ${nx.en} starts from zero, so it's anyone's crown again.`, '', '🗳️ Vote daily: link in bio · kchingu.net/vote', '(A fun fan poll, not an official chart.)', '', tags, '```',
      `X: \`${LABEL.en[w.b]} (${monthName(month, 'en')}): ${it.name}${s ? ` ${s}` : ''} 👑 ${nx.en} voting is open → ${utm('x', month, w.b)} ${tagsFor([w]).slice(0, 2).join(' ')}\``, '',
      '**KO**', '```', `👑 ${monthName(month, 'ko')} ${LABEL.ko[w.b]}: ${it.ko}${s ? ` (${s})` : ''}!`, `${it.fandom ? `${it.fandom} 여러분 축하해요 🎉` : '투표해 준 팬 여러분 축하해요 🎉'} ${nx.ko} 시즌은 0표부터 다시 시작!`, '', '🗳️ 하루 한 표: 프로필 링크 · kchingu.net/vote', '', tags, '```',
      `Link: ${utm('instagram', month, w.b)}`, '');
  }
  return out.join('\n');
}

// ---------- main ----------
(async () => {
  const dataPath = arg('--data');
  const snap = args.includes('--fetch') ? await fetchSnapshot() : dataPath ? JSON.parse(fs.readFileSync(path.resolve(dataPath), 'utf8')) : null;
  if (!snap) { console.error('Use --fetch or --data <file.json>'); process.exit(1); }
  const month = arg('--month') || snap.month; const sample = !!snap.sample;
  if (!/^\d{4}-\d{2}$/.test(month || '')) throw new Error('month missing (yyyy-MM)');
  if (!BOARDS.some((b) => snap.boards[b]?.top?.length)) { console.error(`No votes for ${month}: nothing to make.`); process.exit(2); }
  const tagName = sample ? 'sample' : month;
  const outDir = path.join(ROOT, 'public/promo-img', `vote-${tagName}`);
  const docDir = path.join(ROOT, 'docs/promo/vote-results'); fs.mkdirSync(docDir, { recursive: true });
  if (!sample) fs.writeFileSync(path.join(docDir, `${month}.json`), JSON.stringify({ month, boards: snap.boards }, null, 2) + '\n');
  fs.writeFileSync(path.join(docDir, `${tagName}.md`), captions(month, snap, sample) + '\n');

  const browser = await chromium.launch(); const page = await browser.newPage({ deviceScaleFactor: 1 });
  let n = 0;
  for (const lang of ['en', 'ko']) {
    const dir = path.join(outDir, lang); fs.mkdirSync(dir, { recursive: true });
    const jobs = [];
    for (const fmt of ['story', 'square']) {
      jobs.push([`${fmt}-all`, fmt, allCard(fmt, lang, month, snap, sample)]);
      for (const b of BOARDS) if (snap.boards[b]?.top?.length) jobs.push([`${fmt}-${b}`, fmt, boardCard(fmt, lang, month, b, snap.boards[b], sample)]);
    }
    for (const [name, fmt, html] of jobs) {
      if (!html) continue;
      const [w, h] = fmt === 'story' ? [1080, 1920] : [1080, 1080];
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(dir, `${name}.png`), clip: { x: 0, y: 0, width: w, height: h } });
      n++;
    }
  }
  await browser.close();
  console.log(`${n} cards → ${path.relative(ROOT, outDir)}/, captions → docs/promo/vote-results/${tagName}.md`);
})().catch((e) => { console.error(e); process.exit(1); });
