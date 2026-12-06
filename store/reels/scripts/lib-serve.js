// Serve repo files to a Playwright context from disk under a fake origin (no listening server).
const fs = require('fs');
const path = require('path');

const ORIGIN = 'http://nmc.local';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain',
};

async function serveRepo(context, root) {
  await context.route(ORIGIN + '/**', async (route) => {
    const url = new URL(route.request().url());
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    let file = path.join(root, p);
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      return route.fulfill({ status: 404, body: 'not found' });
    }
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(file) });
  });
}

module.exports = { serveRepo, ORIGIN };

// Stub the Firebase CDN modules (blocked here). Guest/local mode needs none of them.
function firebaseStub(root, mod) {
  const names = new Set();
  const re = new RegExp('import\\s*\\{([^}]*)\\}\\s*from\\s*[\'"]https://www\\.gstatic\\.com/firebasejs/[^\'"]*/' + mod + '\\.js[\'"]', 'g');
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    let m; while ((m = re.exec(src))) m[1].replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').split(',')
      .map(s => s.trim().split(/\s+as\s+/)[0]).filter(n => /^[A-Za-z_$][\w$]*$/.test(n)).forEach(n => names.add(n));
  }
  const lines = [
    "const P = () => new Proxy(function(){}, { get: (t, k) => k === 'then' ? undefined : (k === 'currentUser' ? null : P()), apply: () => P() });",
  ];
  for (const n of names) {
    if (n === 'onAuthStateChanged') lines.push('export const onAuthStateChanged = (a, cb) => { setTimeout(() => cb && cb(null), 0); return () => {}; };');
    else if (/^(getDocs|getDoc|addDoc|setDoc|updateDoc|deleteDoc|runTransaction|uploadString|getDownloadURL|deleteObject|signInWithPopup|signOut|getRedirectResult|setPersistence|signInWithRedirect)$/.test(n))
      lines.push(`export const ${n} = async () => ({ docs: [], empty: true, size: 0, exists: () => false, data: () => ({}), forEach(){} });`);
    else if (/^[A-Z]/.test(n)) lines.push(`export class ${n} { constructor(){ return P(); } }`);
    else lines.push(`export const ${n} = (...a) => P();`);
  }
  return lines.join('\n');
}

async function stubFirebase(context, root) {
  await context.route(/https:\/\/www\.gstatic\.com\/firebasejs\/.*\/(firebase-[a-z-]+)\.js/, (route) => {
    const mod = route.request().url().match(/(firebase-[a-z-]+)\.js/)[1];
    route.fulfill({ status: 200, contentType: 'text/javascript', body: firebaseStub(root, mod) });
  });
}

module.exports.stubFirebase = stubFirebase;

// Mock the weather/geo APIs (blocked here) with a calm Seoul morning.
async function mockApis(context) {
  await context.route(/api\.open-meteo\.com/, r => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ current: { temperature_2m: 22.4, relative_humidity_2m: 48, weather_code: 1, is_day: 1 } }) }));
  await context.route(/api\.bigdatacloud\.net/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ city: '서울' }) }));
  await context.route(/ipapi\.co/, r => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ latitude: 37.5665, longitude: 126.978, city: '서울' }) }));
  await context.route(/googletagmanager|google-analytics/, r => r.abort());
}
module.exports.mockApis = mockApis;
