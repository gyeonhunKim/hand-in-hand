// Captures kchingu.net/kpop-bias-game/ for promo shorts (iPhone 13): idol photos blurred 34px, win/% columns hidden.
// node tools/capture_bias_screens.cjs (writes setup/rank/play.png in cwd) → save as promo-video/public/screens/bias-cup-*.jpg
const { chromium, devices } = require('playwright');
const blur = async (p) => p.evaluate(() => {
  const st = document.createElement('style');
  st.textContent = `img,video,picture{filter:blur(34px) saturate(.7)!important} .bg-table th:nth-child(n+3),.bg-table td:nth-child(n+3){display:none!important} .bg-rank-ctl{display:none!important} ins,iframe,[class*=ad-],[class*=cb-]{display:none!important}`;
  document.head.appendChild(st);
  document.querySelectorAll('*').forEach(e => { const bi = getComputedStyle(e).backgroundImage; if (bi && bi.includes('url(') && !bi.includes('gradient')) e.style.filter = 'blur(34px)'; });
});
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage();
  await p.goto('https://kchingu.net/kpop-bias-game/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await blur(p);
  await p.screenshot({ path: 'setup.png' });
  await p.locator('#rank, .bg-rank').first().scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector('.bg-rank').scrollIntoView({block:'start'}));
  await p.waitForTimeout(800); await p.screenshot({ path: 'rank.png' });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.getByRole('button', { name: /Start the world cup/i }).first().click();
  await p.waitForTimeout(1500); await blur(p);
  await p.evaluate(() => document.querySelector('[data-play]').scrollIntoView({block:'start'})); await p.waitForTimeout(500);
  await p.screenshot({ path: 'play.png' });
  await b.close();
})();
