// Google sign-in popup for forms that need an account (questions, corrections).
// The Google script loads only when the popup opens. Resolves true once signed in, false if closed.
import { token, login, googleClientId } from './me-client';

const TXT = {
  en: { title: 'Sign in to continue', nick: 'Free, with Google. Your real name is never shown: you get a random nickname (change it once on My KChingu).', fail: 'Sign-in failed. Please try again.', close: 'Close' },
  ko: { title: '로그인하고 계속하기', nick: '구글로 무료 로그인. 실명은 보이지 않고 랜덤 닉네임이 생겨요 (내 KChingu에서 1번 변경 가능).', fail: '로그인이 안 됐어요. 다시 시도해 주세요.', close: '닫기' },
  ja: { title: 'ログインして続ける', nick: 'Googleで無料ログイン。本名は表示されず、ランダムなニックネームが付きます（マイページで1回変更可）。', fail: 'ログインできませんでした。もう一度お試しください。', close: '閉じる' },
  hu: { title: 'Jelentkezz be a folytatáshoz', nick: 'Ingyenes, Google-lel. A valódi neved sosem jelenik meg: véletlen becenevet kapsz (egyszer megváltoztathatod az Én KChingum oldalon).', fail: 'A bejelentkezés nem sikerült. Próbáld újra.', close: 'Bezárás' },
  es: { title: 'Inicia sesión para continuar', nick: 'Gratis, con Google. Tu nombre real nunca se muestra: recibes un apodo aleatorio (puedes cambiarlo una vez en Mi KChingu).', fail: 'No se pudo iniciar sesión. Inténtalo de nuevo.', close: 'Cerrar' },
  de: { title: 'Melde dich an, um fortzufahren', nick: 'Kostenlos, mit Google. Dein echter Name wird nie angezeigt: Du bekommst einen zufälligen Spitznamen (einmal änderbar unter Mein KChingu).', fail: 'Anmeldung fehlgeschlagen. Bitte versuch es noch einmal.', close: 'Schließen' },
  id: { title: 'Masuk untuk melanjutkan', nick: 'Gratis, dengan Google. Nama aslimu tidak pernah ditampilkan: kamu mendapat nama panggilan acak (bisa diganti sekali di KChingu-ku).', fail: 'Gagal masuk. Coba lagi.', close: 'Tutup' },
};
let gis: Promise<any> | null = null; let onCred: (c: string) => void = () => {};
const loadGis = (cid: string) => gis ??= new Promise((ok, bad) => {
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onerror = bad;
  s.onload = () => { try { const g = (window as any).google; g.accounts.id.initialize({ client_id: cid, callback: (r: { credential: string }) => onCred(r.credential) }); ok(g); } catch (e) { bad(e); } };
  document.head.appendChild(s);
});

const CSS = `.kc-gm{border:none;border-radius:18px;padding:22px 20px 16px;max-width:min(360px,calc(100vw - 32px));text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.18)}
.kc-gm::backdrop{background:rgba(20,10,30,.45)}.kc-gm b{display:block;font-size:1.1rem;margin:0 0 6px}.kc-gm p{font-size:.9rem;margin:0}
.kc-gm .g{display:flex;justify-content:center;min-height:44px;margin:14px 0 6px}.kc-gm .x{position:absolute;top:8px;right:10px;border:none;background:none;font-size:1.1rem;cursor:pointer;color:#888}.kc-gm .m{color:#c0392b}`;

export function requireSignIn(lang: string): Promise<boolean> {
  if (token()) return Promise.resolve(true);
  const t = TXT[lang as keyof typeof TXT] || TXT.en;
  if (!document.getElementById('kc-gm-css')) { const st = document.createElement('style'); st.id = 'kc-gm-css'; st.textContent = CSS; document.head.append(st); }
  const d = document.createElement('dialog'); d.className = 'kc-gm';
  const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', t.close);
  const b = document.createElement('b'); b.textContent = '🔒 ' + t.title;
  const p = document.createElement('p'); p.textContent = t.nick;
  const g = document.createElement('div'); g.className = 'g';
  const m = document.createElement('p'); m.className = 'm'; m.setAttribute('role', 'status');
  d.append(x, b, p, g, m); document.body.append(d); d.showModal();
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok: boolean) => { if (done) return; done = true; d.close(); d.remove(); resolve(ok); };
    x.onclick = () => finish(false); d.addEventListener('cancel', () => finish(false));
    d.addEventListener('click', (e) => { if (e.target === d) finish(false); });
    (async () => {
      const cid = await googleClientId(); if (!cid) { m.textContent = t.fail; return; }
      onCred = async (c) => { if (await login(c)) finish(true); else m.textContent = t.fail; };
      try { (await loadGis(cid)).accounts.id.renderButton(g, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: lang }); } catch { m.textContent = t.fail; }
    })();
  });
}
