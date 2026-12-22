/**
 * Browser to browser transport over PeerJS and its public broker. The host relays between guests.
 *
 * Each guest has two connections to the host: reliable (label "r") and fast (label "f"). PeerJS cannot turn
 * retransmission off, so "fast" means unordered, and old data is skipped at the sender when the pipe is congested.
 *
 * Envelopes, guest to host: { m, to?, f? }. Host to guest: { m, from? } (no from = the host itself).
 * Control on either: { k: 'ping' | 'pong' | 'welcome' | 'full' | 'bye' }.
 */
import { Peer, type DataConnection } from 'peerjs';
import { NetError, type NetId, type NetRoom } from '../shared/types';
import { ALPHABET, isObj, JOIN_TIMEOUT, MAX_PLAYERS, pack, RoomBase } from './ws';

const PING_MS = 2000, DEAD_MS = 20000 /* long enough to glance at another app */, FAST_SILENT_MS = 5000;
const NOT_FOUND_MS = 6000, RETRY_MS = 1600;
const FAST_BACKLOG = 16 * 1024;
const RATE = 300, BURST = 600;
const HOST_ID = 'p0';

const peerId = (code: string) => `sladdrea-${code}-v1`;
const random = (n: number, from: string) =>
  Array.from(crypto.getRandomValues(new Uint32Array(n)), (v) => from[v % from.length]).join('');

/** One DataConnection with safe parsing, liveness and an incoming rate limit. */
class Link {
  seen = Date.now();
  private tokens = BURST;
  private filled = Date.now();

  constructor(readonly conn: DataConnection, onData: (m: Record<string, any>, link: Link) => void) {
    // PeerJS' JSON connection takes these two as overridable fields. Text we already serialized passes through
    // untouched, and garbage from the other side becomes an empty (ignored) object instead of an exception.
    const json = conn as unknown as { stringify(v: unknown): string; parse(s: string): unknown };
    json.stringify = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
    json.parse = (s) => {
      if (s.length > 16384) return {};
      try { const v = JSON.parse(s); return isObj(v) ? v : {}; } catch { return {}; }
    };
    conn.on('error', () => {});
    conn.on('data', (d) => {
      const now = Date.now();
      this.seen = now;
      this.tokens = Math.min(BURST, this.tokens + ((now - this.filled) / 1000) * RATE);
      this.filled = now;
      if (this.tokens < 1) return;
      this.tokens--;
      const m = d as Record<string, any>;
      if (m.k === 'ping') this.put('{"k":"pong"}');
      else onData(m, this);
    });
  }
  get open() { return this.conn.open; }
  put(text: string) { if (this.conn.open) this.conn.send(text); }
}

/** The pair of links to one other browser. */
class Pair {
  fast: Link | null = null;
  constructor(readonly id: NetId, readonly main: Link) {}

  send(text: string, fast: boolean) {
    const f = this.fast;
    const link = fast && f?.open && Date.now() - f.seen < FAST_SILENT_MS ? f : this.main;
    if (fast && (link.conn.dataChannel?.bufferedAmount ?? 0) > FAST_BACKLOG) return;
    link.put(text);
  }
  ping() { this.main.put('{"k":"ping"}'); this.fast?.put('{"k":"ping"}'); }
  get dead() { return Date.now() - this.main.seen > DEAD_MS; }
  wake() { this.main.seen = Date.now(); if (this.fast) this.fast.seen = Date.now(); }
  drop() { this.fast?.conn.close(); this.main.conn.close(); }
}

abstract class P2pRoom extends RoomBase {
  private timer: ReturnType<typeof setInterval>;
  private tick = Date.now();
  protected abstract pairs(): Iterable<Pair>;
  protected abstract lost(p: Pair): void;
  private bye = () => this.close();

  constructor(protected peer: Peer) {
    super();
    addEventListener('pagehide', this.bye);
    this.timer = setInterval(() => {
      const now = Date.now();
      const slept = now - this.tick > PING_MS * 2; // this page was frozen: give everybody a new chance
      this.tick = now;
      for (const p of [...this.pairs()]) {
        if (slept) p.wake();
        if (p.dead) this.lost(p); else p.ping();
      }
    }, PING_MS);
  }

  protected stop() {
    this.ended = true;
    clearInterval(this.timer);
    removeEventListener('pagehide', this.bye);
  }
  close() {
    if (this.ended) return;
    this.stop();
    for (const p of this.pairs()) p.main.put('{"k":"bye"}');
    setTimeout(() => this.peer.destroy(), 250); // let the goodbye out first
  }
}

// ---------------------------------------------------------------- host

class HostRoom extends P2pRoom {
  readonly isHost = true;
  private guests = new Map<string, Pair>(); // by broker id, which the broker vouches for
  private pending = new Set<DataConnection>();
  private next = 1;
  private retry = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private downSince = 0;

