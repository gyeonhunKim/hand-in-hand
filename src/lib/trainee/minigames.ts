// Mini-games for /kpop-trainee/: dance (rhythm arrows on the beat) and vocal (hold to raise your pitch, follow the line).
// Music is synthesised with WebAudio (our own simple beats), so there is nothing to license or download.
// Both games use the AudioContext clock, so notes stay in sync with the sound even on slow phones.
// Higher stats make the timing / pitch windows a little wider; each song's chart is fixed (seeded), so practice pays off.
import type { Song } from './data';

export interface GameResult { acc: number; maxCombo: number; perfect: number; great: number; miss: number; quit?: boolean }
export interface GameOpts {
  host: HTMLElement;          // empty element; the game fills it
  song: Song;
  stat: number;               // dance or vocal stat
  muted: boolean;
  labels: Record<string, string>;
  onCombo?: (combo: number, judge: 'perfect' | 'great' | 'miss') => void;
}

let AC: AudioContext | null = null;
export function audio(): AudioContext {
  if (!AC) AC = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (AC.state !== 'running') { AC.resume().catch(() => {}); unlockIOS(); }
  return AC;
}
// iPhone: Web Audio is silent while the ring/silent switch is on, and only starts inside a real tap (click/touchend).
// Asking for the 'playback' audio session (Safari 17+) and playing a tiny silent <audio> in the tap makes the page
// a media player, so the game is heard like a video would be. Called from audio(), i.e. from tap handlers.
let silent: HTMLAudioElement | null = null;
function unlockIOS() {
  try { const as = (navigator as any).audioSession; if (as && as.type !== 'playback') as.type = 'playback'; } catch {}
  try {
    if (!silent) {
      // 0.05 s of silence, 8 kHz mono WAV
      const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o: number, t: string) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
      silent = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
      silent.setAttribute('playsinline', ''); silent.loop = false;
    }
    silent.play().catch(() => {});
  } catch {}
}

function prng(seed: number) { // mulberry32
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// ---------- tiny synth ----------
let noiseBuf: AudioBuffer | null = null;
function noise(ac: AudioContext) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return noiseBuf;
}
function kick(ac: AudioContext, out: AudioNode, t: number) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
}
function hiss(ac: AudioContext, out: AudioNode, t: number, len: number, vol: number, hp: number) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise(ac); f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len + 0.02);
}
function tone(ac: AudioContext, out: AudioNode, t: number, len: number, freq: number, vol: number, type: OscillatorType = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
  return o;
}
// I–V–vi–IV in the song's key (semitones from C)
const PROG = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];

function backing(ac: AudioContext, out: AudioNode, t0: number, bpm: number, bars: number, key: number, busy: number) {
  const beat = 60 / bpm;
  for (let b = 0; b < bars; b++) {
    const chord = PROG[b % 4].map((n) => n + key);
    const bt = t0 + b * 4 * beat;
    for (const n of chord) tone(ac, out, bt, beat * 3.8, mtof(60 + n), 0.035, 'triangle');
    for (let i = 0; i < 4; i++) {
      const t = bt + i * beat;
      if (i % 2 === 0 || busy > 1) kick(ac, out, t);
      if (i % 2 === 1) hiss(ac, out, t, 0.16, 0.28, 1200);
      hiss(ac, out, t + beat / 2, 0.04, 0.12, 7000);
      tone(ac, out, t, beat * 0.45, mtof(36 + chord[0]), 0.16, 'sawtooth');
      if (busy > 2) hiss(ac, out, t + beat / 4, 0.03, 0.06, 8000);
    }
  }
}

function sizeCanvas(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const x = cv.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { x, w: r.width, h: r.height };
}

function rr(x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number, r: number) {
  x.beginPath(); if ((x as any).roundRect) (x as any).roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h);
}

