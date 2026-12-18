// Browser tests for the club night. Run: node tests/club.test.js [name filter]
// Drives the real game through window.__greg in headless Chromium.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const ALL19 = ['hay', 'cuke', 'lettuce', 'pellet', 'water', 'pee', 'poop', 'photo', 'hide', 'hand', 'present', 'tunnel', 'lights', 'pit', 'slides', 'bowl', 'goal', 'song', 'cloud'];
const done19 = Object.fromEntries(ALL19.map(k => [k, 1]));

function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(0, () => res(s));
  });
}

let browser, base, cur;
async function boot(seed, o = {}) {
  const p = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: o.dpr || 1 });
  cur = p; p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.addInitScript(s => { if (!sessionStorage.seeded) { localStorage.setItem('greg1', JSON.stringify(s)); sessionStorage.seeded = 1; } }, seed || {});
  await p.goto(base);
  await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 60000 });
  if (o.title) return p;
  await p.click('#go'); await p.waitForTimeout(300);
  return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
const until = (p, f, a, ms = 20000) => p.waitForFunction(f, a, { timeout: ms });
const assert = (c, m) => { if (!c) throw new Error('assert: ' + m); };
// put Greg in a zone at x,z standing still
const place = (p, id, x, z, h = 0) => ev(p, ([id, x, z, h]) => { const g = window.__greg; g.enter(id, x, z, h); g.S.mode = 'walk'; g.G.ground = true; }, [id, x, z, h]);
// walk onto a trigger: stand off it, then on it
async function stepOn(p, x, z, from) { await ev(p, ([x, z]) => window.__greg.G.p.set(x, 0, z), from); await p.waitForTimeout(200); await ev(p, ([x, z]) => window.__greg.G.p.set(x, 0, z), [x, z]); }
// do the green button for the nearest spot and wait for the action to finish
async function useSpot(p, label) {
  await until(p, l => window.__greg.ctx && window.__greg.ctx.label.startsWith(l), label, 8000);
  await ev(p, () => window.__greg.useCtx());
  await until(p, () => window.__greg.S.mode === 'walk', null, 30000);
}

const T = [];
const test = (name, f) => T.push({ name, f });

/* Task 1 */
test('burrow hidden before 19/19', async () => { const p = await boot({}); await place(p, 'land', 0, 17, Math.PI); assert((await ev(p, () => window.__greg.L.burrow.visible)) === false, 'burrow should be hidden'); return p; });
test('burrow open after 19/19 seeded', async () => { const p = await boot({ done: done19 }); await place(p, 'land', 0, 17, Math.PI); assert(await ev(p, () => window.__greg.L.burrow.visible), 'burrow should show'); return p; });

/* Task 2 */
test('burrow trigger reaches the club', async () => {
  const p = await boot({ done: done19 }); await place(p, 'land', 21, -12, Math.PI);
  const t = await ev(p, () => { const b = window.__greg.L.burrowT; return [b.x, b.z]; });
  await stepOn(p, t[0], t[1], [t[0], t[1] + 4]);
  await until(p, () => window.__greg.zone.id === 'club', null, 60000); return p;
});
test('club exit returns to Gregland at burrow', async () => {
  const p = await boot({ done: done19 }); await place(p, 'club', 0, 9, 0);
  const t = await ev(p, () => { const b = window.__greg.zones.club.trig[0]; return [b.x, b.z]; });
  await stepOn(p, t[0], t[1], [t[0], t[1] - 4]);
  await until(p, () => window.__greg.zone.id === 'land' && window.__greg.S.mode === 'walk', null, 60000);
  const g = await ev(p, () => [window.__greg.G.p.x, window.__greg.G.p.z]);
  assert(Math.hypot(g[0] - 21, g[1] + 14) < 4, 'should land near burrow, got ' + g); return p;
});

/* Task 3 */
test('club has 3 girls and a crowd', async () => { const p = await boot({ done: done19 }); await place(p, 'club', 0, 9, PI()); const c = await ev(p, () => [window.__greg.C.girls.length, window.__greg.C.crowdN]); assert(c[0] === 3 && c[1] >= 20, 'girls/crowd ' + c); return p; });