  constructor(peer: Peer, code: string) {
    super(peer);
    this.code = code; this.myId = this.hostId = HOST_ID;
    peer.on('connection', (c) => this.incoming(c));
    peer.on('error', () => {});  // after opening, every fatal error also gives 'disconnected'
    peer.on('open', () => { this.retry = 0; this.downSince = 0; });
    peer.on('disconnected', () => this.reconnect());
    addEventListener('online', this.fresh);
    document.addEventListener('visibilitychange', this.visible);
  }

  /** Guests stay connected without the broker, it is only needed for new ones. */
  private reconnect() {
    if (this.ended) return;
    this.downSince ||= Date.now();
    if (!this.guests.size && Date.now() - this.downSince > 60000) {
      this.stop();
      this.peer.destroy();
      this.emit('onClosed', 'network');
      return;
    }
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.tryNow(), Math.min(15000, 500 * 2 ** this.retry++));
  }
  private tryNow() {
    clearTimeout(this.retryTimer);
    if (!this.ended && this.peer.disconnected && !this.peer.destroyed) this.peer.reconnect();
  }
  /** New network: the old broker socket is probably a zombie. */
  private fresh = () => { this.retry = 0; if (!this.peer.disconnected) this.peer.disconnect(); this.tryNow(); };
  private visible = () => { if (!document.hidden) this.tryNow(); };

  private incoming(conn: DataConnection) {
    const known = this.guests.get(conn.peer);
    const ok = conn.serialization === 'json' && this.pending.size < 24 && !this.ended
      && (conn.label === 'r' ? !known : conn.label === 'f' && known && !known.fast);
    if (!ok) { conn.close(); return; }
    this.pending.add(conn);
    const expire = setTimeout(() => { if (!conn.open) conn.close(); this.pending.delete(conn); }, 20000);
    const settled = () => { clearTimeout(expire); this.pending.delete(conn); };

    if (conn.label === 'f') {
      const pair = known!;
      const link = new Link(conn, (m) => this.receive(pair, m, true));
      conn.on('open', () => { settled(); link.seen = Date.now(); pair.fast = link; });
      conn.on('close', () => { settled(); if (pair.fast === link) pair.fast = null; });
      return;
    }
    let pair: Pair | null = null;
    const link = new Link(conn, (m) => { if (pair) this.receive(pair, m, m.f === 1); });
    conn.on('open', () => {
      settled();
      if (this.ended || this.guests.has(conn.peer)) { conn.close(); return; }
      if (this.guests.size >= MAX_PLAYERS - 1) {
        link.put('{"k":"full"}');
        setTimeout(() => conn.close(), 1500);
        return;
      }
      pair = new Pair('p' + this.next++, link);
      pair.wake();
      this.guests.set(conn.peer, pair);
      link.put(JSON.stringify({ k: 'welcome', id: pair.id }));
      this.emit('onJoin', pair.id);
    });
    conn.on('close', () => { settled(); if (pair) this.lost(pair); });
  }

  private receive(from: Pair, m: Record<string, any>, fast: boolean) {
    if (this.ended || this.guests.get(from.main.conn.peer) !== from) return;
    if (m.k === 'bye') { this.lost(from); return; }
    if (!isObj(m.m)) return;
    if (m.to === undefined || m.to === HOST_ID) this.emit('onMessage', from.id, m.m);
    if (m.to === HOST_ID) return;
    const text = JSON.stringify({ from: from.id, m: m.m });
    for (const p of this.guests.values()) if (p !== from && (m.to === undefined || m.to === p.id)) p.send(text, fast);
  }

  send(msg: unknown, opts: { to?: NetId; fast?: boolean } = {}) {
    if (this.ended) return;
    const d = pack(msg);
    if (d === null) return;
    for (const p of this.guests.values()) if (opts.to === undefined || opts.to === p.id) p.send(`{"m":${d}}`, !!opts.fast);
  }

  protected pairs() { return this.guests.values(); }
  protected lost(p: Pair) {
    const key = p.main.conn.peer;
    if (this.guests.get(key) !== p) return;
    this.guests.delete(key);
    p.drop();
    if (!this.ended) this.emit('onLeave', p.id);
  }
  protected stop() {
    super.stop();
    clearTimeout(this.retryTimer);
    removeEventListener('online', this.fresh);
    document.removeEventListener('visibilitychange', this.visible);
  }
}

/** Resolves when the broker has accepted the id. */
function openPeer(id: string, ms: number): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(id, { debug: 0 });
    const done = (e?: NetError) => {
      clearTimeout(timer);
      peer.off('open', ok); peer.off('error', bad);
      if (e) { peer.on('error', () => {}); peer.destroy(); reject(e); } else resolve(peer);
    };
    const ok = () => done();
    const bad = (e: { type: string }) => done(new NetError('network', e.type));
    const timer = setTimeout(() => done(new NetError('timeout')), Math.max(0, ms));
    peer.on('open', ok);
    peer.on('error', bad);
  });
}

