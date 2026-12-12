// The trainee avatar is the owner's own pixel character (Gemini character sheet, cut into frames in
// public/game/trainee/sprites/{f,m}-{front0-3,act0-3,face0-3}.png). Outfits are put ON that character in the browser:
// - jacket, trousers and shoes are recoloured by colour masks (light blue jacket, navy trousers, light grey shoes),
//   keeping the original shading (only hue/saturation change, lightness is shifted), so it stays the same pixel art;
// - accessories are small pixel bitmaps drawn on the head (position found from the frame's top pixels).
// Results are cached per frame + outfit, so swapping clothes in the wardrobe is instant.

export interface Outfit { top: string; bottom: string; shoes: string; acc: string }
export type Frame = 'front0' | 'front1' | 'front2' | 'front3' | 'act0' | 'act1' | 'act2' | 'act3' | 'face0' | 'face1' | 'face2' | 'face3';

export const BASE = '/game/trainee/sprites/';
import HAIR from './hair.json';
/** new-style outfits ('fb3' = sprites/f-b3.png, humble 'h2' = sprites/{g}-h2.png): one bald body per outfit, hair (sprites/{g}-hair{n}.png) drawn on top */
export const isBody = (set?: string) => !!set && /^([fm]b|h)\d+$/.test(set);
const imgs = new Map<string, Promise<HTMLImageElement>>();
const cache = new Map<string, string>();

function loadImg(src: string) {
  if (!imgs.has(src)) imgs.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgs.get(src)!;
}
function hexHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return rgbHsl(r, g, b);
}
function rgbHsl(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
function hslRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

// pixel accessories: '.' = empty, letters = palette
const PAL: Record<string, string> = { y: '#ffd23f', o: '#e0a100', r: '#ff4f7b', p: '#ff8fc0', w: '#ffffff', k: '#2a2230', b: '#4f9dff', g: '#c9c9d6', s: '#fff6b0', l: '#b388ff' };
const ACC: Record<string, { rows: string[]; at: 'top' | 'side' | 'ears' | 'aura'; dy?: number }> = {
  crown: { at: 'top', dy: -3, rows: ['y...y...y', 'yy.yyy.yy', 'yyyyryyyy', 'ooooooooo'] },
  ribbon: { at: 'side', rows: ['rr...rr', 'rrr.rrr', '.rrprr.', 'rrr.rrr', 'rr...rr'] },
  pin: { at: 'side', rows: ['..y..', '.yyy.', 'yysyy', '.yyy.', 'y...y'] },
  cap: { at: 'top', rows: ['...kkkkkkk...', '.kkkkkkkkkkk.', 'kkkkkwwkkkkkk', 'kkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk'] },
  phones: { at: 'ears', rows: [] },
  aura: { at: 'aura', rows: [] },
};

async function headInfo(img: HTMLImageElement | HTMLCanvasElement) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let top = 0; outer: for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 0) { top = y; break outer; }
  // width of the head ~ 18% below the top
  const yy = Math.min(c.height - 1, top + Math.round(c.height * 0.14)); let l = c.width, r = 0;
  for (let i = 0; i < c.width; i++) if (d[(yy * c.width + i) * 4 + 3] > 0) { l = Math.min(l, i); r = Math.max(r, i); }
  return { top, l, r };
}

