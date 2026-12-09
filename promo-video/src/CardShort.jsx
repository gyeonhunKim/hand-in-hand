// v3 shorts template (12-07): crisp image card over a blurred, tinted copy of the same image,
// big captions with marker-style highlights, swipe transitions with sound, branded end card.
// Slide fields: t (caption, [highlight]), img (public/photos/<img>.webp), credit, n (badge),
// big (+ sub): giant text card instead of a photo (Hangul, names, prices), emoji: emoji card,
// vo: narration text (tools/make_voiceover.py renders public/vo/<id>-<k>.wav and sets d), focus [x,y] for the hook crop, cta + mascot on the last slide, theme (first slide, optional).
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';

export const FPS = 30, HOOK = 2.5, SLIDE = 2.7, LAST = 3.4, XF = 9;
export const durOf = (slides) => slides.map((s, i) => Math.round((s.d ?? (i === 0 ? HOOK : i === slides.length - 1 ? LAST : SLIDE)) * FPS));

const THEMES = {
  pink: ['#ff4f8b', '#6a2bd9'], food: ['#ff9a3c', '#e0344f'], blue: ['#36b3ff', '#3341c9'],
  teal: ['#1fcf9f', '#0d6487'], night: ['#5b5bd6', '#141a3d'], gold: ['#ffc23d', '#ff5e3a'],
};
const YEL = '#ffd84d', INK = '#15131a';
const CARD = { x: 70, y: 320, w: 940, h: 640 };
const fontCss = `@font-face{font-family:P;src:url('${staticFile('Pretendard-Bold.ttf')}');font-weight:700}
@font-face{font-family:P;src:url('${staticFile('Pretendard-Black.ttf')}');font-weight:900}`;
const EMOJI = '"Noto Color Emoji", "Apple Color Emoji", sans-serif';

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// "[a b] c, d" → units; punctuation without a leading space sticks to the unit before it.
const parse = (text, maxEm = 9) => {
  const units = [];
  text.split(/(\[[^\]]+\])/).filter(Boolean).forEach((part) => {
    const hl = part.startsWith('['); const body = hl ? part.slice(1, -1) : part;
    const glueFirst = units.length && !/^\s/.test(body);
    const em = [...body].reduce((a, c) => a + (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(c) ? 1 : 0.6), 0);
    const words = hl && em <= maxEm ? [body] : body.split(' ').filter(Boolean);
    words.forEach((w, i) => {
      const tok = { w, hl };
      if (i === 0 && glueFirst) units[units.length - 1].push(tok); else units.push([tok]);
    });
  });
  return units;
};

const Caption = ({ text, size, delay = 3, step = 1.6, align = 'center', still = false }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const units = parse(text, 840 / size);
  return (
    <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1.18, letterSpacing: -1.5, textAlign: align, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,.35)' }}>
      {units.map((u, j) => {
        const a = still ? 1 : Math.min(1, spring({ frame: f - delay - j * step, fps, config: { damping: 12, mass: 0.5 } }));
        return (
          <span key={j} style={{ display: 'inline-block', whiteSpace: 'nowrap', marginLeft: j ? '0.28em' : 0, marginBottom: '0.08em', opacity: a, transform: `translateY(${(1 - a) * 40}px) scale(${0.8 + 0.2 * a})` }}>
            {u.map((t, i) => t.hl
              ? <span key={i} style={{ background: YEL, color: INK, borderRadius: 14, padding: '0 0.16em', margin: '0 0.05em', textShadow: 'none', boxShadow: '0 6px 18px rgba(0,0,0,.25)' }}>{t.w}</span>
              : <span key={i}>{t.w}</span>)}
          </span>
        );
      })}
    </div>
  );
};

const Blobs = ({ c }) => {
  const f = useCurrentFrame();
  const b = (x, y, r, col, sp) => (
    <div style={{ position: 'absolute', left: `${x + 8 * Math.sin(f / sp)}%`, top: `${y + 6 * Math.cos(f / (sp * 1.3))}%`, width: r, height: r, borderRadius: '50%', background: col, filter: 'blur(90px)', opacity: 0.55 }} />
  );
  return <>{b(-10, 5, 700, c[0], 40)}{b(55, 45, 800, c[1], 55)}{b(10, 75, 600, c[0], 47)}</>;
};

