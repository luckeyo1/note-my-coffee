// Capture the real app (Korean, guest mode) for reel 2 — a barista dialing in one bean.
// Same bean and the same 18.0 g → 36.0 g (1:2.0) for both shots; only the grind changes (outside the app),
// so the timer shows the result: shot 1 runs fast (22.0 s, under-extraction warning), shot 2 lands at 29.0 s.
// Usage: node store/reels/scripts/capture-barista.js [outDir]
//        NMC_EXAMPLE_BEANS=1 … — every bean gets a made-up name (reel 6 and its carousel): the defaults are real roasters' beans,
//        and a real product next to a failed shot's low rating could read as a review of that product.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const ASSETS = path.join(ROOT, 'store/reels/assets');
const OUT = process.argv[2] || path.join(ASSETS, 'shots-barista');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const VIEW = { width: 390, height: 807 };       // phone screen in the reel (576×1192 px below a 54 px status bar)
const EXAMPLE = process.env.NMC_EXAMPLE_BEANS === '1';
const BEAN = EXAMPLE ? '예시 하우스 블렌드' : "'균형' 향미사 하우스 블렌드";
const OTHER = EXAMPLE ? ['예시 서울 블렌드', '예시 시그니처 블렌드'] : ['[로우키] 서울블렌드', '부산 시그니처 블렌드'];
// from: the reel only shows the last seconds of each run, so frames are saved from there on
const SHOT1 = { time: 22, from: 15, notes: '신맛이 튐 · 단맛 부족', rating: 2, success: false };
const SHOT2 = { time: 29, from: 21, notes: '단맛 또렷 · 끝맛 깔끔', rating: 4, success: true };

const at = (d, h, m) => new Date(Date.UTC(2026, 11, d, h - 9, m)).toISOString();
const WEATHER = '서울 · 22.4°C · 습도 48%';
const entry = (id, m, s) => ({
  id, date: at(5, 8, m), mode: 'espresso', dosing: 18.0, temp: 92, time: s.time, yield: 36, beanName: BEAN, origin: '블렌드',
  tasteNotes: s.notes, overallRating: s.rating, success: s.success, weather: WEATHER, beanStatus: '', imageUrl: '', purchaseUrl: '',
});
// Logbook: this morning's two shots on top of a few earlier days (real share-card beans and photos).
const RECIPES = [
  entry('shot2', 16, SHOT2),
  entry('shot1', 11, SHOT1),
  // earlier days without photos, so nothing below draws the eye away from this morning's two shots
  { id: 'd3', date: at(3, 8, 40), mode: 'espresso', dosing: 20.0, temp: 92, time: 25, yield: 32, beanName: OTHER[0], origin: '블렌드', tasteNotes: '고소한 · 초콜릿', overallRating: 4, success: true, weather: '서울 · 18.1°C · 습도 61%', beanStatus: '', imageUrl: '', purchaseUrl: '' },
  { id: 'd2', date: at(2, 9, 5), mode: 'espresso', dosing: 19.6, temp: 92, time: 35.1, yield: 31.1, beanName: OTHER[1], origin: '블렌드', tasteNotes: '고소한 · 쌉쌀한', overallRating: 4, success: true, weather: '서울 · 18.6°C · 습도 49%', beanStatus: '', imageUrl: '', purchaseUrl: '' },
];

const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
  :focus, :focus-visible { outline: none !important; }