/** Returns a data URL of the frame wearing the outfit. colors: hex per slot from data.ts ('' = original). */
export async function dressed(g: 'f' | 'm', frame: Frame, colors: { top: string; bottom: string; shoes: string; set?: string; hair?: string }, acc: string): Promise<string> {
  if (isBody(colors.set)) return body(g, frame, colors.set!, colors.hair || `${g}1`, acc);
  const set = colors.set && colors.set !== 'none' ? colors.set : '';
  if (set) colors = { top: '', bottom: '', shoes: '', set }; // a drawn outfit set is used as it is
  const key = `${g}|${set}|${frame}|${colors.top}|${colors.bottom}|${colors.shoes}|${acc}`;
  if (cache.has(key)) return cache.get(key)!;
  const img = await loadImg(`${BASE}${g}-${set ? set + '-' : ''}${frame}.png`);
  const pad = Math.round(img.height / 14);
  const c = document.createElement('canvas'); c.width = img.width + pad * 2; c.height = img.height + pad;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; x.drawImage(img, pad, pad);
  const id = x.getImageData(0, 0, c.width, c.height), d = id.data, H = c.height;
  const face = frame.startsWith('face');
  const T = colors.top ? hexHsl(colors.top) : null, B = colors.bottom ? hexHsl(colors.bottom) : null, S = colors.shoes ? hexHsl(colors.shoes) : null;
  for (let p = 0; p < d.length; p += 4) {
    if (!d[p + 3]) continue;
    const [h, s, l] = rgbHsl(d[p] / 255, d[p + 1] / 255, d[p + 2] / 255);
    const y = (p / 4 / c.width) | 0;
    let t: [number, number, number] | null = null, ref = 0;
    if (g === 'm') {
      // boy sheet: navy varsity jacket (cream sleeves stay), black cargo pants, white sneakers
      if (T && h > 195 && h < 245 && s > 0.22 && l > 0.08 && l < 0.6 && (face || y < H * 0.76)) { t = T; ref = 0.3; }
      else if (B && !face && s < 0.16 && l < 0.3 && y > H * 0.7 && y < H * 0.93) { t = B; ref = 0.19; }
      else if (S && !face && s < 0.2 && l > 0.6 && y > H * 0.88) { t = S; ref = 0.82; }
    } else {
      // girl sheet: light blue varsity jacket, navy cargo jeans, white sneakers
      const lowBody = !face && y > H * 0.68; // below the jacket hem: light-blue pixels there are jeans highlights
      if (h > 185 && h < 240 && s > 0.25 && l > 0.5) { if (lowBody) { if (B) { t = B; ref = 0.55; } } else if (T) { t = T; ref = 0.65; } }
      if (!t && B && !face && h > 195 && h < 245 && s > 0.18 && l <= 0.5 && l > 0.12 && y > H * 0.64) { t = B; ref = 0.35; }
      else if (!t && T && !face && h > 195 && h < 245 && s > 0.2 && l <= 0.5 && l > 0.12 && y <= H * 0.64) { t = T; ref = 0.65; } // jacket shading
      else if (!t && S && !face && s < 0.2 && l > 0.6 && y > H * 0.86) { t = S; ref = 0.82; }
    }
    if (!t) continue;
    const nl = Math.max(0.03, Math.min(0.97, t[2] + (l - ref) * (t[2] > 0.85 || t[2] < 0.2 ? 0.6 : 1)));
    const [r, g2, b] = hslRgb(t[0], t[1], nl); d[p] = r; d[p + 1] = g2; d[p + 2] = b;
  }
  x.putImageData(id, 0, 0);
  await drawAcc(x, img, pad, acc, frame, c);
  const url = up(c);
  cache.set(key, url);
  return url;
}


