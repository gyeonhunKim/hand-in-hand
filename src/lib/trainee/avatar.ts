// SD (about 2.5 heads) trainee avatar for /kpop-trainee/, drawn as layered SVG so every part can be swapped:
// back hair → legs/bottom → shoes → top (+ arms) → head/face → front hair → accessory.
// Parts are plain ids from data.ts; colours come from the look (skin, hair) or the item itself.
// Arms sit in <g class="arm-l|arm-r"> and the whole figure in <g class="av-body"> so CSS can make it dance.

export interface Look {
  skin: string; hairColor: string;
  hair: string; top: string; bottom: string; shoes: string; acc: string;
}

const OUT = '#3a2a2a';
const st = `stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + amt * 255))));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ---------- hair ----------
const HAIR_BACK: Record<string, (c: string) => string> = {
  long: (c) => `<path d="M33 70 C24 -2 136 -2 127 70 L134 150 Q118 162 104 154 Q80 166 56 154 Q42 162 26 150 Z" fill="${c}" ${st}/>`,
  bob: (c) => `<path d="M33 70 C24 -2 136 -2 127 70 L132 112 Q120 122 106 116 Q80 124 54 116 Q40 122 28 112 Z" fill="${c}" ${st}/>`,
  pony: (c) => `<path d="M118 40 C150 44 150 96 138 132 Q132 146 126 132 Q136 96 116 60 Z" fill="${c}" ${st}/><path d="M34 72 C26 0 134 0 126 72 Z" fill="${c}" ${st}/><circle cx="121" cy="44" r="6" fill="#ff6f9c" ${st}/>`,
  twin: (c) => `<path d="M30 52 C6 60 4 120 18 146 Q26 154 30 140 Q22 104 40 70 Z" fill="${c}" ${st}/><path d="M130 52 C154 60 156 120 142 146 Q134 154 130 140 Q138 104 120 70 Z" fill="${c}" ${st}/><path d="M34 72 C26 0 134 0 126 72 Z" fill="${c}" ${st}/><circle cx="34" cy="56" r="6" fill="#7bc8ff" ${st}/><circle cx="126" cy="56" r="6" fill="#7bc8ff" ${st}/>`,
  short: (c) => `<path d="M34 78 C24 -2 136 -2 126 78 L122 92 L38 92 Z" fill="${c}" ${st}/>`,
  wolf: (c) => `<path d="M33 76 C22 -4 138 -4 127 76 L130 112 L120 104 L116 120 L104 106 L80 112 L56 106 L44 120 L40 104 L30 112 Z" fill="${c}" ${st}/>`,
};
const HAIR_FRONT: Record<string, (c: string) => string> = {
  // straight bangs + side locks
  long: (c) => `<path d="M34 70 C28 2 132 2 126 70 Q116 52 104 58 Q94 46 80 56 Q66 46 56 58 Q44 52 34 70 Z" fill="${c}" ${st}/><path d="M34 64 Q30 96 38 122 Q44 108 44 70 Z" fill="${c}" ${st}/><path d="M126 64 Q130 96 122 122 Q116 108 116 70 Z" fill="${c}" ${st}/>`,
  bob: (c) => `<path d="M34 72 C28 2 132 2 126 72 Q118 58 108 60 L106 52 Q94 60 80 52 Q66 60 54 52 L52 60 Q42 58 34 72 Z" fill="${c}" ${st}/><path d="M34 66 Q30 92 36 108 Q44 98 46 72 Z" fill="${c}" ${st}/><path d="M126 66 Q130 92 124 108 Q116 98 114 72 Z" fill="${c}" ${st}/>`,
  pony: (c) => `<path d="M34 74 C28 0 132 0 126 70 Q110 44 82 48 Q60 52 46 66 Q40 66 34 74 Z" fill="${c}" ${st}/><path d="M36 68 Q32 90 38 104 Q44 92 44 72 Z" fill="${c}" ${st}/>`,
  twin: (c) => `<path d="M34 72 C28 2 132 2 126 72 Q116 54 104 60 Q94 48 80 58 Q66 48 56 60 Q44 54 34 72 Z" fill="${c}" ${st}/>`,
  // comma hair (side-swept)
  short: (c) => `<path d="M34 80 C26 0 134 0 126 72 Q112 44 86 52 Q72 60 66 52 Q56 64 44 60 Q40 72 34 80 Z" fill="${c}" ${st}/><path d="M86 52 Q100 62 96 74 Q108 64 104 50 Z" fill="${shade(c, 0.06)}" ${st}/>`,
  // curtain (centre part)
  wolf: (c) => `<path d="M34 80 C26 0 134 0 126 80 Q122 54 88 40 L80 50 L72 40 Q38 54 34 80 Z" fill="${c}" ${st}/><path d="M36 74 Q32 96 40 110 Q44 96 42 78 Z" fill="${c}" ${st}/><path d="M124 74 Q128 96 120 110 Q116 96 118 78 Z" fill="${c}" ${st}/>`,
};

// ---------- tops: body, arms (sleeve), details ----------
type TopDef = { body: string; sleeve: string | null; draw?: (b: string) => string; neck?: 'v' | 'round' | 'collar' | 'hood' };
const TOPS: Record<string, TopDef> = {
  tee: { body: '#ffffff', sleeve: 'short', neck: 'round' },
  varsity: { body: '#8fbde8', sleeve: '#f4efe4', neck: 'collar', draw: () => `<line x1="80" y1="122" x2="80" y2="170" ${st}/><circle cx="74" cy="134" r="1.8" fill="#fff"/><circle cx="74" cy="148" r="1.8" fill="#fff"/><circle cx="74" cy="162" r="1.8" fill="#fff"/><path d="M54 166 H106" stroke="#f4efe4" stroke-width="4"/><path d="M64 120 L80 134 L96 120" fill="#fff" ${st}/>` },
  hoodie: { body: '#f6a6c1', sleeve: '#f6a6c1', neck: 'hood', draw: () => `<path d="M66 150 H94 V162 H66 Z" fill="${shade('#f6a6c1', -0.06)}" ${st}/><line x1="74" y1="124" x2="72" y2="140" ${st}/><line x1="86" y1="124" x2="88" y2="140" ${st}/>` },
  sailor: { body: '#ffffff', sleeve: '#ffffff', neck: 'v', draw: () => `<path d="M58 118 L80 146 L102 118 L108 128 L80 156 L52 128 Z" fill="#2f4a8a" ${st}/><path d="M74 146 L80 158 L86 146 Z" fill="#e8445f" ${st}/>` },
  denim: { body: '#5b86c4', sleeve: '#5b86c4', neck: 'collar', draw: () => `<path d="M64 120 L80 136 L96 120" fill="#fff" ${st}/><line x1="80" y1="136" x2="80" y2="170" ${st}/><rect x="60" y="140" width="12" height="8" fill="none" ${st}/><rect x="88" y="140" width="12" height="8" fill="none" ${st}/>` },
  knit: { body: '#f2d48a', sleeve: '#f2d48a', neck: 'round', draw: () => `<path d="M56 136 H104 M56 150 H104" stroke="#e1b85c" stroke-width="3"/><path d="M60 162 l6-6 6 6 6-6 6 6 6-6 6 6 6-6" fill="none" stroke="#c98f3a" stroke-width="2"/>` },
  blazer: { body: '#2b2b3a', sleeve: '#2b2b3a', neck: 'v', draw: () => `<path d="M66 118 L80 150 L94 118" fill="#fff" ${st}/><path d="M76 132 L80 126 L84 132 L80 138 Z" fill="#e8445f"/><path d="M66 118 L74 146 L62 134 Z M94 118 L86 146 L98 134 Z" fill="#3e3e52" ${st}/><circle cx="80" cy="158" r="2" fill="#d9b44a"/>` },
  sequin: { body: '#c9a2ff', sleeve: null, neck: 'v', draw: () => { let s = ''; for (let y = 128; y < 170; y += 8) for (let x = 58 + ((y / 8) % 2) * 4; x < 104; x += 8) s += `<circle cx="${x}" cy="${y}" r="2.2" fill="${(x + y) % 3 ? '#fff6ff' : '#ffd86b'}" opacity=".9"/>`; return s; } },
  crop: { body: '#1f1f1f', sleeve: 'short', neck: 'round', draw: () => `<rect x="56" y="156" width="48" height="14" fill="#f7d7c4"/><path d="M66 134 l6 6 8-12 8 12 6-6" fill="none" stroke="#ff4f8b" stroke-width="3"/>` },
};
const TOP_FALLBACK = TOPS.tee;

// ---------- bottoms ----------
type BottomDef = { kind: 'pants' | 'shorts' | 'skirt' | 'pleats'; color: string; draw?: string };
const BOTTOMS: Record<string, BottomDef> = {
  jeans: { kind: 'pants', color: '#3e5f95', draw: `<path d="M64 176 Q70 182 76 176" fill="none" stroke="#c9a65a" stroke-width="1.6"/>` },
  cargo: { kind: 'pants', color: '#6f7a52', draw: `<rect x="60" y="190" width="12" height="10" fill="#5e6845" ${st}/><rect x="88" y="190" width="12" height="10" fill="#5e6845" ${st}/>` },
  pleated: { kind: 'pleats', color: '#3b3f6e' },
  tennis: { kind: 'pleats', color: '#ffffff' },
  shorts: { kind: 'shorts', color: '#d9c3a5' },
  leather: { kind: 'pants', color: '#1d1d22', draw: `<path d="M68 180 V208 M92 180 V208" stroke="#44444f" stroke-width="2"/>` },
  check: { kind: 'skirt', color: '#c7514e', draw: `<path d="M58 178 H102 M56 188 H104 M66 170 V196 M80 170 V198 M94 170 V196" stroke="#f1d36b" stroke-width="1.6" opacity=".9"/>` },
};

// ---------- shoes ----------
const SHOES: Record<string, string> = { sneakers: '#f7f7f7', boots: '#5a3b2a', loafers: '#2a1d1a', hightops: '#e8445f', platform: '#ffffff' };

// ---------- accessories (drawn last) ----------
const ACC: Record<string, (hair: string) => string> = {
  none: () => '',
  cap: () => `<path d="M30 60 C30 14 130 14 130 60 Z" fill="#1f1f1f" ${st}/><path d="M30 60 Q14 64 12 72 Q40 70 80 60 Z" fill="#1f1f1f" ${st}/><text x="84" y="48" font-size="16" font-weight="900" fill="#fff" text-anchor="middle" font-family="Arial">K</text>`,
  beret: () => `<path d="M40 40 C44 10 130 8 132 40 Q110 46 40 40 Z" fill="#c7514e" ${st}/><circle cx="92" cy="14" r="4" fill="#c7514e" ${st}/>`,
  phones: () => `<path d="M30 70 C28 8 132 8 130 70" fill="none" stroke="#f6a6c1" stroke-width="7"/><path d="M30 70 C28 8 132 8 130 70" fill="none" ${st}/><rect x="22" y="62" width="16" height="26" rx="7" fill="#f6a6c1" ${st}/><rect x="122" y="62" width="16" height="26" rx="7" fill="#f6a6c1" ${st}/>`,
  pin: () => `<path d="M114 42 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7-3.8 -7 3.8 1.5-7.5 -5.5-5 7.5-1 Z" fill="#ffd86b" ${st}/>`,
  glasses: () => `<circle cx="62" cy="80" r="11" fill="rgba(255,255,255,.15)" ${st}/><circle cx="98" cy="80" r="11" fill="rgba(255,255,255,.15)" ${st}/><path d="M73 80 Q80 76 87 80" fill="none" ${st}/>`,
  crown: () => `<path d="M52 34 L58 12 L70 26 L80 6 L90 26 L102 12 L108 34 Z" fill="#ffd86b" ${st}/><circle cx="80" cy="24" r="3" fill="#e8445f"/>`,
  mic: () => `<path d="M34 86 Q40 108 62 104" fill="none" stroke="#333" stroke-width="2.4"/><circle cx="62" cy="104" r="3.5" fill="#333"/>`,
};

export function avatarSvg(look: Look, opts: { mood?: 'smile' | 'happy' | 'wow' | 'tired' | 'plain'; cls?: string; id?: string } = {}): string {
  const skin = look.skin || '#f7d7c4';
  const skinS = shade(skin, -0.08);
  const hc = look.hairColor || '#2b2222';
  const top = TOPS[look.top] || TOP_FALLBACK;
  const bot = BOTTOMS[look.bottom] || BOTTOMS.jeans;
  const shoe = SHOES[look.shoes] || SHOES.sneakers;
  const mood = opts.mood || 'smile';

  // legs (skin) under shorts/skirts
  const bareLegs = bot.kind !== 'pants';
  let legs = '';
  if (bareLegs) legs = `<rect x="62" y="176" width="15" height="38" rx="6" fill="${skin}" ${st}/><rect x="83" y="176" width="15" height="38" rx="6" fill="${skin}" ${st}/>`;
  let bottom = '';
  if (bot.kind === 'pants') bottom = `<path d="M56 166 H104 L102 214 H82 L80 186 L78 214 H58 Z" fill="${bot.color}" ${st}/>`;
  else if (bot.kind === 'shorts') bottom = `<path d="M56 166 H104 L106 192 H82 L80 182 L78 192 H54 Z" fill="${bot.color}" ${st}/>`;
  else if (bot.kind === 'skirt') bottom = `<path d="M57 166 H103 L112 198 Q80 204 48 198 Z" fill="${bot.color}" ${st}/>`;
  else bottom = `<path d="M57 166 H103 L114 196 L106 200 L100 196 L94 200 L87 196 L80 200 L73 196 L66 200 L60 196 L54 200 L46 196 Z" fill="${bot.color}" ${st}/><path d="M66 170 L60 196 M80 170 V200 M94 170 L100 196" stroke="${shade(bot.color, -0.15)}" stroke-width="1.6"/>`;
  bottom += bot.draw || '';

  const shoeH = look.shoes === 'boots' ? 18 : look.shoes === 'platform' ? 14 : 10;
  const sy = 224 - shoeH;
  const shoes = `<path d="M56 ${sy} H78 V224 Q66 228 52 224 Q52 ${sy + 2} 56 ${sy} Z" fill="${shoe}" ${st}/><path d="M82 ${sy} H104 Q108 ${sy + 2} 108 224 Q94 228 82 224 Z" fill="${shoe}" ${st}/>` +
    (look.shoes === 'hightops' ? `<path d="M58 ${sy + 4} H76 M84 ${sy + 4} H102" stroke="#fff" stroke-width="2"/>` : '') +
    (look.shoes === 'platform' ? `<path d="M52 220 H78 M82 220 H108" stroke="#d6c1ff" stroke-width="3"/>` : '');

  // arms: sleeve colour or bare
  const sleeve = top.sleeve === 'short' ? top.body : top.sleeve;
  const arm = (side: 'l' | 'r') => {
    const x = side === 'l' ? 44 : 104; // arm rect x
    const ox = side === 'l' ? 54 : 106;
    const sleeveRect = top.sleeve === 'short'
      ? `<rect x="${x}" y="120" width="13" height="40" rx="6" fill="${skin}" ${st}/><rect x="${x - 1}" y="118" width="15" height="16" rx="6" fill="${sleeve}" ${st}/>`
      : sleeve ? `<rect x="${x}" y="120" width="13" height="40" rx="6" fill="${sleeve}" ${st}/>` : `<rect x="${x}" y="120" width="13" height="40" rx="6" fill="${skin}" ${st}/>`;
    return `<g class="arm arm-${side}" style="transform-origin:${ox}px 124px">${sleeveRect}<circle cx="${x + 6.5}" cy="163" r="7" fill="${skin}" ${st}/></g>`;
  };

  let neckDetail = '';
  if (top.neck === 'round') neckDetail = `<path d="M70 118 Q80 128 90 118" fill="none" ${st}/>`;
  if (top.neck === 'hood') neckDetail = `<path d="M60 120 Q80 140 100 120 Q96 112 80 116 Q64 112 60 120 Z" fill="${shade(top.body, -0.08)}" ${st}/>`;
  const torso = `<path d="M56 118 Q80 112 104 118 L106 170 H54 Z" fill="${top.body}" ${st}/>${neckDetail}${top.draw ? top.draw(top.body) : ''}`;

  const eyes = mood === 'happy'
    ? `<path d="M56 80 Q62 72 68 80" fill="none" stroke="${OUT}" stroke-width="3"/><path d="M92 80 Q98 72 104 80" fill="none" stroke="${OUT}" stroke-width="3"/>`
    : mood === 'tired'
      ? `<path d="M56 80 H68 M92 80 H104" stroke="${OUT}" stroke-width="3"/>`
      : `<ellipse cx="62" cy="80" rx="6" ry="7.5" fill="#2a1b1b"/><ellipse cx="98" cy="80" rx="6" ry="7.5" fill="#2a1b1b"/><circle cx="64" cy="77" r="2.4" fill="#fff"/><circle cx="100" cy="77" r="2.4" fill="#fff"/><circle cx="60" cy="83" r="1.1" fill="#fff"/><circle cx="96" cy="83" r="1.1" fill="#fff"/>`;
  const mouth = mood === 'wow' ? `<ellipse cx="80" cy="96" rx="4" ry="5" fill="#c4505a" ${st}/>`
    : mood === 'happy' ? `<path d="M72 92 Q80 102 88 92 Z" fill="#c4505a" ${st}/>`
      : mood === 'tired' ? `<path d="M75 96 Q80 93 85 96" fill="none" ${st}/>`
        : mood === 'plain' ? `<path d="M76 95 H84" ${st}/>` : `<path d="M74 93 Q80 99 86 93" fill="none" ${st}/>`;
  const face = `${eyes}<ellipse cx="54" cy="91" rx="6" ry="3.5" fill="#ff9aa8" opacity=".55"/><ellipse cx="106" cy="91" rx="6" ry="3.5" fill="#ff9aa8" opacity=".55"/>${mouth}`;

  const hb = (HAIR_BACK[look.hair] || HAIR_BACK.short)(hc);
  const hf = (HAIR_FRONT[look.hair] || HAIR_FRONT.short)(hc);
  const acc = (ACC[look.acc] || ACC.none)(hc);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 232" class="${opts.cls || 'av'}"${opts.id ? ` id="${opts.id}"` : ''} role="img">
<ellipse cx="80" cy="226" rx="34" ry="5" fill="rgba(0,0,0,.18)"/>
<g class="av-body">
${hb}
${legs}${bottom}${shoes}
${arm('l')}${arm('r')}
<rect x="73" y="104" width="14" height="16" fill="${skinS}" ${st}/>
${torso}
<ellipse cx="34" cy="80" rx="6" ry="8" fill="${skin}" ${st}/><ellipse cx="126" cy="80" rx="6" ry="8" fill="${skin}" ${st}/>
<ellipse cx="80" cy="68" rx="46" ry="43" fill="${skin}" ${st}/>
${face}
${hf}
${acc}
</g></svg>`;
}
