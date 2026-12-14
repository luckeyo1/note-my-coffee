// Render a still-image carousel page (one slide per ?n=) to JPEGs.
// The page sets window.SLIDE_READY (fonts + images) once the slide is drawn.
// Usage: node store/reels/scripts/render-slides.js --page=carousel-ps2.html --count=7 [--h=1920] [--out=store/reels/out/ps2/slide]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { serveRepo, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const page_ = opt('page', 'carousel-ps2.html');
const count = Number(opt('count', 7));
const h = Number(opt('h', 1350));
const out = path.resolve(ROOT, opt('out', 'store/reels/out/ps2/slide'));
fs.mkdirSync(path.dirname(out), { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
  await serveRepo(ctx, ROOT);
  const page = await ctx.newPage();
  let errors = 0;
  page.on('pageerror', e => { errors++; console.error('pageerror:', e.message); });
  page.on('requestfailed', r => { if (!r.url().includes('fonts.g')) { errors++; console.error('failed:', r.url()); } });
  for (let n = 1; n <= count; n++) {
    await page.goto(`${ORIGIN}/store/reels/${page_}?n=${n}${h === 1920 ? '&h=1920' : ''}`, { waitUntil: 'load' });
    await page.evaluate(() => window.SLIDE_READY);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const file = `${out}-${n}${h === 1920 ? '-916' : ''}.jpg`;
    await page.locator('#slide').screenshot({ path: file, type: 'jpeg', quality: 92 });
    console.log('slide', file);
  }
  await browser.close();
  if (errors) process.exit(1);
})();
