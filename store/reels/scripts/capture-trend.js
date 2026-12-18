// Capture the real app (Korean, guest mode) for reel 7 — the "zero-synergy" home-party hand drip.
// Yesterday morning Haru logged a good hand drip (20.0 g · 93 °C · 2:45 · 320 g). Tonight, at the party, he opens the logbook,
// taps "이 레시피로 다시 추출" on that card, and the hand-drip timer walks both of them through the pours.
// Every bean name is made up (예시 …), so no real product sits next to a rating.
// Usage: node store/reels/scripts/capture-trend.js [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = process.argv[2] || path.join(ROOT, 'store/reels/assets/shots-trend');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const VIEW = { width: 390, height: 807 };
const at = (d, h, m) => new Date(Date.UTC(2026, 11, d, h - 9, m)).toISOString(); // KST wall clock, December 2026
const W = (t, h) => `서울 · ${t}°C · 습도 ${h}%`;
const rec = (id, d, h, m, o) => ({
  id, date: at(d, h, m), origin: '블렌드', beanStatus: '', imageUrl: '', purchaseUrl: '', ...o,
});
const DRIP = { mode: 'drip', dosing: 20.0, temp: 93, time: 165, yield: 320 };
// The week before the party (Dec 14–19) plus, for the closing summary only, tonight's cup.
const WEEK = [
  rec('y', 19, 8, 40, { ...DRIP, beanName: '예시 겨울 블렌드', tasteNotes: '단맛 또렷 · 끝맛 깔끔', overallRating: 4, success: true, weather: W('-1.8', 52) }),
  rec('d18', 18, 8, 25, { mode: 'espresso', dosing: 18.0, temp: 92, time: 29, yield: 36, beanName: '예시 하우스 블렌드', tasteNotes: '고소한 · 초콜릿', overallRating: 4, success: true, weather: W('0.6', 47) }),
  rec('d17', 17, 9, 5, { mode: 'drip', dosing: 18.0, temp: 92, time: 170, yield: 290, beanName: '예시 겨울 블렌드', tasteNotes: '꽃향 · 산뜻', overallRating: 4, success: true, weather: W('2.3', 55) }),
  rec('d16', 16, 8, 50, { mode: 'drip', dosing: 20.0, temp: 94, time: 150, yield: 320, beanName: '예시 겨울 블렌드', tasteNotes: '고소한 · 묵직', overallRating: 4, success: true, weather: W('1.1', 50) }),
  rec('d15b', 15, 8, 31, { mode: 'espresso', dosing: 18.0, temp: 92, time: 30, yield: 36, beanName: '예시 하우스 블렌드', tasteNotes: '단맛 · 균형', overallRating: 4, success: true, weather: W('-0.4', 44) }),
  rec('d15a', 15, 8, 24, { mode: 'espresso', dosing: 18.0, temp: 92, time: 21, yield: 36, beanName: '예시 하우스 블렌드', tasteNotes: '신맛이 튐 · 묽음', overallRating: 2, success: false, weather: W('-0.4', 44) }),
  rec('d14', 14, 9, 40, { mode: 'drip', dosing: 15.0, temp: 93, time: 150, yield: 240, beanName: '예시 겨울 블렌드', tasteNotes: '단맛 · 홍차 같은', overallRating: 4, success: true, weather: W('3.0', 58) }),
];
const TONIGHT = rec('t', 20, 20, 12, { ...DRIP, beanName: '예시 겨울 블렌드', tasteNotes: '단맛 또렷 · 끝맛 깔끔', overallRating: 4, success: true, weather: W('-3.2', 49) });

const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
  :focus, :focus-visible { outline: none !important; }
