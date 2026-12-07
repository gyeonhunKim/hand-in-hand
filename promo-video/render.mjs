// Render: node render.mjs [composition ids...]  → ../social/videos/<id>.mp4 (uses the preinstalled headless Chromium)
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path'; import fs from 'fs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['generations-en', 'generations-ko'];
const browserExecutable = process.env.REMOTION_CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.jsx') });
const out = path.resolve('../social/videos'); fs.mkdirSync(out, { recursive: true });
for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id, browserExecutable });
  const file = path.join(out, `${id}.mp4`);
  await renderMedia({ composition, serveUrl, codec: 'h264', crf: 20, outputLocation: file, browserExecutable, concurrency: 4 });
  console.log('ok', file);
}
