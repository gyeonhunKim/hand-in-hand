// 19 s vertical short: hook (3 s) → 5 generations (2.6 s each) → answer + CTA (3 s). Text only, own music.
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import GEN from './gen.json';

const font = `@font-face{font-family:P;src:url('${staticFile('Pretendard-Bold.ttf')}');font-weight:700}
@font-face{font-family:P;src:url('${staticFile('Pretendard-Black.ttf')}');font-weight:900}`;
const T = {
  en: { hook: ['Which K-pop', 'generation', 'is your group?'], sub: '1st → 5th gen in 15 seconds', end: 'BTS & TWICE = 3rd gen', end2: 'Comment your group\'s gen 👇', cta: 'Free chart: kchingu.net/free' },
  ko: { hook: ['우리 그룹은', 'K-pop', '몇 세대?'], sub: '1세대부터 5세대까지 15초 정리', end: '방탄·트와이스 = 3세대', end2: '최애 그룹 세대를 댓글로 👇', cta: '무료 차트: kchingu.net/free' },
};
const Logo = ({ light }) => (
  <div style={{ position: 'absolute', left: 70, bottom: 120, fontSize: 44, fontWeight: 900, color: light ? '#fff' : '#1c1a1f' }}>
    <span style={{ background: light ? '#fff' : '#e0344f', color: light ? '#e0344f' : '#fff', borderRadius: 10, padding: '0 12px', marginRight: 4 }}>K</span>chingu
  </div>
);
const pop = (f, fps, delay = 0) => spring({ frame: f - delay, fps, config: { damping: 14, mass: 0.6 } });

const Hook = ({ L }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = T[L];
  return (
    <AbsoluteFill style={{ background: '#1c1a1f', color: '#fff', padding: '300px 80px' }}>
      {t.hook.map((line, i) => (
        <div key={i} style={{ fontSize: 150, fontWeight: 900, lineHeight: 1.05, letterSpacing: -4, transform: `translateY(${(1 - pop(f, fps, i * 6)) * 120}px)`, opacity: pop(f, fps, i * 6), color: i === 1 ? '#ff5c7a' : '#fff' }}>{line}</div>
      ))}
      <div style={{ marginTop: 80, fontSize: 52, fontWeight: 700, opacity: interpolate(f, [30, 45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>{t.sub}</div>
      <div style={{ position: 'absolute', left: 80, right: 80, bottom: 360, display: 'flex', gap: 16 }}>
        {GEN.map((g, i) => <div key={i} style={{ flex: 1, height: 22, borderRadius: 11, background: g.c, transform: `scaleX(${pop(f, fps, 20 + i * 4)})` }} />)}
      </div>
      <Logo light />
    </AbsoluteFill>
  );
};

const Gen = ({ g, L }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const ko = L === 'ko';
  return (
    <AbsoluteFill style={{ background: '#fbf8f5' }}>
      <div style={{ background: g.c, color: '#fff', padding: '230px 80px 70px', clipPath: `inset(0 ${(1 - pop(f, fps)) * 100}% 0 0)` }}>
        <div style={{ fontSize: 190, fontWeight: 900, lineHeight: 1, letterSpacing: -5 }}>{g[L][0]}</div>
        <div style={{ fontSize: 54, fontWeight: 700, marginTop: 20 }}>{g[L][1]}</div>
      </div>
      <div style={{ padding: '60px 80px 0', fontSize: 48, fontWeight: 700, color: '#3a3540', opacity: pop(f, fps, 6) }}>{g[L][2]}</div>
      <div style={{ padding: '50px 80px', display: 'flex', flexWrap: 'wrap', gap: 22 }}>
        {g.g.map(([e, k, y], i) => (
          <span key={i} style={{ background: '#fff', border: '3px solid #e6e1dc', borderRadius: 99, padding: '16px 32px', fontSize: 50, fontWeight: 900, transform: `scale(${pop(f, fps, 10 + i * 3)})` }}>
            {ko ? k : e}<small style={{ color: g.c, fontSize: 34, marginLeft: 12 }}>{y}</small>
          </span>
        ))}
      </div>
      <div style={{ position: 'absolute', right: 40, bottom: 60, fontSize: 620, fontWeight: 900, lineHeight: 1, color: 'transparent', WebkitTextStroke: `6px ${g.c}`, opacity: 0.35 * pop(f, fps, 4), transform: `translateY(${(1 - pop(f, fps, 4)) * 200}px)` }}>{g[L][0].match(/\d/)?.[0]}</div>
      <Logo />
    </AbsoluteFill>
  );
};

const End = ({ L }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = T[L];
  return (
    <AbsoluteFill style={{ background: '#e0344f', color: '#fff', padding: '380px 80px' }}>
      <div style={{ fontSize: 110, fontWeight: 900, lineHeight: 1.1, transform: `scale(${pop(f, fps)})`, transformOrigin: 'left' }}>{t.end}</div>
      <div style={{ fontSize: 64, fontWeight: 900, marginTop: 70, opacity: pop(f, fps, 10) }}>{t.end2}</div>
      <div style={{ marginTop: 120, background: '#fff', color: '#1c1a1f', borderRadius: 30, padding: '36px 44px', fontSize: 52, fontWeight: 900, opacity: pop(f, fps, 20) }}>{t.cta}</div>
      <Img src={staticFile('stickers/mascot/mina.webp')} style={{ position: 'absolute', right: 70, bottom: 40, height: 460, transform: `translateY(${(1 - pop(f, fps, 12)) * 400}px)` }} />
      <Logo light />
    </AbsoluteFill>
  );
};

export const Generations = ({ L }) => (
  <AbsoluteFill style={{ fontFamily: 'P, sans-serif' }}>
    <style>{font}</style>
    <Audio src={staticFile('bgm-generations.wav')} volume={0.55} />
    <Sequence durationInFrames={90}><Audio src={staticFile('sfx/pop.wav')} volume={0.5} /><Hook L={L} /></Sequence>
    {GEN.map((g, i) => <Sequence key={i} from={90 + i * 78} durationInFrames={78}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /><Gen g={g} L={L} /></Sequence>)}
    <Sequence from={480} durationInFrames={90}><Audio src={staticFile('sfx/ding.wav')} volume={0.3} /><End L={L} /></Sequence>
  </AbsoluteFill>
);
