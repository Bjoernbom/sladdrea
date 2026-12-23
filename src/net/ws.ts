/** Relay transport (server/index.mjs) plus the pieces both transports share. */
import { NetError, type NetId, type NetRoom } from '../shared/types';

export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const MAX_PLAYERS = 8;
export const MAX_BYTES = 16000;       // one serialized game message; leaves room for the envelope under 16 KB
export const JOIN_TIMEOUT = 12000;
const FAST_BACKLOG = 32 * 1024;
const ALIVE_MS = 15000;
const SILENT_MS = 10000;              // the server speaks every 3 s

export const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null;

const encoder = new TextEncoder();
/** JSON text of a game message, or null if it cannot be sent. Messages must be objects or arrays. */
export function pack(msg: unknown): string | null {
  if (!isObj(msg)) { console.warn('[net] bara objekt kan skickas'); return null; }
  const text = JSON.stringify(msg);
  if (text.length > MAX_BYTES || (text.length * 3 > MAX_BYTES && encoder.encode(text).length > MAX_BYTES)) {
    console.warn('[net] för stort meddelande:', text.length);
    return null;
  }
  return text;
}

type Kind = 'onMessage' | 'onJoin' | 'onLeave' | 'onClosed' | 'onAway' | 'onLink';

/** Handlers may be assigned after the room opened: earlier events wait, in order, for theirs. */
export abstract class RoomBase implements NetRoom {
  abstract readonly isHost: boolean;
  code = ''; myId: NetId = ''; hostId: NetId = '';
  readonly resumed: { peers: NetId[]; away: NetId[] } | null = null;
  protected ended = false;
  private handlers: Partial<Record<Kind, (...a: any[]) => void>> = {};
  private waiting: [Kind, any[]][] = [];

  abstract send(msg: unknown, opts?: { to?: NetId; fast?: boolean }): void;
  abstract close(): void;

  get onMessage() { return this.handlers.onMessage ?? noop; }
  set onMessage(f: NetRoom['onMessage']) { this.assign('onMessage', f); }
  get onJoin() { return this.handlers.onJoin ?? noop; }
  set onJoin(f: NetRoom['onJoin']) { this.assign('onJoin', f); }
  get onLeave() { return this.handlers.onLeave ?? noop; }
  set onLeave(f: NetRoom['onLeave']) { this.assign('onLeave', f); }
  get onClosed() { return this.handlers.onClosed ?? noop; }
  set onClosed(f: NetRoom['onClosed']) { this.assign('onClosed', f); }

  get onAway() { return this.handlers.onAway ?? noop; }
  set onAway(f: NetRoom['onAway']) { this.assign('onAway', f); }
  get onLink() { return this.handlers.onLink ?? noop; }
  set onLink(f: NetRoom['onLink']) { this.assign('onLink', f); }

  private assign(kind: Kind, f: (...a: any[]) => void) {
    this.handlers[kind] = f;
    if (this.waiting.length) queueMicrotask(() => this.flush());
  }
  private flush() {
    const list = this.waiting;
    this.waiting = [];
    for (const [kind, args] of list) {
      if (this.handlers[kind]) this.call(kind, args); else this.waiting.push([kind, args]);
    }
  }
  private call(kind: Kind, args: any[]) {
    try { this.handlers[kind]!(...args); } catch (e) { console.error(e); }
  }
  protected emit(kind: Kind, ...args: any[]) {
    if (this.waiting.length) this.flush();
    if (this.handlers[kind]) this.call(kind, args);
    else if (this.waiting.length < 256) this.waiting.push([kind, args]);
  }
}
const noop = () => {};

