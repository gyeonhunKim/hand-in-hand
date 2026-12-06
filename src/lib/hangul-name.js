// English / European / Asian names → Hangul, for /korean-name/.
// 1) a dictionary of common names and surnames (the usual Korean spellings, alternatives after "/");
// 2) otherwise a rule-based guess from the spelling (labelled "approximate" on the page).
// Runs in the browser; also importable from Node for tests.

const D = `
aaron:에런/아론 abigail:애비게일 adam:애덤/아담 adele:아델 adi:아디 adrian:에이드리언/아드리안 agnes:아그네스 agus:아구스 aisyah:아이샤 aiden:에이든 alan:앨런 albert:앨버트/알베르트 alejandra:알레한드라 alejandro:알레한드로 alex:알렉스 alexa:알렉사 alexander:알렉산더 alexandra:알렉산드라 alice:앨리스 alicia:알리시아 alina:알리나 alyssa:얼리사/앨리사 amanda:어맨다/아만다 amber:앰버 amelia:어밀리아/아멜리아 amy:에이미 ana:아나 andrea:안드레아 andrew:앤드루 andy:앤디 angel:에인절/엔젤 angela:앤절라/안젤라 angelica:안젤리카 anna:안나 anne:앤 annie:애니 anthony:앤서니 antonio:안토니오 aoi:아오이 april:에이프릴 ariana:아리아나 arthur:아서 ashley:애슐리 audrey:오드리 aurora:오로라 austin:오스틴 ava:에이바 ayu:아유
balazs:벌라주 bambam:뱀뱀 bayu:바유 bella:벨라 ben:벤 bence:벤체 benjamin:벤저민 beth:베스 bianca:비앙카 bob:밥 brandon:브랜던 brian:브라이언 brianna:브리애나 brooke:브룩 bruno:브루노 budi:부디
caleb:케일럽 camila:카밀라 carla:카를라 carlos:카를로스 carmen:카르멘 caroline:캐럴라인 catherine:캐서린 charles:찰스 charlie:찰리 charlotte:샬럿 chloe:클로이 chris:크리스 christian:크리스천/크리스티안 christina:크리스티나 christopher:크리스토퍼 claire:클레어 clara:클라라 claudia:클라우디아 cole:콜 connor:코너 cristina:크리스티나
daniel:대니얼/다니엘 daniela:다니엘라 danielle:대니엘/다니엘 david:데이비드/다비드 dewi:데위 dian:디안 diana:다이애나/디아나 diego:디에고 dina:디나 dora:도라 dylan:딜런
eddie:에디 edward:에드워드 eleanor:엘리너 elena:엘레나 eli:일라이 elias:엘리아스 elijah:일라이자 elisa:엘리사 elizabeth:엘리자베스 ella:엘라 ellie:엘리 emily:에밀리 emma:에마/엠마 eric:에릭 erik:에리크/에릭 erika:에리카 eszter:에스테르 ethan:이선 eva:에바 evan:에번 evelyn:에벌린
fajar:파자르 felix:펠릭스 fernanda:페르난다 finn:핀 fitri:피트리 frank:프랭크 freya:프레야
gabriel:게이브리얼/가브리엘 gabriela:가브리엘라 gemma:젬마 george:조지 gergo:게르게 gina:지나 giselle:지젤 giulia:줄리아 grace:그레이스 hailey:헤일리
hanna:한나 hannah:해나/한나 hanni:하니 harry:해리 haruka:하루카 haruto:하루토 hazel:헤이즐 heather:헤더 helen:헬렌 hina:히나 hugo:위고/휴고
ian:이언/이안 indah:인다 irene:아이린 isaac:아이작 isabel:이사벨 isabella:이사벨라 ivan:이반 ivy:아이비
jack:잭 jackson:잭슨 jacob:제이컵/제이콥 jade:제이드 jake:제이크 james:제임스 jan:얀 jane:제인 jasmine:재스민 jason:제이슨 javier:하비에르 jay:제이 jenna:제나 jennie:제니 jennifer:제니퍼 jenny:제니 jeremy:제러미 jessica:제시카 joan:조앤 joao:주앙 joe:조 johanna:요하나 john:존 johnny:조니/쟈니 jonas:요나스 jonathan:조너선 jordan:조던 jose:호세 joseph:조지프/조셉 joshua:조슈아 joy:조이 juan:후안 julia:율리아/줄리아 julian:줄리언 julie:줄리 justin:저스틴
kai:카이 karina:카리나 kate:케이트 katalin:커털린 katharina:카타리나 katherine:캐서린 katie:케이티 kayla:케일라 kelly:켈리 kenji:겐지 kevin:케빈 kim:킴 kyle:카일
lara:라라 laszlo:라슬로 laura:라우라/로라 lauren:로런/로렌 lea:레아 leah:리아 lena:레나 leo:레오 leon:레온 levente:레벤테 liam:리엄/리암 lia:리아 lili:릴리 lily:릴리 lina:리나 linh:린 lisa:리사 logan:로건 louis:루이스/루이 lucas:루카스 lucia:루시아 lucy:루시 luis:루이스 lukas:루카스 luke:루크 luna:루나
madison:매디슨 mae:메이 maria:마리아 mariana:마리아나 marie:마리 mark:마크 marco:마르코 marta:마르타 martin:마틴/마르틴 martina:마르티나 marton:마르톤 mary:메리 mate:마테 mateo:마테오 matthew:매슈/매튜 max:맥스/막스 maya:마야 megan:메건 mei:메이 melissa:멀리사/멜리사 mia:미아 michael:마이클 michelle:미셸 miguel:미겔 mila:밀라 minh:민 mio:미오 molly:몰리 monica:모니카
nadia:나디아 naoki:나오키 natalie:내털리/나탈리 nathan:네이선 nicholas:니컬러스/니콜라스 nicole:니콜 nina:니나 noah:노아 nora:노라 nur:누르
olivia:올리비아 oliver:올리버 oscar:오스카
pablo:파블로 patricia:퍼트리샤/파트리시아 patrick:패트릭 paul:폴/파울 paula:파울라 peter:피터 peti:페티 philip:필립 putri:푸트리
rachel:레이철 rebecca:리베카/레베카 reka:레카 ren:렌 rin:린 riko:리코 rina:리나 rizky:리즈키 robert:로버트 rose:로즈 rose:로즈 rosie:로지 ruby:루비 ryan:라이언
sakura:사쿠라 sam:샘 samantha:서맨사/사만다 samuel:새뮤얼 santiago:산티아고 sara:사라 sarah:세라/사라 sari:사리 scarlett:스칼릿 sean:숀 sebastian:서배스천/세바스티안 sienna:시에나 simon:사이먼/시몬 siti:시티 sofia:소피아 sophia:소피아 sophie:소피 sota:소타 stella:스텔라 stephanie:스테파니 steven:스티븐 susan:수전
takumi:다쿠미 taylor:테일러 thomas:토머스 tim:팀 timothy:티머시 tom:톰 tyler:타일러
valentina:발렌티나 vanessa:버네사/바네사 vernon:버논 victor:빅터 victoria:빅토리아 viktoria:빅토리아 vincent:빈센트 violet:바이올렛
wendy:웬디 william:윌리엄 winter:윈터 wulan:울란
yui:유이 yuki:유키 yuto:유토 zoe:조이 zofia:조피아 zsofia:조피아 zoltan:졸탄 zsuzsanna:주자나
adams:애덤스 anderson:앤더슨 baker:베이커 becker:베커 brown:브라운 choi:최 clark:클라크 davis:데이비스 fischer:피셔 garcia:가르시아 gonzalez:곤살레스 green:그린 harris:해리스 hernandez:에르난데스 hoffmann:호프만 horvath:호르바트 ito:이토 johnson:존슨 jones:존스 king:킹 kiss:키시 kobayashi:고바야시 kovacs:코바치 lewis:루이스 lopez:로페스 martinez:마르티네스 miller:밀러 molnar:몰나르 moore:무어 muller:뮐러 mueller:뮐러 nagy:너지 nakamura:나카무라 nguyen:응우옌 park:박 rodriguez:로드리게스 rossi:로시 russo:루소 santos:산투스 sato:사토 schmidt:슈미트 schneider:슈나이더 scott:스콧 silva:실바 smith:스미스 suzuki:스즈키 szabo:서보 takahashi:다카하시 tanaka:다나카 toth:토트 varga:버르거 wagner:바그너 walker:워커 watanabe:와타나베 weber:베버 white:화이트 williams:윌리엄스 wilson:윌슨 wright:라이트 yamamoto:야마모토 young:영
`;

