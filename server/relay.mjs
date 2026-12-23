// The rooms, shared by server/index.mjs and cloud/worker.mjs. Knows nothing about sockets except send() and close().
//
// A phone that shows another app loses its connection. So a player who brings a secret key keeps the seat for a while:
//   {"t":"create","key"} / {"t":"join","code","key"}  ->  {"t":"joined","code","id","host","e"}
//   {"t":"back","code","id","key","a","e"}            ->  {"t":"back","code","id","host","e","a","peers","away"} and everything missed
// Messages that matter carry "n" in both directions and are kept until the other side has said "a" (seen up to n). Messages with
// "f":1 are positions: only the newest is interesting, so nobody who is away gets them. Without a key a lost connection is goodbye.
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const MAX_PEERS = 8;
export const HOST_AWAY_MS = 10 * 60e3, GUEST_AWAY_MS = 3 * 60e3;
const MAX_MESSAGE = 16 * 1024, RATE = 300 /* per second: a host may address 7 guests at 30 Hz */, BURST = 600, MAX_STRIKES = 2000;
const KEEP = 512, KEEP_CHARS = 512 * 1024;

const validKey = (k) => typeof k === 'string' && /^[0-9a-f]{24}$/.test(k);
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

/** One socket. send and close must not throw. */
export function connection(send, close, now = Date.now()) {
  return { send, close, room: null, peer: null, seen: now, born: now, tokens: BURST, filled: now, strikes: 0 };
}

/** Rate limit and parsing. Returns a message object or null. */
export function read(c, data) {
  const now = Date.now();
  c.seen = now;
  c.tokens = Math.min(BURST, c.tokens + ((now - c.filled) / 1000) * RATE);
  c.filled = now;
  if (c.tokens < 1) { if (++c.strikes > MAX_STRIKES) c.close(1008); return null; }
  c.tokens--;
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return null;
  try { const m = JSON.parse(data); return m && typeof m === 'object' ? m : null; } catch { return null; }
}
export function refuse(c, code) { c.send(JSON.stringify({ t: 'error', code })); c.close(1000); }

export class Room {
  /** onEnd: the room is over. onChange: worth saving again (see save). */
  constructor(code, { onEnd = () => {}, onChange = () => {} } = {}, saved = null) {
    this.code = code; this.onEnd = onEnd; this.onChange = onChange;
    this.epoch = Math.random().toString(36).slice(2, 10); // numbering starts over when a saved room is opened again
    this.peers = new Map(); this.next = 0; this.hostId = null; this.born = Date.now(); this.over = false;
    if (saved) {
      this.next = saved.next; this.hostId = saved.host; this.born = saved.born;
      for (const p of saved.peers) this.peers.set(p.id, seat(p.id, p.key, p.away || Date.now()));
    }
  }
  /** Only seats and their random keys. Never names or messages. */
  save() { return { next: this.next, host: this.hostId, born: this.born, peers: [...this.peers.values()].filter((p) => p.key).map((p) => ({ id: p.id, key: p.key, away: p.away })) }; }
  get host() { return this.peers.get(this.hostId); }
  get connected() { return [...this.peers.values()].some((p) => p.conn); }

  /** create and join */
  enter(c, m) {
    if (this.hostId !== null) {
      if (this.peers.size >= MAX_PEERS) {
        const gone = [...this.peers.values()].filter((p) => p.away && p.id !== this.hostId).sort((a, b) => a.away - b.away)[0];
        if (!gone) return refuse(c, 'full');
        this.leave(gone);
      }
    }
    const p = seat('p' + this.next++, validKey(m.key) ? m.key : null, 0);
    this.hostId ??= p.id;
    this.peers.set(p.id, p); this.sit(p, c);
    c.send(JSON.stringify({ t: 'joined', code: this.code, id: p.id, host: this.hostId, ...(p.key ? { e: this.epoch } : {}) }));
    if (p.id !== this.hostId) {
      this.tell(this.host, { t: 'join', id: p.id });
      if (this.host.away) this.tell(p, { t: 'away', id: this.hostId });
    }
    this.onChange();
  }
  back(c, m) {
    const p = typeof m.id === 'string' ? this.peers.get(m.id) : undefined;
    if (!p?.key || p.key !== m.key) return refuse(c, 'no-seat');           // the room is there: join again
    if (typeof m.i === 'string' && m.i === p.page && m.s <= p.attempt) return c.close(1000); // an older attempt that got stuck on the way
    p.page = typeof m.i === 'string' ? m.i.slice(0, 24) : ''; p.attempt = count(m.s);
    const old = p.conn, was = p.away, same = m.e === this.epoch;
    if (old) { old.peer = old.room = null; old.close(4001); }
    this.sit(p, c); p.away = 0;
    if (m.fresh) { p.got = 0; if (p.id !== this.hostId) { p.out = []; p.size = 0; } }  // the page was loaded again: a guest starts over in the lobby
    else if (same) this.seen(p, m.a);
    const others = [...this.peers.values()].filter((q) => q !== p);
    c.send(JSON.stringify({ t: 'back', code: this.code, id: p.id, host: this.hostId, e: this.epoch, a: p.got, peers: others.map((q) => q.id), away: others.filter((q) => q.away).map((q) => q.id) }));
    for (const o of p.out) c.send(o.text);
    if (was) this.about(p, 'here');
    this.onChange();
  }
  sit(p, c) { p.conn = c; c.peer = p; c.room = this; }

