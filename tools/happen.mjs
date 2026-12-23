// What the store is up to, between two phones: do both see the same thing, and does it end? Also the page after the race. Usage: node tools/happen.mjs <address> [kinds]
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { mkdirSync } from 'node:fs';
const url = `${process.argv[2]}?a=1`, WHERE = { rea: 'varuhuset', boll: 'visningsrundan', dorr: 'vaxthuset', paket: 'kottbullekroken', bona: 'nattoppet' }, LASTS = { rea: 10, boll: 18, dorr: 14, paket: 2, bona: 7 }; mkdirSync('shots/happen', { recursive: true }); let bad = 0; const errors = [];
const browser = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const phone = async (name, size) => { const c = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }), p = await c.newPage(); p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  await p.addInitScript(o => localStorage.setItem('sladdrea.profil', JSON.stringify(o)), { name, char: name === 'Anna' ? 'bulle' : 'projekt' }); return p; };
const until = (p, f, ms = 30000, a) => p.waitForFunction(f, a, { timeout: ms }), st = p => p.evaluate(() => window.__sladd.state);
async function one(kind) {
  const A = await phone('Anna', { width: 390, height: 844 }), B = await phone('Bertil', { width: 844, height: 390 });
  try {
    await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click(); await until(A, () => window.__sladd.state.lobby); const code = (await st(A)).lobby.code;
    await B.goto(`${url}&rum=${code}`); await B.getByRole('button', { name: /gå med/i }).click(); await until(B, () => window.__sladd.state.lobby?.players.length === 2);
    await A.evaluate(() => window.__sladd.laps(2)); await A.locator('.voting button, .voting label').filter({ hasText: new RegExp({ varuhuset: 'varuhuset', visningsrundan: 'visning', vaxthuset: 'växthus', kottbullekroken: 'kroken', nattoppet: 'natt' }[WHERE[kind]], 'i') }).first().click({ timeout: 4000 }).catch(() => {});
    await A.getByRole('button', { name: /^kör/i }).click(); for (const p of [A, B]) { await until(p, () => window.__sladd.state.time > 0.1); await p.evaluate(() => window.__sladd.auto(true)); }
    await until(A, q => window.__sladd.state.time > q, 40000, kind === 'dorr' ? 17 : 5);   // the door needs a field that has spread out
    await A.evaluate(k => window.__sladd.happen(k), kind); const at = (await st(A)).time + 2.5, snap = async (n, t) => { await until(A, q => window.__sladd.state.time > q, 30000, at + t); await Promise.all([A.screenshot({ path: `shots/happen/${kind}-${n}.png` }), B.screenshot({ path: `shots/happen/${kind}-${n}-w.png` })]); };
    await snap(0, -0.8); await snap(1, 0.35);
    if (kind !== 'paket' && kind !== 'dorr') for (const p of [A, B]) { const e = (await st(p)).hud.event; if (e?.kind !== kind) throw new Error('syns inte hos ' + (p === A ? 'värden' : 'gästen')); }
    await snap(2, kind === 'boll' ? 3 : 2.2); await snap(3, kind === 'boll' ? 4.2 : 3.4); await snap(4, LASTS[kind] * 0.6);
    const s = await st(A); await until(A, q => window.__sladd.state.time > q, 40000, at + LASTS[kind] + 1.2); if ((await st(A)).hud.event?.kind === kind) throw new Error('tar inte slut');
    await until(A, () => document.querySelector('.results-page'), 90000); await until(B, () => document.querySelector('.results-page'), 8000); await A.waitForTimeout(900); await Promise.all([A.screenshot({ path: `shots/happen/${kind}-slut.png` }), B.screenshot({ path: `shots/happen/${kind}-slut-w.png` })]);
    const near = p => p.evaluate(() => document.querySelector('.nearly')?.innerText.replace('\n', ' ') ?? '-'); console.log('ok  ', kind, s.calls, 'anrop', s.tris, 'trianglar | Anna:', await near(A), '| Bertil:', await near(B));
  } catch (e) { bad++; console.log('FEL ', kind, String(e.message).split('\n')[0]); await A.screenshot({ path: `shots/happen/${kind}-fel.png` }).catch(() => {}); }
  await A.context().close(); await B.context().close();
}
await Promise.all((process.argv[3]?.split(',') ?? Object.keys(WHERE)).map(one));
console.log(errors.length ? 'FEL  konsolen: ' + errors.slice(0, 5).join(' | ') : 'ok   inga fel i konsolen'); await browser.close(); process.exitCode = bad || errors.length ? 1 : 0;
