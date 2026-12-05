// Smaller copies of big /photos/*.webp for cards and tiles (640 px wide, made by tools/make_small_photos.py).
// Returns the original path when there is no small copy.
import fs from 'node:fs';
import path from 'node:path';
const DIR = path.join(process.cwd(), 'public', 'photos', 'w640');
const have = new Set(fs.existsSync(DIR) ? fs.readdirSync(DIR) : []);
export function small(src: string | undefined): string | undefined {
  const m = /^(.*\/photos\/)([^/]+\.webp)$/.exec(src ?? '');
  return m && have.has(m[2]) ? `${m[1]}w640/${m[2]}` : src;
}
