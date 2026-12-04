// "My KChingu": saved posts, trip cart and Korean progress.
// Works without an account (browser storage only). After Google sign-in it syncs with /api/me so it follows you across devices.
// No cookies: the session token lives in localStorage and is sent as a Bearer header.

export type Saved = { u: string; t: string; c: string; img?: string; at: number };
export type MeData = { v: 1; saved: Saved[]; words: string[]; seen: string[]; updated: number };

const KEY = 'kchingu-me';
const TOKEN = 'kchingu-me-token';
const NAME = 'kchingu-me-name';
const CRED = 'kchingu-me-cred'; // the Google sign-in token, kept for this tab only (valid ~1 h), so opting in to emails needs no second sign-in
export let lastMe: any = null;
const API = '/api';

const empty = (): MeData => ({ v: 1, saved: [], words: [], seen: [], updated: 0 });

export function load(): MeData {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) return { ...empty(), ...d }; } catch {}
  return empty();
}

let timer: number | undefined;
export function save(d: MeData, sync = true) {
  d.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
  window.dispatchEvent(new CustomEvent('kchingu-me', { detail: d }));
  if (sync && token()) { clearTimeout(timer); timer = window.setTimeout(() => push(d), 800); }
}

export const token = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
export const userName = () => { try { return localStorage.getItem(NAME); } catch { return null; } };

export function isSaved(u: string) { return load().saved.some((s) => s.u === u); }
export function toggleSaved(item: Omit<Saved, 'at'>) {
  const d = load(); const i = d.saved.findIndex((s) => s.u === item.u);
  if (i >= 0) d.saved.splice(i, 1); else d.saved.unshift({ ...item, at: Date.now() });
  d.saved = d.saved.slice(0, 300); save(d); return i < 0;
}
export function hasWord(w: string) { return load().words.includes(w); }
export function toggleWord(w: string) {
  const d = load(); const on = !d.words.includes(w);
  d.words = on ? [w, ...d.words].slice(0, 2000) : d.words.filter((x) => x !== w); save(d); return on;
}

const auth = (): HeadersInit => ({ Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' });
async function push(d: MeData) { try { await fetch(`${API}/me/data`, { method: 'PUT', headers: auth(), body: JSON.stringify({ data: d }) }); } catch {} }

/** Union of both sides, so nothing saved on another device is lost. */
function merge(a: MeData, b: Partial<MeData> | null): MeData {
  if (!b || (b as any).v !== 1) return a;
  const by = new Map<string, Saved>();
  [...(b.saved || []), ...a.saved].forEach((s) => { const o = by.get(s.u); if (!o || s.at > o.at) by.set(s.u, s); });
  return {
    v: 1,
    saved: [...by.values()].sort((x, y) => y.at - x.at).slice(0, 300),
    words: [...new Set([...a.words, ...(b.words || [])])].slice(0, 2000),
    seen: a.seen.length ? a.seen : b.seen || [],
    updated: Math.max(a.updated, b.updated || 0),
  };
}

/** Called on every page: pulls the account copy once per page view, merges, pushes back if needed. */
export async function syncNow(): Promise<boolean> {
  if (!token()) return false;
  try {
    const r = await fetch(`${API}/me`, { headers: auth() });
    if (r.status === 401) { forget(); return false; }
    if (!r.ok) return false;
    const me = await r.json(); lastMe = me; try { localStorage.setItem(NAME, me.name); } catch {}
    const local = load(); const merged = merge(local, me.data);
    save(merged, false);
    if (JSON.stringify(merged.saved) !== JSON.stringify(me.data?.saved) || merged.words.length !== (me.data?.words || []).length) await push(merged);
    return true;
  } catch { return false; }
}

export async function login(credential: string): Promise<boolean> {
  const r = await fetch(`${API}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
  if (!r.ok) return false;
  const j = await r.json();
  try { localStorage.setItem(TOKEN, j.token); localStorage.setItem(NAME, j.me?.name || ''); sessionStorage.setItem(CRED, JSON.stringify({ c: credential, t: Date.now() })); } catch {}
  lastMe = j.me;
  const merged = merge(load(), j.me?.data); save(merged, false); await push(merged);
  return true;
}

function forget() { try { localStorage.removeItem(TOKEN); localStorage.removeItem(NAME); sessionStorage.removeItem(CRED); } catch {} lastMe = null; window.dispatchEvent(new CustomEvent('kchingu-me', { detail: load() })); }
export async function logout() { try { await fetch(`${API}/auth/logout`, { method: 'POST', headers: auth() }); } catch {} forget(); }
export async function deleteAccount(): Promise<boolean> {
  try { const r = await fetch(`${API}/me`, { method: 'DELETE', headers: auth() }); if (!r.ok) return false; } catch { return false; }
  forget(); return true;
}
export async function exportData() {
  const r = await fetch(`${API}/me/export`, { headers: auth() }); const blob = new Blob([JSON.stringify(await r.json(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kchingu-my-data.json'; a.click();
}
export async function googleClientId(): Promise<string | null> {
  try { const r = await fetch(`${API}/auth/config`); if (!r.ok) return null; return (await r.json()).google || null; } catch { return null; }
}

/** A Google sign-in token from this tab that is still fresh, or null. */
export function freshCredential(): string | null {
  try { const j = JSON.parse(sessionStorage.getItem(CRED) || 'null'); return j && Date.now() - j.t < 50 * 60_000 ? j.c : null; } catch { return null; }
}
/** Email news opt-in/out. Returns 'ok', 'reauth' (needs a fresh Google sign-in) or 'fail'. */
export async function setNews(on: boolean, credential: string | null, lang: string): Promise<'ok' | 'reauth' | 'fail'> {
  try {
    const r = await fetch(`${API}/me/news?lang=${lang}`, { method: 'POST', headers: auth(), body: JSON.stringify({ on, credential }) });
    if (r.status === 401) return 'reauth';
    if (!r.ok) return 'fail';
    const j = await r.json(); if (lastMe) lastMe.news = j.news; return 'ok';
  } catch { return 'fail'; }
}
