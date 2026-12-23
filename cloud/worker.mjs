// SLADDREA room server for Cloudflare: one Durable Object per room, same messages as server/index.mjs.
//   GET /health            {"ok":true,"app":"sladdrea"}
//   WS  /ws?ny=1           opens a room, then {"t":"create"}
//   WS  /ws?rum=ABCD       joins one, then {"t":"join","code":"ABCD"}
// Nothing about players or their messages is ever logged or stored.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_PEERS = 8, MAX_MESSAGE = 16 * 1024, RATE = 300, BURST = 600, MAX_STRIKES = 2000;
const BEAT_MS = 3000, HELLO_MS = 10000, DEAD_MS = 75000 /* a hidden tab may only speak once a minute */, MAX_AGE_MS = 6 * 3600 * 1000;

const allowed = (origin, env) => {
  if (!origin) return false;
  if ((env.ORIGINS ?? '').split(',').map((s) => s.trim()).includes(origin)) return true;
  try { return ['localhost', '127.0.0.1'].includes(new URL(origin).hostname); } catch { return false; }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/health') return Response.json({ ok: true, app: 'sladdrea' }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    if (url.pathname !== '/ws') return new Response('Hyllan är tom.', { status: 404 });
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Här behövs en WebSocket.', { status: 426 });
    if (!allowed(req.headers.get('origin'), env)) return new Response('Fel ingång.', { status: 403 });
    const room = (code, make) => {
      const to = new URL(`https://room/?code=${code}${make ? '&ny=1' : ''}`);
      return env.ROOMS.get(env.ROOMS.idFromName(code), { locationHint: 'weur' }).fetch(new Request(to, req));
    };
    if (url.searchParams.has('ny')) {
      for (let i = 0; i < 6; i++) {
        const code = [...crypto.getRandomValues(new Uint32Array(4))].map((v) => ALPHABET[v % ALPHABET.length]).join('');
        const res = await room(code, true);
        if (res.status !== 409) return res; // 409 = somebody is playing there
      }
      return new Response('Fullt.', { status: 503 });
    }
    const code = url.searchParams.get('rum') ?? '';
    if (code.length !== 4 || [...code].some((c) => !ALPHABET.includes(c))) return new Response('Trasig kod.', { status: 400 });
    return room(code, false);
  },
};

export class Room {
  code = ''; host = null; peers = new Map(); all = new Set(); next = 0; timer = null; born = 0;

  async fetch(req) {
    const q = new URL(req.url).searchParams, make = q.has('ny');
    if (make && this.all.size) return new Response(null, { status: 409 });
    if (this.all.size > MAX_PEERS * 3) return new Response(null, { status: 503 });
    if (!this.all.size) this.reset(q.get('code'));
    const [client, ws] = Object.values(new WebSocketPair()), now = Date.now();
    const c = { ws, id: '', make, seen: now, born: now, tokens: BURST, filled: now, strikes: 0 };
    ws.accept();
    this.all.add(c);
    ws.addEventListener('message', (e) => this.receive(c, e.data));
    const gone = () => this.leave(c);
    ws.addEventListener('close', gone); ws.addEventListener('error', gone);
    this.timer ??= setInterval(() => this.beat(), BEAT_MS);
    return new Response(null, { status: 101, webSocket: client });
  }
  reset(code) { this.code = code; this.host = null; this.peers.clear(); this.next = 0; this.born = Date.now(); }

  put(c, text) { try { c.ws.send(text); } catch { this.leave(c); } }
  end(c, code = 1000) { this.all.delete(c); try { c.ws.close(code); } catch { /* already closed */ } if (!this.all.size) this.sleep(); }
  /** Without a timer and sockets the object goes away and costs nothing. */
  sleep() { clearInterval(this.timer); this.timer = null; this.reset(this.code); }

  enter(c) {
    c.id = 'p' + this.next++; this.peers.set(c.id, c); this.host ??= c;
    this.put(c, JSON.stringify({ t: 'joined', code: this.code, id: c.id, host: this.host.id }));
    if (c !== this.host) this.put(this.host, JSON.stringify({ t: 'join', id: c.id }));
  }
  leave(c) {
    if (!this.all.has(c)) return;
    this.all.delete(c);
    if (this.peers.delete(c.id)) {
      if (c !== this.host) this.put(this.host, JSON.stringify({ t: 'leave', id: c.id }));
      else { this.host = null; for (const p of [...this.all]) { this.put(p, '{"t":"closed"}'); this.end(p); } this.peers.clear(); }
    }
    this.end(c);
  }
  refuse(c, code) { this.put(c, JSON.stringify({ t: 'error', code })); this.end(c); }

  receive(c, data) {
    if (!this.all.has(c)) return;
    const now = Date.now();
    c.seen = now;
    c.tokens = Math.min(BURST, c.tokens + ((now - c.filled) / 1000) * RATE); c.filled = now;
    if (c.tokens < 1) { if (++c.strikes > MAX_STRIKES) this.leave(c); return; }
    c.tokens--;
    if (typeof data !== 'string' || data.length > MAX_MESSAGE) return;
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (!c.id) {
      if (m.t === 'create' && c.make && !this.host) this.enter(c);
      else if (m.t === 'join') {
        if (!this.host || m.code !== this.code) this.refuse(c, 'not-found');
        else if (this.peers.size >= MAX_PEERS) this.refuse(c, 'full');
        else this.enter(c);
      }
      return;
    }
    if (m.t === 'leave') return this.leave(c);
    if (m.t !== 'msg' || !m.d || typeof m.d !== 'object') return;
    const text = JSON.stringify({ t: 'msg', from: c.id, d: m.d }); // the sender id is always ours, whatever the client claims
    if (m.to === undefined) { for (const p of [...this.peers.values()]) if (p !== c) this.put(p, text); }
    else if (m.to !== c.id && this.peers.has(m.to)) this.put(this.peers.get(m.to), text);
  }
  beat() {
    const now = Date.now(), old = now - this.born > MAX_AGE_MS; // a forgotten tab must not eat the free quota
    for (const c of [...this.all]) {
      if (old || now - c.seen > DEAD_MS || (!c.id && now - c.born > HELLO_MS)) this.leave(c); else this.put(c, '{"t":"hb"}');
    }
  }
}
