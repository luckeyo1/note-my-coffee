// Render store/reels/reel.html frame by frame into an MP4 (1080x1920, 30fps, H.264).
// The page exposes window.REEL = { duration, fps, ready: Promise, seek(t) }.
// Usage: node store/reels/scripts/render.js [out.mp4] [--page=reel.html] [--query=k=v&...] [--from=sec] [--to=sec] [--still=sec,sec,...] [--crf=17]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { serveRepo, ORIGIN } = require('./lib-serve');

const ROOT = path.resolve(__dirname, '../../..');
const args = process.argv.slice(2);
const opt = (k) => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const out = args.find(a => !a.startsWith('--')) || path.join(ROOT, 'store/reels/out/reel.mp4');
fs.mkdirSync(path.dirname(out), { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await serveRepo(ctx, ROOT);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('pageerror:', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(ORIGIN + '/store/reels/' + (opt('page') || 'reel.html') + '?render=1' + (opt('query') ? '&' + opt('query') : ''), { waitUntil: 'load' });
  await page.evaluate(() => window.REEL.ready);
  const { duration, fps } = await page.evaluate(() => ({ duration: window.REEL.duration, fps: window.REEL.fps }));

  const stills = opt('still');
  if (stills) {
    for (const s of stills.split(',').map(Number)) {
      await page.evaluate((t) => window.REEL.seek(t), s);
      const file = out.replace(/\.mp4$/, '') + `-t${s.toFixed(2)}.png`;
      await page.screenshot({ path: file });
      console.log('still', file);
    }
    await browser.close();
    return;
  }

  const from = Number(opt('from') || 0), to = Math.min(Number(opt('to') || duration), duration);
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
    '-shortest', '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf') || '17', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-r', String(fps), '-g', String(fps), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  for (let i = n0; i < n1; i++) {
    await page.evaluate((t) => window.REEL.seek(t), i / fps);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${n1} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  await browser.close();
  console.log('wrote', out);
})();
