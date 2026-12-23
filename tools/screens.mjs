// Buttons and dialogs on small phones, upright and sideways. Usage: node tools/screens.mjs <address>
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { mkdirSync } from 'node:fs';
const url = `${process.argv[2]}?a=1`; mkdirSync('shots/screens', { recursive: true }); let bad = 0; const errors = [];
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FEL ', t); if (!ok) bad++; };
const b = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const inside = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 24), ok: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && e.scrollWidth <= e.clientWidth + 2 }; }), sel);
await Promise.all([[320, 568], [375, 667], [390, 844], [568, 320], [667, 375], [750, 342], [844, 390]].map(async ([w, h]) => {
  const n = `${w}x${h}`, c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => errors.push(`${n}: ${e.message}`));
  await p.addInitScript(() => { localStorage.setItem('sladdrea.profil', JSON.stringify({ name: 'Mormor Britta', char: 'tonaring' })); }); await p.goto(url); await p.waitForFunction(() => window.__sladd);
  await p.getByRole('button', { name: /så funkar det/i }).click(); await p.waitForTimeout(300); const x = await inside(p, '.modal button'); say(x.length && x.every(q => q.ok), `${n} förklaringens knapp syns`); await p.screenshot({ path: `shots/screens/explain-${n}.png` }); await p.locator('.modal button').first().click();
  await p.evaluate(() => window.__sladd.solo('visningsrundan')); await p.waitForFunction(() => window.__sladd.state.time > 0.4, null, { timeout: 25000 }); await p.screenshot({ path: `shots/screens/pa-${n}.png` });
  await p.evaluate(() => window.__sladd.charge()); await p.waitForTimeout(700); await p.screenshot({ path: `shots/screens/super-${n}.png` });
  const r = await p.evaluate(() => { const q = s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }; return { t: q('.trick-btn'), i: q('.item-btn'), s: q('.sladd-btn, .sladd') }; }).catch(e => ({ e: e.message }));
  if (r.e) return say(false, `${n} ${r.e}`);
  const apart = (a, c) => a.r <= c.l || c.r <= a.l || a.b <= c.t || c.b <= a.t; say(r.t.l >= w / 2 && r.t.t >= 0 && apart(r.t, r.i) && apart(r.t, r.s), `${n} SUPER ligger fritt i högra halvan`);
}));
await b.close(); for (const e of errors) say(false, e); console.log(bad ? `${bad} FEL` : 'allt ok'); process.exit(bad ? 1 : 0);