export const DICT = {};
for (const pair of D.trim().split(/\s+/)) {
  const i = pair.indexOf(':');
  DICT[pair.slice(0, i)] = pair.slice(i + 1).split('/');
}

export const norm = (w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

// ---- Hangul composition ----
const L = { g: 0, kk: 1, n: 2, d: 3, r: 5, m: 6, b: 7, s: 9, ss: 10, '': 11, j: 12, ch: 14, k: 15, t: 16, p: 17, h: 18 };
const V = { a: 0, ae: 1, ya: 2, yae: 3, eo: 4, e: 5, yeo: 6, ye: 7, o: 8, wa: 9, wae: 10, oe: 11, yo: 12, u: 13, wo: 14, we: 15, wi: 16, yu: 17, eu: 18, ui: 19, i: 20 };
const T = { '': 0, k: 1, n: 4, l: 8, m: 16, p: 17, t: 19, ng: 21 };
const block = (l, v, t = '') => String.fromCharCode(0xac00 + (L[l] * 21 + V[v]) * 28 + T[t]);

// Consonant phoneme → initial jamo key
const INIT = { p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'g', f: 'p', v: 'b', s: 's', z: 'j', sh: 's', ch: 'ch', j: 'j', th: 's', m: 'm', n: 'n', ng: 'n', l: 'r', r: 'r', h: 'h', ts: 'ch' };
// Standalone consonant (no vowel after, can't be a final) → syllable
const ALONE = { p: '프', b: '브', t: '트', d: '드', k: '크', g: '그', f: '프', v: '브', s: '스', z: '즈', sh: '시', ch: '치', j: '지', th: '스', h: '', r: '', ts: '츠', l: '', m: '', n: '', ng: '' };

/** Spelling → list of phonemes: {c: consonant} or {v: vowel}. A rough English-first reading. */
function phonemes(w) {
  const out = []; const C = (c) => out.push({ c }); const Vw = (v) => out.push({ v });
  const isV = (ch) => 'aeiou'.includes(ch);
  let i = 0;
  // Silent letters at the start
  if (/^kn/.test(w)) i = 1; else if (/^wr/.test(w)) i = 1; else if (/^ps/.test(w)) i = 1;
  while (i < w.length) {
    const r = w.slice(i); const prev = w[i - 1] ?? ''; const end = (n) => i + n >= w.length;
    // magic e: vowel + one consonant + final e  (Kate, Mike, Rose, Luke, Pete)
    const magic = (v) => new RegExp(`^${v}[bcdfgklmnprstvz]e$`).test(r);
    let m;
    if ((m = /^(tch|sch)/.exec(r))) { C(m[1] === 'tch' ? 'ch' : 'sh'); i += 3; continue; }
    if (r.startsWith('sh')) { C('sh'); i += 2; continue; }
    if (r.startsWith('ch')) { C(i === 0 && /^chr|^chl/.test(r) ? 'k' : 'ch'); i += 2; continue; }
    if (r.startsWith('ph')) { C('f'); i += 2; continue; }
    if (r.startsWith('th')) { C('th'); i += 2; continue; }
    if (r.startsWith('ck')) { C('k'); i += 2; continue; }
    if (r.startsWith('gh')) { i += 2; continue; }
    if (r.startsWith('qu')) { C('k'); out.push({ c: 'w' }); i += 2; continue; }
    if (r.startsWith('wh')) { out.push({ c: 'w' }); i += 2; continue; }
    if (r.startsWith('ng') && !isV(w[i + 2] ?? '')) { C('ng'); i += 2; continue; }
    if (r.startsWith('tz') || r.startsWith('ts')) { C('ts'); i += 2; continue; }
    // vowel groups
    if (r.startsWith('ee') || r.startsWith('ea')) { Vw('i'); i += 2; continue; }
    if (r.startsWith('oo')) { Vw('u'); i += 2; continue; }
    if (r.startsWith('ai') || r.startsWith('ay')) { Vw('e'); Vw('i'); i += 2; continue; }
    if (r.startsWith('ey') && end(2)) { Vw('i'); i += 2; continue; }
    if (r.startsWith('ie') && end(2)) { Vw('i'); i += 2; continue; }
    if (r.startsWith('oe')) { Vw('o'); Vw('i'); i += 2; continue; }
    if (r.startsWith('oa')) { Vw('o'); i += 2; continue; }
    if (r.startsWith('oi') || r.startsWith('oy')) { Vw('o'); Vw('i'); i += 2; continue; }
    if (r.startsWith('ou') || r.startsWith('ow')) { Vw('a'); Vw('u'); i += 2; continue; }
    if (r.startsWith('au') || r.startsWith('aw')) { Vw('o'); i += 2; continue; }
    if (r.startsWith('ue') && end(2)) { Vw('u'); i += 2; continue; }
    if (r.startsWith('er') && (end(2) || !isV(w[i + 2]))) { Vw('eo'); i += 2; continue; }
    if (/^(ir|ur)/.test(r) && (end(2) || !isV(w[i + 2]))) { Vw('eo'); i += 2; continue; }
    if (r.startsWith('ar') && (end(2) || !isV(w[i + 2]))) { Vw('a'); i += 2; continue; }
    if (r.startsWith('or') && (end(2) || !isV(w[i + 2]))) { Vw('o'); i += 2; continue; }
    if (magic('a')) { Vw('e'); Vw('i'); i += 1; continue; }
    if (magic('i') || magic('y')) { Vw('a'); Vw('i'); i += 1; continue; }
    if (magic('o')) { Vw('o'); i += 1; continue; }
    if (magic('u')) { Vw('u'); i += 1; continue; }
    if (magic('e')) { Vw('i'); i += 1; continue; }
    const ch = w[i];
    if (ch === 'e' && end(1) && i > 1) { i++; continue; } // silent final e
    if (isV(ch)) {
      // closed syllable (vowel + consonant + consonant/end): a → ae, u → eo (Jack, Max, Duncan)
      const n1 = w[i + 1] ?? ''; const n2 = w[i + 2] ?? '';
      const closed = n1 && !isV(n1) && n1 !== 'y' && (!n2 || (!isV(n2) && n2 !== 'y'));
      // unstressed last syllable (Jordan 조던, Alan 앨런, Aiden 에이던): a/o/e before a final n, m, l or s → eo
      const lastSyl = !/[aeiouy]/.test(w.slice(i + 1)) && /[aeiouy]/.test(w.slice(0, i));
      if (lastSyl && closed && 'aoe'.includes(ch) && 'nmls'.includes(n1) && !n2) { Vw('eo'); i++; continue; }
      Vw(ch === 'a' ? (closed && i > 0 ? 'ae' : 'a') : ch === 'u' ? (closed && i > 0 ? 'eo' : 'u') : ch);
      i++; continue;
    }
    if (ch === 'y') {
      if (i === 0 && isV(w[1] ?? '')) out.push({ c: 'y' });
      else if (end(1)) Vw('i');
      else if (!isV(prev) && !isV(w[i + 1] ?? '')) { Vw('a'); Vw('i'); } // Tyler, Kyle
      else Vw('i');
      i++; continue;
    }
    if (ch === 'w') { if (isV(w[i + 1] ?? '')) out.push({ c: 'w' }); else Vw('u'); i++; continue; }
    if (ch === 'c') { C(w[i + 1] && 'eiy'.includes(w[i + 1]) ? 's' : 'k'); i++; continue; }
    if (ch === 'g') { C('ei'.includes(w[i + 1] ?? '') && i === 0 ? 'j' : 'g'); i++; continue; }
    if (ch === 'x') { C('k'); C('s'); i++; continue; }
    if (ch === 'q') { C('k'); i++; continue; }
    if (ch === w[i + 1] && !'aeiou'.includes(ch)) { // double consonant: keep one (ll handled later)
      C('lmn'.includes(ch) ? ch + ch : ch); i += 2; continue;
    }
    C(ch); i++;
  }
  return out;
}

const GLIDE = { y: { a: 'ya', ae: 'yae', eo: 'yeo', e: 'ye', o: 'yo', u: 'yu', i: 'i' }, w: { a: 'wa', ae: 'wae', eo: 'wo', e: 'we', o: 'wo', u: 'u', i: 'wi' } };
const SH = { a: 'ya', ae: 'yae', eo: 'yeo', e: 'ye', o: 'yo', u: 'yu', i: 'i', eu: 'i' };

/** Rule-based guess for one word. */
export function guess(word) {
  // silent h after a vowel (Hannah, Sarah), doubled a (Aaron)
  const w = norm(word).replace(/([aeiou])h(?![aeiou])/g, '$1').replace(/aa/g, 'a'); if (!w) return '';
  const ph = phonemes(w);
  let s = ''; let open = null; // last syllable still able to take a final: {l, v}
  const flush = (t = '') => { if (open) { s += block(open.l, open.v, t); open = null; } };
  for (let k = 0; k < ph.length; k++) {
    const p = ph[k]; const nx = ph[k + 1];
    if (p.v) { flush(); open = { l: '', v: p.v }; continue; }
    let c = p.c;
    if (c === 'y' || c === 'w') { // glide + vowel
      if (nx?.v) { flush(); open = { l: '', v: GLIDE[c][nx.v] ?? nx.v }; k++; } else { flush(); s += c === 'w' ? '우' : '이'; }
      continue;
    }
    if (nx && nx.c === 'w' && ph[k + 2]?.v) { // kw, sw… (Queen, Swan)
      flush(); const v = GLIDE.w[ph[k + 2].v] ?? ph[k + 2].v; open = { l: INIT[c] ?? '', v }; k += 2; continue;
    }
    if (c === 'll' || c === 'mm' || c === 'nn') { // Ella 엘라, Emma 엠마, Anna 안나: final + initial
      const f = c[0]; const fin = { l: 'l', m: 'm', n: 'n' }[f]; const ini = { l: 'r', m: 'm', n: 'n' }[f];
      if (open) { s += block(open.l, open.v, fin); open = null; } else s += ALONE[f] || '';
      if (nx?.v) { open = { l: ini, v: nx.v }; k++; }
      continue;
    }
    if (nx?.c === 'l' && ph[k + 2]?.v && !['l', 'r', 'm', 'n', 'ng', 'h'].includes(c)) { // Clara 클라라, Chloe 클로이
      flush(); s += block(INIT[c] ?? '', 'eu', 'l'); open = { l: 'r', v: ph[k + 2].v }; k += 2; continue;
    }
    if (nx?.v) {
      if (c === 'l' && open && k > 0) { s += block(open.l, open.v, 'l'); open = { l: 'r', v: nx.v }; k++; continue; } // intervocalic l doubles
      flush();
      const v = (c === 'sh' || c === 'j' || c === 'ch') && SH[nx.v] && c === 'sh' ? SH[nx.v] : nx.v;
      open = { l: INIT[c] ?? '', v }; k++; continue;
    }
    // consonant with no vowel after: final if possible, else its own syllable
    const finalOk = { m: 'm', n: 'n', ng: 'ng', l: 'l', k: 'k', p: 'p' }[c];
    const nextIsCons = !!nx;
    if (open && !open.t && finalOk && !(c === 'k' || c === 'p') ) { s += block(open.l, open.v, finalOk); open = null; continue; }
    if (open && (c === 'k' || c === 'p') && ['a', 'ae', 'e', 'i', 'o', 'eo', 'u'].includes(open.v) && (nextIsCons || k === ph.length - 1) && ph[k - 1]?.v) {
      s += block(open.l, open.v, finalOk); open = null; continue;
    }
    if (c === 'r' || c === 'h') { continue; } // r after a vowel / silent h: drop
    flush(); s += ALONE[c] ?? '';
  }
  flush();
  return s;
}

/** Whole name ("Anna Smith") → [{word, ko: [main, ...alts], known}] */
export function convert(name) {
  return name.trim().split(/[\s\-]+/).filter(Boolean).slice(0, 5).map((word) => {
    const k = norm(word); const hit = DICT[k];
    return { word, ko: hit ?? [guess(word)], known: !!hit };
  }).filter((x) => x.ko[0]);
}

// Romanization of a Hangul string (Revised Romanization, simplified), so readers see how it sounds.
const RL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const RV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const RT = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
export function romanize(ko) {
  return [...ko].map((c) => { const n = c.charCodeAt(0) - 0xac00; if (n < 0 || n > 11171) return c; return RL[Math.floor(n / 588)] + RV[Math.floor((n % 588) / 28)] + RT[n % 28]; }).join('-').replace(/l-r/g, 'l-l');
}
