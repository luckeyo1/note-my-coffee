// Capture Korean screens of the real app (guest mode) for the reel.
// One recipe runs through every screen: the real share card "'균형' 향미사 하우스 블렌드"
// (19.0g · 92°C · 34s · 30.5g — inside both the SCA time window and the 1:1.5–2.5 ratio band).
// Usage: node store/reels/scripts/capture-app.js [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const ASSETS = path.join(ROOT, 'store/reels/assets');
const OUT = process.argv[2] || path.join(ASSETS, 'shots');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// Phone screen in the reel: 576×1192 px below a 54px status bar → 390×807 CSS px viewport.
const VIEW = { width: 390, height: 807 };
const STORY = { bean: "'균형' 향미사 하우스 블렌드", dose: 19.0, temp: 92, time: 34, yield: 30.5, notes: '고소한 · 초콜릿', rating: 4 };

const photo = (i) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ASSETS, `photos/raw-${i}.jpg`)).toString('base64');
const at = (d, h, m) => new Date(Date.UTC(2026, 11, d, h - 9, m)).toISOString();
const RECIPES = [
  { date: at(4, 8, 12), mode: 'espresso', dosing: 19.0, temp: 92, time: 34, yield: 30.5, beanName: STORY.bean, origin: '블렌드', tasteNotes: STORY.notes, overallRating: 4, success: true, weather: '서울 · 19.8°C · 습도 52%', beanStatus: '', imageUrl: photo(3), purchaseUrl: '' },
  { date: at(3, 9, 5), mode: 'espresso', dosing: 19.6, temp: 92, time: 35.1, yield: 31.1, beanName: '부산 시그니처 블렌드', origin: '블렌드', tasteNotes: '고소한 · 쌉쌀한 · 스파이시 · Fruity', overallRating: 4, success: true, weather: '서울 · 18.6°C · 습도 49%', beanStatus: '', imageUrl: photo(4), purchaseUrl: '' },
  { date: at(2, 8, 40), mode: 'espresso', dosing: 20.0, temp: 92, time: 25, yield: 32, beanName: '[로우키] 서울블렌드', origin: '블렌드', tasteNotes: '고소한 · 초콜릿', overallRating: 4, success: true, weather: '서울 · 18.1°C · 습도 61%', beanStatus: '', imageUrl: photo(2), purchaseUrl: '' },
  { date: at(1, 7, 55), mode: 'espresso', dosing: 19.1, temp: 92, time: 28.5, yield: 26, beanName: '선호 커피 서울 블렌딩', origin: '블렌드', tasteNotes: 'Nutty · Chocolaty · Bitter', overallRating: 4, success: true, weather: '서울 · 17.5°C · 습도 55%', beanStatus: '', imageUrl: photo(1), purchaseUrl: '' },
];

