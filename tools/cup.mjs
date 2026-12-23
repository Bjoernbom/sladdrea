// A whole tournament on two phones: four one-lap races, points add up, podium at the end, and no driver names anywhere on the way.
// Usage: node tools/cup.mjs <address>
import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs';
const url = `${process.argv[2]}?a=1`, OWN = /Ella|Johan|Sandra|Willy|Julia|Kikki|Ulla|Janne|Freddy|Lena|Albin/; mkdirSync('shots/cup', { recursive: true });
const must = (ok, m) => { if (!ok) throw new Error(m); console.log('ok  ', m); }, errors = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const phone = async (name, width, height) => {
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(n => localStorage.setItem('sladdrea.profil', JSON.stringify({ name: n })), name); return p;
};
const until = (p, f, ms = 25000, a) => p.waitForFunction(f, a, { timeout: ms }), st = p => p.evaluate(() => { const s = window.__sladd.state; return { cup: s.cup, code: s.lobby?.code, showing: s.showing }; });
try {
  const A = await phone('Bettan', 390, 844), B = await phone('Olle', 844, 390), both = [A, B]; let names = true;
  const look = async () => { for (const p of both) { const t = await p.evaluate(() => document.body.innerText); if (OWN.test(t)) { names = false; console.log('     namn syns:', t.match(OWN)[0]); } } };
  await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click(); await until(A, () => window.__sladd.state.lobby);
  await B.goto(`${url}&rum=${(await st(A)).code}`); await B.getByRole('button', { name: /gå med/i }).click(); await until(B, () => window.__sladd.state.lobby?.players.length === 2);
  await A.evaluate(() => window.__sladd.laps(1)); await look(); await A.screenshot({ path: 'shots/cup/lobby.png' }); await A.getByRole('button', { name: /^kör/i }).click();
  const seen = [];
  for (let i = 1; i <= 4; i++) {
    if (i === 1) { await A.getByText('Lopp 1 av 4').waitFor({ timeout: 15000 }); await A.screenshot({ path: 'shots/cup/intro.png' }); }
    for (const p of both) { await until(p, () => !window.__sladd.state.showing && window.__sladd.state.time > 0.3); await p.evaluate(() => window.__sladd.auto(true)); }
    await A.waitForTimeout(2500); await look(); for (const p of both) await until(p, () => window.__sladd.state.showing, 80000);
    await A.waitForTimeout(900); await look(); const [a, b] = await Promise.all(both.map(st)); seen.push(a.cup.tracks[i - 1]);
    if (a.cup.no !== i || JSON.stringify(a.cup.points) !== JSON.stringify(b.cup.points)) throw new Error(`lopp ${i}: olika ställning`);
    console.log('ok  ', `lopp ${i} av 4 (${seen.at(-1)}), samma ställning hos båda`);
    await Promise.all([A.screenshot({ path: `shots/cup/r${i}.png` }), B.screenshot({ path: `shots/cup/r${i}-wide.png` })]);
    if (i < 4) await A.getByRole('button', { name: /nästa lopp/i }).click();
  }
  must(new Set(seen).size === 4, 'fyra olika banor'); for (const p of both) must(await p.getByText('Turneringen är slut').isVisible(), 'prispallen syns');
  must(names, 'inga förarnamn i lobby, lopp eller resultat');
  await A.getByRole('button', { name: /till lobbyn/i }).click(); await until(B, () => !window.__sladd.state.racing && !window.__sladd.state.cup, 6000); must(true, 'tillbaka i lobbyn, turneringen är stängd');
  must(!errors.length, 'inga fel i konsolen ' + errors.slice(0, 3).join(' | '));
} catch (e) { console.log('FEL ', String(e.message).split('\n')[0], errors.slice(0, 3)); process.exitCode = 1; } finally { await browser.close(); }
