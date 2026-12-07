// Photo/illustration shorts (spec from tools/make_promo_shorts.py → src/shorts.json).
// Full-screen photo with slow zoom + cut punch, story progress bars, word-by-word captions with [highlights],
// number pill, credit line, sticker, end card with CTA and mascot. Own music in public/bgm/<name>.wav.
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';

export const SLIDE = 2.4, LAST = 3.2, FPS = 30, XF = 8; // XF = crossfade frames
export const durOf = (slides) => slides.map((s, i) => Math.round((s.d ?? (i === slides.length - 1 ? LAST : SLIDE)) * FPS));

const ACCENT = '#ffd84d', PINK = '#ff5c96';
const SAFE_L = 90, SAFE_R = 170;
const fontCss = `@font-face{font-family:P;src:url('${staticFile('Pretendard-Bold.ttf')}');font-weight:700}
@font-face{font-family:P;src:url('${staticFile('Pretendard-Black.ttf')}');font-weight:900}`;

const parse = (text) => {
  const out = [];
  text.split(/(\[[^\]]+\])/).filter(Boolean).forEach((part) => {
    const hl = part.startsWith('['); const body = hl ? part.slice(1, -1) : part;
    const glue = out.length && !hl && !/^\s/.test(body);
    body.split(' ').forEach((w, i) => { if (w) out.push({ w, hl, glue: glue && i === 0 }); });
  });
  return out;
};

const Progress = ({ k, n, p }) => (
  <div style={{ position: 'absolute', top: 70, left: 60, right: 60, display: 'flex', gap: 10 }}>
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: 'rgba(255,255,255,.35)', overflow: 'hidden' }}>
        <div style={{ height: '100%', background: '#fff', width: `${i < k ? 100 : i === k ? p * 100 : 0}%` }} />
      </div>
    ))}
  </div>
);
const Logo = () => (
  <div style={{ position: 'absolute', top: 112, left: 60, display: 'flex', alignItems: 'center', gap: 14, fontWeight: 900, fontSize: 48, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,.4)' }}>
    <span style={{ background: '#e0344f', borderRadius: 20, width: 76, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>K</span>chingu
  </div>
);

const Slide = ({ s, k, n, dur, name }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const big = k === 0, last = k === n - 1; const p = Math.min(1, f / (dur - 1));
  const [fx, fy] = s.focus ?? [0.5, 0.5];
  const [z0, z1] = s.zoom ?? (k % 2 === 0 ? [1.04, 1.16] : [1.16, 1.04]);
  const punch = k ? 0.07 * (1 - Easing.out(Easing.cubic)(Math.min(1, f / (0.35 * fps)))) : 0;
  const zoom = z0 + (z1 - z0) * p + punch;
  const words = parse(s.t);
  const fontSize = big ? 104 : 86;
  const topPct = big ? (s.st ? 52 : 40) : last ? 42 : 56;
  const sp = (d) => spring({ frame: f - d, fps, config: { damping: 13, mass: 0.55 } });
  const blur = s.bg.startsWith('art-') ? 'blur(2px)' : 'none';
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(`photos/${s.bg}.webp`)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${fx * 100}% ${fy * 100}%`, transform: `scale(${zoom})`, transformOrigin: `${fx * 100}% ${fy * 100}%`, filter: blur }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.12) 22%, rgba(0,0,0,.18) 38%, rgba(0,0,0,.78) 72%, rgba(0,0,0,.9) 100%)' }} />
      <Progress k={k} n={n} p={p} />
      <Logo />
      <div style={{ position: 'absolute', left: SAFE_L, right: SAFE_R, top: `${topPct}%`, transform: 'translateY(-50%)', textAlign: 'center' }}>
        {s.st && (
          <Img src={staticFile(`stickers/kc/${s.st}.webp`)} style={{ display: 'block', margin: '0 auto 40px', maxWidth: 520, maxHeight: big ? 460 : 380, transform: `scale(${0.7 + 0.3 * sp(2)}) translateY(${Math.sin(f / 10) * 10}px)`, opacity: sp(2) }} />
        )}
        {s.n !== undefined && (
          <div style={{ display: 'inline-block', background: PINK, color: '#fff', fontWeight: 900, fontSize: 60, borderRadius: 60, padding: '10px 44px', marginBottom: 36, transform: `scale(${big ? 1 : 0.6 + 0.4 * sp(1)})`, boxShadow: '0 8px 30px rgba(0,0,0,.35)' }}>{s.n}</div>
        )}
        <div style={{ fontSize, fontWeight: 900, lineHeight: 1.22, letterSpacing: -1.5 }}>
          {words.map((t, j) => {
            const a = big ? 1 : sp(2 + j * 1.7);
            return (
              <span key={j} style={{ display: 'inline-block', marginLeft: t.glue || j === 0 ? 0 : '0.26em', color: t.hl ? ACCENT : '#fff', opacity: Math.min(1, a), transform: `translateY(${(1 - a) * 34}px) scale(${0.78 + 0.22 * a})`, textShadow: '0 4px 18px rgba(0,0,0,.65), 0 0 2px rgba(0,0,0,.6)' }}>{t.w}</span>
            );
          })}
        </div>
        {last && (
          <div style={{ marginTop: 64, opacity: sp(14) }}>
            <div style={{ display: 'inline-block', background: ACCENT, color: '#141414', fontWeight: 900, fontSize: 50, borderRadius: 60, padding: '22px 48px', transform: `scale(${1 + 0.04 * Math.sin(f / 5)})`, boxShadow: '0 10px 30px rgba(0,0,0,.4)' }}>{s.cta ?? 'Full guide · link in bio'}</div>
            {!(s.cta ?? '').includes('kchingu.net') && <div><div style={{ display: 'inline-block', marginTop: 28, background: 'rgba(255,255,255,.92)', color: '#141414', fontWeight: 700, fontSize: 42, borderRadius: 50, padding: '14px 40px' }}>kchingu.net</div></div>}
          </div>
        )}
      </div>
      {last && s.mascot && (
        <Img src={staticFile(`stickers/mascot/${s.mascot}.webp`)} style={{ position: 'absolute', right: SAFE_R - 60, bottom: 30, height: 500, transform: `translateY(${(1 - sp(10)) * 300 + Math.sin(f / 6) * 8}px)` }} />
      )}
      {s.credit && (
        <div style={{ position: 'absolute', bottom: 46, left: last ? 60 : 0, right: last ? 'auto' : 0, textAlign: last ? 'left' : 'center', color: 'rgba(235,235,235,.95)', fontWeight: 700, fontSize: s.credit.length < 50 ? 30 : 26 }}>{s.credit}</div>
      )}
    </AbsoluteFill>
  );
};

export const PhotoShort = ({ name, slides }) => {
  const d = durOf(slides); let at = 0;
  return (
    <AbsoluteFill style={{ fontFamily: 'P, sans-serif', background: '#000' }}>
      <style>{fontCss}</style>
      <Audio src={staticFile(`bgm/${name}.wav`)} volume={0.85} />
      {slides.map((s, k) => {
        const from = at; at += d[k];
        return (
          <Sequence key={k} from={Math.max(0, from - (k ? XF : 0))} durationInFrames={d[k] + (k ? XF : 0)}>
            <Fade first={k === 0} xf={XF}><Slide s={s} k={k} n={slides.length} dur={d[k]} name={name} /></Fade>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const Fade = ({ children, first, xf }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, xf], [0, 1], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