/* Task 4 */
test('club list shows 3 items', async () => {
  const p = await boot({ done: done19 }); await place(p, 'club', 0, 9, PI());
  await p.waitForTimeout(300); await p.click('#listb');
  const r = await ev(p, () => [document.querySelectorAll('#list li').length, document.getElementById('cnt').textContent, document.querySelector('#list li').textContent]);
  assert(r[0] === 3 && r[1] === '0/3', 'list ' + r); assert(r[2] === "Smoke the devil's lettuce and get fried", 'first item ' + r[2]); return p;
});
test('one drink completes drink item', async () => {
  const p = await boot({ done: done19 }); const b = await ev(p, () => { const s = window.__greg.zones.club.spots.find(s => s.label === 'Order a drink'); return [s.x, s.z]; });
  await place(p, 'club', b[0] + 1, b[1], 0); await useSpot(p, 'Order a drink');
  assert(await ev(p, () => !!window.__greg.save.cdone.drink), 'drink done'); assert((await ev(p, () => window.__greg.S.drunk || 0)) === 0, 'not drunk after one'); return p;
});
test('three drinks makes Greg drunk', async () => {
  const p = await boot({ done: done19 }); const b = await ev(p, () => { const s = window.__greg.zones.club.spots.find(s => s.label === 'Order a drink'); return [s.x, s.z]; });
  await place(p, 'club', b[0] + 1, b[1], 0); for (let i = 0; i < 3; i++) await useSpot(p, 'Order a drink');
  await p.waitForTimeout(300);
  const r = await ev(p, () => [window.__greg.S.drunk, document.querySelector('canvas').style.filter]);
  assert(r[0] > 0 && r[1].includes('blur'), 'drunk ' + r); return p;
});

/* Task 5 */
test('smoking completes lettuce item and fries Greg', async () => {
  const p = await boot({ done: done19 }); const b = await ev(p, () => { const s = window.__greg.zones.club.spots.find(s => s.label.startsWith('Smoke')); return [s.x, s.z]; });
  await place(p, 'club', b[0] - 1, b[1], 0); await useSpot(p, 'Smoke');
  await p.waitForTimeout(300);
  const r = await ev(p, () => [!!window.__greg.save.cdone.lettuce, window.__greg.S.fried, document.querySelector('canvas').style.filter, document.getElementById('cnt').textContent]);
  assert(r[0] && r[1] > 0 && r[2].includes('hue-rotate') && r[3] === '1/3', 'fried ' + r); return p;
});
test('effects clear when timers end', async () => {
  const p = await boot({ done: done19 }); await place(p, 'club', 0, 9, PI());
  const fov = await ev(p, () => window.__greg.cam.fov);
  await ev(p, () => { window.__greg.S.fried = .3; window.__greg.S.drunk = .3; }); await p.waitForTimeout(600);
  await until(p, () => window.__greg.S.fried <= 0 && window.__greg.S.drunk <= 0, null, 10000); await p.waitForTimeout(300);
  const r = await ev(p, () => [document.querySelector('canvas').style.filter, window.__greg.cam.fov, document.getElementById('trip').style.opacity]);
  assert(r[0] === '' && Math.abs(r[1] - fov) < .01 && (r[2] === '0' || r[2] === ''), 'cleared ' + r); return p;
});

test('face cam ends even when effects end first', async () => {
  const p = await boot({ done: done19 }); await place(p, 'club', 0, 9, PI());
  await ev(p, () => { const g = window.__greg; g.S.fried = .3; g.S.faceT = 3; }); await p.waitForTimeout(300);
  await until(p, () => !(window.__greg.S.faceT > 0), null, 60000); return p;
});

