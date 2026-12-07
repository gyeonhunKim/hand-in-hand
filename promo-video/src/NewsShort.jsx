// "K-pop news" shorts v3 (12-07): breaking-news look, text only (no celebrity photos), own music + swipe sounds.
// Data: src/news.json → { id: { date, hook, items: [{ who, t, src, e (emoji) }], end, cta?, mascot, seed } }.
// Each item = one fact from a major outlet / official notice (no rumours, legal or health items).
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';

export const FPS = 30, HOOK = 2.4, ITEM = 3.1, END = 3.6;
export const framesOf = (n) => Math.round((HOOK + n * ITEM + END) * FPS);

const RED = '#ff3b5c', YEL = '#ffd84d', INK = '#0b1026';
const EMOJI = '"Noto Color Emoji", sans-serif';
const fontCss = `@font-face{font-family:P;src:url('${staticFile('Pretendard-Bold.ttf')}');font-weight:700}
@font-face{font-family:P;src:url('${staticFile('Pretendard-Black.ttf')}');font-weight:900}`;

const units = (text, maxEm) => {
  const out = [];
  text.split(/(\[[^\]]+\])/).filter(Boolean).forEach((p) => {
    const hl = p.startsWith('['); const body = hl ? p.slice(1, -1) : p;
    const glue = out.length && !/^\s/.test(body);
    const em = [...body].reduce((a, c) => a + (/[가-힯]/.test(c) ? 1 : 0.6), 0);
    (hl && em <= maxEm ? [body] : body.split(' ').filter(Boolean)).forEach((w, i) => {
      if (i === 0 && glue) out[out.length - 1].push({ w, hl }); else out.push([{ w, hl }]);
    });
  });
  return out;
};

const Words = ({ text, size, delay = 0, step = 1.5, align = 'left' }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return (
    <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1.16, letterSpacing: -1.5, textAlign: align, color: '#fff' }}>
      {units(text, 860 / size).map((u, j) => {
        const a = Math.min(1, spring({ frame: f - delay - j * step, fps, config: { damping: 12, mass: 0.5 } }));
        return (
          <span key={j} style={{ display: 'inline-block', whiteSpace: 'nowrap', marginRight: '0.26em', marginBottom: '0.08em', opacity: a, transform: `translateY(${(1 - a) * 36}px)` }}>
            {u.map((t, i) => t.hl ? <span key={i} style={{ background: YEL, color: INK, borderRadius: 12, padding: '0 0.15em' }}>{t.w}</span> : <span key={i}>{t.w}</span>)}
          </span>
        );
      })}
    </div>
  );
};

const Bg = () => {
  const f = useCurrentFrame();
  const blob = (x, y, r, c, sp) => <div style={{ position: 'absolute', left: `${x + 10 * Math.sin(f / sp)}%`, top: `${y + 8 * Math.cos(f / (sp * 1.4))}%`, width: r, height: r, borderRadius: '50%', background: c, filter: 'blur(110px)', opacity: 0.5 }} />;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(170deg, #1a2459 0%, ${INK} 60%, #05060d 100%)`, overflow: 'hidden' }}>
      {blob(-20, 10, 800, '#3d5bff', 50)}{blob(50, 55, 900, RED, 65)}{blob(0, 80, 600, '#7a3dff', 45)}
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.05) 2px, transparent 2px)', backgroundSize: '90px 90px', backgroundPosition: `0 ${f * 1.5}px` }} />
    </AbsoluteFill>
  );
};

const TopBar = ({ date }) => {
  const f = useCurrentFrame(); const on = Math.floor(f / 12) % 2 === 0;
  return (
    <div style={{ position: 'absolute', top: 70, left: 60, right: 60, display: 'flex', alignItems: 'center', gap: 20, whiteSpace: 'nowrap' }}>
      <div style={{ background: RED, color: '#fff', fontWeight: 900, fontSize: 42, padding: '8px 24px', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 14, boxShadow: `0 0 ${on ? 40 : 10}px rgba(255,59,92,.7)` }}>
        <span style={{ width: 22, height: 22, borderRadius: 11, background: on ? '#fff' : 'rgba(255,255,255,.35)' }} />K-POP NEWS
      </div>
      <div style={{ color: 'rgba(255,255,255,.9)', fontWeight: 700, fontSize: 30, letterSpacing: 1 }}>{date}</div>
      <div style={{ marginLeft: 'auto', color: '#fff', fontWeight: 900, fontSize: 36 }}><span style={{ background: '#fff', color: RED, borderRadius: 10, padding: '0 10px', marginRight: 4 }}>K</span>chingu</div>
    </div>
  );
};

