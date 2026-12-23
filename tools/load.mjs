// Several full rooms at once, with the traffic of a real race. Usage: node tools/load.mjs <address> [rooms] [seconds]
// Every player sends positions 15 times a second and one message that must arrive each second.
import WebSocket from 'ws';
const base = process.argv[2].replace(/^http/, 'ws').replace(/\/$/, ''), ROOMS = +(process.argv[3] ?? 6), SEC = +(process.argv[4] ?? 40), origin = 'http://localhost:1';
const key = () => Array.from({ length: 24 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join(''), wait = ms => new Promise(r => setTimeout(r, ms));
const late = [], opening = []; let fastSent = 0, fastGot = 0, sureSent = 0, sureGot = 0, closed = 0, running = true;
const seat = code => new Promise((res, rej) => {
  const t0 = performance.now(), ws = new WebSocket(`${base}/ws?${code ? 'rum=' + code : 'ny=1'}`, { origin }), me = { ws, n: 0, a: 0 };
  const timer = setTimeout(() => rej(new Error('timeout')), 12000);
  ws.on('open', () => ws.send(JSON.stringify(code ? { t: 'join', code, key: key() } : { t: 'create', key: key() }))); ws.on('error', rej);
  ws.on('close', () => { if (running) closed++; });
  ws.on('message', d => {
    const m = JSON.parse(String(d)); if (m.n) me.a = m.n;
    if (m.t === 'joined') { clearTimeout(timer); opening.push(performance.now() - t0); me.code = m.code; me.host = m.id === m.host; res(me); }
    else if (m.t === 'error') { clearTimeout(timer); rej(new Error(m.code)); }
    else if (m.t === 'msg') { if (m.d.t === 'k') { fastGot++; late.push(performance.now() - m.d.at); } else sureGot++; }
  });
});
const cart = ['p1', 123.45, 0.12, -456.78, 1.57, 23.91, 0.42, 1, 2, 16, 0, 0.55, 1234.56, '012', 3, 0.01, -1];
try {
  const rooms = await Promise.all(Array.from({ length: ROOMS }, async () => { const h = await seat(); return [h, ...await Promise.all(Array.from({ length: 7 }, () => seat(h.code)))]; }));
  const all = rooms.flat(); console.log(`ok   ${ROOMS} rum, ${all.length} spelare inne. Anslutning: sämst ${Math.max(...opening).toFixed(0)} ms`);
  const timers = all.map((p, i) => { let k = 0; return setInterval(() => {
    if (p.ws.readyState !== 1) return;
    p.ws.send(JSON.stringify({ t: 'msg', f: 1, d: { t: 'k', at: performance.now(), k: [cart] } })); fastSent += 7;
    if (++k % 15 === i % 15) { p.ws.send(JSON.stringify({ t: 'msg', n: ++p.n, d: { t: 'box', i: 3 } })); sureSent += 7; }
    if (k % 75 === 0) p.ws.send(JSON.stringify({ t: 'hb', a: p.a }));
  }, 1000 / 15); });
  await wait(SEC * 1000); timers.forEach(clearInterval); await wait(3000); running = false;
  late.sort((a, b) => a - b); const q = f => late[Math.floor(late.length * f)].toFixed(0);
  const ok = !closed && sureGot === sureSent && fastGot > fastSent * 0.97;
  console.log(`${ok ? 'ok  ' : 'FEL '} positioner framme ${(100 * fastGot / fastSent).toFixed(1)} %, viktiga meddelanden ${sureGot} av ${sureSent}, tappade anslutningar ${closed}`);
  console.log(`     fördröjning spelare till spelare: median ${q(0.5)} ms, 95 % under ${q(0.95)} ms, 99 % under ${q(0.99)} ms`);
  for (const r of rooms) r[0].ws.send('{"t":"leave"}'); await wait(500); process.exit(ok ? 0 : 1);
} catch (e) { console.log('FEL ', e.message); process.exit(1); }
