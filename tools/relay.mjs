// Tests a room server from cloud/: node tools/relay.mjs <address>   e.g. http://127.0.0.1:8799
import WebSocket from 'ws';
const base = process.argv[2].replace(/^http/, 'ws').replace(/\/$/, ''), origin = 'http://localhost:1';
const must = (ok, msg) => { console.log(ok ? 'ok  ' : 'FEL ', msg); if (!ok) process.exitCode = 1; };
const open = (q, o = origin) => new Promise((res) => {
  const ws = new WebSocket(`${base}/ws?${q}`, { origin: o }), box = [], wake = [];
  ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.t !== 'hb') { box.push(m); wake.splice(0).forEach((f) => f()); } });
  const closed = new Promise((r) => ws.on('close', r));
  const next = async () => { while (!box.length) await Promise.race([new Promise((r) => wake.push(r)), new Promise((_, r) => setTimeout(r, 6000, new Error('inget svar')))]); return box.shift(); };
  ws.on('open', () => res({ ws, box, next, closed, send: (m) => ws.send(JSON.stringify(m)) })); ws.on('error', () => res(null)); ws.on('unexpected-response', (_q, r) => res({ status: r.statusCode }));
});
try {
  must((await open('ny=1', 'https://example.com'))?.status === 403, 'främmande sidor släpps inte in');
  const h = await open('ny=1'); h.send({ t: 'create' }); const j = await h.next(); must(/^[A-Z]{4}$/.test(j.code) && j.id === j.host, `rum ${j.code}`);
  const lost = await open('rum=ZZZZ'); lost.send({ t: 'join', code: 'ZZZZ' }); must((await lost.next()).code === 'not-found', 'okänd kod ger not-found');
  const g = []; for (let i = 0; i < 7; i++) { const c = await open(`rum=${j.code}`); c.send({ t: 'join', code: j.code }); const m = await c.next(); c.id = m.id; must(m.host === j.id && (await h.next()).id === m.id, `gäst ${m.id}`); g.push(c); }
  const nine = await open(`rum=${j.code}`); nine.send({ t: 'join', code: j.code }); must((await nine.next()).code === 'full', 'nionde får veta att det är fullt');
  h.send({ t: 'msg', d: { a: 1 } }); must((await Promise.all(g.map((c) => c.next()))).every((m) => m.d.a === 1 && m.from === j.id), 'värden når alla');
  g[0].send({ t: 'msg', to: g[1].id, from: 'lögn', d: { b: 2 } }); const p = await g[1].next(); must(p.from === g[0].id && !g[2].box.length, 'privat meddelande med rätt avsändare');
  g[0].ws.send('skräp'); g[0].send({ t: 'msg', d: 5 }); g[0].send({ t: 'leave' }); must((await h.next()).t === 'leave', 'värden får veta vem som gick');
  const t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); g[1].send({ t: 'msg', to: j.id, d: { i } }); await h.next(); h.send({ t: 'msg', to: g[1].id, d: { i } }); await g[1].next(); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); console.log(`     tur och retur gäst-värd-gäst: median ${t[20].toFixed(0)} ms, sämst ${t[39].toFixed(0)} ms`);
  h.send({ t: 'leave' }); must((await g[1].next()).t === 'closed', 'gästerna får veta att värden gick');
} catch (e) { must(false, e.message); }
process.exit();