const Background = ({ s, theme }) => (
  <AbsoluteFill style={{ background: `linear-gradient(160deg, ${theme[1]} 0%, #0c0b12 100%)`, overflow: 'hidden' }}>
    {s.img && <Img src={staticFile(`photos/${s.img}.webp`)} style={{ position: 'absolute', inset: -120, width: 'calc(100% + 240px)', height: 'calc(100% + 240px)', objectFit: 'cover', filter: 'blur(48px) saturate(1.3)', opacity: 0.75 }} />}
    <Blobs c={theme} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,.05) 30%, rgba(0,0,0,.35) 60%, rgba(0,0,0,.7) 100%)' }} />
  </AbsoluteFill>
);

const Top = ({ k, n, p }) => (
  <>
    <div style={{ position: 'absolute', top: 64, left: 60, right: 60, display: 'flex', gap: 10 }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: 'rgba(255,255,255,.3)', overflow: 'hidden' }}>
          <div style={{ height: '100%', background: '#fff', width: `${i < k ? 100 : i === k ? p * 100 : 0}%` }} />
        </div>
      ))}
    </div>
    <div style={{ position: 'absolute', top: 104, left: 60, display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, fontSize: 42, color: '#fff' }}>
      <span style={{ background: '#e0344f', borderRadius: 16, width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44 }}>K</span>chingu
    </div>
  </>
);

const bigSize = (t) => { const n = [...t].length; return n <= 2 ? 330 : n <= 4 ? 250 : n <= 7 ? 180 : n <= 11 ? 120 : 92; };