/** What it takes to get back to the same seat. Kept in sessionStorage, so it also survives a reloaded page. */
export interface Seat { url: string; code: string; id: NetId; host: NetId; key: string; isHost: boolean }
const SEAT = 'sladdrea.seat';
export function savedSeat(code: string): Seat | null {
  try { const s = JSON.parse(sessionStorage.getItem(SEAT) ?? 'null'); return isObj(s) && s.code === code ? (s as Seat) : null; } catch { return null; }
}
function saveSeat(s: Seat | null) { try { if (s) sessionStorage.setItem(SEAT, JSON.stringify(s)); else sessionStorage.removeItem(SEAT); } catch { /* private mode */ } }

const PROBE_MS = 2500, TRY_MS = 6000, KEEP = 512, PAUSES = [0, 500, 1000, 2000, 3000, 5000];
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const page = typeof document === 'undefined' ? null : document, win = typeof window === 'undefined' ? null : window;

/**
 * Phones cut the connection when the browser is not in front. The server keeps the seat (server/relay.mjs), and this class
 * goes back to it: messages that matter are numbered and sent again, positions are not.
 */
class WsRoom extends RoomBase {
  private ws: WebSocket | null = null;
  private seen = Date.now(); private tick = Date.now(); private said = Date.now(); private hiddenAt = 0; private probe = 0;
  private timer: ReturnType<typeof setInterval>;
  private sent = 0; private out: { n: number; text: string }[] = [];   // ours, not yet confirmed
  private got = 0; private told = 0;                                    // the last number from the server, and the last one we confirmed
  private trying: WebSocket | null = null; private tries = 0; private again: ReturnType<typeof setTimeout> | undefined; private tryAt = 0;
  readonly isHost: boolean;

  constructor(ws: WebSocket, private seat: Seat, private epoch: string, readonly resumed: Resumed | null = null) {
    super();
    this.isHost = seat.isHost; this.code = seat.code; this.myId = seat.id; this.hostId = seat.host;
    saveSeat(seat);
    this.attach(ws);
    this.timer = setInterval(() => this.check(), 1000);
    page?.addEventListener('visibilitychange', this.look); win?.addEventListener('pageshow', this.look); win?.addEventListener('online', this.look);
  }

  private attach(ws: WebSocket) {
    this.ws = ws; this.seen = this.tick = this.said = Date.now(); this.probe = 0;
    ws.onmessage = (e) => { if (ws === this.ws) this.receive(e.data); };
    ws.onclose = (e) => { if (ws === this.ws) { if (e.code === 4001) this.end('moved'); else this.lost(); } };
    ws.onerror = null;
  }
  private check() {
    const now = Date.now(), slept = now - this.tick > 4000;
    this.tick = now;
    if (!this.ws) return;
    if (slept) { this.ask(); return; } // we were asleep, perhaps not the server
    if (this.probe && now - this.probe > PROBE_MS) return this.lost();
    if (now - this.seen > SILENT_MS) return this.lost();
    if (now - this.said > ALIVE_MS || this.got - this.told >= 32) this.beat(); // a quiet lobby is not a dead one
  }
  private beat(ask = false) {
    this.said = Date.now(); this.told = this.got;
    if (this.ws?.readyState === 1) this.ws.send(`{"t":"hb","a":${this.got}${ask ? ',"p":1' : ''}}`);
  }
  /** Is anybody there? A phone that wakes up often holds a connection that only looks open. */
  private ask() {
    if (!this.ws || this.probe) return;
    if (this.ws.readyState !== 1) return this.lost();
    this.seen = this.probe = Date.now(); this.beat(true);
  }
  private look = () => {
    if (this.ended) return;
    if (page?.hidden) { this.hiddenAt = Date.now(); return; }
    if (this.ws) { if (!this.hiddenAt || Date.now() - this.hiddenAt > 1500) this.ask(); }
    else if (!this.trying || Date.now() - this.tryAt > 1500) { this.tries = 0; this.retry(); }
    this.hiddenAt = 0;
  };