`;

async function newCtx(browser, { humidity = 48, seed = null } = {}) {
  const ctx = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    geolocation: { latitude: 37.5665, longitude: 126.978 }, permissions: ['geolocation'],
  });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  // later routes win: weather with the humidity this scene needs
  await ctx.route(/api\.open-meteo\.com/, r => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ current: { temperature_2m: 22.4, relative_humidity_2m: humidity, weather_code: 1, is_day: 1 } }) }));
  await ctx.addInitScript((recipes) => {
    localStorage.setItem('nmcLang', 'ko');
    localStorage.setItem('nmcGuideSeenV1', '1');
    if (recipes) localStorage.setItem('coffeeRecipes', JSON.stringify(recipes));
  }, seed);
  return ctx;
}

const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const rects = {};
async function rect(page, key, sel) {
  const r = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, sel);
  if (r) rects[key] = r; else console.log('missing rect', key, sel);
}
const settle = async (page, clockMs, realMs) => { await page.clock.runFor(clockMs); await page.waitForTimeout(realMs); };

// One timed shot: frames every 0.5 s (named by index from 0.0 s; saved from s.from on), the stopped sheet, then the save form.
async function timedShot(page, key, s) {
  await click(page, '#btn-stopwatch');
  await settle(page, 700, 800);
  await click(page, '#sw-btn-reset'); // reopening keeps the last result; a new shot starts from 0.0
  await settle(page, 300, 300);
  await click(page, '#sw-btn-start');
  const n = Math.round(s.time / 0.5);
  for (let i = 0; i <= n; i++) {
    if (i * 0.5 >= s.from) await shot(page, `${key}-timer-${String(i).padStart(3, '0')}`);
    if (i < n) await page.clock.runFor(500);
  }
  await click(page, '#sw-btn-start'); // stop
  await page.clock.runFor(500);
  await shot(page, `${key}-timer-stopped`);
  await rect(page, `${key}Hint`, '#sw-hint');
  await rect(page, `${key}Time`, '#sw-time');
  await rect(page, `${key}Yield`, '#v-yield');
  await rect(page, `${key}Log`, '#sw-btn-apply');
  rects[`${key}Frames`] = n;
  rects[`${key}Text`] = await page.evaluate(() => ({ time: document.getElementById('sw-time').textContent, hint: document.getElementById('sw-hint').textContent.trim() }));

  // "이 한 잔 기록하기" → save form
  await click(page, '#sw-btn-apply');
  await settle(page, 1500, 1200);
  await page.evaluate((s) => {
    const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('modal-bean-name', s.bean);
    set('modal-origin', '블렌드');
    set('modal-taste-notes', s.notes);
    const r = document.querySelector(`#modal-overall-rating-container input[value="${s.rating}"]`);
    if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    document.getElementById(s.success ? 'btn-success' : 'btn-fail')?.click();
    document.activeElement && document.activeElement.blur();
  }, { ...s, bean: BEAN });
  // the modal keeps its scroll position between openings; each form starts from the top
  await page.evaluate(() => { document.querySelector('#recipe-modal .modal-content').scrollTop = 0; });
  await settle(page, 600, 700);
  await shot(page, `${key}-save-top`);
  await rect(page, `${key}SaveBox`, '#recipe-modal .modal-content');
  // scroll to the result row; the full scroll would cut the origin field under the box top, so stop just above it
  rects[`${key}SaveScroll`] = await page.evaluate(() => {
    const m = document.querySelector('#recipe-modal .modal-content');
    const gap = document.getElementById('modal-origin').getBoundingClientRect().top - m.getBoundingClientRect().top - 6;
    m.scrollTop = Math.min(m.scrollHeight - m.clientHeight, Math.round(gap));
    return m.scrollTop;
  });
  await page.addStyleTag({ content: '#modal-close { visibility: hidden !important; }' });
  await settle(page, 400, 600);
  await shot(page, `${key}-save-bottom`);
  await rect(page, `${key}Result`, s.success ? '#btn-success' : '#btn-fail');
  await rect(page, `${key}ResultRow`, '#modal-success-fail');
  await rect(page, `${key}Notes`, '#modal-taste-notes');
  await rect(page, `${key}SaveBtn`, '#modal-save-recipe');
  // close the form without saving (the logbook scene is seeded with both shots)
  await page.addStyleTag({ content: '#modal-close { visibility: visible !important; }' });
  await page.evaluate(() => { document.querySelector('#recipe-modal .modal-content').scrollTop = 0; });
  await click(page, '#modal-cancel');
  await settle(page, 800, 900);
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];

  // 1) Shot 1 → save as 실패 → shot 2 → save as 성공.
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('app: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-05T08:10:00+09:00') });
    await page.clock.pauseAt(new Date('2026-12-05T08:10:01+09:00'));
    await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.clock.runFor(3000);
    await shot(page, 'console-top');
    await rect(page, 'conDose', '#v-dosing');
    await rect(page, 'conWeather', '#env-hint');

    await timedShot(page, 's1', SHOT1);

    await timedShot(page, 's2', SHOT2);
    await ctx.close();
  }

  // 2) Logbook this morning (오늘) and the next morning (어제): the success above the fail.
  for (const [key, now] of [['log', '2026-12-05T08:20:00+09:00'], ['next', '2026-12-06T08:05:00+09:00']]) {
    const ctx = await newCtx(browser, { seed: RECIPES });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(key + ': ' + e.message));
    await page.clock.install({ time: new Date(now) });
    await page.goto(ORIGIN + '/logbook.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    if (key === 'log') await shot(page, 'log-top');
    // scroll so both entries sit together near the top of the screen
    rects[key + 'Scroll'] = await page.evaluate(() => {
      const first = document.querySelector('#recipe-cards-grid > *');
      scrollTo(0, first.getBoundingClientRect().top + scrollY - 24);
      return scrollY;
    });
    await page.waitForTimeout(600);
    await shot(page, key + '-shots');
    rects[key + 'Cards'] = await page.evaluate(() => [...document.querySelectorAll('#recipe-cards-grid > *')].slice(0, 2).map((c) => {
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      const time = [...c.querySelectorAll('.lb-entry-stats > div')].find(d => d.querySelector('dt')?.textContent.trim() === '시간');
      return { card: r(c), when: c.querySelector('.lb-entry-when')?.textContent.trim(), time: r(time), badge: r(c.querySelector('.status-indicator')), notes: r(c.querySelector('.lb-entry-notes')), rebrew: r(c.querySelector('.lb-rebrew')) };
    }));
    await ctx.close();
  }

  // 3) Next morning: "다시 추출" loads yesterday's 29 s shot into the console.
  {
    const ctx = await newCtx(browser, { seed: RECIPES });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('rebrew: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-06T08:05:20+09:00') });
    await page.goto(ORIGIN + '/app.html?rebrew=shot2', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(500);
    // bring the temperature and time rows up so the loaded 29.0 sits above the toast
    rects.rebrewScroll = await page.evaluate(() => {
      const row = document.getElementById('lbl-temp')?.closest('.control-group') || document.getElementById('v-temp').closest('.control-group');
      scrollTo(0, row.getBoundingClientRect().top + scrollY - 70);
      return scrollY;
    });
    await page.waitForTimeout(600);
    await shot(page, 'rebrew-toast');
    await rect(page, 'rebrewToast', '.nmc-toast');
    await rect(page, 'rebrewTime', '#v-time');
    await rect(page, 'rebrewTemp', '#v-temp');
    rects.rebrewValues = await page.evaluate(() => ['v-dosing', 'v-temp', 'v-time', 'v-yield'].map(id => document.getElementById(id).textContent));
    await page.waitForTimeout(2600); // toast gone
    await shot(page, 'rebrew');
    await ctx.close();
  }

  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 2));
  console.log(JSON.stringify(rects));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
