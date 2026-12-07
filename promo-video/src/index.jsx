import { registerRoot, Composition } from 'remotion';
import { Generations } from './Generations.jsx';
import { PhotoShort, durOf } from './PhotoShort.jsx';
import SHORTS from './shorts.json';
const Root = () => (
  <>
    <Composition id="generations-en" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'en' }} />
    <Composition id="generations-ko" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'ko' }} />
    {Object.entries(SHORTS).map(([name, slides]) => (
      <Composition key={name} id={name} component={PhotoShort} durationInFrames={durOf(slides).reduce((a, b) => a + b, 0)} fps={30} width={1080} height={1920} defaultProps={{ name, slides }} />
    ))}
  </>
);
registerRoot(Root);