  private lost() {
    if (this.ended || !this.ws) return;
    const ws = this.ws; this.ws = null;
    ws.onmessage = ws.onclose = null; ws.close();
    this.tries = 0;
    this.emit('onLink', false);
    this.retry();
  }
  private retry() {
    clearTimeout(this.again);
    this.drop();
    this.again = setTimeout(() => {
      this.tryAt = Date.now();
      const a = back(this.seat, { a: this.got, e: this.epoch });
      this.trying = a.ws;
      a.done.then(({ ws, m }) => {
        if (this.ended || this.trying !== ws) return void ws.close();
        this.trying = null; this.tries = 0;
        if (m.e !== this.epoch) { this.epoch = m.e; this.got = 0; }  // the server started over, and so did its numbers
        this.told = this.got;
        this.confirmed(m.a);
        this.attach(ws);
        for (const o of this.out) ws.send(o.text);   // first: what onLink sends has higher numbers
        this.emit('onLink', true, m.peers, m.away);
      }, (e: Failed) => {
        if (this.ended || this.trying !== e.ws) return;
        this.trying = null;
        if (e.gone) this.end(this.isHost || e.gone === 'seat' ? 'network' : 'host-left'); else this.retry();
      });
    }, PAUSES[Math.min(this.tries++, PAUSES.length - 1)]);
  }
  private drop() { const t = this.trying; this.trying = null; if (t) { t.onopen = t.onmessage = t.onclose = t.onerror = null; t.close(); } }
  private confirmed(a: unknown) { if (typeof a === 'number') while (this.out.length && this.out[0].n <= a) this.out.shift(); }

  private receive(data: unknown) {
    this.seen = Date.now(); this.probe = 0;
    const m = parse(data);
    if (!m || this.ended) return;
    if (typeof m.n === 'number') { if (m.n <= this.got) return; this.got = m.n; }
    if (m.t === 'hb') this.confirmed(m.a);
    else if (m.t === 'msg') { if (typeof m.from === 'string' && isObj(m.d)) this.emit('onMessage', m.from, m.d); }
    else if (m.t === 'closed') this.end('host-left');
    else if (typeof m.id !== 'string') return;
    else if (m.t === 'away' || m.t === 'here') this.emit('onAway', m.id, m.t === 'away');
    else if (m.t === 'join') { if (this.isHost) this.emit('onJoin', m.id); }
    else if (m.t === 'leave') { if (this.isHost) this.emit('onLeave', m.id); }
  }

  send(msg: unknown, opts: { to?: NetId; fast?: boolean } = {}) {
    if (this.ended) return;
    const open = this.ws?.readyState === 1;
    if (opts.fast && (!open || this.ws!.bufferedAmount > FAST_BACKLOG)) return;
    const d = pack(msg);
    if (d === null) return;
    const to = opts.to === undefined ? '' : `"to":${JSON.stringify(opts.to)},`;
    if (opts.fast) { this.ws!.send(`{"t":"msg",${to}"f":1,"d":${d}}`); return; }
    const text = `{"t":"msg","n":${++this.sent},${to}"d":${d}}`;
    this.out.push({ n: this.sent, text }); if (this.out.length > KEEP) this.out.shift();
    if (open) this.ws!.send(text);
  }

  private stop() {
    this.ended = true;
    clearInterval(this.timer); clearTimeout(this.again); this.drop();
    page?.removeEventListener('visibilitychange', this.look); win?.removeEventListener('pageshow', this.look); win?.removeEventListener('online', this.look);
    if (this.ws) this.ws.onmessage = this.ws.onclose = null;
  }
  private end(reason: 'host-left' | 'network' | 'moved') {
    if (this.ended) return;
    this.stop();
    if (reason !== 'moved') saveSeat(null);
    this.ws?.close();
    this.emit('onClosed', reason);
  }
  close() {
    if (this.ended) return;
    this.stop(); saveSeat(null);
    if (this.ws?.readyState === 1) { this.ws.send('{"t":"leave"}'); this.ws.close(); }
    else back(this.seat, { a: this.got, e: this.epoch }).done.then(({ ws }) => { ws.send('{"t":"leave"}'); ws.close(); }, () => {}); // say goodbye if the network is there
  }
}

