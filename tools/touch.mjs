// Real multi-touch on a phone-sized page: steer with the left thumb, hold SLADD with the right.
import { chromium } from 'playwright'; import { spawn } from 'node:child_process';
const PORT = 5392, srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] });
try {
  await Promise.all([[390, 844], [844, 390]].map(async ([width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__sladd); await p.evaluate(() => window.__sladd.solo('parkeringskaos'));
    await p.waitForFunction(() => window.__sladd.state.time > 3.2, null, { timeout: 20000 });
    const btn = await p.getByText('SLADD', { exact: true }).last().boundingBox(), L = { x: 90, y: height * 0.7, id: 1 }, R = { x: btn.x + btn.width / 2, y: btn.y + btn.height / 2, id: 2 };
    const t = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await t('touchStart', [L]); await t('touchMove', [{ ...L, x: L.x - 50 }]); await t('touchStart', [{ ...L, x: L.x - 50 }, R]);
    let level = 0; for (let i = 0; i < 26; i++) { await p.waitForTimeout(60); level = Math.max(level, (await p.evaluate(() => window.__sladd.state.hud.driftLevel))); }
    const before = await p.evaluate(() => window.__sladd.state.hud.speed); await t('touchEnd', [{ ...L, x: L.x - 50 }]); await p.waitForTimeout(350);
    const a = await p.evaluate(() => window.__sladd.state.hud); await t('touchEnd', []);
    console.log(`${width}x${height}: sladdnivå ${level}, fart ${before.toFixed(2)} -> ${a.speed.toFixed(2)}, laddning släppt: ${a.driftLevel === 0}`); if (!level || a.driftLevel) process.exitCode = 1;
  }));
} finally { await b.close(); srv.kill(); }