const Ticker = ({ text }) => {
  const f = useCurrentFrame(); const line = Array(6).fill(text).join('   •   ');
  return (
    <div style={{ position: 'absolute', top: 165, left: 0, right: 0, height: 66, background: YEL, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
      <div style={{ background: RED, color: '#fff', fontWeight: 900, fontSize: 32, height: '100%', padding: '0 24px', display: 'flex', alignItems: 'center', zIndex: 2 }}>LIVE</div>
      <div style={{ whiteSpace: 'nowrap', fontWeight: 900, fontSize: 34, color: INK, transform: `translateX(${-f * 5}px)`, paddingLeft: 30 }}>{line}</div>
    </div>
  );
};

const Hook = ({ text, n }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 10 } });
  const flash = interpolate(f, [0, 6], [0.9, 0], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
      <div style={{ position: 'absolute', left: 70, right: 110, top: '47%', transform: `translateY(-50%) scale(${0.8 + 0.2 * s})` }}>
        <div style={{ color: '#fff', fontWeight: 900, fontSize: 60, marginBottom: 30, background: RED, display: 'inline-block', padding: '8px 28px', borderRadius: 12, transform: 'rotate(-3deg)' }}>🚨 BREAKING</div>
        <Words text={text} size={128} step={1.2} />
        <div style={{ marginTop: 40, color: 'rgba(255,255,255,.85)', fontWeight: 700, fontSize: 44 }}>{n} stories · {Math.round(HOOK + n * ITEM + END)} seconds</div>
      </div>
    </AbsoluteFill>
  );
};

const Item = ({ it, k, n }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const inn = spring({ frame: f, fps, config: { damping: 15, mass: 0.7 } });
  const p = Math.min(1, f / (ITEM * fps)); const em = spring({ frame: f - 8, fps, config: { damping: 8, mass: 0.6 } });
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 330, height: 920, borderRadius: 48, background: 'rgba(255,255,255,.08)', border: '3px solid rgba(255,255,255,.18)', boxShadow: '0 30px 80px rgba(0,0,0,.35)', padding: '56px 50px', transform: `translateX(${(1 - inn) * 1100}px) rotate(${(1 - inn) * 5}deg)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ fontWeight: 900, fontSize: 150, lineHeight: 1, color: 'transparent', WebkitTextStroke: '4px rgba(255,255,255,.85)' }}>{String(k + 1).padStart(2, '0')}</div>
        <div style={{ fontFamily: EMOJI, fontSize: 150, marginLeft: 'auto', transform: `scale(${em}) rotate(${(1 - em) * -30}deg)` }}>{it.e ?? '📰'}</div>
      </div>
      <div style={{ marginTop: 30, display: 'inline-block', background: RED, color: '#fff', fontWeight: 900, fontSize: 46, borderRadius: 14, padding: '8px 24px' }}>{it.who}</div>
      <div style={{ height: 8, width: `${p * 100}%`, background: YEL, borderRadius: 4, margin: '34px 0 40px' }} />
      <Words text={it.t} size={it.t.length > 60 ? 84 : 96} delay={5} step={1.3} />
      <div style={{ position: 'absolute', left: 50, bottom: 50, color: 'rgba(255,255,255,.8)', fontWeight: 700, fontSize: 34 }}>Source: {it.src} · {k + 1}/{n}</div>
    </div>
  );
};

const End = ({ text, cta, mascot }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = (d) => spring({ frame: f - d, fps, config: { damping: 12 } });
  return (
    <>
      <div style={{ position: 'absolute', left: 70, right: 110, top: 420, textAlign: 'center' }}>
        <div style={{ fontFamily: EMOJI, fontSize: 180, transform: `scale(${s(0)})` }}>📲</div>
        <Words text={text} size={104} step={1.2} align="center" />
        <div style={{ marginTop: 60, opacity: s(10), transform: `scale(${(0.8 + 0.2 * s(10)) * (1 + 0.04 * Math.sin(f / 5))})` }}>
          <div style={{ display: 'inline-block', background: YEL, color: INK, fontWeight: 900, fontSize: 56, borderRadius: 70, padding: '24px 52px', boxShadow: '0 12px 36px rgba(0,0,0,.45)' }}>{cta}</div>
          <div style={{ marginTop: 28, color: '#fff', fontWeight: 700, fontSize: 42 }}>link in bio · follow for daily news ✨</div>
        </div>
      </div>
      {mascot && <Img src={staticFile(`stickers/mascot/${mascot}.webp`)} style={{ position: 'absolute', right: 70, bottom: 40, height: 480, transform: `translateY(${(1 - s(14)) * 400 + Math.sin(f / 6) * 8}px)` }} />}
    </>
  );
};

export const NewsShort = ({ name, d }) => {
  const n = d.items.length; const cta = d.cta ?? 'kchingu.net/news';
  const hook = Math.round(HOOK * FPS), item = Math.round(ITEM * FPS), end = Math.round(END * FPS);
  return (
    <AbsoluteFill style={{ fontFamily: 'P, sans-serif' }}>
      <style>{fontCss}</style>
      <Audio src={staticFile(`bgm/${name}.wav`)} volume={0.55} />
      <Bg />
      <Sequence durationInFrames={hook}><Audio src={staticFile('sfx/pop.wav')} volume={0.5} /><Hook text={d.hook} n={n} /></Sequence>
      {d.items.map((it, k) => (
        <Sequence key={k} from={hook + k * item} durationInFrames={item}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /><Item it={it} k={k} n={n} /></Sequence>
      ))}
      <Sequence from={hook + n * item} durationInFrames={end}><Audio src={staticFile('sfx/ding.wav')} volume={0.3} /><End text={d.end} cta={cta} mascot={d.mascot} /></Sequence>
      <TopBar date={d.date} />
      <Ticker text={`More K-pop news every day on ${cta}`} />
    </AbsoluteFill>
  );
};
