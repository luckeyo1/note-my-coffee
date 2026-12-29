// Reel 11: the app's espresso timer (Korean, guest mode), captured at the moments the footage shows it running on the tablet.
// The tablet in the clip shows the app as it was in July; this is the same timer as it looks now, with the clip's own settings
// (19.5 g, 92.0 °C, target 28.5 s) and, frame by frame, the clip's own elapsed time: source second - 142.7 (the timer reads 3.8 at
// 146.5, 10.2 at 153.0 and 16.9 at 159.6).
// Reel 12 (--set=pov5): the same for its clip, source second - 130.95, held at the 51.6 it was stopped at (the tablet reads 50.6 at
// 181.6 and 51.6 once stopped).
// Usage (from store/reels): node scripts/capture-timer.js [--set=pov5] [--look=10.2]   -> assets/reel-<set>/timer/<tenths>.webp + timer.json
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { serveRepo, stubFirebase, mockApis, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..'), REELS = path.resolve(__dirname, '..');
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1];
const SET = arg('set') || 'pov4', look = arg('look');
const { zero: ZERO, cuts: IDS, dose, last } = {
  pov4: { zero: 142.7, cuts: ['g11'], dose: '19.5', last: 1e9 },
  pov5: { zero: 130.95, cuts: ['e1', 'e2', 'e3'], dose: '19.3', last: 516 },
}[SET];
const OUT = path.join(REELS, `assets/reel-${SET}/timer`), RAW = path.join(REELS, `assets/shots-${SET}`);

(async () => {
  const cuts = JSON.parse(fs.readFileSync(path.join(REELS, `out/${SET}/cuts.json`)));
  const times = IDS.flatMap(id => cuts[id].times_src || Array.from({ length: cuts[id].frames }, (_, k) => cuts[id].src[0] + (cuts[id].src[1] - cuts[id].src[0]) * k / (cuts[id].frames - 1)));
  const tenths = look ? [Math.round(look * 10)] : [...new Set(times.map(s => Math.min(last, Math.floor((s - ZERO) * 10 + 1e-6))))].sort((a, b) => a - b);
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await serveRepo(ctx, ROOT); await stubFirebase(ctx, ROOT); await mockApis(ctx);
  await ctx.addInitScript(() => { localStorage.setItem('nmcLang', 'ko'); localStorage.setItem('nmcGuideSeenV1', '1'); });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({ time: new Date('2026-12-28T07:27:00+09:00') });
  await page.goto(ORIGIN + '/app.html', { waitUntil: 'load' });
  await page.clock.runFor(3000); await page.waitForTimeout(1200);
  for (const [id, v] of [['dosing', dose], ['temp', '92.0'], ['time', '28.5']])
    await page.evaluate(([id, v]) => { const e = document.getElementById('r-' + id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
  await page.clock.runFor(300);
  await page.evaluate(() => document.getElementById('btn-stopwatch').click());
  await page.clock.runFor(600); await page.waitForTimeout(400);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
  await page.evaluate(() => document.getElementById('sw-btn-start').click());
  let now = 0; const seen = {};
  for (const k of tenths) {
    const to = k * 100 + 50;                     // the middle of the tenth
    await page.clock.runFor(to - now); now = to;
    seen[k] = await page.evaluate(() => document.getElementById('sw-time').textContent.trim());
    await page.screenshot({ path: path.join(RAW, `${k}.png`), animations: 'disabled' });
  }
  const box = await page.evaluate(() => Object.fromEntries(['.timer-screen', '.timer-head', '.timer-clock', '#sw-window', '#sw-hint', '.timer-actions'].map(s => {
    const b = document.querySelector(s).getBoundingClientRect(); return [s, [b.left, b.top, b.width, b.height].map(v => Math.round(v * 10) / 10)]; })));
  const wrong = tenths.filter(k => Math.abs(parseFloat(seen[k]) * 10 - k) > 0.5);
  console.log(tenths.length, 'captures; reading differs from the clip:', wrong.map(k => [k, seen[k]]), JSON.stringify(box), 'page errors:', errs.length ? errs : 'none');
  await browser.close();
  if (look) return;
  // the clock and the target-time card, one crop for all
  const b = box['#sw-window'], y0 = 70, y1 = Math.ceil(b[1] + b[3]) + 14;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(RAW, 'crop.py'), `
import sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def f(k): Image.open(sys.argv[1] + '/' + k + '.png').convert('RGB').crop((0, ${y0 * 3}, 1170, ${y1 * 3})).resize((780, ${(y1 - y0) * 2}), Image.LANCZOS).save(sys.argv[2] + '/' + k + '.webp', quality=90, method=4)
list(ThreadPoolExecutor(4).map(f, sys.argv[3:]))`);
  execFileSync('python3', [path.join(RAW, 'crop.py'), RAW, OUT, ...tenths.map(String)]);
  fs.writeFileSync(path.join(OUT, '../timer.json'), JSON.stringify({ zero: ZERO, tenths, w: 390, h: y1 - y0 }));
})();
