// Real multi-touch on a phone-sized page: steer with the left thumb, hold SLADD with the right.
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { spawn } from 'node:child_process';
const PORT = 5392, srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ ...chrome, args: ['--use-angle=metal'] }), slow = !!process.env.CHROME_BIN;   // a cloud machine draws on the CPU: one phone at a time, normal density
try {
  const phone = async ([width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: slow ? 1 : 2 }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__sladd); await p.evaluate(() => window.__sladd.solo('parkeringskaos'));
    await p.waitForFunction(() => window.__sladd.state.time > 0.1, null, { timeout: 20000 });
    // Let the autopilot take the cart to the first long left bend: a drift only charges in a bend.
    await p.evaluate(() => window.__sladd.auto(true)); await p.waitForFunction(() => { const u = window.__sladd.state.hud.map.find(m => m.me).u; return u > 0.135 && u < 0.5; }, null, { timeout: 20000, polling: 30 }); await p.evaluate(() => window.__sladd.auto(false));
    const btn = await p.getByText('SLADD', { exact: true }).last().boundingBox(), L = { x: 90, y: height * 0.7, id: 1 }, R = { x: btn.x + btn.width / 2, y: btn.y + btn.height / 2, id: 2 };
    const t = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const steer = () => p.evaluate(() => window.__sladd.controls());
    // A thumb that sinks while it swings sideways must not brake; a palm that brushes the glass must not take the steering away.
    await t('touchStart', [L]); await t('touchMove', [{ ...L, x: L.x - 55, y: L.y - 45 }]); for (let i = 1; i <= 8; i++) await t('touchMove', [{ ...L, x: L.x - 55 + 110 * i / 8, y: L.y - 45 + 97 * i / 8 }]);
    const arc = await steer(); await t('touchMove', [{ ...L, x: L.x - 50 }]);
    const palm = { x: 18, y: height - 15, id: 3 }; await t('touchStart', [{ ...L, x: L.x - 50 }, palm]); await t('touchEnd', [palm]); await t('touchMove', [{ ...L, x: L.x - 54 }]);
    const after = await steer(); await t('touchEnd', [{ ...L, x: L.x - 54 }]);
    await t('touchStart', [L]); await t('touchMove', [{ ...L, y: L.y + 90 }]); const pull = await steer(); await t('touchEnd', [L]);
    console.log(`${width}x${height}: tummen i båge bromsar: ${arc.brake}, styr efter handflata: ${after.steer.toFixed(2)}, drag nedåt bromsar: ${pull.brake}`); if (arc.brake || after.steer > -0.5 || !pull.brake) process.exitCode = 1;
    await t('touchStart', [L]); await t('touchMove', [{ ...L, x: L.x - 50 }]); await t('touchStart', [{ ...L, x: L.x - 50 }, R]);
    let level = 0; for (let i = 0; i < 26; i++) { await p.waitForTimeout(60); level = Math.max(level, (await p.evaluate(() => window.__sladd.state.hud.driftLevel))); }
    const before = await p.evaluate(() => window.__sladd.state.hud.speed); await t('touchEnd', [R]); await p.waitForTimeout(350);   // SLADD is let go, the thumb stays
    const a = await p.evaluate(() => window.__sladd.state.hud); await t('touchEnd', []);
    console.log(`${width}x${height}: sladdnivå ${level}, fart ${before.toFixed(2)} -> ${a.speed.toFixed(2)}, laddning släppt: ${a.driftLevel === 0}`); if (!level || a.driftLevel || a.speed <= 1.05) process.exitCode = 1;
  }, sizes = [[390, 844], [844, 390]];
  if (slow) for (const s of sizes) await phone(s); else await Promise.all(sizes.map(phone));
} finally { await b.close(); srv.kill(); }
