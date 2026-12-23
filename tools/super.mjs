// Every super trick between two phones: is it seen, does it hit the right one, and does it end? Usage: node tools/super.mjs <address>
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { mkdirSync } from 'node:fs';
const url = `${process.argv[2]}?a=1`; mkdirSync('shots/super', { recursive: true }); let bad = 0; const errors = [];
const browser = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const phone = async (name, char) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => errors.push(`${char}: ${e.message}`));
  await p.addInitScript(o => localStorage.setItem('sladdrea.profil', JSON.stringify(o)), { name, char }); return p; };
const until = (p, f, ms = 25000, a) => p.waitForFunction(f, a, { timeout: ms }), st = p => p.evaluate(() => window.__sladd.state);
const all = ['rymling', 'tonaring', 'projekt', 'genvag', 'inredare', 'skruv', 'bulle', 'garn', 'kvitto', 'semester', 'motion', 'tomte'], pick = process.argv[3] ? process.argv[3].split(',') : all;
async function one(char) {
  const A = await phone('Kastaren', char), B = await phone('Offret', char === 'projekt' ? 'bulle' : 'projekt');
  try {
    await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click(); await until(A, () => window.__sladd.state.lobby);
    await A.getByText('Datorförare').click(); const code = (await st(A)).lobby.code;
    await B.goto(`${url}&rum=${code}`); await B.getByRole('button', { name: /gå med/i }).click(); await until(B, () => window.__sladd.state.lobby?.players.length === 2);
    await A.getByRole('button', { name: /^kör/i }).click(); for (const p of [A, B]) { await until(p, () => window.__sladd.state.time > 0.1); await p.evaluate(() => window.__sladd.auto(true)); }
    await A.waitForTimeout(3500);
    // the trick button is what we want to test, so the autopilot must not beat us to it
    await A.evaluate(() => { window.__sladd.auto(false); window.__sladd.charge(); }); await A.locator('.trick-btn.on').waitFor({ timeout: 3000 }); await A.waitForTimeout(250);
    await A.screenshot({ path: `shots/super/${char}-0.png` });
    const box = await A.locator('.trick-btn').boundingBox(); await A.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await A.evaluate(() => window.__sladd.auto(true));
    await until(B, () => document.querySelector('.feed')?.textContent.includes('Kastaren:'), 3000);
    await Promise.all([A.waitForTimeout(500).then(() => A.screenshot({ path: `shots/super/${char}-1.png` })), B.waitForTimeout(700).then(() => B.screenshot({ path: `shots/super/${char}-2.png` }))]);
    const a = await st(A), b = await st(B); if (a.hud.charged) throw new Error('fortfarande laddad');
    await A.waitForTimeout(1500); const c = await st(A); if (!(c.pos[0].dist !== a.pos[0].dist)) throw new Error('vagnen står');
    console.log('ok  ', char, 'notis hos offret:', b.hud.notice > 0, 'bilder', a.calls, 'anrop', a.tris, 'trianglar');
  } catch (e) { bad++; console.log('FEL ', char, String(e.message).split('\n')[0]); await A.screenshot({ path: `shots/super/${char}-fel.png` }).catch(() => {}); }
  await A.context().close(); await B.context().close();
}
for (let i = 0; i < pick.length; i += 3) await Promise.all(pick.slice(i, i + 3).map(one));
console.log(errors.length ? 'FEL  konsolen: ' + errors.slice(0, 5).join(' | ') : 'ok   inga fel i konsolen'); await browser.close(); process.exitCode = bad || errors.length ? 1 : 0;
