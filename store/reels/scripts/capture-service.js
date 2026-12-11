// Capture the Korean guest flow of the real app for reel 5 (service flow), the same recipe as reel 1
// ("'균형' 향미사 하우스 블렌드", 19.0g · 92°C · 34s · 30.5g):
//   1. record console: the dose slider runs 15.0 → 19.0 (badge CHECK → IDEAL), then the water temp 88 → 92
//   2. (timer and save form: reel 1's frames in assets/reel/ are this same recipe)
//   3. the first guest save → the app's own "☕ 기록 완료 — 자랑해보세요" brew card, 🔗 링크 복사 → ✓ 복사됨
//   4. "로그북으로 →": the first card in the logbook, then ⋯ → 공유 → 🔗 링크 복사 (the logbook's own share sheet)
//   5. a friend opens the link: "📨 받은 레시피" → 내 로그북에 저장하기 → the card lands in their logbook
// Usage: node store/reels/scripts/capture-service.js [outDir]   then   python3 store/reels/scripts/prep-screens.py shots-service reel-service
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const ASSETS = path.join(ROOT, 'store/reels/assets');
const OUT = process.argv[2] || path.join(ASSETS, 'shots-service');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const VIEW = { width: 390, height: 807 };
const STORY = { bean: "'균형' 향미사 하우스 블렌드", dose: 19.0, temp: 92, time: 34, yield: 30.5, notes: '고소한 · 초콜릿', rating: 4 };
const photo = (i) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ASSETS, `photos/raw-${i}.jpg`)).toString('base64');
const at = (d, h, m) => new Date(Date.UTC(2026, 11, d, h - 9, m)).toISOString();

