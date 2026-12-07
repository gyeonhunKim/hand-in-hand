// node still.mjs <id> <frame,frame,...>  → ../social/stills/<id>-<frame>.png (quick visual check)
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path'; import fs from 'fs';
const [,, ...args] = process.argv;
const browserExecutable = process.env.REMOTION_CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.jsx') });
const out = path.resolve('../social/stills'); fs.mkdirSync(out, { recursive: true });
for (const a of args) {
  const [id, frames] = a.split(':');
  const composition = await selectComposition({ serveUrl, id, browserExecutable });
  for (const fr of frames.split(',').map(Number)) {
    await renderStill({ composition, serveUrl, output: path.join(out, `${id}-${fr}.png`), frame: Math.min(fr, composition.durationInFrames - 1), browserExecutable, scale: 0.5 });
  }
  console.log('ok', id);
}
