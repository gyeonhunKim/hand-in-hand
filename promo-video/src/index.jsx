import { registerRoot, Composition } from 'remotion';
import { Generations } from './Generations.jsx';
import { PhotoShort, durOf } from './PhotoShort.jsx';
import SHORTS from './shorts.json';
import { NewsShort, framesOf } from './NewsShort.jsx';
import NEWS from './news.json';
import { CardShort, durOf as durOf3 } from './CardShort.jsx';
import SHORTS3 from './shorts-v3.json';
const Root = () => (
  <>
    <Composition id="generations-en" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'en' }} />
    <Composition id="generations-ko" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'ko' }} />
    {Object.entries(SHORTS3).map(([name, slides]) => (
      <Composition key={name} id={name} component={CardShort} durationInFrames={durOf3(slides).reduce((a, b) => a + b, 0)} fps={30} width={1080} height={1920} defaultProps={{ name, slides }} />
    ))}
    {Object.entries(SHORTS).filter(([name]) => !SHORTS3[name]).map(([name, slides]) => (
      <Composition key={name} id={name} component={PhotoShort} durationInFrames={durOf(slides).reduce((a, b) => a + b, 0)} fps={30} width={1080} height={1920} defaultProps={{ name, slides }} />
    ))}
    {Object.entries(NEWS).map(([name, d]) => (
      <Composition key={name} id={name} component={NewsShort} durationInFrames={framesOf(d.items.length)} fps={30} width={1080} height={1920} defaultProps={{ name, d }} />
    ))}
  </>
);
registerRoot(Root);
