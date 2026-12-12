// Article → game bonuses for /kpop-trainee/ (the only link between posts and the game).
// Posts (GameMission.astro, MiniQuiz.astro) put rewards in an inbox in localStorage 'kc-trainee-bonus'; the game
// pays them out with takeBonuses(): 'open' when the game loads, 'dance' / 'vocal' after a practice (place missions).
// Each reward also has a code (KC-XXXX-XXXX) so a reader can read on the phone and play on another device.
// Farming guard: one claim per source (q:<slug> quiz, m:<slug> mission) per day, DAILY_CAP claims a day, codes expire
// after CODE_DAYS and each code pays once per device. It is all client-side (coins have no money value), so the goal is
// "not trivially repeatable", not "unbreakable".
export type When = 'open' | 'dance' | 'vocal' | 'practice';
export interface Bonus { id: string; src: string; coins: number; item?: string; when: When; en: string; ko: string; at: number }
interface Store { v: 1; inbox: Bonus[]; day: string; got: string[]; used: string[] }

const KEY = 'kc-trainee-bonus';
export const DAILY_CAP = 6;         // article/quiz claims per day
export const CODE_DAYS = 3;         // a code works for 3 days
const KEEP_DAYS = 7;                // unpaid inbox rewards are dropped after a week
const today = () => new Date().toLocaleDateString('en-CA');

function read(): Store {
  let s: Store | null = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!s || s.v !== 1) s = { v: 1, inbox: [], day: today(), got: [], used: [] };
  if (s.day !== today()) { s.day = today(); s.got = []; }
  s.inbox = s.inbox.filter((b) => Date.now() - b.at < KEEP_DAYS * 864e5);
  return s;
}
function write(s: Store) { s.used = s.used.slice(-80); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

// ---------- codes: 40 bits = day (16) + coins/5 (6) + random (8) + check (10), Crockford base32 ----------
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const dayNo = () => Math.floor(Date.now() / 864e5) & 0xffff;
function check(n: number) { let h = 0x811c9dc5; for (const c of `${n}·kchingu-trainee`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h & 0x3ff; }
export function makeCode(coins: number): string {
  const p = (dayNo() * 2 ** 14) + (Math.min(63, Math.round(coins / 5)) << 8) + Math.floor(Math.random() * 256);
  let n = p * 1024 + check(p), out = '';
  for (let i = 0; i < 8; i++) { out = B32[n % 32] + out; n = Math.floor(n / 32); }
  return `KC-${out.slice(0, 4)}-${out.slice(4)}`;
}
/** coins for a valid, unexpired code, else 0 */
export function readCode(code: string): number {
  const c = code.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^KC/, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (c.length !== 8) return 0;
  let n = 0; for (const ch of c) { const v = B32.indexOf(ch); if (v < 0) return 0; n = n * 32 + v; }
  const p = Math.floor(n / 1024);
  if (check(p) !== n % 1024) return 0;
  const age = (dayNo() - Math.floor(p / 2 ** 14) + 0x10000) & 0xffff;
  if (age > CODE_DAYS) return 0;
  return ((p >> 8) & 63) * 5;
}
const norm = (code: string) => code.toUpperCase().replace(/[^0-9A-Z]/g, '');

// ---------- posts ----------
/** Has this source been claimed (or answered) today? */
export function claimedToday(src: string) { return read().got.includes(src); }
/** Mark a source as used today without a reward (a wrong quiz answer: no retry until tomorrow). */
export function markTried(src: string) { const s = read(); if (!s.got.includes(src)) { s.got.push(src); write(s); } }
export type ClaimResult = { ok: true; code: string } | { ok: false; why: 'today' | 'cap' };
/** Put a reward in the inbox. `when` = when the game pays it ('open' right away, 'dance'/'vocal'/'practice' after that practice). */
export function claim(src: string, r: { coins: number; item?: string; when?: When; en: string; ko: string }): ClaimResult {
  const s = read();
  if (s.got.includes(src)) return { ok: false, why: 'today' };
  if (s.got.length >= DAILY_CAP) return { ok: false, why: 'cap' };
  const code = makeCode(r.coins);
  s.got.push(src);
  s.inbox.push({ id: norm(code), src, coins: r.coins, item: r.item, when: r.when ?? 'open', en: r.en, ko: r.ko, at: Date.now() });
  write(s);
  return { ok: true, code };
}

// ---------- game ----------
/** Rewards still waiting (for a "pending mission" hint). */
export function pending(): Bonus[] { return read().inbox; }
/** Remove and return the rewards the game should pay now. 'dance'/'vocal' also pays 'practice' and 'open' ones. */
export function takeBonuses(ev: When): Bonus[] {
  const s = read();
  const ok = (b: Bonus) => b.when === 'open' || b.when === ev || (b.when === 'practice' && (ev === 'dance' || ev === 'vocal'));
  const out = s.inbox.filter(ok);
  if (!out.length) return out;
  s.inbox = s.inbox.filter((b) => !ok(b)); s.used.push(...out.map((b) => b.id));
  write(s);
  return out;
}
export type RedeemResult = { ok: true; coins: number } | { ok: false; why: 'bad' | 'used' | 'cap' };
/** Typed code (from another device). Pays at once; a code from this device's own inbox just pays that reward. */
export function redeem(code: string): RedeemResult {
  const id = norm(code), coins = readCode(code);
  if (!coins) return { ok: false, why: 'bad' };
  const s = read();
  if (s.used.includes(id)) return { ok: false, why: 'used' };
  const mine = s.inbox.find((b) => b.id === id);
  if (mine) { s.inbox = s.inbox.filter((b) => b !== mine); s.used.push(id); write(s); return { ok: true, coins: mine.coins }; }
  if (s.got.length >= DAILY_CAP) return { ok: false, why: 'cap' };
  s.used.push(id); s.got.push(`code:${id}`); write(s);
  return { ok: true, coins };
}
