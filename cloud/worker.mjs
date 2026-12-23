// SLADDREA room server for Cloudflare: one Durable Object per room, same rooms and messages as server/index.mjs.
//   GET /health            {"ok":true,"app":"sladdrea"}
//   WS  /ws?ny=1           opens a room, then {"t":"create"}
//   WS  /ws?rum=ABCD       joins one, then {"t":"join","code":"ABCD"} or {"t":"back",...}
// Names and messages are never logged or stored. Which seats are taken, and their random keys, are kept while the room exists.
import { ALPHABET, connection, HOST_AWAY_MS, MAX_PEERS, read, refuse, Room as Seats } from '../server/relay.mjs';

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

/** One game room. The rules are in server/relay.mjs. */
export class Room {
  room = null; conns = new Map(); timer = null;

  constructor(ctx) {
    this.ctx = ctx;
    // Cloudflare puts idle objects to sleep, also while the only player is in another app sending the code. Then the seats are read back.
    ctx.blockConcurrencyWhile(async () => { 
      const s = await ctx.storage.get('room');
      if (s?.room.peers.some((p) => p.id === s.room.host)) this.room = this.make(s.code, s.room);
      else if (s) { await ctx.storage.deleteAlarm(); await ctx.storage.deleteAll(); } // its host had no key, so nobody can come back to lead it
    });
  }
  make(code, saved) {
    const room = new Seats(code, {
      onEnd: () => { if (this.room === room) this.room = null; void this.ctx.storage.deleteAlarm(); void this.ctx.storage.deleteAll(); },
      onChange: () => { void this.ctx.storage.put('room', { code, room: room.save() }); void this.ctx.storage.setAlarm(Date.now() + HOST_AWAY_MS + 60e3); },
    }, saved);
    return room;
  }
  /** Clears away a room that everybody forgot while the object was asleep. */
  async alarm() { this.tidy(); if (this.room) await this.ctx.storage.setAlarm(Date.now() + HOST_AWAY_MS + 60e3); }

  fetch(req) {
    const q = new URL(req.url).searchParams, make = q.has('ny'), code = q.get('code');
    this.tidy();
    if (make && (this.room || this.conns.size)) return new Response(null, { status: 409 });
    if (this.conns.size > MAX_PEERS * 3) return new Response(null, { status: 503 });
    const [client, ws] = Object.values(new WebSocketPair());
    const close = (n) => { try { ws.close(n); } catch { /* already closed */ } gone(); };
    const c = connection((text) => { try { ws.send(text); } catch { /* the close event follows */ } }, close);
    const gone = () => { if (!this.conns.delete(c)) return; c.room?.lost(c); if (!this.conns.size) { clearInterval(this.timer); this.timer = null; } };
    ws.accept();
    this.conns.set(c, ws);
    ws.addEventListener('message', (e) => this.receive(c, e.data, make, code));
    ws.addEventListener('close', () => close(1000)); ws.addEventListener('error', gone);
    this.timer ??= setInterval(() => this.tidy(), BEAT_MS);
    return new Response(null, { status: 101, webSocket: client });
  }
  receive(c, data, make, code) {
    const m = read(c, data);
    if (!m) return;
    if (c.room) return c.room.receive(c, m);
    if (m.t === 'create' && make && !this.room) { this.room = this.make(code); this.room.enter(c, m); }
    else if (m.t === 'join' || m.t === 'back') {
      if (!this.room || m.code !== this.room.code) refuse(c, 'not-found');
      else if (m.t === 'join') this.room.enter(c, m); else this.room.back(c, m);
    }
  }
  tidy() {
    const now = Date.now();
    if (this.room && now - this.room.born > MAX_AGE_MS) this.room.end(); // a forgotten tab must not eat the free quota
    this.room?.beat(DEAD_MS);
    for (const c of [...this.conns.keys()]) if (!c.room && now - c.born > HELLO_MS) c.close(1000);
  }
}
