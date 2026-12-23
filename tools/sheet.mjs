// All drivers on contact sheets: node tools/sheet.mjs [ids] -> shots/family/*.png
import { build } from 'vite'; import { chromium } from 'playwright'; import { chrome } from './chrome.mjs'; import { mkdirSync } from 'node:fs';
const only = process.argv[2]?.split(','), tag = only ? '-' + only.join('-') : ''; mkdirSync('shots/family', { recursive: true });
const out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: 'tools/sheet.ts', formats: ['iife'], name: 'sheet' } } });
const b = await chromium.launch({ ...chrome, args: ['--use-angle=metal'] });
try {
  const p = await b.newPage({ viewport: { width: 1700, height: 1090 } }); p.on('pageerror', e => console.log('FEL', e.message));
  await p.setContent('<body style="margin:0;font:16px sans-serif"></body>'); await p.addScriptTag({ content: [out].flat()[0].output[0].code });
  await p.evaluate(o => faces(400, o), only); await p.screenshot({ path: `shots/family/faces${tag}.png` });
  // as small as they get in the lists, and what the super tricks look like on a cart
  await p.evaluate(() => { for (const i of document.querySelectorAll('img')) i.style.cssText = 'width:60px;height:60px'; document.body.firstChild.style.gridTemplateColumns = 'repeat(6,60px)'; }); await p.screenshot({ path: `shots/family/small${tag}.png`, clip: { x: 0, y: 0, width: 420, height: 240 } });
  await p.evaluate(who => {
    const out = [{}, { charged: true }, ...['tangle', 'wobble', 'receipt', 'ghost', 'notice'].map(spell => ({ spell }))].map((o, i) => { carts(420, 520, [0, 4.6, -8.5], [0, 1.2, 0], 1, [who[i % who.length]], { speed: 14, ...o }); return [document.querySelector('canvas').toDataURL(), Object.values(o)[0] ?? 'none']; });
    document.body.innerHTML = out.map(([u, n]) => `<figure style="display:inline-block;margin:0"><img src="${u}"><figcaption>${n}</figcaption></figure>`).join('');
  }, only ?? ['skruv', 'garn', 'bulle', 'semester', 'projekt', 'genvag', 'motion']); await p.screenshot({ path: `shots/family/spells${tag}.png` });
  const clip = { x: 0, y: 0, width: 1700, height: 780 }, n = only?.length ?? 12, cols = Math.min(6, n), two = n > 5 ? 1.7 : 0;
  console.log(await p.evaluate(([o, c, t]) => carts(1700, 780, [0, 7.5, -12], [0, 1.1, t], c, o, { speed: 0 }), [only, cols, two])); await p.screenshot({ path: `shots/family/back${tag}.png`, clip });
  await p.evaluate(([o, c, t]) => carts(1700, 780, [0, 7.5, -12], [0, 1.1, t], c, o, { speed: 26, steer: 0.5 }), [only, cols, two]); await p.screenshot({ path: `shots/family/fast${tag}.png`, clip });
  await p.evaluate(([o, c, t]) => carts(1700, 780, [0, 5.5, 13], [0, 1.2, -t], c, o, { speed: 0 }), [only, cols, two]); await p.screenshot({ path: `shots/family/front${tag}.png`, clip });
} finally { await b.close(); }