`;

async function newCtx(browser, seed) {
  const ctx = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    geolocation: { latitude: 37.5665, longitude: 126.978 }, permissions: ['geolocation'],
  });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  // later routes win: a December evening in Seoul
  await ctx.route(/api\.open-meteo\.com/, r => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ current: { temperature_2m: -3.2, relative_humidity_2m: 49, weather_code: 0, is_day: 0 } }) }));
  await ctx.addInitScript((recipes) => {
    localStorage.setItem('nmcLang', 'ko');
    localStorage.setItem('nmcGuideSeenV1', '1');
    localStorage.setItem('coffeeRecipes', JSON.stringify(recipes));
  }, seed);
  return ctx;
}

const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const rects = {};
const box = (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e) return null;
  const b = e.getBoundingClientRect();
  return { x: b.left, y: b.top, w: b.width, h: b.height };
}, sel);
async function rect(page, key, sel) {
  const r = await box(page, sel);
  if (r) rects[key] = r; else console.log('missing rect', key, sel);
}
const settle = async (page, clockMs, realMs) => { await page.clock.runFor(clockMs); await page.waitForTimeout(realMs); };

(async () => {
  const browser = await chromium.launch();
  const errs = [];

  // 1) Party night, before tonight's cup: the logbook with yesterday's card on top.
  {
    const ctx = await newCtx(browser, WEEK);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('log: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-20T19:42:00+09:00') });
    await page.goto(ORIGIN + '/logbook.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await shot(page, 'log-top');
    rects.logScroll = await page.evaluate(() => {
      const first = document.querySelector('#recipe-cards-grid > *');
      scrollTo(0, first.getBoundingClientRect().top + scrollY - 24);
      return scrollY;
    });
    await page.waitForTimeout(600);
    await shot(page, 'log-yesterday');
    rects.logCard = await page.evaluate(() => {
      const c = document.querySelector('#recipe-cards-grid > *');
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return { card: r(c), when: c.querySelector('.lb-entry-when')?.textContent.trim(), badge: r(c.querySelector('.status-indicator')), rebrew: r(c.querySelector('.lb-rebrew')) };
    });
    await ctx.close();
  }

  // 2) "다시 추출": yesterday's hand drip loads into the console (toast, then without it).
  {
    const ctx = await newCtx(browser, WEEK);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('rebrew: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-20T19:42:20+09:00') });
    await page.goto(ORIGIN + '/app.html?rebrew=y', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(500);
    await shot(page, 'rebrew-top');
    await rect(page, 'rebrewModes', '#btn-drip');
    rects.rebrewScroll = await page.evaluate(() => {
      const row = document.getElementById('v-temp').closest('.control-group');
      scrollTo(0, row.getBoundingClientRect().top + scrollY - 70);
      return scrollY;
    });
    await page.waitForTimeout(600);
    await shot(page, 'rebrew-toast');
    await rect(page, 'rebrewToast', '.nmc-toast');
    for (const id of ['dosing', 'temp', 'time', 'yield']) await rect(page, 'rebrew_' + id, '#v-' + id);
    rects.rebrewValues = await page.evaluate(() => ['v-dosing', 'v-temp', 'v-time', 'v-yield'].map(id => document.getElementById(id).textContent));
    await page.waitForTimeout(2600); // toast gone
    await shot(page, 'rebrew');
    await rect(page, 'timerBtn', '#btn-stopwatch');

    // 3) The hand-drip timer: ready, then every second (the reel picks the seconds it needs), then stopped.
    await page.clock.pauseAt(new Date('2026-12-20T19:43:00+09:00'));
    await click(page, '#btn-stopwatch');
    await settle(page, 700, 900);
    await click(page, '#sw-btn-reset');
    await settle(page, 300, 300);
    await shot(page, 'timer-ready');
    await rect(page, 'swRecipe', '#sw-recipe');
    await rect(page, 'swTime', '#sw-time');
    await rect(page, 'swStageNow', '#sw-stage-now');
    await rect(page, 'swPour', '#sw-pour');
    await rect(page, 'swStages', '#sw-stages');
    await rect(page, 'swStart', '#sw-btn-start');
    await click(page, '#sw-btn-start');
    await page.clock.runFor(50); // sample just after each whole second, so the clock reads 50.0 rather than 49.9
    const END = DRIP.time;
    const text = {};
    for (let s = 0; s <= END; s++) {
      await page.waitForTimeout(40);
      await shot(page, `timer-${String(s).padStart(3, '0')}`);
      text[s] = await page.evaluate(() => ({
        time: document.getElementById('sw-time').textContent,
        now: document.getElementById('sw-stage-now').textContent,
        water: document.getElementById('sw-water-now').textContent,
        stage: [...document.querySelectorAll('#sw-stages li')].findIndex(li => li.classList.contains('is-now')),
      }));
      if (s < END) await page.clock.runFor(1000);
    }
    rects.timerText = text;
    await click(page, '#sw-btn-start'); // stop
    await settle(page, 500, 600);
    await shot(page, 'timer-stopped');
    await rect(page, 'swHint', '#sw-hint');
    await rect(page, 'swApply', '#sw-btn-apply');
    rects.stoppedText = await page.evaluate(() => ({ time: document.getElementById('sw-time').textContent, hint: document.getElementById('sw-hint').textContent.trim() }));
    await ctx.close();
  }

  // 4) After tonight's cup: the weekly summary (7 days in a row).
  {
    const ctx = await newCtx(browser, [TONIGHT, ...WEEK]);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push('summary: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-20T20:20:00+09:00') });
    await page.goto(ORIGIN + '/logbook.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await shot(page, 'summary');
    await rect(page, 'summary', '#lb-summary, .lb-summary');
    rects.summaryText = await page.evaluate(() => [...document.querySelectorAll('.lb-stat')].map(s => s.textContent.replace(/\s+/g, ' ').trim()));
    rects.summaryCard = await page.evaluate(() => {
      const c = document.querySelector('#recipe-cards-grid > *');
      const b = c.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height, when: c.querySelector('.lb-entry-when')?.textContent.trim() };
    });
    await ctx.close();
  }

  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 2));
  const brief = { ...rects };
  delete brief.timerText;
  console.log(JSON.stringify(brief));
  const t = rects.timerText;
  console.log('timer samples:', [0, 10, 35, 36, 60, 78, 79, 100, 122, 123, 150, 165].map(s => `${s}: ${JSON.stringify(t[s])}`).join('\n'));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
