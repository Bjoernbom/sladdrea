// Two separate phones: create a room, join through the invite link, race one lap, compare results.
// Usage: node tools/e2e.mjs [ws|p2p|auto] [trackId] [address]   (with an address: tests that published site instead of a local server)
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';

const net = process.argv[2] ?? 'ws', track = process.argv[3] ?? 'visningsrundan', site = process.argv[4];
const port = await new Promise(r => { const s = createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
mkdirSync('shots/e2e', { recursive: true });
const srv = site ? null : spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
let browser; const errors = [];
const must = (ok, msg) => { if (!ok) throw new Error(msg); console.log('ok  ', msg); };
try {
  const url = `${site ?? `http://localhost:${port}/`}?${net === 'auto' ? 'a=1' : `net=${net}`}`; // auto = as players get it
  for (let i = 0; !site; i++) { try { if ((await fetch(`http://localhost:${port}/health`)).ok) break; } catch { if (i > 50) throw new Error('servern startar inte'); } await new Promise(r => setTimeout(r, 100)); }
  browser = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const phone = async (name, w, h) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage();
    p.on('pageerror', e => errors.push(`${name}: ${e.message}`)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(`${name}: ${m.text()}`)); return p;
  };
  const st = p => p.evaluate(() => window.__sladd.state), until = (p, f, ms, a) => p.waitForFunction(f, a, { timeout: ms });
  const A = await phone('värd', 390, 844), B = await phone('gäst', 844, 390);
  await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click();
  await A.getByText('Skriv ditt namn först.').waitFor({ timeout: 3000 }); must(!(await st(A)).lobby, 'utan namn kommer man inte in'); await A.getByRole('textbox', { name: /ditt namn/i }).fill('Värden'); await A.getByRole('button', { name: /skapa rum/i }).click();
  await until(A, () => window.__sladd.state.lobby, 15000);
  const code = (await st(A)).lobby.code; must(/^[A-Z]{4}$/.test(code), `värden fick rumskod ${code}`);
  await B.goto(`${url}&rum=${code}`); await B.getByRole('textbox', { name: /ditt namn/i }).fill('Gästen'); await B.getByRole('button', { name: /gå med/i }).click();
  await until(A, () => window.__sladd.state.lobby.players.length === 2, 25000); await until(B, () => window.__sladd.state.lobby?.players.length === 2, 8000);
  must(true, 'gästen gick med via länken och syns hos båda');
  await A.getByText('Turnering', { exact: true }).click(); await until(B, () => window.__sladd.state.lobby.tournament === false, 5000); await A.evaluate(() => window.__sladd.laps(1)); await A.evaluate(t => { window.__sladd.state.lobby.players.forEach(p => (p.vote = t)); }, track);
  await A.screenshot({ path: 'shots/e2e/lobby.png' }); await A.getByRole('button', { name: /^kör/i }).click();
  for (const p of [A, B]) { await until(p, () => window.__sladd.state.time > 0.2, 25000); await p.evaluate(() => window.__sladd.auto(true)); }
  const clock = await Promise.all([A, B].map(p => p.evaluate(() => [window.__sladd.state.time, Date.now()])));
  const skew = Math.abs((clock[0][0] - clock[1][0]) * 1000 - (clock[0][1] - clock[1][1])); must(skew < 120, `raceklockorna skiljer ${skew.toFixed(0)} ms`);
  await A.waitForTimeout(9000);
  const [a, b] = await Promise.all([st(A), st(B)]);
  must(a.pos.length === 8 && b.pos.length === 8, '8 vagnar på banan hos båda');
  const off = a.pos.map(k => Math.hypot(k.x - b.pos.find(q => q.id === k.id).x, k.z - b.pos.find(q => q.id === k.id).z));
  must(Math.max(...off) < 14 && Math.min(...a.pos.map(k => k.dist)) > 40, `alla rör sig, största lägesskillnad ${Math.max(...off).toFixed(1)} m`);
  await Promise.all([A.screenshot({ path: 'shots/e2e/race-portrait.png' }), B.screenshot({ path: 'shots/e2e/race-landscape.png' })]);
  console.log('     draw calls', a.calls, 'trianglar', a.tris);
  await Promise.all([A, B].map(p => until(p, () => window.__sladd.state.showing, 90000)));
  await A.waitForTimeout(1200); await Promise.all([A.screenshot({ path: 'shots/e2e/results.png' }), B.screenshot({ path: 'shots/e2e/results-landscape.png' })]);
  const pts = await Promise.all([st(A), st(B)]).then(s => s.map(q => JSON.stringify(q.lobby.players.map(p => [p.id, p.points]))));
  must(pts[0] === pts[1] && /[1-9]/.test(pts[0].replace(/"[^"]*"/g, '')), 'samma poäng hos båda efter målgång');
  await A.getByRole('button', { name: /till lobbyn/i }).click(); await until(B, () => !window.__sladd.state.racing, 5000); must(true, 'båda är tillbaka i lobbyn');
  if (net === 'p2p') await A.close(); else await A.getByRole('button', { name: 'Lämna' }).click(); // a closed page may come back, see tools/pause.mjs
  await B.waitForTimeout(net === 'p2p' ? 12000 : 2500); must(!(await st(B)).lobby, 'gästen får veta att värden gick');
  must(!errors.length, `inga fel i konsolen ${errors.slice(0, 4).join(' | ')}`);
} catch (e) { console.error('FEL ', e.message, errors.slice(0, 6)); process.exitCode = 1; }
finally { await browser?.close(); srv?.kill(); }