const CLEAN_CSS = `
  .trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install, .toast { display: none !important; }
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
  await ctx.addInitScript((recipes) => {
    // the fake origin is plain http, so the browser hides navigator.clipboard; the real site is https and has it
    if (!navigator.clipboard) Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: (s) => { window.__clip = s; return Promise.resolve(); }, readText: () => Promise.resolve(window.__clip || '') } });
    localStorage.setItem('nmcLang', 'ko');
    localStorage.setItem('nmcGuideSeenV1', '1');
    if (recipes) localStorage.setItem('coffeeRecipes', JSON.stringify(recipes));
  }, seed || null);
  return ctx;
}

const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
// zoom crops (file names z-*): the few CSS px the reel lifts out of the phone and enlarges, kept at the full 3x
const ZOOM = { dose: { x: 175, y: 388, width: 193, height: 56 }, temp: { x: 175, y: 615, width: 193, height: 56 },
  done: { x: 21, y: 0, width: 348, height: 104 }, copy: { x: 196, y: 700, width: 157, height: 49 },
  recv: { x: 36, y: 266, width: 313, height: 156 }, badge: { x: 10, y: 640, width: 244, height: 72 },
  toLog: { x: 36, y: 758, width: 318, height: 51 }, recvSave: { x: 36, y: 552, width: 318, height: 51 } };
const zoom = (page, name, key) => page.screenshot({ path: path.join(OUT, 'z-' + name + '.png'), clip: ZOOM[key] });
const rects = {};
async function rect(page, key, sel) {
  const r = await page.evaluate((s) => {
    const e = typeof s === 'string' ? document.querySelector(s) : null;
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, sel);
  if (r) rects[key] = r; else console.log('missing rect', key, sel);
}
// rect of the first element matching sel whose text contains txt
async function rectText(page, key, sel, txt) {
  const r = await page.evaluate(([s, t]) => {
    const e = [...document.querySelectorAll(s)].find((n) => n.textContent.includes(t));
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, [sel, txt]);
  if (r) rects[key] = r; else console.log('missing rect', key, sel, txt);
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  let shareUrl = null;

  // 1–4) one guest session: console → sliders → save → brew card → logbook
  {
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push('app: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-05T08:10:00+09:00') });
    await page.clock.pauseAt(new Date('2026-12-05T08:10:01+09:00'));
    await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.clock.runFor(3000);
    const put = (vals) => page.evaluate((v) => {
      for (const [id, x] of Object.entries(v)) {
        const e = document.getElementById(id);
        e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, vals);
    await put({ 'r-dosing': 15.0, 'r-temp': 88, 'r-time': STORY.time, 'r-yield': STORY.yield });
    await page.clock.runFor(1200);
    await page.waitForTimeout(400);
    // dose 15.0 → 19.0 in 0.2 g steps (the badge turns IDEAL at 17.0), then temp 88 → 92 in 0.5 °C steps (IDEAL at 90)
    const DOSE = [], TEMP = [];
    for (let i = 0; i <= 20; i++) DOSE.push(+(15 + i * 0.2).toFixed(1));
    for (let i = 0; i <= 8; i++) TEMP.push(88 + i * 0.5);
    for (const [i, d] of DOSE.entries()) {
      await put({ 'r-dosing': d });
      await page.clock.runFor(120);
      await shot(page, `dose-${String(i).padStart(2, '0')}`);
      await zoom(page, `dose-${String(i).padStart(2, '0')}`, 'dose');
    }
    for (const [i, c] of TEMP.entries()) {
      await put({ 'r-temp': c });
      await page.clock.runFor(120);
      await shot(page, `temp-${String(i).padStart(2, '0')}`);
      await zoom(page, `temp-${String(i).padStart(2, '0')}`, 'temp');
    }
    await rect(page, 'doseRow', '#v-dosing');
    await rect(page, 'doseBadge', '#qb-dosing');
    await rect(page, 'tempRow', '#v-temp');
    await rect(page, 'tempBadge', '#qb-temp');
    await rect(page, 'modeEspresso', '#btn-espresso, [data-mode="espresso"]');
    rects.sweep = { dose: DOSE, temp: TEMP };
    rects.badges = await page.evaluate(() => ({ dose: document.getElementById('qb-dosing').textContent, temp: document.getElementById('qb-temp').textContent }));

    // the save form, filled like reel 1's (timer → 이 한 잔 기록하기 opens the same form)
    await click(page, '#btn-save');
    await page.clock.runFor(1500);
    await page.waitForTimeout(1200);
    await page.evaluate((s) => {
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
      set('modal-bean-name', s.bean);
      set('modal-origin', '블렌드');
      set('modal-taste-notes', s.notes);
      const r = document.querySelector(`#modal-overall-rating-container input[value="${s.rating}"]`);
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      document.getElementById('btn-success')?.click();
      document.activeElement && document.activeElement.blur();
    }, STORY);
    await page.setInputFiles('#modal-image-file', { name: 'IMG_0812.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(path.join(ASSETS, 'photos/raw-3.jpg')) });
    await page.clock.runFor(600);
    await page.waitForTimeout(800);
    rects.formValues = await page.evaluate(() => ({ dose: document.getElementById('r-dosing').value, temp: document.getElementById('r-temp').value, time: document.getElementById('r-time').value, yield: document.getElementById('r-yield').value }));

    // save → the first guest save opens the brew card with the trial notice
    await click(page, '#modal-save-recipe');
    for (let i = 0; i < 20; i++) {
      await page.clock.runFor(300);
      await page.waitForTimeout(300);
      const ok = await page.evaluate(() => { const im = document.querySelector('#brew-share-modal .recipe-share-img'); return !!(im && im.src && im.complete && im.naturalWidth); });
      if (ok) break;
    }
    await page.waitForTimeout(600);
    rects.done = await page.evaluate(() => {
      const m = document.getElementById('brew-share-modal');
      return m && { title: m.querySelector('.recipe-share-header span')?.textContent, notice: m.querySelector('.brew-notice')?.textContent,
        chips: [...m.querySelectorAll('.brew-chip')].map((c) => c.textContent), buttons: [...m.querySelectorAll('button')].map((b) => b.textContent.trim()),
        saved: JSON.parse(localStorage.getItem('coffeeRecipes') || '[]').length };
    });
    await shot(page, 'done-top');
    await zoom(page, 'done', 'done');
    await zoom(page, 'to-log', 'toLog');
    await rect(page, 'doneBox', '#brew-share-modal .recipe-share-box');
    await rect(page, 'doneNotice', '#brew-share-modal .brew-notice');
    await rect(page, 'doneImg', '#brew-share-modal .recipe-share-preview');
    await rect(page, 'doneTitle', '#brew-share-modal .recipe-share-header');
    // the sheet's buttons (on this 807px-tall screen the whole sheet is in view; nothing scrolls)
    await rect(page, 'doneCopy', '#brew-share-modal [data-action="copy"]');
    await rect(page, 'doneLogbook', '#brew-share-modal [data-action="continue"]');
    await click(page, '#brew-share-modal [data-action="copy"]');
    await page.clock.runFor(200);
    await page.waitForTimeout(500);
    rects.copied = await page.evaluate(() => document.querySelector('#brew-share-modal [data-action="copy"]')?.textContent);
    shareUrl = await page.evaluate(() => navigator.clipboard.readText().catch(() => null));
    // the brew card itself, full resolution
    const card = await page.evaluate(() => document.querySelector('#brew-share-modal .recipe-share-img')?.src);
    if (card) fs.writeFileSync(path.join(OUT, 'brew-card.png'), Buffer.from(card.split(',')[1], 'base64'));

    // 로그북으로 → the guest's first card
    await page.clock.runFor(2500);
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }).catch(() => {}), click(page, '#brew-share-modal [data-action="continue"]')]);
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.clock.runFor(2500);
    await page.waitForTimeout(1500);
    await shot(page, 'log-first');
    await rect(page, 'logFirstCard', '#recipe-cards-grid > *');
    await rect(page, 'logFirstBean', '#recipe-cards-grid .lb-entry-head h3');
    await rectText(page, 'logFirstRebrew', '#recipe-cards-grid a, #recipe-cards-grid button', '다시 추출');
    // 04 공유 from the logbook: ⋯ → 공유 → the brew card sheet → 🔗 링크 복사
    await rect(page, 'logMore', '#recipe-cards-grid .lb-more');
    await click(page, '#recipe-cards-grid .lb-more');
    await page.clock.runFor(300);
    await page.waitForTimeout(400);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await shot(page, 'log-menu');
    await rect(page, 'logShareItem', '#recipe-cards-grid .share-btn');
    await click(page, '#recipe-cards-grid .share-btn');
    for (let i = 0; i < 20; i++) {
      await page.clock.runFor(300);
      await page.waitForTimeout(300);
      const ok = await page.evaluate(() => { const im = document.querySelector('#brew-share-modal .recipe-share-img'); return !!(im && im.src && im.complete && im.naturalWidth); });
      if (ok) break;
    }
    await page.waitForTimeout(600);
    rects.share = await page.evaluate(() => {
      const m = document.getElementById('brew-share-modal');
      return m && { title: m.querySelector('.recipe-share-header span')?.textContent, buttons: [...m.querySelectorAll('button')].map((b) => b.textContent.trim()) };
    });
    await shot(page, 'share-top');
    await zoom(page, 'copy', 'copy');
    await rect(page, 'shareBox', '#brew-share-modal .recipe-share-box');
    await rect(page, 'shareImg', '#brew-share-modal .recipe-share-preview');
    await rect(page, 'shareCopy', '#brew-share-modal [data-action="copy"]');
    await click(page, '#brew-share-modal [data-action="copy"]');
    await page.clock.runFor(200);
    await page.waitForTimeout(500);
    rects.shareCopied = await page.evaluate(() => document.querySelector('#brew-share-modal [data-action="copy"]')?.textContent);
    shareUrl = (await page.evaluate(() => navigator.clipboard.readText())) || shareUrl;
    await shot(page, 'share-copied');
    await zoom(page, 'copied', 'copy');
    await ctx.close();
  }

  // 5) the friend opens the link (the /s short link redirects people to /logbook?share=…)
  {
    const share = shareUrl && new URL(shareUrl).searchParams.get('share');
    rects.shareUrl = shareUrl;
    if (!share) console.log('no share link captured');
    // a friend who has never used the app: a guest's own list is kept in the order it was saved (only the signed-in
    // list is sorted newest first), so an empty logbook is where the imported card honestly lands on top
    const ctx = await newCtx(browser);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push('friend: ' + e.message));
    await page.clock.install({ time: new Date('2026-12-05T12:30:00+09:00') });
    await page.goto(ORIGIN + '/logbook.html?share=' + encodeURIComponent(share || ''), { waitUntil: 'load' });
    await page.addStyleTag({ content: CLEAN_CSS });
    await page.waitForTimeout(2500);
    await shot(page, 'recv-import');
    await zoom(page, 'recv', 'recv');
    await zoom(page, 'recv-save', 'recvSave');
    await rect(page, 'recvBox', '#import-modal .recipe-share-box');
    await rect(page, 'recvSave', '#import-modal [data-action="save"]');
    await rect(page, 'recvBean', '#import-modal .import-bean');
    await rect(page, 'recvParams', '#import-modal .import-params');
    await click(page, '#import-modal [data-action="save"]');
    await page.waitForTimeout(250);
    await shot(page, 'recv-saving');
    await zoom(page, 'recv-saving', 'recvSave');
    rects.recvBtn = await page.evaluate(() => document.querySelector('#import-modal [data-action="save"]')?.textContent);
    await page.waitForTimeout(2200);
    await shot(page, 'recv-saved');
    await zoom(page, 'badge', 'badge');
    await rect(page, 'recvCard', '#recipe-cards-grid > *');
    await rect(page, 'recvBadge', '#recipe-cards-grid .shared-badge');
    rects.recvCount = await page.evaluate(() => document.querySelectorAll('#recipe-cards-grid > *').length);
    await ctx.close();
  }

  rects.zoom = ZOOM;
  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 2));
  console.log(JSON.stringify(rects, null, 1));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
