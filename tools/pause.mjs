// Leaves the browser and comes back, the way a phone does it: the connection dies while the page sleeps.
// Usage: node tools/pause.mjs <address> [case]   cases: host-lobby guest-lobby host-race guest-race host-reload guest-reload alone zombie
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs';
const [site, only] = process.argv.slice(2), url = `${site}?a=1`;
const browser = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const phone = async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await c.addInitScript(() => {
    const Real = WebSocket, all = []; let off = false, mute = false;
    window.WebSocket = class extends Real {
      constructor(u, p) { super(off ? 'ws://127.0.0.1:1/' : u, p); all.push(this); }
      send(d) { if (!mute) super.send(d); }
      set onmessage(f) { super.onmessage = f && ((e) => { if (!mute) f(e); }); }
      get onmessage() { return super.onmessage; }
    };
    const hide = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
    window.__away = (zombie) => { hide(true); off = true; if (zombie) mute = true; else all.forEach((w) => w.close()); };
    window.__back = () => { off = false; if (mute) { mute = false; all.forEach((w) => { w.onmessage = null; w.send = () => {}; }); } hide(false); };
  });
  await c.addInitScript(() => { localStorage.getItem('sladdrea.profil') || localStorage.setItem('sladdrea.profil', JSON.stringify({ name: 'Test' })); });
  return c.newPage();
};
const st = (p) => p.evaluate(() => { const s = window.__sladd.state; return { code: s.lobby?.code, n: s.lobby?.players.length, racing: s.racing, time: s.time, me: s.me, pos: s.pos }; });
const until = (p, f, ms = 15000, a) => p.waitForFunction(f, a, { timeout: ms });
const two = (p) => until(p, () => window.__sladd.state.lobby?.players.length === 2);
async function party(alone) {
  const A = await phone(), B = await phone(); await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click(); await until(A, () => window.__sladd.state.lobby);
  const code = (await st(A)).code, join = async () => { await B.goto(`${url}&rum=${code}`); await B.getByRole('button', { name: /gå med/i }).click(); await two(B); await two(A); };
  if (!alone) await join(); return { A, B, code, join };
}
const race = async (A, B) => { await A.evaluate(() => window.__sladd.laps(1)); await A.getByRole('button', { name: /^kör/i }).click(); for (const p of [A, B]) { await until(p, () => window.__sladd.state.time > 1, 25000); await p.evaluate(() => window.__sladd.auto(true)); } };
const same = async (A, B, code) => { await two(A); await two(B); const a = await st(A), b = await st(B); if (a.code !== code || b.code !== code) throw new Error('fel rum'); };
const results = async (A, B) => { for (const p of [A, B]) await until(p, () => window.__sladd.state.showing, 75000); const pts = (p) => p.evaluate(() => JSON.stringify(window.__sladd.state.lobby.players.map((q) => [q.name, q.points]))); if (await pts(A) !== await pts(B)) throw new Error('olika poäng'); return pts(A); };
const cases = {
  async 'host-lobby'() { const { A, B, code } = await party(); await A.evaluate(() => __away()); await A.waitForTimeout(6000); await A.evaluate(() => __back()); await A.waitForTimeout(2500); await same(A, B, code); await race(A, B); },
  async 'guest-lobby'() { const { A, B, code } = await party(); await B.evaluate(() => __away()); await B.waitForTimeout(6000); await B.evaluate(() => __back()); await B.waitForTimeout(2500); await same(A, B, code); await race(A, B); },
  async 'host-race'() { const { A, B, code } = await party(); await race(A, B); await A.evaluate(() => __away()); await A.waitForTimeout(8000); await A.evaluate(() => __back()); await A.waitForTimeout(2500); await same(A, B, code); if (!(await st(B)).racing || !(await st(A)).racing) throw new Error('racet dog'); return results(A, B); },
  async 'guest-race'() { const { A, B, code } = await party(); await race(A, B); await B.evaluate(() => __away()); await B.waitForTimeout(8000); await B.evaluate(() => __back()); await B.waitForTimeout(2500); await same(A, B, code); if (!(await st(B)).racing) throw new Error('racet dog'); return results(A, B); },
  async 'host-reload'() { const { A, B, code } = await party(); await A.reload(); await A.waitForTimeout(2500); await same(A, B, code); await race(A, B); },
  async 'guest-reload'() { const { A, B, code } = await party(); await race(A, B); await B.reload(); await B.waitForTimeout(2500); await same(A, B, code); },
  async alone() { const { A, B, code } = await party(true); await A.evaluate(() => __away()); await A.waitForTimeout(4000); await B.goto(`${url}&rum=${code}`); await B.getByRole('button', { name: /gå med/i }).click(); await B.getByText('Värden är snart tillbaka').waitFor({ timeout: 8000 }); await A.evaluate(() => __back()); await same(A, B, code); },
  async zombie() { const { A, B, code } = await party(); await A.evaluate(() => __away(true)); await A.waitForTimeout(5000); await A.evaluate(() => __back()); await A.waitForTimeout(6000); await same(A, B, code); await race(A, B); },
};
let bad = 0; const list = Object.entries(cases).filter(([n]) => !only || only.split(',').includes(n));
const run = async ([name, f]) => { const t = Date.now(); try { const r = await f(); console.log('ok  ', name, `${((Date.now() - t) / 1000).toFixed(0)} s`, r ?? ''); } catch (e) { bad++; console.log('FEL ', name, String(e.message).split('\n')[0]); } };
const q = [...list]; await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) await run(q.shift()); }));
await browser.close(); process.exit(bad ? 1 : 0);
