// Rough treatment: hostile guest, cheating, host switching app, guest losing the network. Needs a build.
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { spawn } from 'node:child_process';
const PORT = 5393, srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), errors = [];
const must = (ok, m) => { console.log(ok ? 'ok  ' : 'FEL ', m); if (!ok) process.exitCode = 1; };
const open = async (q = '', init) => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); await p.addInitScript(() => { localStorage.getItem('sladdrea.profil') || localStorage.setItem('sladdrea.profil', JSON.stringify({ name: 'Test' })); }); if (init) await p.addInitScript(init); p.on('pageerror', e => errors.push(e.message)); await p.goto(`http://localhost:${PORT}/?net=ws${q}`); await p.waitForFunction(() => window.__sladd); return p; };
const st = p => p.evaluate(() => window.__sladd.state), until = (p, f, a, ms = 25000) => p.waitForFunction(f, a, { timeout: ms });
const spy = () => { const W = window.WebSocket; window.socks = []; window.WebSocket = class extends W { constructor(...a) { super(...a); window.socks.push(this); } send(d) { window.lastSent = d; super.send(d); } }; };
const pair = async () => {
  const A = await open(); await A.getByRole('button', { name: /skapa rum/i }).click(); await until(A, () => window.__sladd.state.lobby); const code = (await st(A)).lobby.code;
  const B = await open(`&rum=${code}`, spy); await B.getByRole('button', { name: /gå med/i }).click(); await until(A, () => window.__sladd.state.lobby.players.length === 2); return [A, B];
};
const go = async (A, B) => { await A.evaluate(() => window.__sladd.laps(1)); await A.getByRole('button', { name: /^kör/i }).click(); for (const p of [A, B]) await until(p, () => window.__sladd.state.time > 0.5); };
// Reuse the client's own envelope: swap the payload in the last message it sent.
const evil = (p, msg) => p.evaluate(m => { const w = window.socks.at(-1), e = JSON.parse(window.lastSent); const put = o => { for (const k in o) { if (o[k] && typeof o[k] === 'object') { if ('t' in o[k]) { o[k] = m; return true; } if (put(o[k])) return true; } } return false; }; if (!put(e)) throw new Error('okänt kuvert ' + window.lastSent.slice(0, 120)); w.send(JSON.stringify(e)); }, msg);
const fine = s => s.pos.every(k => Number.isFinite(k.x) && Number.isFinite(k.dist));
try {
  await Promise.all([
    (async () => {
      const [A, B] = await pair(); const me = (await st(B)).me;
      await evil(B, { t: 'hello', name: { toString: 1 }, char: 5 }); await go(A, B); must(true, 'konstigt namn stoppar inte starten');
      for (const m of [{ t: 'k', at: 1, k: [[me]] }, { t: 'k', at: 2, k: [[me, 1e308, 0, 1e308, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }, { t: 'fin', id: me, time: -5000 }, { t: 'fin', id: me, time: 900 }, { t: 'hit', id: me, by: me, what: 'toString' }, { t: 'spawn', sp: { type: 'rug', owner: me, x: 1e300, z: 0, h: 0, s: 0, d: 0 } }]) await evil(B, m);
      const a = await st(A); await A.waitForTimeout(1500); const z = await st(A);
      must(fine(z) && z.pos.filter(k => k.id.startsWith('bot')).every((k, i) => k.dist > a.pos.filter(q => q.id.startsWith('bot'))[i].dist + 5), 'racet rullar trots trasiga meddelanden'); must(z.pos.find(k => k.id === me).fin === null, 'påhittad måltid godtas inte');
    })(),
    (async () => {
      const [A, B] = await pair(); await go(A, B);
      await A.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => window.__hid, configurable: true }); window.__hid = true; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__f = f; return 0; }; window.__back = () => { window.__hid = false; window.requestAnimationFrame = r; r(window.__f); document.dispatchEvent(new Event('visibilitychange')); }; document.dispatchEvent(new Event('visibilitychange')); });
      const s0 = await st(B); await B.waitForTimeout(4000); const s1 = await st(B), bots = s1.pos.filter(k => k.id.startsWith('bot')).map(k => k.dist - s0.pos.find(q => q.id === k.id).dist);
      must(Math.min(...bots) > 25, `datorförarna kör vidare när värden byter app (minst ${Math.min(...bots).toFixed(0)} m på 4 s)`);
      await A.evaluate(() => window.__back()); await A.waitForTimeout(500); must(fine(await st(A)), 'värden kommer tillbaka utan fel');
    })(),
    (async () => {
      const [A, B] = await pair(); await A.evaluate(() => { window.__sladd.state.lobby.players[1].points = 21; });
      await B.evaluate(() => window.socks.at(-1).close()); await A.waitForTimeout(300);
      await until(A, () => window.__sladd.state.lobby.players.length === 2 && window.__sladd.state.lobby.players[1].points === 21, null, 12000); await until(B, () => window.__sladd.state.lobby?.players.length === 2); must(true, 'gäst som tappar nätet kommer tillbaka med sina poäng');
    })(),
    (async () => {
      const p = await open(); await p.evaluate(() => window.__sladd.solo('bollhavet')); await until(p, () => window.__sladd.state.time > 0.5);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); const t = (await st(p)).time; await p.waitForTimeout(1500); must((await st(p)).time - t < 0.1, 'soloracet pausar när man lämnar appen');
    })(),
  ]);
  must(!errors.length, 'inga fel i konsolen ' + errors.slice(0, 3).join(' | '));
} catch (e) { must(false, e.message + ' ' + errors.slice(0, 3)); } finally { await b.close(); srv.kill(); }