const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install, .toast { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
  :focus, :focus-visible { outline: none !important; }
`;
const HIDE_TAB = '.tabbar, #tabbar, nav.tab-bar, .bottom-tabs { display:none !important; }';
const TAB_SEL = '.tabbar, #tabbar, nav.tab-bar, .bottom-tabs';

async function newCtx(browser, seed) {
  const ctx = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    geolocation: { latitude: 37.5665, longitude: 126.978 }, permissions: ['geolocation'],
  });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  await ctx.addInitScript((recipes) => {
    localStorage.setItem('nmcLang', 'ko');
    localStorage.setItem('nmcGuideSeenV1', '1');
    if (recipes) localStorage.setItem('coffeeRecipes', JSON.stringify(recipes));
  }, seed || null);
  return ctx;
}

const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const rects = {};
// Viewport rect of an element, in CSS px (the reel scales by 576/390).
async function rect(page, key, sel) {
  const r = await page.evaluate((s) => {
    const e = typeof s === 'string' ? document.querySelector(s) : null;
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, sel);
  if (r) rects[key] = r; else console.log('missing rect', key, sel);
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];

  // 1) Record console → timer → save form, on a paused clock so every frame is exact.
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('app: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-05T08:10:00+09:00') });
    await page.clock.pauseAt(new Date('2026-12-05T08:10:01+09:00'));
    await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.clock.runFor(3000);
    await page.evaluate((s) => {
      const put = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      put('r-dosing', s.dose); put('r-temp', s.temp); put('r-yield', s.yield);
    }, STORY);
    await page.clock.runFor(1200);
    await shot(page, 'rec-top');
    await rect(page, 'recDose', '#v-dosing');
    await rect(page, 'recTemp', '#v-temp');
    rects.recTimeRowTop = await page.evaluate(() => document.getElementById('r-time').closest('.param-card, .slider-card, section, .card')?.getBoundingClientRect().top ?? null);
    const tab = await page.$(TAB_SEL);
    if (tab) await tab.screenshot({ path: path.join(OUT, 'tabbar.png') });
    await page.addStyleTag({ content: HIDE_TAB });
    await page.screenshot({ path: path.join(OUT, 'rec-full.png'), fullPage: true });
    rects.recPositions = await page.evaluate(() => {
      const y = (s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY);
      return { dose: y('#r-dosing'), temp: y('#r-temp'), time: y('#r-time'), yield: y('#r-yield'), save: y('#btn-save'), height: document.documentElement.scrollHeight };
    });
    rects.recValues = await page.evaluate(() => ({ ratio: document.querySelector('.ratio-status')?.textContent?.trim() }));
    await page.evaluate(() => scrollTo(0, 0));
    await page.addStyleTag({ content: '.tabbar, #tabbar, nav.tab-bar, .bottom-tabs { display:flex !important; }' });

    // Timer
    await click(page, '#btn-stopwatch');
    await page.clock.runFor(700);
    await page.waitForTimeout(800);
    await shot(page, 'timer-ready');
    await click(page, '#sw-btn-start');
    const N = Math.round(STORY.time / 0.5); // frames at 0.0, 0.5, … 34.0 s
    for (let i = 0; i <= N; i++) {
      await shot(page, `timer-${String(i).padStart(3, '0')}`);
      if (i < N) await page.clock.runFor(500);
    }
    await click(page, '#sw-btn-start'); // stop
    await page.clock.runFor(500);
    await shot(page, 'timer-stopped');
    await rect(page, 'timerLog', '#sw-btn-apply');
    rects.timerText = await page.evaluate(() => ({ time: document.getElementById('sw-time')?.textContent, hint: document.getElementById('sw-hint')?.textContent?.trim() }));
    rects.timerFrames = N;

    // "이 한 잔 기록하기" → timer closes and the save form opens
    await click(page, '#sw-btn-apply');
    await page.clock.runFor(1500);
    await page.waitForTimeout(1200); // CSS transitions run on real time, not the paused page clock
    await page.evaluate((s) => {
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
      set('modal-bean-name', s.bean);
      set('modal-origin', '블렌드');
      set('modal-taste-notes', s.notes);
      const r = document.querySelector(`#modal-overall-rating-container input[value="${s.rating}"]`);
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      document.getElementById('btn-success')?.click(); // the form defaults to 실패
      document.activeElement && document.activeElement.blur();
    }, STORY);
    await page.setInputFiles('#modal-image-file', { name: 'IMG_0812.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(path.join(ASSETS, 'photos/raw-3.jpg')) });
    await page.clock.runFor(600);
    await page.waitForTimeout(800);
    rects.photoLabel = await page.evaluate(() => document.querySelector('#btn-image-upload, .image-upload-btn')?.textContent?.trim() || null);
    rects.modalOpen = await page.evaluate(() => getComputedStyle(document.getElementById('recipe-modal')).display !== 'none');
    await shot(page, 'save-top');
    await rect(page, 'saveBean', '#modal-bean-name');
    await rect(page, 'saveBox', '#recipe-modal .modal-content');
    rects.saveScroll = await page.evaluate(() => { const m = document.querySelector('#recipe-modal .modal-content'); m.scrollTop = m.scrollHeight; return m.scrollTop; });
    await page.addStyleTag({ content: '#modal-close { visibility: hidden !important; }' });
    await page.clock.runFor(400);
    await page.waitForTimeout(600);
    await shot(page, 'save-bottom');
    await rect(page, 'saveBtn', '#modal-save-recipe');
    await ctx.close();
  }

  // 2) Logbook, then a search for the bean.
  {
    const ctx = await newCtx(browser, RECIPES);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('logbook: ' + e.message));
    await page.goto(ORIGIN + '/logbook.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await shot(page, 'logbook-top');
    const tab = await page.$(TAB_SEL);
    if (tab) await tab.screenshot({ path: path.join(OUT, 'tabbar-logbook.png') });
    await rect(page, 'logSearch', '#logbook-search');
    await page.fill('#logbook-search', '균형');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(800);
    await shot(page, 'logbook-search');
    rects.logCount = await page.evaluate(() => document.querySelectorAll('#recipe-cards-grid > *').length);
    await rect(page, 'logTab', TAB_SEL);
    // With a single result the page is too short to scroll the search box to the top; empty space below
    // the last card (what more results would add) lets the shot frame the query and the result together.
    await page.addStyleTag({ content: 'body { padding-bottom: 480px !important; }' });
    rects.logScroll = await page.evaluate(() => {
      const top = document.getElementById('logbook-search').getBoundingClientRect().top + scrollY;
      scrollTo(0, top - 12);
      return scrollY;
    });
    await page.waitForTimeout(600);
    await shot(page, 'logbook-search-scrolled');
    await rect(page, 'logPhoto', '#recipe-cards-grid img');
    await rect(page, 'logBean', '#recipe-cards-grid .lb-entry-head h3');
    await ctx.close();
  }

  // 3) Discover feed and a public recipe's import button (demo data).
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('discover: ' + e.message));
    await page.goto(ORIGIN + '/discover.html?demo=1', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await shot(page, 'discover-top');
    await page.goto(ORIGIN + '/post.html?demo=1&id=demo-1', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    const btnSel = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button, a')].find(e => e.textContent.includes('내 레시피로 가져오기'));
      if (!b) return null;
      b.id = b.id || 'reel-import-btn';
      let sc = b.parentElement;
      while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      sc = sc || document.scrollingElement;
      sc.scrollTop += b.getBoundingClientRect().top - 430; // button top at 430 CSS px
      return '#' + b.id;
    });
    await page.waitForTimeout(500);
    await shot(page, 'post-import');
    if (btnSel) await rect(page, 'importBtn', btnSel); else console.log('import button not found');
    await rect(page, 'postTitle', '.post-title');
    await ctx.close();
  }

  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 2));
  console.log(JSON.stringify(rects));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