  /** The socket is gone, for whatever reason. */
  lost(c) {
    const p = c.peer;
    c.peer = c.room = null;
    if (!p || p.conn !== c || this.over) return;
    p.conn = null;
    if (!p.key) return this.leave(p);
    p.away = Date.now();
    this.about(p, 'away'); this.onChange();
  }
  /** The host hears about guests, guests about the host. */
  about(p, t) {
    if (p.id !== this.hostId) this.tell(this.host, { t, id: p.id });
    else for (const q of this.peers.values()) if (q !== p) this.tell(q, { t, id: p.id });
  }
  leave(p) {
    if (this.over || !this.peers.delete(p.id)) return;
    const c = p.conn;
    p.conn = null;
    if (c) { c.peer = c.room = null; c.close(1000); }
    if (p.id !== this.hostId) { this.tell(this.host, { t: 'leave', id: p.id }); this.onChange(); } else this.end();
  }
  end() {
    if (this.over) return;
    this.over = true;
    for (const q of this.peers.values()) if (q.conn) { const c = q.conn; q.conn = null; c.peer = c.room = null; c.send('{"t":"closed"}'); c.close(1000); }
    this.peers.clear();
    this.onEnd();
  }

  tell(p, msg) { this.post(p, JSON.stringify(msg), false); }
  post(p, text, fast) {
    if (!p) return;
    if (fast || !p.key) { p.conn?.send(text, fast); return; }
    const o = { n: ++p.sent, text: `{"n":${p.sent},${text.slice(1)}` };
    p.out.push(o); p.size += o.text.length;
    while (p.out.length > KEEP || p.size > KEEP_CHARS) p.size -= p.out.shift().text.length;
    p.conn?.send(o.text, false);
  }
  seen(p, a) { while (p.out.length && p.out[0].n <= count(a)) p.size -= p.out.shift().text.length; }

  receive(c, m) {
    const p = c.peer;
    if (!p) return;
    if (m.a !== undefined) this.seen(p, m.a);
    if (m.t === 'leave') return this.leave(p);
    if (m.t === 'hb') { if (m.p) c.send(this.beatText(p)); return; }
    if (m.t !== 'msg' || !m.d || typeof m.d !== 'object') return;
    if (p.key && m.n !== undefined) { const n = count(m.n); if (n <= p.got) return; p.got = n; }  // sent again after a reconnect
    const text = JSON.stringify({ t: 'msg', from: p.id, d: m.d }), fast = m.f === 1;                // the sender id is always ours
    if (m.to === undefined) { for (const q of [...this.peers.values()]) if (q !== p) this.post(q, text, fast); }
    else if (typeof m.to === 'string' && m.to !== p.id) this.post(this.peers.get(m.to), text, fast);
  }
  beatText(p) { return p.key ? `{"t":"hb","a":${p.got}}` : '{"t":"hb"}'; }
  /** Call every few seconds. deadMs: how long a socket may be silent. */
  beat(deadMs) {
    const now = Date.now();
    for (const p of [...this.peers.values()]) {
      if (this.over) return;
      if (p.away) { if (now - p.away > (p.id === this.hostId ? HOST_AWAY_MS : GUEST_AWAY_MS)) this.leave(p); }
      else if (p.conn && now - p.conn.seen > deadMs) { const c = p.conn; this.lost(c); c.close(4002); }
      else p.conn?.send(this.beatText(p), true);
    }
  }
}
const seat = (id, key, away) => ({ id, key, away, conn: null, sent: 0, got: 0, out: [], size: 0, page: '', attempt: 0 });
