import { registerRoot, Composition } from 'remotion';
import { Generations } from './Generations.jsx';
const Root = () => (
  <>
    <Composition id="generations-en" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'en' }} />
    <Composition id="generations-ko" component={Generations} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{ L: 'ko' }} />
  </>
);
registerRoot(Root);
