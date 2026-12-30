// Capture the real app (Korean, guest mode) for reel 14 — the save form filled in from the bean bag: the name, the four origins
// (tapped as tags, Brazil · Guatemala · Colombia · Ethiopia) and the one tasting note the user found (roasted pecan).
// Nothing is saved, and the rating is not shown. Usage: node store/reels/scripts/capture-bean.js [outDir]   (3x PNG + rects.json)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = process.argv[2] || path.join(ROOT, 'store/reels/assets/shots-pov7');
fs.mkdirSync(OUT, { recursive: true });
const BEAN = '하날레이 문 블렌드', ORIGINS = ['브라질', '과테말라', '콜롬비아', '에티오피아'], FOUND = '로스티드 피칸';

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 1500 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await serveRepo(ctx, ROOT);
  await stubFirebase(ctx, ROOT);
  await mockApis(ctx);
  await ctx.addInitScript(() => { localStorage.setItem('nmcLang', 'ko'); localStorage.setItem('nmcGuideSeenV1', '1'); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
  await page.addStyleTag({ content: `.trust-bar, .demo-banner, .install-banner, #install-banner, .a2hs, .pwa-install { display: none !important; }
    *, *::before, *::after { caret-color: transparent !important; transition: none !important; } :focus, :focus-visible { outline: none !important; }` });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('#btn-save').click());
  await page.waitForTimeout(900);
  const type = (id, v) => page.evaluate(([id, v]) => {
    const e = document.getElementById(id);
    e.value = v; e.dispatchEvent(new Event('input', { bubbles: true }));
    document.activeElement && document.activeElement.blur();
  }, [id, v]);
  const tap = (cloud, value) => page.evaluate(([c, v]) => document.querySelector(`#${c} [data-value="${v}"]`).click(), [cloud, value]);
  const names = [];
  const shot = async (name) => { await page.waitForTimeout(120); await page.screenshot({ path: path.join(OUT, name + '.png') }); names.push(name); };

  await type('modal-bean-name', BEAN);
  await shot('origin-0');
  for (let i = 0; i < ORIGINS.length; i++) { await tap('origin-tag-cloud', ORIGINS[i]); await shot(`origin-${i + 1}`); }
  await shot('taste-0');
  const steps = [...FOUND].map((_, i) => FOUND.slice(0, i + 1)).filter(v => !v.endsWith(' '));
  for (let i = 0; i < steps.length; i++) { await type('modal-taste-notes', steps[i]); await shot(`taste-${i + 1}`); }
  const rects = await page.evaluate(() => {
    const o = {}, r = (k, e) => { if (!e) return; const b = e.getBoundingClientRect(); o[k] = [b.left, b.top, b.width, b.height].map(v => +v.toFixed(1)); };
    r('bean', document.getElementById('group-bean-name')); r('origin', document.getElementById('modal-origin').closest('.modal-form-group'));
    r('originInput', document.getElementById('modal-origin')); r('taste', document.getElementById('modal-taste-notes').closest('.modal-form-group'));
    r('tasteInput', document.getElementById('modal-taste-notes')); r('box', document.querySelector('#recipe-modal .modal-content'));
    o.originValue = document.getElementById('modal-origin').value; o.tasteValue = document.getElementById('modal-taste-notes').value;
    return o;
  });
  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify({ ...rects, names }, null, 1));
  console.log(JSON.stringify(rects), 'page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
