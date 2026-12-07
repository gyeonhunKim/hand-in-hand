// "K-pop news" shorts: breaking-news look, text only (no celebrity photos), own music.
// Data: src/news.json → { id: { date, hook, items: [{ who, t, src }], end, cta?, mascot, seed } }.
// Each item = one fact from a major outlet / official notice (no rumours, legal or health items).
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

export const FPS = 30, HOOK = 2.2, ITEM = 3.0, END = 3.6;
export const framesOf = (n) => Math.round((HOOK + n * ITEM + END) * FPS);

const RED = '#e0344f', YEL = '#ffd84d', INK = '#0d1326';
const SAFE_L = 80, SAFE_R = 150;
const fontCss = `@font-face{font-family:P;src:url('${staticFile('Pretendard-Bold.ttf')}');font-weight:700}
@font-face{font-family:P;src:url('${staticFile('Pretendard-Black.ttf')}');font-weight:900}`;

const Words = ({ text, size, delay = 0, step = 1.6 }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const parts = [];
  text.split(/(\[[^\]]+\])/).filter(Boolean).forEach((p) => {
    const hl = p.startsWith('['); (hl ? p.slice(1, -1) : p).split(' ').forEach((w) => w && parts.push({ w, hl }));
  });
  return (
    <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1.2, letterSpacing: -1.5 }}>
      {parts.map((t, j) => {
        const a = Math.min(1, spring({ frame: f - delay - j * step, fps, config: { damping: 13, mass: 0.5 } }));
        return <span key={j} style={{ display: 'inline-block', marginRight: '0.26em', color: t.hl ? YEL : '#fff', opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>{t.w}</span>;
      })}
    </div>
  );
};

const Bg = () => {
  const f = useCurrentFrame();
  const x = 50 + 20 * Math.sin(f / 70), y = 30 + 15 * Math.cos(f / 90);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}% ${y}%, #2a3a7a 0%, ${INK} 55%, #05070f 100%)` }}>
      {/* soft scan lines for a TV-news feel */}
      <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 2px, transparent 2px 6px)' }} />
    </AbsoluteFill>
  );
};

const TopBar = ({ date }) => {
  const f = useCurrentFrame();
  const on = Math.floor(f / 15) % 2 === 0;
  return (
    <div style={{ position: 'absolute', top: 90, left: SAFE_L, right: SAFE_L, display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ background: RED, color: '#fff', fontWeight: 900, fontSize: 46, padding: '10px 26px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ width: 22, height: 22, borderRadius: 11, background: on ? '#fff' : 'rgba(255,255,255,.35)' }} />K-POP NEWS
      </div>
      <div style={{ color: 'rgba(255,255,255,.85)', fontWeight: 700, fontSize: 34, letterSpacing: 1 }}>{date}</div>
    </div>
  );
};

const Ticker = ({ text }) => {
  const f = useCurrentFrame();
  const line = Array(6).fill(text).join('   •   ');
  return (
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 96, background: YEL, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
      <div style={{ background: RED, color: '#fff', fontWeight: 900, fontSize: 38, height: '100%', padding: '0 28px', display: 'flex', alignItems: 'center', zIndex: 2 }}>LIVE</div>
      <div style={{ whiteSpace: 'nowrap', fontWeight: 900, fontSize: 40, color: INK, transform: `translateX(${-f * 6}px)`, paddingLeft: 30 }}>{line}</div>
    </div>
  );
};

const Hook = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 11 } });
  return (
    <div style={{ position: 'absolute', left: SAFE_L, right: SAFE_R, top: '42%', transform: `translateY(-50%) scale(${0.85 + 0.15 * s})` }}>
      <div style={{ color: RED, fontWeight: 900, fontSize: 56, marginBottom: 20, background: '#fff', display: 'inline-block', padding: '6px 22px', borderRadius: 10 }}>BREAKING</div>
      <Words text={text} size={112} step={1.2} />
    </div>
  );
};

const Item = ({ it, k, n }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const inn = spring({ frame: f, fps, config: { damping: 14 } });
  const p = Math.min(1, f / (ITEM * fps));
  return (
    <div style={{ position: 'absolute', left: SAFE_L, right: SAFE_R, top: '45%', transform: `translateY(-50%) translateX(${(1 - inn) * 120}px)`, opacity: inn }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 30 }}>
        <div style={{ background: '#fff', color: INK, fontWeight: 900, fontSize: 44, borderRadius: 50, padding: '6px 26px' }}>{k + 1}/{n}</div>
        <div style={{ color: YEL, fontWeight: 900, fontSize: 48 }}>{it.who}</div>
      </div>
      <div style={{ height: 8, width: `${p * 100}%`, background: RED, borderRadius: 4, marginBottom: 34 }} />
      <Words text={it.t} size={94} delay={3} step={1.4} />
      <div style={{ marginTop: 34, color: 'rgba(255,255,255,.75)', fontWeight: 700, fontSize: 34 }}>Source: {it.src}</div>
    </div>
  );
};

const End = ({ text, cta, mascot }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = (d) => spring({ frame: f - d, fps, config: { damping: 12 } });
  return (
    <>
      <div style={{ position: 'absolute', left: SAFE_L, right: SAFE_R, top: '34%', transform: 'translateY(-50%)', textAlign: 'center' }}>
        <Words text={text} size={100} step={1.2} />
        <div style={{ marginTop: 56, opacity: s(10), transform: `scale(${(0.8 + 0.2 * s(10)) * (1 + 0.04 * Math.sin(f / 5))})` }}>
          <div style={{ display: 'inline-block', background: YEL, color: INK, fontWeight: 900, fontSize: 58, borderRadius: 60, padding: '22px 50px', boxShadow: '0 10px 30px rgba(0,0,0,.45)' }}>{cta}</div>
          <div style={{ marginTop: 26, color: '#fff', fontWeight: 700, fontSize: 40 }}>link in bio</div>
        </div>
      </div>
      {mascot && <Img src={staticFile(`stickers/mascot/${mascot}.webp`)} style={{ position: 'absolute', right: SAFE_R - 40, bottom: 120, height: 520, transform: `translateY(${(1 - s(14)) * 300 + Math.sin(f / 6) * 8}px)` }} />}
    </>
  );
};

export const NewsShort = ({ name, d }) => {
  const n = d.items.length; const cta = d.cta ?? 'kchingu.net/news';
  const hook = Math.round(HOOK * FPS), item = Math.round(ITEM * FPS), end = Math.round(END * FPS);
  return (
    <AbsoluteFill style={{ fontFamily: 'P, sans-serif' }}>
      <style>{fontCss}</style>
      <Audio src={staticFile(`bgm/${name}.wav`)} volume={0.8} />
      <Bg />
      <TopBar date={d.date} />
      <Sequence durationInFrames={hook}><Hook text={d.hook} /></Sequence>
      {d.items.map((it, k) => (
        <Sequence key={k} from={hook + k * item} durationInFrames={item}><Item it={it} k={k} n={n} /></Sequence>
      ))}
      <Sequence from={hook + n * item} durationInFrames={end}><End text={d.end} cta={cta} mascot={d.mascot} /></Sequence>
      <Ticker text={`More K-pop news every day on ${cta}`} />
    </AbsoluteFill>
  );
};
