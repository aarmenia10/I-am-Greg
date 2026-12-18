// Screenshots of the club night for review. Run: node tests/shots.js [outdir] [dpr]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'public'), OUT = process.argv[2] || 'shots', DPR = +(process.argv[3] || 2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' };
const ALL19 = ['hay', 'cuke', 'lettuce', 'pellet', 'water', 'pee', 'poop', 'photo', 'hide', 'hand', 'present', 'tunnel', 'lights', 'pit', 'slides', 'bowl', 'goal', 'song', 'cloud'];
const done = Object.fromEntries(ALL19.map(k => [k, 1]));
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

(async () => {
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async seed => { const p = await b.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: DPR }); p.on('pageerror', e => console.log('ERR', e.message)); await p.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('greg1', JSON.stringify(s)); sessionStorage.s = 1; } }, seed); await p.goto(base); await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 60000 }); await p.click('#go'); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('hint').style.opacity = 0; }); return p; };
  const at = (p, id, x, z, h) => p.evaluate(([id, x, z, h]) => { const g = window.__greg; g.enter(id, x, z, h); g.S.mode = 'walk'; g.G.ground = true; }, [id, x, z, h]);
  const shot = async (p, n, wait = 1800) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const PI = Math.PI;

  let p = await open({ done });
  await at(p, 'land', 17.5, -10, Math.atan2(3.5, -7)); await shot(p, '01-burrow');
  await p.evaluate(() => window.__greg.startTube('club', 'land')); await shot(p, '02-neon-tunnel', 2500);
  await at(p, 'club', 0, 8.5, PI); await shot(p, '03-club');
  await at(p, 'club', -6.5, 1.5, -PI / 2); await shot(p, '04-bar');
  await at(p, 'club', 6, 4.2, PI / 2); await shot(p, '05-devils-lettuce');
  await at(p, 'club', 0, 6, PI); await p.evaluate(() => { window.__greg.S.fried = 40; window.__greg.S.faceT = 3.6; }); await shot(p, '06a-fried-face', 2500); await p.evaluate(() => { window.__greg.S.faceT = .01; }); await shot(p, '06b-fried-view', 2500);
  await p.evaluate(() => { window.__greg.S.fried = 0; window.__greg.S.drunk = 40; }); await shot(p, '07-drunk', 2600);
  await p.evaluate(() => { window.__greg.S.drunk = 0; }); await p.waitForTimeout(400);
  await at(p, 'club', -4, .6, PI); await p.waitForFunction(() => window.__greg.ctx && window.__greg.ctx.label.startsWith('Dance'), null, { timeout: 8000 });
  await p.evaluate(() => { window.__greg.useCtx(); window.__greg.inp.hold = true; }); await shot(p, '08-dancing', 3500);
  await p.evaluate(() => { window.__greg.inp.hold = false; window.__greg.goHome(0); }); await shot(p, '09-later-that-night', 2900);
  await p.waitForFunction(() => window.__greg.zone.id === 'house', null, { timeout: 20000 }); await shot(p, '10-her-house-pups', 4200);
  await at(p, 'house', 0, 2.5, PI); await shot(p, '11-house-wide', 2500);
  await at(p, 'land', 6, 12, PI * .8); await shot(p, '12-pups-in-gregland', 4000);
  await b.close(); srv.close();
})();
