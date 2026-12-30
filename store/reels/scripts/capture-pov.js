// Capture the real app (Korean, guest mode) for reel 8 — the POV vlog of one late-evening espresso.
// The numbers are the shot in the video: 18.0 g in, 92 °C, 30 s, 36.2 g out (1 : 2.0) — dose and temperature from the user,
// time and yield read off the scale in the clip. The bean name is a plain description ("오늘의 블렌드"), not the bag's brand.
// Rating and success are never set here: the reel only shows the parts of the save form and the brew card above them.
// Reel 9 (IMG_3138) is the same flow with its own shot: 18.0 g · 92 °C (the user: same as before), 31.0 s · 38.5 g off the scale (1 : 2.1).
// Usage: node store/reels/scripts/capture-pov.js [outDir]   (default store/reels/assets/shots-pov, 3x PNG + rects.json)
//        node store/reels/scripts/capture-pov.js store/reels/assets/shots-pov2 --time=31.0 --yield=38.5
//        node store/reels/scripts/capture-pov.js store/reels/assets/shots-pov6 --time=51.0 --yield=31.0 --bean='하날레이 문 블렌드'
//        (reel 13: time and yield off the scale, the name off the bag; the dose and the temperature are the app's defaults and are not shown)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const argv = process.argv.slice(2);
const arg = (k) => (argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = argv.find(a => !a.startsWith('--')) || path.join(ROOT, 'store/reels/assets/shots-pov');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const VIEW = { width: 390, height: 844 };
const SHOT = { time: arg('time') || '30.0', yield: arg('yield') || '36.2' };   // dose 18.0 and 92.0 °C are the app's defaults already
const BEAN = arg('bean') || '오늘의 블렌드';

const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
  :focus, :focus-visible { outline: none !important; }
`;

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
const setSlider = (page, id, v) => page.evaluate(([id, v]) => {
  const e = document.getElementById('r-' + id);
  e.value = v; e.dispatchEvent(new Event('input', { bubbles: true }));
}, [id, v]);

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const ctx = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    geolocation: { latitude: 37.5665, longitude: 126.978 }, permissions: ['geolocation'],
  });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  // a December night in Seoul (the weather strip stays out of the reel's frame)
  await ctx.route(/api\.open-meteo\.com/, r => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ current: { temperature_2m: -1.8, relative_humidity_2m: 52, weather_code: 0, is_day: 0 } }) }));
  await ctx.addInitScript(() => {
    localStorage.setItem('nmcLang', 'ko');
    localStorage.setItem('nmcGuideSeenV1', '1');
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({ time: new Date('2026-12-19T22:44:00+09:00') });
  await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
  await page.addStyleTag({ content: CLEAN_CSS });
  await settle(page, 3000, 1500);
  await shot(page, 'console-top');

  // bring the four controls (dose → yield) and the save button into one screen
  rects.consoleScroll = await page.evaluate(() => {
    const row = document.getElementById('v-dosing').closest('.control-group') || document.getElementById('v-dosing');
    scrollTo(0, row.getBoundingClientRect().top + scrollY - 12);
    return scrollY;
  });
  await settle(page, 300, 500);
  await shot(page, 'console-0');                       // defaults: 18.0 g · 92.0 °C · 28.5 s · 36.0 g
  await setSlider(page, 'time', SHOT.time);
  await settle(page, 300, 400);
  await shot(page, 'console-1');                       // 30.0 s
  await setSlider(page, 'yield', SHOT.yield);
  await settle(page, 300, 400);
  await shot(page, 'console-2');                       // 36.2 g · 1 : 2.0
  for (const k of ['dosing', 'temp', 'time', 'yield']) await rect(page, 'v_' + k, '#v-' + k);
  await rect(page, 'ratio', '#ratio-num');
  await rect(page, 'save', '#btn-save');
  // the same four values on one tall screen, for a slow scroll in the reel (fixed bottom bar left below the crop)
  await page.setViewportSize({ width: VIEW.width, height: 1400 });
  await settle(page, 300, 500);
  await shot(page, 'console-tall');
  await rect(page, 'tall_save', '#btn-save');
  await rect(page, 'tall_yield', '#v-yield');
  await page.setViewportSize(VIEW);
  await settle(page, 300, 500);
  rects.values = await page.evaluate(() => ['v-dosing', 'v-temp', 'v-time', 'v-yield', 'ratio-num'].map(id => document.getElementById(id).textContent.trim()));

  // save form: the bean name typed in, a syllable at a time
  await click(page, '#btn-save');
  await settle(page, 900, 900);
  await page.evaluate(() => { document.querySelector('#recipe-modal .modal-content').scrollTop = 0; });
  const steps = [...BEAN].map((_, i) => BEAN.slice(0, i + 1)).filter(v => !v.endsWith(' '));
  steps.unshift('');
  for (let i = 0; i < steps.length; i++) {
    await page.evaluate((v) => {
      const e = document.getElementById('modal-bean-name');
      e.value = v; e.dispatchEvent(new Event('input', { bubbles: true }));
      document.activeElement && document.activeElement.blur();
    }, steps[i]);
    await settle(page, 150, 250);
    await shot(page, `save-${i}`);
  }
  await page.evaluate(() => {
    const e = document.getElementById('modal-origin');
    e.value = '블렌드'; e.dispatchEvent(new Event('input', { bubbles: true }));
    document.activeElement && document.activeElement.blur();
  });
  await settle(page, 200, 300);
  await shot(page, 'save-origin');
  await rect(page, 'saveBox', '#recipe-modal .modal-content');
  await rect(page, 'beanInput', '#modal-bean-name');
  await rect(page, 'originInput', '#modal-origin');
  await rect(page, 'saveBtn', '#modal-save-recipe');

  // save → the brew card ("기록 완료"), first record of this guest: "첫 기록 ☕"
  await click(page, '#modal-save-recipe');
  await settle(page, 1500, 1500);
  await page.waitForFunction(() => { const i = document.querySelector('#brew-share-modal .recipe-share-img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  await settle(page, 600, 800);
  await shot(page, 'brew');
  await rect(page, 'brewBox', '#brew-share-modal .recipe-share-box');
  await rect(page, 'brewImg', '#brew-share-modal .recipe-share-img');
  await rect(page, 'brewChips', '#brew-share-modal .brew-highlights');
  rects.brewImgNatural = await page.evaluate(() => { const i = document.querySelector('#brew-share-modal .recipe-share-img'); return { w: i.naturalWidth, h: i.naturalHeight }; });
  // the card image itself at its own resolution (the reel shows its upper part: badge, bean, the four values)
  const dataUrl = await page.evaluate(async () => {
    const i = document.querySelector('#brew-share-modal .recipe-share-img');
    if (i.src.startsWith('data:')) return i.src;
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
    c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(OUT, 'brew-card.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  rects.saved = await page.evaluate(() => JSON.parse(localStorage.getItem('coffeeRecipes') || '[]').map(r => ({ dosing: r.dosing, temp: r.temp, time: r.time, yield: r.yield, beanName: r.beanName, origin: r.origin, date: r.date })));
  await ctx.close();

  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 2));
  console.log(JSON.stringify(rects));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
