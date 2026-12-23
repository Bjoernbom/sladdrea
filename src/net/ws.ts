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

type Kind = 'onMessage' | 'onJoin' | 'onLeave' | 'onClosed';

/** Handlers may be assigned after the room opened: earlier events wait, in order, for theirs. */
export abstract class RoomBase implements NetRoom {
  abstract readonly isHost: boolean;
  code = ''; myId: NetId = ''; hostId: NetId = '';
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

class WsRoom extends RoomBase {
  private seen = Date.now();
  private tick = Date.now();
  private said = Date.now();
  private timer: ReturnType<typeof setInterval>;

  constructor(private ws: WebSocket, readonly isHost: boolean, code: string, id: NetId, host: NetId) {
    super();
    this.code = code; this.myId = id; this.hostId = host;
    ws.onmessage = (e) => this.receive(e.data);
    ws.onclose = () => this.end('network');
    ws.onerror = null;
    this.timer = setInterval(() => {
      const now = Date.now();
      if (now - this.tick > 4000) this.seen = now; // we were asleep, not the server
      this.tick = now;
      if (now - this.seen > SILENT_MS) this.end('network');
      else if (now - this.said > ALIVE_MS && ws.readyState === 1) { this.said = now; ws.send('{"t":"hb"}'); } // a quiet lobby is not a dead one
    }, 1000);
  }

  private receive(data: unknown) {
    this.seen = Date.now();
    const m = parse(data);
    if (!m || this.ended) return;
    if (m.t === 'msg') { if (typeof m.from === 'string' && isObj(m.d)) this.emit('onMessage', m.from, m.d); }
    else if (m.t === 'join') { if (this.isHost && typeof m.id === 'string') this.emit('onJoin', m.id); }
    else if (m.t === 'leave') { if (this.isHost && typeof m.id === 'string') this.emit('onLeave', m.id); }
    else if (m.t === 'closed') this.end('host-left');
  }

  send(msg: unknown, opts: { to?: NetId; fast?: boolean } = {}) {
    if (this.ended || this.ws.readyState !== 1) return;
    if (opts.fast && this.ws.bufferedAmount > FAST_BACKLOG) return;
    const d = pack(msg);
    if (d === null) return;
    const to = opts.to === undefined ? '' : `"to":${JSON.stringify(opts.to)},`;
    this.ws.send(`{"t":"msg",${to}${opts.fast ? '"f":1,' : ''}"d":${d}}`);
  }

  private stop() {
    this.ended = true;
    clearInterval(this.timer);
    this.ws.onmessage = this.ws.onclose = null;
  }
  private end(reason: 'host-left' | 'network') {
    if (this.ended) return;
    this.stop();
    this.ws.close();
    this.emit('onClosed', reason);
  }
  close() {
    if (this.ended) return;
    this.stop();
    if (this.ws.readyState === 1) this.ws.send('{"t":"leave"}');
    this.ws.close();
  }
}

function parse(data: unknown): Record<string, any> | null {
  if (typeof data !== 'string' || data.length > 32 * 1024) return null;
  try { const m = JSON.parse(data); return isObj(m) ? m : null; } catch { return null; }
}

/** Opens a room (no code) or joins one. */
export function openWs(url: string, code?: string): Promise<NetRoom> {
  return new Promise((resolve, reject) => {
    let ws: WebSocket;
    try { ws = new WebSocket(url); } catch { reject(new NetError('network')); return; }
    const fail = (c: NetError['code']) => {
      clearTimeout(timer);
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      ws.close();
      reject(new NetError(c));
    };
    const timer = setTimeout(() => fail('timeout'), JOIN_TIMEOUT);
    ws.onopen = () => ws.send(JSON.stringify(code === undefined ? { t: 'create' } : { t: 'join', code }));
    ws.onerror = ws.onclose = () => fail('network');
    ws.onmessage = (e) => {
      const m = parse(e.data);
      if (m?.t === 'error') fail(m.code === 'not-found' || m.code === 'full' ? m.code : 'network');
      else if (m?.t === 'joined' && [m.code, m.id, m.host].every((v) => typeof v === 'string')) {
        clearTimeout(timer);
        resolve(new WsRoom(ws, code === undefined, m.code, m.id, m.host));
      }
    };
  });
}
