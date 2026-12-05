// "My KChingu": saved posts, trip cart and Korean progress.
// Works without an account (browser storage only). After Google sign-in it syncs with /api/me so it follows you across devices.
// No cookies: the session token lives in localStorage and is sent as a Bearer header.

export type Saved = { u: string; t: string; c: string; img?: string; at: number };
export type Quiz = { last: string; streak: number; best: number; solved: number; today?: unknown };
export type Visits = { last: string; streak: number; best: number; days: number };
export type MeData = { v: 1; saved: Saved[]; words: string[]; seen: string[]; fav: string[]; study: string[]; quiz?: Quiz; visits: Visits; updated: number };

const KEY = 'kchingu-me';
const TOKEN = 'kchingu-me-token';
const NAME = 'kchingu-me-name';
const CRED = 'kchingu-me-cred'; // the Google sign-in token, kept for this tab only (valid ~1 h), so opting in to emails needs no second sign-in
export let lastMe: any = null;
const API = '/api';

const QUIZ = 'kchingu-quiz'; // written by the daily quiz page
const empty = (): MeData => ({ v: 1, saved: [], words: [], seen: [], fav: [], study: [], visits: { last: '', streak: 0, best: 0, days: 0 }, updated: 0 });
const localQuiz = (): Quiz | undefined => { try { return JSON.parse(localStorage.getItem(QUIZ) || 'null') || undefined; } catch { return undefined; } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function load(): MeData {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) return { ...empty(), ...d }; } catch {}
  return empty();
}

let timer: number | undefined;
// Never push before this page has pulled the account copy: a stale device must not overwrite newer data.
let synced = false; let pending = false;
export function save(d: MeData, sync = true) {
  d.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
  window.dispatchEvent(new CustomEvent('kchingu-me', { detail: d }));
  if (sync && token()) {
    if (!synced) { pending = true; return; }
    clearTimeout(timer); timer = window.setTimeout(() => push(load()), 800);
  }
}

export const token = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
export const userName = () => { try { return localStorage.getItem(NAME); } catch { return null; } };

export function isSaved(u: string) { return load().saved.some((s) => s.u === u); }
export function toggleSaved(item: Omit<Saved, 'at'>) {
  const d = load(); const i = d.saved.findIndex((s) => s.u === item.u);
  if (i >= 0) d.saved.splice(i, 1); else d.saved.unshift({ ...item, at: Date.now() });
  d.saved = d.saved.slice(0, 300); save(d); return i < 0;
}
export function toggleFav(id: string) {
  const d = load(); const on = !d.fav.includes(id);
  d.fav = on ? [...d.fav, id].slice(0, 20) : d.fav.filter((x) => x !== id); save(d); return on;
}
/** Counts visit days (local calendar). Saves at most once a day. */
export function touchVisit() {
  const d = load(); const t = today(); const v = d.visits;
  if (v.last === t) return v;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yest = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  v.streak = v.last === yest ? v.streak + 1 : 1; v.best = Math.max(v.best, v.streak); v.days += 1; v.last = t;
  save(d); return v;
}
export function hasWord(w: string) { return load().words.includes(w); }
export function toggleWord(w: string) {
  const d = load(); const on = !d.words.includes(w);
  d.words = on ? [w, ...d.words].slice(0, 2000) : d.words.filter((x) => x !== w);
  if (on) d.study = d.study.filter((x) => x !== w); // learned → off the to-learn list
  save(d); return on;
}
/** "My words to learn": words a visitor saved (e.g. the word of the day) for the flashcards on /me/. */
export function hasStudy(w: string) { return load().study.includes(w); }
export function toggleStudy(w: string) {
  const d = load(); const on = !d.study.includes(w);
  d.study = on ? [w, ...d.study].slice(0, 300) : d.study.filter((x) => x !== w); save(d); return on;
}

const auth = (): HeadersInit => ({ Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' });
async function push(d: MeData) { d.quiz = localQuiz() ?? d.quiz; try { await fetch(`${API}/me/data`, { method: 'PUT', headers: auth(), body: JSON.stringify({ data: d }) }); } catch {} }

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
    fav: [...new Set([...a.fav, ...(b.fav || [])])].slice(0, 20),
    study: [...new Set([...a.study, ...(b.study || [])])].filter((w) => !a.words.includes(w) && !(b.words || []).includes(w)).slice(0, 300),
    quiz: (b.quiz?.solved ?? -1) > (a.quiz?.solved ?? -1) ? b.quiz : a.quiz,
    visits: (b.visits?.days ?? 0) > a.visits.days ? { ...b.visits!, last: a.visits.last > b.visits!.last ? a.visits.last : b.visits!.last } : a.visits,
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
    const local = load(); local.quiz = localQuiz() ?? local.quiz; const merged = merge(local, me.data);
    // Quiz progress from another device wins if it has more answers.
    if (merged.quiz && (merged.quiz.solved ?? 0) > (localQuiz()?.solved ?? -1)) { try { localStorage.setItem(QUIZ, JSON.stringify(merged.quiz)); } catch {} }
    save(merged, false); synced = true;
    const md = me.data || {};
    if (pending) { pending = false; await push(merged); return true; }
    if (JSON.stringify(merged.saved) !== JSON.stringify(md.saved) || merged.words.length !== (md.words || []).length || merged.fav.join() !== (md.fav || []).join() || merged.study.join() !== (md.study || []).join()
        || (merged.quiz?.solved ?? 0) !== (md.quiz?.solved ?? 0) || merged.visits.days !== (md.visits?.days ?? 0)) await push(merged);
    return true;
  } catch { return false; }
}

export async function login(credential: string): Promise<boolean> {
  const r = await fetch(`${API}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
  if (!r.ok) return false;
  const j = await r.json();
  try { localStorage.setItem(TOKEN, j.token); localStorage.setItem(NAME, j.me?.name || ''); sessionStorage.setItem(CRED, JSON.stringify({ c: credential, t: Date.now() })); } catch {}
  lastMe = j.me; synced = true;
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

/** Change the account nickname (allowed once). Returns 'ok' or an error code (length, chars, taken, once, fail). */
export async function changeNick(name: string): Promise<string> {
  try {
    const r = await fetch(`${API}/me/nick`, { method: 'POST', headers: auth(), body: JSON.stringify({ name }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return j.error || 'fail';
    lastMe = { ...lastMe, ...j }; try { localStorage.setItem(NAME, j.name); } catch {} return 'ok';
  } catch { return 'fail'; }
}

export type Activity = { questions: { id: number; topic: string; text: string; status: string; answer: string | null; createdAt: string }[];
  corrections: { token: string; text: string; status: string; createdAt: string }[] };
let actCache: Promise<Activity | null> | null = null; let actFor = '';
/** Your own questions and corrections (signed in only). Cached per page view. */
export function activity(): Promise<Activity | null> {
  const t = token(); if (!t) return Promise.resolve(null);
  if (actCache && actFor === t) return actCache;
  actFor = t;
  return actCache = fetch(`${API}/me/activity`, { headers: auth() }).then((r) => r.ok ? r.json() : null).catch(() => null);
}
