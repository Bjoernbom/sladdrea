// WIDE=1 takes them in landscape.
// Screenshots and frame statistics from every track, all tracks in parallel. Needs a build.
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const PORT = Number(process.env.PORT ?? 5391), ids = process.argv[2]?.split(',') ?? ['varuhuset', 'visningsrundan', 'sjalvplocket', 'kottbullekroken', 'parkeringskaos', 'bollhavet', 'vaxthuset', 'julmarknaden', 'nattoppet'];
mkdirSync('shots/tracks', { recursive: true });
const srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ ...chrome, args: ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
try {
  await Promise.all(ids.map(async id => {
    const p = await (await b.newContext({ viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); const err = [];
    p.on('pageerror', e => err.push(e.message));
    await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__sladd); await p.evaluate(t => window.__sladd.solo(t), id);
    await p.waitForFunction(() => window.__sladd.state.time > 0.1, null, { timeout: 20000 }); await p.evaluate(() => window.__sladd.auto(true));
    let calls = 0, tris = 0;
    for (let i = 0; i < 5; i++) { await p.waitForTimeout(i ? 6000 : 3500); const s = await p.evaluate(() => window.__sladd.state); calls = Math.max(calls, s.calls); tris = Math.max(tris, s.tris); await p.screenshot({ path: `shots/tracks/${id}-${i}${process.env.WIDE ? '-wide' : ''}.png` }); }
    console.log(id, 'draw calls', calls, 'trianglar', tris, err.length ? 'FEL ' + err[0] : 'inga fel');
  }));
} finally { await b.close(); srv.kill(); }
