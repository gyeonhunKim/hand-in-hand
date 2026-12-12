// Sound for the trainee game's main screen: a soft synth-pop loop (BGM) and short effects.
// Everything is synthesised in the browser with WebAudio (no audio files, no licences): same tiny-synth idea as
// minigames.ts, on the same AudioContext. Browsers only allow sound after a tap, so start() is called from taps.
import { audio } from './minigames';

let muted = false;
let bus: GainNode | null = null;      // effects
let music: GainNode | null = null;    // BGM
let timer = 0, nextBar = 0, bar = 0, playing = false;

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function ctx() {
  const ac = audio();
  if (!bus) { bus = ac.createGain(); bus.gain.value = 0.5; bus.connect(ac.destination); }
  if (!music) { music = ac.createGain(); music.gain.value = 0; music.connect(ac.destination); }
  return ac;
}
function note(out: AudioNode, t: number, len: number, freq: number, vol: number, type: OscillatorType = 'triangle', slideTo = 0) {
  const ac = ctx(), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}
let nb: AudioBuffer | null = null;
function hat(out: AudioNode, t: number, vol: number) {
  const ac = ctx();
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 0.08);
}
function kick(out: AudioNode, t: number) {
  const ac = ctx(), o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.25);
}

// ---------- effects ----------
export type Sfx = 'tap' | 'coin' | 'level' | 'mission' | 'gift' | 'no' | 'pop';
export function sfx(name: Sfx) {
  if (muted) return;
  let ac: AudioContext; try { ac = ctx(); } catch { return; }
  const t = ac.currentTime + 0.01, o = bus!;
  switch (name) {
    case 'tap': note(o, t, 0.08, 880, 0.18, 'square'); break;
    case 'pop': note(o, t, 0.12, 520, 0.25, 'sine', 1040); break;
    case 'coin': note(o, t, 0.08, mtof(83), 0.2, 'square'); note(o, t + 0.07, 0.25, mtof(88), 0.2, 'square'); break;
    case 'gift': [76, 79, 83, 88].forEach((m, i) => note(o, t + i * 0.07, 0.3, mtof(m), 0.2, 'triangle')); break;
    case 'mission': [72, 76, 79].forEach((m, i) => note(o, t + i * 0.09, 0.25, mtof(m), 0.22, 'square')); note(o, t + 0.27, 0.5, mtof(84), 0.22, 'triangle'); break;
    case 'level': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => note(o, t + i * 0.07, 0.35, mtof(m), 0.2, 'square')); note(o, t + 0.5, 0.9, mtof(88), 0.22, 'triangle'); break;
    case 'no': note(o, t, 0.12, 220, 0.2, 'square'); note(o, t + 0.12, 0.2, 165, 0.2, 'square'); break;
  }
}

// ---------- BGM: 4 bars of I–V–vi–IV, 100 bpm, soft pads + arpeggio + light beat, looped ----------
const BPM = 100, BEAT = 60 / BPM, KEY = 65; // F major
const CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
const MEL = [[12, -1, 11, 9, 7, -1, 9, -1], [11, -1, 7, -1, 14, 12, 11, -1], [12, -1, 16, 14, 12, -1, 9, -1], [9, 12, 14, -1, 12, -1, -1, -1]];
function scheduleBar(t: number, i: number) {
  const m = music!, ch = CH[i % 4], mel = MEL[i % 4];
  ch.forEach((n) => note(m, t, BEAT * 4, mtof(KEY - 12 + n), 0.045, 'sine'));          // pad
  note(m, t, BEAT * 1.8, mtof(KEY - 24 + ch[0]), 0.12, 'triangle');                   // bass
  note(m, t + BEAT * 2, BEAT * 1.8, mtof(KEY - 24 + ch[0]), 0.1, 'triangle');
  for (let s = 0; s < 8; s++) {                                                        // arpeggio, 8ths
    note(m, t + s * BEAT / 2, BEAT * 0.45, mtof(KEY + ch[s % 3] + (s > 3 ? 12 : 0)), 0.035, 'square');
    if (mel[s] >= 0 && i % 8 >= 4) note(m, t + s * BEAT / 2, BEAT * 0.9, mtof(KEY + 12 + mel[s]), 0.05, 'triangle'); // melody every other pass
    hat(m, t + s * BEAT / 2, s % 2 ? 0.05 : 0.025);
  }
  kick(m, t); kick(m, t + BEAT * 2.5);
}
function pump() {
  const ac = ctx();
  while (nextBar < ac.currentTime + 1.2) { scheduleBar(nextBar, bar++); nextBar += BEAT * 4; }
}
export function startMusic() {
  if (muted) return;
  let ac: AudioContext; try { ac = ctx(); } catch { return; } // also resumes a suspended context (iPhone)
  if (playing) return;
  playing = true; nextBar = ac.currentTime + 0.1; bar = 0;
  music!.gain.cancelScheduledValues(ac.currentTime); music!.gain.setValueAtTime(0, ac.currentTime); music!.gain.linearRampToValueAtTime(0.55, ac.currentTime + 1.5);
  pump(); timer = window.setInterval(pump, 300);
}
export function stopMusic() {
  if (!playing) return;
  playing = false; clearInterval(timer);
  try { const ac = ctx(); music!.gain.cancelScheduledValues(ac.currentTime); music!.gain.setValueAtTime(music!.gain.value, ac.currentTime); music!.gain.linearRampToValueAtTime(0, ac.currentTime + 0.3); } catch {}
  // notes already scheduled fade out with the gain; reconnect a fresh bus so they don't come back
  try { const old = music!; setTimeout(() => old.disconnect(), 400); music = null; } catch {}
}
export function setMuted(m: boolean) { muted = m; if (m) stopMusic(); }
export const isPlaying = () => playing;