const Card = ({ s, f, fps, theme }) => {
  const inn = spring({ frame: f, fps, config: { damping: 15, mass: 0.7 } });
  const zoom = 1.02 + 0.08 * Math.min(1, f / (SLIDE * fps));
  const style = {
    position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: 40, overflow: 'hidden',
    boxShadow: '0 30px 80px rgba(0,0,0,.45)', border: '4px solid rgba(255,255,255,.9)',
    transform: `translateX(${(1 - inn) * 1000}px) rotate(${(1 - inn) * 6}deg)`,
  };
  if (s.img) return (
    <div style={style}>
      <Img src={staticFile(`photos/${s.img}.webp`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: s.focus ? `${s.focus[0] * 100}% ${s.focus[1] * 100}%` : 'center', transform: `scale(${zoom})` }} />
    </div>
  );
  if (s.big || s.emoji) {
    const pulse = 1 + 0.025 * Math.sin(f / 6);
    return (
      <div style={{ ...style, background: s.emoji ? `linear-gradient(140deg, #fff 0%, #fff4f8 100%)` : '#fffdf7', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {s.emoji && <div style={{ fontFamily: EMOJI, whiteSpace: 'nowrap', fontSize: [...s.emoji].length <= 2 ? 260 : [...s.emoji].length <= 4 ? 200 : 150, lineHeight: 1.1, transform: `scale(${pulse})` }}>{s.emoji}</div>}
        {s.big && <div style={{ fontWeight: 900, fontSize: bigSize(s.big), color: INK, lineHeight: 1.05, letterSpacing: -4, textAlign: 'center', padding: '0 40px', transform: `scale(${pulse})` }}>{s.big}</div>}
        {s.sub && <div style={{ marginTop: 26, fontWeight: 700, fontSize: 50, color: theme[1], textAlign: 'center', padding: '0 40px' }}>{s.sub}</div>}
      </div>
    );
  }
  return null;
};

const Badge = ({ n, f, fps, theme }) => {
  const a = spring({ frame: f - 6, fps, config: { damping: 10, mass: 0.5 } });
  return (
    <div style={{ position: 'absolute', left: CARD.x + 30, top: CARD.y - 46, background: theme[0], color: '#fff', fontWeight: 900, fontSize: 64, borderRadius: 60, padding: '8px 40px', border: '5px solid #fff', boxShadow: '0 10px 30px rgba(0,0,0,.35)', transform: `scale(${a}) rotate(-4deg)` }}>{n}</div>
  );
};


// Phone-screen slide (12-08): a real kchingu.net screenshot (public/screens/<screen>.png, 1170x2532)
// in a phone frame, optional tap ripple (tap [x,y] as fractions) and a zoom into a detail (zoom [x,y,scale]).
const ScreenSlide = ({ s, k, n, f, fps, p, theme, hook }) => {
  const W = 660, H = Math.round(W * 2532 / 1170), top = 560;
  const inn = spring({ frame: f, fps, config: { damping: 14 } });
  const [zx, zy, zs] = s.zoom ?? [0.5, 0.5, 1];
  const z = 1 + (zs - 1) * interpolate(f, [24, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const tf = f - 14; const tp = s.tap ? Math.max(0, Math.min(1, tf / 18)) : 0;
  const len = s.t.length;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Background s={{}} theme={theme} />
      <Top k={k} n={n} p={p} />
      <div style={{ position: 'absolute', left: 70, right: 70, top: 200, height: 330, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Caption text={s.t} size={hook ? (len > 40 ? 84 : 96) : len > 45 ? 70 : len > 30 ? 78 : 88} step={1.2} />
      </div>
      <div style={{ position: 'absolute', left: (1080 - W) / 2 - 16, top: top - 16, width: W + 32, height: H + 32, borderRadius: 74, background: '#0b0b10', boxShadow: '0 40px 90px rgba(0,0,0,.55), 0 0 0 3px rgba(255,255,255,.18)', transform: `translateY(${(1 - inn) * 260}px) scale(${0.94 + 0.06 * inn})`, transformOrigin: '50% 0%' }}>
        <div style={{ position: 'absolute', inset: 16, borderRadius: 60, overflow: 'hidden', background: '#fff' }}>
          <Img src={staticFile(`screens/${s.screen}.png`)} style={{ width: W, height: H, transform: `scale(${z})`, transformOrigin: `${zx * 100}% ${zy * 100}%` }} />
          {s.tap && tf >= 0 && tf < 26 && (
            <div style={{ position: 'absolute', left: s.tap[0] * W - 60, top: s.tap[1] * H - 60, width: 120, height: 120, borderRadius: '50%', border: '8px solid rgba(255,216,77,.95)', background: 'rgba(255,216,77,.25)', transform: `scale(${0.4 + 0.9 * tp})`, opacity: 1 - Math.max(0, (tf - 12) / 14) }} />
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Slide = ({ s, k, n, dur, theme }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = Math.min(1, f / (dur - 1)); const hook = k === 0, last = k === n - 1;
  const len = s.t.length;
  if (s.screen) return <ScreenSlide s={s} k={k} n={n} f={f} fps={fps} p={p} theme={theme} hook={hook} />;
  if (hook && s.img) {
    // full-bleed opener: slow push-in, huge caption
    const zoom = 1.12 + 0.1 * p; const [fx, fy] = s.focus ?? [0.5, 0.5];
    return (
      <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
        <Img src={staticFile(`photos/${s.img}.webp`)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${fx * 100}% ${fy * 100}%`, transform: `scale(${zoom})` }} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.2) 30%, rgba(0,0,0,.45) 55%, rgba(0,0,0,.85) 100%)' }} />
        <Top k={k} n={n} p={p} />
        <div style={{ position: 'absolute', left: 80, right: 120, top: '50%', transform: `translateY(-50%) scale(${0.9 + 0.1 * spring({ frame: f, fps, config: { damping: 11 } })})` }}>
          <Caption text={s.t} size={len > 50 ? 100 : 118} step={1.2} delay={1} />
        </div>
        {s.credit && <div style={{ position: 'absolute', bottom: 70, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,.85)', fontWeight: 700, fontSize: 26 }}>{s.credit}</div>}
      </AbsoluteFill>
    );
  }
  if (last) {
    const sp = (d) => spring({ frame: f - d, fps, config: { damping: 12 } });
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <AbsoluteFill style={{ background: `linear-gradient(160deg, ${theme[0]} 0%, ${theme[1]} 70%, #0c0b12 100%)` }} />
        <Blobs c={['#ffffff', theme[0]]} />
        <Top k={k} n={n} p={p} />
        <div style={{ position: 'absolute', left: 80, right: 120, top: 330 }}>
          {(s.big || s.emoji) && <div style={{ textAlign: 'center', marginBottom: 40, fontFamily: s.emoji ? EMOJI : 'P', fontWeight: 900, fontSize: s.emoji ? 200 : 150, color: '#fff', transform: `scale(${sp(0)})` }}>{s.emoji ?? s.big}</div>}
          <Caption text={s.t} size={len > 50 ? 88 : 100} step={1.3} />
          <div style={{ marginTop: 70, textAlign: 'center', opacity: sp(14), transform: `scale(${(0.8 + 0.2 * sp(14)) * (1 + 0.035 * Math.sin(f / 5))})` }}>
            <div style={{ display: 'inline-block', background: YEL, color: INK, fontWeight: 900, fontSize: 54, borderRadius: 70, padding: '26px 56px', boxShadow: '0 14px 40px rgba(0,0,0,.35)' }}>{s.cta ?? 'Full guide · link in bio'} 👆</div>
          </div>
          {!(s.cta ?? '').includes('kchingu.net') && <div style={{ marginTop: 30, textAlign: 'center', opacity: sp(18) }}><span style={{ background: 'rgba(255,255,255,.95)', color: INK, fontWeight: 900, fontSize: 44, borderRadius: 50, padding: '14px 40px' }}>kchingu.net</span></div>}
          <div style={{ marginTop: 40, textAlign: 'center', color: '#fff', fontWeight: 700, fontSize: 40, opacity: sp(24) }}>Follow for more ✨</div>
        </div>
        {s.mascot && <Img src={staticFile(`stickers/mascot/${s.mascot}.webp`)} style={{ position: 'absolute', right: 70, bottom: 40, height: 470, transform: `translateY(${(1 - sp(10)) * 400 + Math.sin(f / 6) * 8}px)` }} />}
        {s.credit && <div style={{ position: 'absolute', bottom: 46, left: 60, color: 'rgba(255,255,255,.85)', fontWeight: 700, fontSize: 24 }}>{s.credit}</div>}
      </AbsoluteFill>
    );
  }
  const hasCard = s.img || s.big || s.emoji;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Background s={s} theme={theme} />
      <Top k={k} n={n} p={p} />
      <Card s={s} f={f} fps={fps} theme={theme} />
      {s.n !== undefined && hasCard && <Badge n={s.n} f={f} fps={fps} theme={theme} />}
      {s.credit && <div style={{ position: 'absolute', top: CARD.y + CARD.h + 18, left: CARD.x + 10, color: 'rgba(255,255,255,.8)', fontWeight: 700, fontSize: 24 }}>{s.credit}</div>}
      <div style={{ position: 'absolute', left: 80, right: 120, top: hasCard ? CARD.y + CARD.h + 90 : 700 }}>
        {s.n !== undefined && !hasCard && <div style={{ textAlign: 'center', marginBottom: 30 }}><Badge n={s.n} f={f} fps={fps} theme={theme} /></div>}
        <Caption text={s.t} size={hook ? (len > 50 ? 100 : 112) : len > 60 ? 80 : len > 40 ? 88 : 96} />
      </div>
    </AbsoluteFill>
  );
};

const Fade = ({ children, first }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, XF], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const CardShort = ({ name, slides }) => {
  const d = durOf(slides); let at = 0;
  const theme = THEMES[slides[0].theme] ?? Object.values(THEMES)[hash(name) % 6];
  return (
    <AbsoluteFill style={{ fontFamily: 'P, sans-serif', background: '#000' }}>
      <style>{fontCss}</style>
      <Audio src={staticFile(`bgm/${name}.wav`)} volume={slides.some((x) => x.vo) ? 0.18 : 0.55} />
      {slides.map((s, k) => {
        const from = at; at += d[k]; const start = Math.max(0, from - (k ? XF : 0));
        return (
          <Sequence key={k} from={start} durationInFrames={d[k] + (k ? XF : 0)}>
            <Audio src={staticFile(`sfx/${k === 0 ? 'pop' : k === slides.length - 1 ? 'ding' : 'whoosh'}.wav`)} volume={k === 0 ? 0.5 : 0.3} />
            {s.vo ? <Sequence from={k ? XF : 4}><Audio src={staticFile(`vo/${name}-${k}.wav`)} volume={1} /></Sequence> : null}
            <Fade first={k === 0}><Slide s={s} k={k} n={slides.length} dur={d[k]} theme={theme} /></Fade>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