interface Failed { ws: WebSocket | null; gone: false | 'seat' | 'room' }
const PAGE = newKey(); let attempt = 0;   // lets the server see which of two attempts is the newer

/** One attempt to sit down again. */
function back(seat: Seat, more: object): { ws: WebSocket | null; done: Promise<{ ws: WebSocket; m: Record<string, any> }> } {
  let ws: WebSocket | null = null;
  const done = new Promise<{ ws: WebSocket; m: Record<string, any> }>((resolve, reject) => {
    const url = new URL(seat.url); url.search = ''; url.searchParams.set('rum', seat.code);
    try { ws = new WebSocket(url.href); } catch { setTimeout(() => reject({ ws, gone: false } satisfies Failed), 0); return; }
    const s = ws;
    const fail = (gone: Failed['gone']) => { clearTimeout(timer); s.onopen = s.onmessage = s.onerror = s.onclose = null; s.close(); reject({ ws: s, gone }); };
    const timer = setTimeout(() => fail(false), TRY_MS);
    s.onopen = () => s.send(JSON.stringify({ t: 'back', code: seat.code, id: seat.id, key: seat.key, i: PAGE, s: ++attempt, ...more }));
    s.onerror = s.onclose = () => fail(false);
    s.onmessage = (e) => {
      const m = parse(e.data);
      if (m?.t === 'error') fail(m.code === 'not-found' ? 'room' : m.code === 'no-seat' ? 'seat' : false);
      else if (m?.t === 'back') { clearTimeout(timer); s.onerror = s.onclose = null; resolve({ ws: s, m }); }
    };
  });
  return { ws, done };
}
export interface Resumed { peers: NetId[]; away: NetId[] }
/** The page was loaded again: take the same seat. Null if the room is gone. */
export async function resumeWs(seat: Seat): Promise<NetRoom | null> {
  for (let i = 0; i < 4; i++) {
    try {
      const { ws, m } = await back(seat, { a: 0, fresh: 1 }).done;
      return new WsRoom(ws, seat, m.e, { peers: m.peers, away: m.away });
    } catch (e) { if ((e as Failed).gone) { saveSeat(null); return null; } await new Promise((r) => setTimeout(r, 1000)); }
  }
  throw new NetError('network');
}

function parse(data: unknown): Record<string, any> | null {
  if (typeof data !== 'string' || data.length > 32 * 1024) return null;
  try { const m = JSON.parse(data); return isObj(m) ? m : null; } catch { return null; }
}

/** Opens a room (no code) or joins one. */
export function openWs(url: string, code?: string): Promise<NetRoom> {
  return new Promise((resolve, reject) => {
    const key = newKey(); let ws: WebSocket;
    try { ws = new WebSocket(url); } catch { reject(new NetError('network')); return; }
    const fail = (c: NetError['code']) => {
      clearTimeout(timer);
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      ws.close();
      reject(new NetError(c));
    };
    const timer = setTimeout(() => fail('timeout'), JOIN_TIMEOUT);
    ws.onopen = () => ws.send(JSON.stringify(code === undefined ? { t: 'create', key } : { t: 'join', code, key }));
    ws.onerror = ws.onclose = () => fail('network');
    ws.onmessage = (e) => {
      const m = parse(e.data);
      if (m?.t === 'error') fail(m.code === 'not-found' || m.code === 'full' ? m.code : 'network');
      else if (m?.t === 'joined' && [m.code, m.id, m.host].every((v) => typeof v === 'string')) {
        clearTimeout(timer);
        resolve(new WsRoom(ws, { url, code: m.code, id: m.id, host: m.host, key, isHost: code === undefined }, String(m.e)));
      }
    };
  });
}