export async function hostP2p(): Promise<NetRoom> {
  const until = Date.now() + JOIN_TIMEOUT;
  for (;;) {
    const code = random(4, ALPHABET);
    try {
      return new HostRoom(await openPeer(peerId(code), until - Date.now()), code);
    } catch (e) {
      if (!(e instanceof NetError) || e.message !== 'unavailable-id' || Date.now() > until) throw e;
    }
  }
}

// ---------------------------------------------------------------- guest

class GuestRoom extends P2pRoom {
  readonly isHost = false;
  private host: Pair;

  constructor(peer: Peer, link: Link, code: string, id: NetId) {
    super(peer);
    this.code = code; this.myId = id; this.hostId = HOST_ID;
    this.host = new Pair(HOST_ID, link);
    link.conn.on('close', () => this.end('network')); // a host that leaves on purpose says 'bye' first

    // The game runs on the reliable link until this one opens, and keeps doing so if it never does.
    const conn = peer.connect(link.conn.peer, { label: 'f', reliable: false, serialization: 'json' });
    if (conn) {
      const fast = new Link(conn, (m) => this.receive(m));
      conn.on('open', () => { fast.seen = Date.now(); this.host.fast = fast; });
      conn.on('close', () => { if (this.host.fast === fast) this.host.fast = null; });
    }
    // Both links are settled by now. Without the broker a hiccup there cannot touch the game.
    setTimeout(() => { if (!this.ended && !peer.disconnected) peer.disconnect(); }, 15000);
  }

  receive(m: Record<string, any>) {
    if (this.ended) return;
    if (m.k === 'bye') this.end('host-left');
    else if (isObj(m.m)) this.emit('onMessage', typeof m.from === 'string' ? m.from : HOST_ID, m.m);
  }

  send(msg: unknown, opts: { to?: NetId; fast?: boolean } = {}) {
    if (this.ended) return;
    const d = pack(msg);
    if (d === null) return;
    const to = opts.to === undefined ? '' : `"to":${JSON.stringify(opts.to)},`;
    this.host.send(`{${to}${opts.fast ? '"f":1,' : ''}"m":${d}}`, !!opts.fast);
  }

  protected pairs() { return [this.host]; }
  protected lost() { this.end('network'); }
  private end(reason: 'host-left' | 'network') {
    if (this.ended) return;
    this.stop();
    this.peer.destroy();
    this.emit('onClosed', reason);
  }
}

export async function joinP2p(code: string): Promise<NetRoom> {
  const until = Date.now() + JOIN_TIMEOUT;
  const peer = await openPeer(`sladdrea-g-${random(16, ALPHABET + '23456789')}`, JOIN_TIMEOUT);
  return new Promise((resolve, reject) => {
    let room: GuestRoom | null = null;
    let winner: Link | null = null;
    let settled = false;
    const tries: DataConnection[] = [];
    const answered = () => tries.some((c) => c.peerConnection?.remoteDescription);
    const stop = () => { settled = true; clearInterval(t0); clearTimeout(t1); clearTimeout(t2); };
    const fail = (c: NetError['code']) => {
      if (settled) return;
      stop();
      peer.destroy();
      reject(new NetError(c));
    };
    const attempt = () => {
      const conn = peer.connect(peerId(code), { label: 'r', reliable: true, serialization: 'json' });
      if (!conn) { fail('network'); return; }
      tries.push(conn);
      const link = new Link(conn, (m) => {
        if (room) { if (link === winner) room.receive(m); }
        else if (m.k === 'full') fail('full');
        else if (m.k === 'welcome' && typeof m.id === 'string' && !settled) {
          stop();
          winner = link;
          for (const c of tries) if (c !== conn) c.close();
          room = new GuestRoom(peer, link, code, m.id);
          resolve(room);
        }
      });
      const lost = () => { if (tries.at(-1) === conn) fail('network'); };
      conn.on('close', lost);
      conn.on('error', lost);
    };
    // The host may just have been in another app sending the code, and be on its way back to the broker, which
    // does not hold offers for it. So keep offering until one is answered, or nobody seems to have that code.
    const t0 = setInterval(() => { if (!answered()) attempt(); }, RETRY_MS);
    const t1 = setTimeout(() => { if (!answered()) fail('not-found'); }, NOT_FOUND_MS);
    // An answer means the room exists but the path is slow or blocked.
    const t2 = setTimeout(() => fail('timeout'), Math.max(0, until - Date.now()));
    peer.on('error', (e) => { if (e.type !== 'peer-unavailable' && e.type !== 'webrtc') fail('network'); });
    attempt();
  });
}
