// Sound tests. Run: node tests/sound.test.js
// Headless Chromium is lenient about audio, so these pages pretend to be iPhone Safari:
//  - AudioContext.resume() only works inside touchend, click, keydown or pointerup (WebKit's rule; pointerdown is too early),
//  - navigator.audioSession exists, as in iOS 17+, so we can see which session type the game asks for.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serve = () => new Promise(res => {
  const s = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0, () => res(s));
});

function likeIOS() {
  const C = window.AudioContext, GESTURE = ['touchend', 'click', 'keydown', 'pointerup', 'mouseup'];
  window.__acs = [];
  window.AudioContext = window.webkitAudioContext = class extends C {
    constructor(...a) { super(...a); window.__acs.push(this); }
    resume() { const e = window.event; return e && GESTURE.includes(e.type) ? super.resume() : Promise.reject(new Error('not allowed outside a gesture')); }
  };
  navigator.audioSession = { type: 'auto' };
}

let browser, base, cur;
async function start() {
  const p = await browser.newPage(devices['iPhone 13']); cur = p; p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.addInitScript(likeIOS); await p.goto(base);
  await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 60000 });
  await p.tap('#go'); await p.waitForTimeout(400);
  return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
const assert = (c, m) => { if (!c) throw new Error('assert: ' + m); };
const T = []; const test = (name, f) => T.push({ name, f });

test('sound starts when you tap Be Greg', async () => {
  const p = await start(); const s = await ev(p, () => __acs.length && __acs[0].state);
  assert(s === 'running', 'audio should be running, got ' + s); return p;
});
test('asks iOS for playback audio so the silent switch does not mute the game', async () => {
  const p = await start(); const t = await ev(p, () => navigator.audioSession.type);
  assert(t === 'playback', 'audioSession.type should be playback, got ' + t); return p;
});
test('a tap brings sound back after iOS interrupts it', async () => {
  const p = await start();
  await ev(p, () => __acs[0].suspend()); await p.waitForTimeout(200);
  assert((await ev(p, () => __acs[0].state)) === 'suspended', 'setup: should be suspended');
  await p.touchscreen.tap(450, 300); await p.waitForTimeout(400);
  const s = await ev(p, () => __acs[0].state); assert(s === 'running', 'audio should resume after a tap, got ' + s); return p;
});
test('a button tap also brings sound back', async () => {
  const p = await start();
  await ev(p, () => __acs[0].suspend()); await p.waitForTimeout(200);
  await p.tap('#jump'); await p.waitForTimeout(400);
  const s = await ev(p, () => __acs[0].state); assert(s === 'running', 'audio should resume after a button tap, got ' + s); return p;
});

(async () => {
  const srv = await serve(); base = `http://localhost:${srv.address().port}/`;
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] });
  let fail = 0;
  for (const t of T) {
    let p; try { p = await t.f(); if (p.errors.length) throw new Error('page errors: ' + p.errors.join(' | ')); console.log('PASS', t.name); }
    catch (e) { fail++; console.log('FAIL', t.name, '\n   ', e.message.split('\n')[0]); }
    if (cur) await cur.close().catch(() => {}); cur = null;
  }
  await browser.close(); srv.close(); console.log(fail ? `${fail} failed` : 'all passed'); process.exit(fail ? 1 : 0);
})();
