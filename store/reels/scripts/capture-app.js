// Capture Korean screens of the real app (guest mode) at phone size for the reel.
// Usage: node capture-app.js <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const ASSETS = path.join(ROOT, 'store/reels/assets');
const OUT = process.argv[2] || path.join(ASSETS, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const photo = (i) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ASSETS, `photos/raw-${i}.jpg`)).toString('base64');
const day = (d, h) => new Date(Date.UTC(2026, 11, d, h - 9, 12)).toISOString();
const RECIPES = [
  { date: day(5, 8), mode: 'espresso', dosing: 19.6, temp: 92, time: 35.1, yield: 31.1, beanName: '부산 시그니처 블렌드', origin: '블렌드', tasteNotes: '고소한 · 쌉쌀한 · 스파이시 · Fruity', overallRating: 4, success: true, weather: '서울 · 22.4°C · 습도 48%', beanStatus: '', imageUrl: photo(4), purchaseUrl: '' },
  { date: day(4, 9), mode: 'espresso', dosing: 19.0, temp: 92, time: 34, yield: 30.5, beanName: "'균형' 향미사 하우스 블렌드", origin: '블렌드', tasteNotes: '고소한 · 초콜릿', overallRating: 4, success: true, weather: '서울 · 19.8°C · 습도 52%', beanStatus: '', imageUrl: photo(3), purchaseUrl: '' },
  { date: day(3, 8), mode: 'espresso', dosing: 20.0, temp: 92, time: 25, yield: 32, beanName: '[로우키] 서울블렌드', origin: '블렌드', tasteNotes: '고소한 · 초콜릿', overallRating: 4, success: true, weather: '서울 · 18.1°C · 습도 61%', beanStatus: '', imageUrl: photo(2), purchaseUrl: '' },
  { date: day(2, 7), mode: 'espresso', dosing: 19.1, temp: 92, time: 28.5, yield: 26, beanName: '선호 커피 서울 블렌딩', origin: '블렌드', tasteNotes: 'Nutty · Chocolaty · Bitter', overallRating: 4, success: true, weather: '서울 · 17.5°C · 습도 55%', beanStatus: '', imageUrl: photo(1), purchaseUrl: '' },
];

async function newCtx(browser, seed) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    geolocation: { latitude: 37.5665, longitude: 126.978 }, permissions: ['geolocation'],
  });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  await ctx.addInitScript((recipes) => {
    localStorage.setItem('nmcLang', 'ko');
    // Skip first-run onboarding / install banners for clean screens.
    localStorage.setItem('nmcGuideSeenV1', '1');
    if (recipes) localStorage.setItem('coffeeRecipes', JSON.stringify(recipes));
  }, seed || null);
  return ctx;
}

const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
// Hide things that should not appear in a promo capture.
const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install, .onboarding, #onboarding, .toast { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
  :focus, :focus-visible { outline: none !important; box-shadow: none; }
`;

(async () => {
  const browser = await chromium.launch();

  // 1) Record console: viewport + full page (tab bar separately).
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('pageerror(app):', e.message));
    await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(OUT, 'rec-top.png') });
    const tab = await page.$('.tabbar, #tabbar, nav.tab-bar, .bottom-tabs');
    if (tab) await tab.screenshot({ path: path.join(OUT, 'tabbar.png') });
    console.log('tabbar element:', !!tab);
    await page.addStyleTag({ content: '.tabbar, #tabbar, nav.tab-bar, .bottom-tabs { display:none !important; }' });
    await page.screenshot({ path: path.join(OUT, 'rec-full.png'), fullPage: true });
    // Element positions in CSS px (for scroll targets in the video).
    const pos = await page.evaluate(() => {
      const y = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
      return { dose: y('#r-dosing'), temp: y('#r-temp'), time: y('#r-time'), yield: y('#r-yield'), save: y('#btn-save'), height: document.documentElement.scrollHeight };
    });
    fs.writeFileSync(path.join(OUT, 'rec-positions.json'), JSON.stringify(pos, null, 2));
    console.log('positions', pos);

    // Save modal, filled in.
    await click(page, '#btn-save');
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
      set('modal-bean-name', '부산 시그니처 블렌드');
      set('modal-origin', '블렌드');
      set('modal-taste-notes', '고소한 · 쌉쌀한 · Fruity');
      const r = document.querySelector('#modal-overall-rating-container input[value="4"]');
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      document.activeElement && document.activeElement.blur();
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'save-modal.png') });
    await ctx.close();
  }

  // 2) Timer: deterministic clock, frames from 0 to 28.5s.
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    await page.clock.install({ time: new Date('2026-12-05T08:10:00+09:00') });
    await page.clock.pauseAt(new Date('2026-12-05T08:10:01+09:00'));
    await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.clock.runFor(3000);
    await click(page, '#btn-stopwatch');
    await page.clock.runFor(600);
    await page.screenshot({ path: path.join(OUT, 'timer-ready.png') });
    await click(page, '#sw-btn-start');
    const N = 57; // 0..28.5s in 0.5s steps
    for (let i = 0; i <= N; i++) {
      await page.screenshot({ path: path.join(OUT, `timer-${String(i).padStart(3, '0')}.png`) });
      if (i < N) await page.clock.runFor(500);
    }
    await click(page, '#sw-btn-start'); // stop
    await page.clock.runFor(400);
    await page.screenshot({ path: path.join(OUT, 'timer-stopped.png') });
    console.log('timer text at stop:', await page.evaluate(() => document.getElementById('sw-time')?.textContent));
    await ctx.close();
  }

  // 3) Logbook with seeded recipes.
  {
    const ctx = await newCtx(browser, RECIPES);
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('pageerror(logbook):', e.message));
    await page.goto(ORIGIN + '/logbook.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'logbook-top.png') });
    const lbTab = await page.$('.tabbar, #tabbar, nav.tab-bar, .bottom-tabs');
    if (lbTab) await lbTab.screenshot({ path: path.join(OUT, 'tabbar-logbook.png') });
    await page.addStyleTag({ content: '.tabbar, #tabbar, nav.tab-bar, .bottom-tabs { display:none !important; }' });
    await page.screenshot({ path: path.join(OUT, 'logbook-full.png'), fullPage: true });
    await ctx.close();
  }

  // 4) Discover (demo data).
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('pageerror(discover):', e.message));
    await page.goto(ORIGIN + '/discover.html?demo=1', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'discover-top.png') });
    await ctx.close();
  }

  await browser.close();
})();