async function drawAcc(x: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement, pad: number, acc: string, frame: string, c: HTMLCanvasElement) {
  const a = ACC[acc];
  if (a && !frame.startsWith('back')) {
    const hi = await headInfo(img);
    const cx = pad + (hi.l + hi.r) / 2, top = pad + hi.top, hw = hi.r - hi.l;
    const px = Math.max(2, Math.round(hw / 15));
    const draw = (rows: string[], ox: number, oy: number) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(Math.round(ox + i * px), Math.round(oy + j * px), px, px); } }));
    if (a.at === 'top') { const w = a.rows[0].length * px; draw(a.rows, cx - w / 2, top - a.rows.length * px + (acc === 'cap' ? px * 3 : px * 1.5)); }
    if (a.at === 'side') draw(a.rows, cx + hw * 0.18, top + px);
    if (a.at === 'ears') {
      const y0 = top + hw * 0.32; const band = px * 2;
      x.strokeStyle = PAL.p; x.lineWidth = band; x.beginPath(); x.arc(cx, y0, hw * 0.5, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      for (const sx of [cx - hw * 0.52, cx + hw * 0.52]) { x.fillStyle = PAL.p; x.fillRect(sx - px * 2.5, y0 - px * 2, px * 5, px * 7); x.fillStyle = PAL.w; x.fillRect(sx - px * 1.5, y0 - px, px * 2, px * 2); }
    }
    if (a.at === 'aura') {
      const spots = [[0.08, 0.2], [0.92, 0.15], [0.05, 0.55], [0.95, 0.5], [0.15, 0.85], [0.88, 0.8]];
      spots.forEach(([fx, fy], k) => draw(k % 2 ? ['.s.', 'sws', '.s.'] : ['..l..', '..s..', 'lswsl', '..s..', '..l..'], fx * c.width - px, fy * c.height));
    }
  }
}

/** new-style outfit: bald body + hair layer, aligned on the head (offsets measured when the sheets were cut: hair.json) */
async function body(g: 'f' | 'm', frame: Frame, set: string, hair: string, acc: string): Promise<string> {
  const face = frame.startsWith('face');
  const key = `B|${set}|${hair}|${acc}|${face ? 'face' : ''}`;
  if (cache.has(key)) return cache.get(key)!;
  const id = set[0] === 'h' ? `${g}-${set}` : `${set[0]}-${set.slice(1)}`; // fb3 → f-b3, h2 → f-h2 / m-h2
  const h = (HAIR.hair as Record<string, { dx: number; y: number }>)[hair] ? hair : `${g}1`;
  const [img, hi] = await Promise.all([loadImg(`${BASE}${id}.png`), loadImg(`${BASE}${h[0]}-hair${h.slice(1)}.png`)]);
  const off = (HAIR.hair as Record<string, { dx: number; y: number }>)[h], cx = (HAIR.bodies as Record<string, number>)[id] ?? img.width / 2;
  const pad = Math.round(img.height / 14) + 6;
  const c = document.createElement('canvas'); c.width = img.width + pad * 2; c.height = img.height + pad;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
  x.drawImage(img, pad, pad);
  x.drawImage(hi, Math.round(pad + cx + off.dx), pad + off.y);
  // accessories sit on the hair: find the head on the finished picture (it starts at 'pad' like the old frames)
  const flat = document.createElement('canvas'); flat.width = c.width - pad; flat.height = c.height - pad;
  flat.getContext('2d')!.drawImage(c, -pad, -pad);
  await drawAcc(x, flat, pad, acc, frame, c);
  let out: HTMLCanvasElement = c;
  if (face) { // close-up: head and shoulders
    const fh = Math.round(c.height * 0.52); out = document.createElement('canvas'); out.width = c.width; out.height = fh;
    out.getContext('2d')!.drawImage(c, 0, 0);
  }
  const url = up(out);
  cache.set(key, url);
  return url;
}

// Pixel sprites are blown up (to ~480 px) with hard edges here and the browser then scales them DOWN smoothly.
// That keeps every pixel the same size on screen (pixelated up-scaling at odd zoom levels makes some pixels
// wider than others, which looked mushy next to the background).
function up(src: HTMLCanvasElement | HTMLImageElement) {
  const UP = Math.max(1, Math.round(480 / src.height)); // ~480 px tall: 4x for the small old sprites, 2x for the new sheets
  const c = document.createElement('canvas'); c.width = src.width * UP; c.height = src.height * UP;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}
const crispCache = new Map<string, Promise<string>>();
/** a static sprite file (NPCs), blown up the same way as the player's sprite */
export function crisp(src: string): Promise<string> {
  if (!crispCache.has(src)) crispCache.set(src, loadImg(src).then(up).catch(() => src));
  return crispCache.get(src)!;
}