// ---------- juice: particles, shake, flashes, punchy hit / miss sounds ----------
type Particle = { x: number; y: number; vx: number; vy: number; life: number; born: number; color: string; size: number; star?: boolean };
function burst(list: Particle[], X: number, Y: number, color: string, n: number, speed: number, star = false) {
  const now = performance.now();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
    list.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 380 + Math.random() * 320, born: now, color, size: 2 + Math.random() * 4, star: star && i % 3 === 0 });
  }
}
function drawParticles(x: CanvasRenderingContext2D, list: Particle[], dt: number) {
  const now = performance.now();
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i], age = now - p.born;
    if (age > p.life) { list.splice(i, 1); continue; }
    p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - age / p.life; x.globalAlpha = a; x.fillStyle = p.color;
    if (p.star) { x.font = `${Math.round(p.size * 4)}px system-ui`; x.fillText('✦', p.x, p.y); }
    else x.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  x.globalAlpha = 1;
}
function shake(el: HTMLElement, px: number, ms: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-px}px,${px / 2}px)` }, { transform: `translate(${px}px,${-px / 2}px)` }, { transform: `translate(${-px / 2}px,0)` }, { transform: 'translate(0,0)' }], { duration: ms, easing: 'ease-out' }); } catch {}
}
function buzz() { try { navigator.vibrate?.(35); } catch {} }
/** hit: bright note + noise snap (+ sub thump on PERFECT) */
function hitSound(ac: AudioContext, out: AudioNode, freq: number, perfect: boolean) {
  const t = ac.currentTime;
  tone(ac, out, t, 0.16, freq, 0.13, 'square');
  tone(ac, out, t, 0.22, freq * 2, 0.05, 'triangle');
  hiss(ac, out, t, 0.05, perfect ? 0.35 : 0.22, 3000);
  if (perfect) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.09); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g).connect(out); o.start(t); o.stop(t + 0.14); }
}
/** miss: detuned falling buzz + dull thud */
function missSound(ac: AudioContext, out: AudioNode) {
  const t = ac.currentTime;
  for (const d of [0, 18]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3); }
  hiss(ac, out, t, 0.12, 0.18, 300);
}
/** combo milestone: quick rising arpeggio */
function fanfare(ac: AudioContext, out: AudioNode, base: number) {
  const t = ac.currentTime;
  [0, 4, 7, 12].forEach((n, i) => tone(ac, out, t + i * 0.055, 0.22, mtof(base + n), 0.09, 'square'));
}
function vignette(x: CanvasRenderingContext2D, w: number, h: number, color: string, a: number) {
  if (a <= 0) return;
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color.replace('A', String(a)));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}

// =====================================================================
// DANCE: 4 lanes, arrows fall to the line on the beat.
// =====================================================================
export function runDance(o: GameOpts): Promise<GameResult> {
  const { host, song, labels: L } = o;
  const ARROWS = ['◀', '▼', '▲', '▶'];
  const COLORS = ['#ff5fa2', '#4fb3ff', '#3fd98a', '#ffb547'];
  host.innerHTML = `<div class="mg-top"><span class="mg-song">🎵 ${L.songName}</span><button type="button" class="mg-quit" aria-label="${L.quit}">✕</button></div>
  <canvas class="mg-cv" aria-label="${L.danceAria}"></canvas>
  <div class="mg-pads">${ARROWS.map((a, i) => `<button type="button" class="mg-pad" data-lane="${i}" style="--c:${COLORS[i]}" aria-label="${a}">${a}</button>`).join('')}</div>
  <p class="mg-help">${L.danceHelp}</p>`;
  const cv = host.querySelector<HTMLCanvasElement>('.mg-cv')!;
  let { x, w, h } = sizeCanvas(cv);
  const ac = audio(); const master = ac.createGain(); master.gain.value = o.muted ? 0 : 0.6; master.connect(ac.destination);

  // chart
  const R = prng(hash(song.id));
  const beat = 60 / song.bpm, bars = 9, lead = 4; // 1 count-in bar + 8 bars of notes
  const p8 = [0.12, 0.3, 0.5][song.level - 1], pDouble = [0, 0.06, 0.12][song.level - 1], p16 = [0, 0.03, 0.08][song.level - 1];
  type Note = { t: number; lane: number; hit: boolean; judged: boolean };
  const notes: Note[] = [];
  let last = 1;
  const pickLane = () => { let l = Math.floor(R() * 4); if (l === last && R() < 0.6) l = (l + 1 + Math.floor(R() * 3)) % 4; last = l; return l; };
  for (let i = lead * 2; i < bars * 8 - 2; i++) { // 8th grid
    const onBeat = i % 2 === 0;
    if (onBeat ? R() < 0.92 : R() < p8) {
      const t = i * beat / 2; const l = pickLane();
      notes.push({ t, lane: l, hit: false, judged: false });
      if (onBeat && R() < pDouble) notes.push({ t, lane: (l + 2) % 4, hit: false, judged: false });
      if (R() < p16) notes.push({ t: t + beat / 4, lane: pickLane(), hit: false, judged: false });
    }
  }
  const lean = Math.min(1, o.stat / 100);
  const WIN_P = 0.05 + 0.035 * lean, WIN_G = 0.11 + 0.05 * lean, travel = 1.7 - song.level * 0.18;
  const t0 = ac.currentTime + 0.6;
  backing(ac, master, t0, song.bpm, bars, song.key, song.level);
  // count-in clicks
  for (let i = 0; i < 4; i++) tone(ac, master, t0 + i * beat, 0.08, i ? 880 : 1320, 0.12, 'square');
  const end = t0 + bars * 4 * beat + 0.4;

  let combo = 0, maxCombo = 0, perfect = 0, great = 0, miss = 0;
  let flash: { text: string; color: string; at: number; big?: boolean } | null = null;
  const laneFlash = [0, 0, 0, 0], laneMiss = [0, 0, 0, 0];
  const parts: Particle[] = [], rings: { x: number; y: number; at: number; color: string }[] = [];
  let missAt = 0, milestoneAt = 0, milestone = 0;
  const hitPos = (lane: number) => { const lw = w / 4; return { X: lane * lw + lw / 2, Y: h - 46 }; };
  const scale = [60, 62, 64, 67, 69, 72, 74, 76].map((m) => m + song.key);

  function judge(j: 'perfect' | 'great' | 'miss', lane = -1) {
    const now = performance.now();
    if (j === 'miss') {
      const broke = combo >= 5;
      miss++; combo = 0; flash = { text: broke ? `${L.miss} 💔` : L.miss, color: '#ff4d6d', at: now };
      missAt = now; if (lane >= 0) laneMiss[lane] = now;
      shake(cv, broke ? 9 : 6, 260); missSound(ac, master); buzz();
    } else {
      combo++; maxCombo = Math.max(maxCombo, combo); if (j === 'perfect') perfect++; else great++;
      flash = { text: j === 'perfect' ? L.perfect : L.great, color: j === 'perfect' ? '#ff4fa0' : '#38b6ff', at: now };
      if (lane >= 0) {
        const { X, Y } = hitPos(lane);
        burst(parts, X, Y, COLORS[lane], j === 'perfect' ? 18 : 10, j === 'perfect' ? 420 : 300, j === 'perfect');
        rings.push({ x: X, y: Y, at: now, color: j === 'perfect' ? '#ffffff' : COLORS[lane] });
        if (j === 'perfect') shake(cv, 2, 90);
      }
      if (combo % 10 === 0) { milestone = combo; milestoneAt = now; fanfare(ac, master, scale[0] + 12); burst(parts, w / 2, h * 0.5, '#ffe066', 30, 520, true); }
    }
    o.onCombo?.(combo, j);
  }
  function press(lane: number) {
    const now = ac.currentTime - t0; laneFlash[lane] = performance.now();
    let best: Note | null = null, bd = 9;
    for (const n of notes) { if (n.judged || n.lane !== lane) continue; const d = Math.abs(n.t - now); if (d < bd) { bd = d; best = n; } if (n.t - now > WIN_G) break; }
    if (best && bd <= WIN_G) {
      const pf = bd <= WIN_P; best.judged = best.hit = true; judge(pf ? 'perfect' : 'great', lane);
      hitSound(ac, master, mtof(scale[(lane * 2 + combo) % scale.length] + 12), pf);
    } else {
      // tapping with nothing there: small dull tick + lane goes red, no penalty
      laneMiss[lane] = performance.now(); tone(ac, master, ac.currentTime, 0.05, 140, 0.06, 'square');
    }
  }

  return new Promise((resolve) => {
    let raf = 0, done = false, lastT = performance.now();
    const pads = [...host.querySelectorAll<HTMLButtonElement>('.mg-pad')];
    const onPad = (e: PointerEvent) => { e.preventDefault(); const l = Number((e.currentTarget as HTMLElement).dataset.lane); press(l); };
    pads.forEach((p) => p.addEventListener('pointerdown', onPad));
    const KEYS: Record<string, number> = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, d: 0, f: 1, j: 2, k: 3, D: 0, F: 1, J: 2, K: 3 };
    const onKey = (e: KeyboardEvent) => { if (e.key in KEYS) { e.preventDefault(); if (!e.repeat) { press(KEYS[e.key]); pads[KEYS[e.key]].classList.add('on'); setTimeout(() => pads[KEYS[e.key]].classList.remove('on'), 90); } } };
    addEventListener('keydown', onKey);
    const onResize = () => ({ x, w, h } = sizeCanvas(cv));
    addEventListener('resize', onResize);
    const finish = (quit = false) => {
      if (done) return; done = true; cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
      master.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => master.disconnect(), 400);
      const total = notes.length || 1;
      resolve({ acc: (perfect + great * 0.7) / total, maxCombo, perfect, great, miss: total - perfect - great, quit });
    };
    host.querySelector('.mg-quit')!.addEventListener('click', () => finish(true));

    const frame = () => {
      const now = ac.currentTime - t0;
      // misses
      for (const n of notes) if (!n.judged && now - n.t > WIN_G) { n.judged = true; judge('miss', n.lane); }
      // draw
      x.clearRect(0, 0, w, h);
      const lw = w / 4, hitY = h - 46, pxs = (hitY + 30) / travel;
      for (let i = 0; i < 4; i++) {
        x.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.09)'; x.fillRect(i * lw, 0, lw, h);
        const f = Math.max(0, 1 - (performance.now() - laneFlash[i]) / 180);
        if (f > 0) { x.fillStyle = COLORS[i] + Math.round(f * 90).toString(16).padStart(2, '0'); x.fillRect(i * lw, 0, lw, h); }
        const fm = Math.max(0, 1 - (performance.now() - laneMiss[i]) / 260);
        if (fm > 0) { x.fillStyle = `rgba(255,40,80,${fm * 0.35})`; x.fillRect(i * lw, 0, lw, h); }
      }
      // beat pulse on the hit line
      const bp = ((now / beat) % 1 + 1) % 1, pulse = now > 0 ? Math.max(0, 1 - bp * 3) : 0;
      x.fillStyle = `rgba(255,255,255,${0.35 + pulse * 0.4})`; x.fillRect(0, hitY - 2, w, 4);
      for (let i = 0; i < 4; i++) { x.strokeStyle = COLORS[i]; x.lineWidth = 3; rr(x, i * lw + lw * 0.14, hitY - lw * 0.36, lw * 0.72, lw * 0.72 > 64 ? 64 : lw * 0.72, 14); x.stroke(); }
      const sz = Math.min(lw * 0.72, 64);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(sz * 0.5)}px system-ui, sans-serif`;
      for (const n of notes) {
        if (n.hit) continue;
        const y = hitY - (n.t - now) * pxs;
        if (y < -sz || y > h + sz) continue;
        const cx = n.lane * lw + lw / 2;
        x.globalAlpha = n.judged ? 0.25 : 1;
        x.fillStyle = COLORS[n.lane]; rr(x, cx - sz / 2, y - sz / 2, sz, sz, 14); x.fill();
        x.fillStyle = '#fff'; x.fillText(ARROWS[n.lane], cx, y + 1);
        x.globalAlpha = 1;
      }
      // count-in
      if (now < lead * beat && now > -0.6) {
        const c = 4 - Math.floor(Math.max(0, now) / beat);
        x.fillStyle = '#fff'; x.font = `900 ${Math.round(h * 0.16)}px system-ui, sans-serif`; x.fillText(now < 0 ? L.ready : String(Math.max(1, c)), w / 2, h * 0.38);
      }
      // judge text + combo
      const tn = performance.now(), dt = Math.min(0.05, (tn - lastT) / 1000); lastT = tn;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i], k = (tn - r.at) / 320; if (k >= 1) { rings.splice(i, 1); continue; }
        x.globalAlpha = 1 - k; x.strokeStyle = r.color; x.lineWidth = 4 * (1 - k) + 1; x.beginPath(); x.arc(r.x, r.y, 14 + k * lw * 0.55, 0, Math.PI * 2); x.stroke();
      }
      x.globalAlpha = 1; drawParticles(x, parts, dt);
      vignette(x, w, h, 'rgba(255,30,70,A)', Math.max(0, 0.55 * (1 - (tn - missAt) / 320)));
      if (flash) {
        const k = (tn - flash.at) / 520, a = Math.max(0, 1 - k);
        if (a > 0) {
          const pop = k < 0.12 ? 1.7 - k / 0.12 * 0.7 : 1; // punch in big, settle
          x.save(); x.translate(w / 2, h * 0.42 - (1 - a) * 10); x.scale(pop, pop);
          if (flash.color === '#ff4d6d') x.rotate(Math.sin(tn / 30) * 0.05 * a);
          x.globalAlpha = a; x.shadowColor = flash.color; x.shadowBlur = 18; x.fillStyle = flash.color;
          x.font = `900 ${Math.round(h * 0.08)}px system-ui, sans-serif`; x.fillText(flash.text, 0, 0); x.restore(); x.globalAlpha = 1;
        }
      }
      if (combo >= 3) {
        const bump = flash && tn - flash.at < 120 && flash.color !== '#ff4d6d' ? 1.18 : 1;
        x.save(); x.translate(w / 2, h * 0.53); x.scale(bump, bump);
        x.fillStyle = combo >= 20 ? '#ff9de2' : '#ffe066'; x.font = `900 ${Math.round(h * (combo >= 10 ? 0.07 : 0.06))}px system-ui, sans-serif`; x.fillText(`${combo} ${L.combo}`, 0, 0); x.restore();
      }
      if (milestone && tn - milestoneAt < 900) {
        const k = (tn - milestoneAt) / 900, s2 = k < 0.15 ? 0.6 + k / 0.15 * 0.8 : 1.4 - (k - 0.15) * 0.3;
        x.save(); x.translate(w / 2, h * 0.27); x.scale(s2, s2); x.globalAlpha = 1 - k * k;
        x.shadowColor = '#ffe066'; x.shadowBlur = 24; x.fillStyle = '#fff'; x.font = `900 ${Math.round(h * 0.09)}px system-ui, sans-serif`;
        x.fillText(`${milestone} COMBO!`, 0, 0); x.restore(); x.globalAlpha = 1;
      }
      // progress
      const p = Math.min(1, Math.max(0, (ac.currentTime - t0) / (end - t0)));
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(0, 0, w, 4); x.fillStyle = '#ff7fb6'; x.fillRect(0, 0, w * p, 4);
      if (ac.currentTime >= end) { finish(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}

// =====================================================================
// VOCAL: hold to sing higher, let go to drop. Keep the dot on the line.
// =====================================================================
export function runVocal(o: GameOpts): Promise<GameResult> {
  const { host, song, labels: L } = o;
  host.innerHTML = `<div class="mg-top"><span class="mg-song">🎤 ${L.songName}</span><button type="button" class="mg-quit" aria-label="${L.quit}">✕</button></div>
  <canvas class="mg-cv mg-vocal" aria-label="${L.vocalAria}"></canvas>
  <div class="mg-pads"><button type="button" class="mg-hold">🎤 ${L.hold}</button></div>
  <p class="mg-help">${L.vocalHelp}</p>`;
  const cv = host.querySelector<HTMLCanvasElement>('.mg-cv')!;
  let { x, w, h } = sizeCanvas(cv);
  const ac = audio(); const master = ac.createGain(); master.gain.value = o.muted ? 0 : 0.6; master.connect(ac.destination);

  const R = prng(hash(song.id));
  const beat = 60 / song.bpm, lead = 4 * beat;
  const STEPS = 9; // pitch rows
  const maxJump = [2, 3, 5][song.level - 1];
  type N = { t: number; d: number; p: number };
  const mel: N[] = [];
  let t = lead, p = 3; const length = 8 * 4 * beat + lead;
  while (t < length - beat) {
    const d = (R() < 0.5 ? 2 : R() < 0.6 ? 1 : 3) * beat * (song.level === 3 && R() < 0.4 ? 0.5 : 1);
    mel.push({ t, d: Math.min(d, length - t), p });
    t += d;
    if (R() < 0.18) t += beat / 2; // breath
    let np = p + Math.round((R() * 2 - 1) * maxJump); np = Math.max(0, Math.min(STEPS - 1, np)); if (np === p && R() < 0.5) np = Math.max(0, Math.min(STEPS - 1, p + (R() < 0.5 ? 1 : -1))); p = np;
  }
  // pitch row → midi: major pentatonic-ish scale
  const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19].map((n) => 60 + n + song.key - (song.key > 5 ? 12 : 0));
  const yOf = (pp: number) => 0.9 - (pp / (STEPS - 1)) * 0.8; // normalized 0 top, 1 bottom
  const lean = Math.min(1, o.stat / 100);
  const band = 0.075 + 0.045 * lean;
  const speed = [0.2, 0.25, 0.3][song.level - 1]; // screen widths per second
  const t0 = ac.currentTime + 0.6, end = t0 + length + 0.6;
  backing(ac, master, t0, song.bpm, 9, song.key, 1);
  for (let i = 0; i < 4; i++) tone(ac, master, t0 + i * beat, 0.08, i ? 880 : 1320, 0.1, 'square');
  for (const n of mel) tone(ac, master, t0 + n.t, n.d * 0.95, mtof(SC[n.p]), 0.05, 'triangle');
  // the player's voice
  const vo = ac.createOscillator(), vg = ac.createGain(), vib = ac.createOscillator(), vibG = ac.createGain();
  vo.type = 'sine'; vg.gain.value = 0; vib.frequency.value = 5.5; vibG.gain.value = 4;
  vib.connect(vibG).connect(vo.frequency); vo.connect(vg).connect(master); vo.start(); vib.start();

  let y = 0.5, vy = 0, holding = false, onT = 0, allT = 0, streak = 0, maxStreak = 0, lastTick = 0;
  let lastOn = false, sparks: { x: number; y: number; at: number }[] = [];
  const parts: Particle[] = []; let offAt = -9999, praise: { text: string; at: number } | null = null, nextPraise = 2, chime = 0;
  const PRAISE = ['NICE ♪', 'GREAT ♪♪', 'PERFECT PITCH ✦', 'GODDESS VOCALS 👑'];
  return new Promise((resolve) => {
    let raf = 0, done = false, prev = performance.now();
    const btn = host.querySelector<HTMLButtonElement>('.mg-hold')!;
    const down = (e: Event) => { e.preventDefault(); holding = true; btn.classList.add('on'); };
    const up = () => { holding = false; btn.classList.remove('on'); };
    for (const el of [btn, cv]) { el.addEventListener('pointerdown', down); }
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); holding = e.type === 'keydown'; btn.classList.toggle('on', holding); } };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const onResize = () => ({ x, w, h } = sizeCanvas(cv));
    addEventListener('resize', onResize);
    const finish = (quit = false) => {
      if (done) return; done = true; cancelAnimationFrame(raf);
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('resize', onResize);
      vg.gain.setTargetAtTime(0, ac.currentTime, 0.03); master.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      setTimeout(() => { try { vo.stop(); vib.stop(); } catch {} master.disconnect(); }, 400);
      const acc = allT ? onT / allT : 0;
      resolve({ acc, maxCombo: maxStreak, perfect: 0, great: 0, miss: 0, quit });
    };
    host.querySelector('.mg-quit')!.addEventListener('click', () => finish(true));

    const frame = () => {
      const nowMs = performance.now(); const dt = Math.min(0.05, (nowMs - prev) / 1000); prev = nowMs;
      const now = ac.currentTime - t0;
      // physics
      vy = vy * (1 - 5 * dt) + (holding ? -2.9 : 2.5) * dt;
      y += vy * dt; if (y < 0.06) { y = 0.06; vy = Math.max(0, vy); } if (y > 0.94) { y = 0.94; vy = Math.min(0, vy); }
      const cur = mel.find((n) => now >= n.t && now < n.t + n.d);
      let on = false;
      if (cur && now > 0) {
        allT += dt; on = Math.abs(y - yOf(cur.p)) < band;
        if (on) { onT += dt; streak += dt; maxStreak = Math.max(maxStreak, Math.floor(streak)); } else streak = 0;
        if (on && nowMs - lastTick > 250) {
          lastTick = nowMs; o.onCombo?.(Math.floor(streak * 2), 'perfect'); sparks.push({ x: w * 0.25, y: y * h, at: nowMs });
          burst(parts, w * 0.25, y * h, chime % 2 ? '#ffe066' : '#ff9de2', 4, 160, true);
          tone(ac, master, ac.currentTime, 0.12, mtof(SC[chime++ % STEPS] + 24), 0.025, 'sine'); // soft shimmer that climbs
        }
        if (on && streak >= nextPraise) { // holding the line: growing praise pops
          praise = { text: PRAISE[Math.min(PRAISE.length - 1, Math.floor(nextPraise / 2) - 1)], at: nowMs }; nextPraise += 2;
          fanfare(ac, master, SC[0] + 12); burst(parts, w * 0.25, y * h, '#ffe066', 22, 380, true); shake(cv, 2, 100);
        }
        if (!on && lastOn) { o.onCombo?.(0, 'miss'); if (streak === 0 && allT > 0.5) { offAt = nowMs; missSound(ac, master); shake(cv, 5, 220); buzz(); } }
        if (!on) nextPraise = 2;
      }
      lastOn = on;
      // voice follows the dot
      const semis = (0.9 - y) / 0.8 * (SC[STEPS - 1] - SC[0]) + SC[0];
      vo.frequency.setTargetAtTime(mtof(semis + 12), ac.currentTime, 0.02);
      vibG.gain.setTargetAtTime(cur && now > 0 && !on ? 14 : 4, ac.currentTime, 0.05); // wobbly voice when off key
      vg.gain.setTargetAtTime(cur && now > 0 ? (on ? 0.09 : 0.05) : 0.0, ac.currentTime, 0.04);

      // draw
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < STEPS; i++) { x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(0, yOf(i) * h - 0.5, w, 1); }
      const px = w * speed, X0 = w * 0.25;
      for (const n of mel) {
        const xs = X0 + (n.t - now) * px, xe = X0 + (n.t + n.d - now) * px;
        if (xe < -10 || xs > w + 10) continue;
        const yy = yOf(n.p) * h, bh = band * 2 * h;
        const active = cur === n;
        x.fillStyle = active ? (on ? 'rgba(255,224,102,.95)' : 'rgba(255,110,140,.75)') : 'rgba(255,255,255,.35)';
        if (active && on) { x.shadowColor = '#ffe066'; x.shadowBlur = 16 + Math.sin(nowMs / 90) * 6; }
        rr(x, xs + 2, yy - bh / 2, Math.max(4, xe - xs - 4), bh, bh / 2); x.fill(); x.shadowBlur = 0;
      }
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.setLineDash([4, 6]); x.beginPath(); x.moveTo(X0, 0); x.lineTo(X0, h); x.stroke(); x.setLineDash([]);
      // sparks
      sparks = sparks.filter((s) => nowMs - s.at < 700);
      for (const s of sparks) { const a = 1 - (nowMs - s.at) / 700; x.globalAlpha = a; x.fillStyle = '#ffe066'; x.font = '16px system-ui'; x.fillText('✦', s.x - (nowMs - s.at) * 0.12, s.y - 10 - (nowMs - s.at) * 0.03); x.globalAlpha = 1; }
      // the dot
      drawParticles(x, parts, dt);
      const offK = Math.max(0, 1 - (nowMs - offAt) / 400);
      vignette(x, w, h, 'rgba(255,30,70,A)', offK * 0.5);
      const jitter = !on && cur && now > 0 ? Math.sin(nowMs / 25) * 2.5 : 0;
      if (on) { x.shadowColor = '#ff4fa0'; x.shadowBlur = 20; }
      x.fillStyle = on ? '#ff4fa0' : cur && now > 0 ? '#ff8099' : '#ffffff'; x.beginPath(); x.arc(X0 + jitter, y * h, on ? 12 + Math.sin(nowMs / 80) * 1.5 : 9, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
      x.strokeStyle = '#3a2a2a'; x.lineWidth = 2; x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (offK > 0) { x.save(); x.globalAlpha = offK; x.translate(w / 2, h * 0.22); x.rotate(Math.sin(nowMs / 30) * 0.06); x.fillStyle = '#ff4d6d'; x.shadowColor = '#ff4d6d'; x.shadowBlur = 14; x.font = `900 ${Math.round(h * 0.07)}px system-ui, sans-serif`; x.fillText('OFF KEY', 0, 0); x.restore(); x.globalAlpha = 1; }
      if (praise && nowMs - praise.at < 900) {
        const k = (nowMs - praise.at) / 900, s2 = k < 0.15 ? 0.6 + k / 0.15 * 0.8 : 1.4 - (k - 0.15) * 0.35;
        x.save(); x.translate(w / 2, h * 0.22); x.scale(s2, s2); x.globalAlpha = 1 - k * k; x.shadowColor = '#ffe066'; x.shadowBlur = 22; x.fillStyle = '#fff';
        x.font = `900 ${Math.round(h * 0.075)}px system-ui, sans-serif`; x.fillText(praise.text, 0, 0); x.restore(); x.globalAlpha = 1;
      }
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (now < lead && now > -0.6) {
        const c = 4 - Math.floor(Math.max(0, now) / beat);
        x.fillStyle = '#fff'; x.font = `900 ${Math.round(h * 0.16)}px system-ui, sans-serif`; x.fillText(now < 0 ? L.ready : String(Math.max(1, c)), w / 2, h * 0.4);
      }
      const acc = allT ? onT / allT : 0;
      x.fillStyle = '#ffe066'; x.font = `900 ${Math.round(h * 0.055)}px system-ui, sans-serif`; x.textAlign = 'right';
      if (allT > 0.3) x.fillText(`${Math.round(acc * 100)}%`, w - 10, 24);
      x.textAlign = 'center';
      const p = Math.min(1, Math.max(0, (ac.currentTime - t0) / (end - t0)));
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(0, 0, w, 4); x.fillStyle = '#ff7fb6'; x.fillRect(0, 0, w * p, 4);
      if (ac.currentTime >= end) { finish(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