/* Task 6 */
async function danceWith(p, i) {
  const g = await ev(p, i => { const q = window.__greg.C.girls[i]; return [q.p.x, q.p.z]; }, i);
  await place(p, 'club', g[0], g[1] + 1.6, Math.PI);
  await until(p, i => window.__greg.ctx && window.__greg.ctx.label === 'Dance with ' + window.__greg.C.girls[i].name, i, 8000);
  await ev(p, () => window.__greg.useCtx());
}
test('holding dance fills meter and takes girl home', async () => {
  const p = await boot({ done: done19 }); await danceWith(p, 1);
  assert(await ev(p, () => window.__greg.S.mode === 'dance'), 'dance mode');
  await ev(p, () => window.__greg.inp.hold = true);
  await until(p, () => window.__greg.zone.id === 'house', null, 60000); await ev(p, () => window.__greg.inp.hold = false);
  const r = await ev(p, () => { const s = window.__greg.save; return [s.gf, s.pups.length, !!s.cdone.girl, s.home]; });
  assert(r[0] === 1 && r[1] === 3 && r[2] && r[3] === 'house', 'home ' + r); return p;
});
test('walking away cancels dance', async () => {
  const p = await boot({ done: done19 }); await danceWith(p, 0);
  await p.keyboard.down('KeyS'); await until(p, () => window.__greg.S.mode === 'walk', null, 8000); await p.keyboard.up('KeyS');
  assert(await ev(p, () => document.getElementById('gauge').hidden), 'gauge hidden'); return p;
});
test('girlfriend blocks a second girl', async () => {
  const p = await boot({ done: done19, gf: 0, home: 'house', pups: [['#fff', '#a4571f'], ['#222', '#fff'], ['#e8b070', '#fff']] });
  await ev(p, () => window.__greg.enter('club', 0, 9, Math.PI));
  const g = await ev(p, () => { const q = window.__greg.C.girls[1]; return [q.p.x, q.p.z]; });
  await place(p, 'club', g[0], g[1] + 1.6, Math.PI); await p.waitForTimeout(400);
  const lab = await ev(p, () => window.__greg.ctx && window.__greg.ctx.label);
  assert(!lab || !lab.startsWith('Dance'), 'should not offer dance, got ' + lab);
  assert(await ev(p, () => window.__greg.C.girls[0].o.g.visible === false), 'girlfriend not in club'); return p;
});

/* Task 7 */
const FAM = { done: done19, club: true, gf: 2, home: 'house', cdone: { girl: 1 }, pups: [['#fff', '#a4571f'], ['#222', '#fff'], ['#e8b070', '#fff']] };
test('boot after moving in starts at house', async () => { const p = await boot(FAM); assert(await ev(p, () => window.__greg.zone.id === 'house'), 'house'); return p; });
test('Gregland home tunnel goes to house', async () => {
  const p = await boot(FAM); await place(p, 'land', 0, 21, 0); await stepOn(p, 0, 25.1, [0, 21]);
  await until(p, () => window.__greg.zone.id === 'house' && window.__greg.S.mode === 'walk', null, 60000); return p;
});
test('old cage tunnel goes to cage', async () => {
  const p = await boot(FAM); const t = await ev(p, () => window.__greg.zones.house.trig.find(t => t.to === 'cage'));
  await place(p, 'house', 0, 0, 0); await stepOn(p, t.x, t.z, [t.x + (t.x > 0 ? -4 : 4), t.z]);
  await until(p, () => window.__greg.zone.id === 'cage' && window.__greg.S.mode === 'walk', null, 60000); return p;
});
test('pups appear in Gregland', async () => {
  const p = await boot(FAM); await place(p, 'land', 0, 17, Math.PI); await p.waitForTimeout(300);
  const n = await ev(p, () => window.__greg.F.pups.filter(q => q.o.g.parent === window.__greg.zones.land.g).length); assert(n === 3, 'pups in land ' + n); return p;
});
function PI() { return Math.PI; }

(async () => {
  const srv = await serve(); base = `http://localhost:${srv.address().port}/`;
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const only = process.argv[2]; let fail = 0;
  for (const t of T) {
    if (only && !t.name.includes(only)) continue;
    let p; try { p = await t.f(); if (p.errors.length) throw new Error('page errors: ' + p.errors.join(' | ')); console.log('PASS', t.name); }
    catch (e) { fail++; console.log('FAIL', t.name, '\n   ', e.message.split('\n')[0]); }
    if (cur) await cur.close().catch(() => {}); cur = null;
  }
  await browser.close(); srv.close(); console.log(fail ? `${fail} failed` : 'all passed'); process.exit(fail ? 1 : 0);
})();
