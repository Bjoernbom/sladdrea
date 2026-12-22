import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// The project has no @types/node, so the Node side of this test is untyped.
// @ts-ignore
import { spawn } from 'node:child_process';
// @ts-ignore
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
// @ts-ignore
import http from 'node:http';
// @ts-ignore
import { tmpdir } from 'node:os';
// @ts-ignore
import { join } from 'node:path';
// @ts-ignore
import { WebSocket as Client } from 'ws';
import type { NetRoom } from '../src/shared/types';
import { normalizeCode } from '../src/net/room';
import { openWs } from '../src/net/ws';

declare const process: any;

let server: any, port = 0, dir = '';
const open: any[] = [];

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'sladdrea-'));
  mkdirSync(join(dir, 'dist/assets'), { recursive: true });
  writeFileSync(join(dir, 'secret.txt'), 'hemligt');
  mkdirSync(join(dir, 'dist-other'));
  writeFileSync(join(dir, 'dist-other/secret.txt'), 'hemligt');
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html><title>test</title>');
  writeFileSync(join(dir, 'dist/assets/app-abc.js'), `//${'x'.repeat(4000)}`);
  const free = http.createServer();
  port = await new Promise((r) => free.listen(0, () => { const p = (free.address() as { port: number }).port; free.close(() => r(p)); }));
  server = spawn(process.execPath, ['server/index.mjs'], {
    env: { ...process.env, PORT: String(port), DIST_DIR: join(dir, 'dist') }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise<void>((r) => server.stdout.on('data', (d: any) => { if (String(d).includes('http://')) r(); }));
});
afterAll(() => {
  for (const c of open) c.terminate();
  server?.kill();
  rmSync(dir, { recursive: true, force: true });
});

/** Raw protocol client with an inbox. Heartbeats are left out. */
async function raw() {
  const ws = new Client(`ws://127.0.0.1:${port}/ws`);
  open.push(ws);
  const inbox: any[] = [];
  const wake: (() => void)[] = [];
  ws.on('message', (d: any) => { const m = JSON.parse(String(d)); if (m.t !== 'hb') { inbox.push(m); wake.splice(0).forEach((f) => f()); } });
  const closed = new Promise<number>((r) => ws.on('close', (c: number) => r(c)));
  await new Promise((r) => ws.on('open', r));
  const next = async () => { while (!inbox.length) await new Promise<void>((r) => wake.push(r)); return inbox.shift(); };
  const send = (m: unknown) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  return { ws, inbox, next, send, closed };
}
async function party(guests: number) {
  const host = await raw();
  host.send({ t: 'create' });
  const { code, id } = await host.next();
  const list: (Awaited<ReturnType<typeof raw>> & { id: string })[] = [];
  for (let i = 0; i < guests; i++) {
    const g = await raw();
    g.send({ t: 'join', code });
    const j = await g.next();
    expect(j).toMatchObject({ t: 'joined', code, host: id });
    expect(await host.next()).toEqual({ t: 'join', id: j.id });
    list.push(Object.assign(g, { id: j.id }));
  }
  return { host, hostId: id as string, code: code as string, guests: list };
}

describe('relay', () => {
  it('creates, joins, broadcasts, targets and stamps the real sender', async () => {
    const { host, hostId, code, guests: [a, b] } = await party(2);
    expect(code).toMatch(/^[A-HJ-NP-Z]{4}$/);
    expect(new Set([hostId, a.id, b.id]).size).toBe(3);
    a.send({ t: 'msg', from: hostId, d: { n: 1 } });
    expect(await host.next()).toEqual({ t: 'msg', from: a.id, d: { n: 1 } });
    expect(await b.next()).toEqual({ t: 'msg', from: a.id, d: { n: 1 } });
    host.send({ t: 'msg', to: b.id, d: { n: 2 } });
    host.send({ t: 'msg', f: 1, d: { n: 3 } });
    expect(await b.next()).toEqual({ t: 'msg', from: hostId, d: { n: 2 } });
    expect(await b.next()).toEqual({ t: 'msg', from: hostId, d: { n: 3 } });
    expect(await a.next()).toEqual({ t: 'msg', from: hostId, d: { n: 3 } }); // never saw n: 2
  });

  it('keeps rooms apart', async () => {
    const one = await party(1), two = await party(1);
    one.host.send({ t: 'msg', d: { room: 1 } });
    two.host.send({ t: 'msg', d: { room: 2 } });
    expect((await one.guests[0].next()).d).toEqual({ room: 1 });
    expect((await two.guests[0].next()).d).toEqual({ room: 2 });
  });

  it('reports leaving guests, and closes the room with the host', async () => {
    const { host, code, guests: [a, b, c] } = await party(3);
    a.send({ t: 'leave' });
    expect(await host.next()).toEqual({ t: 'leave', id: a.id });
    b.ws.terminate();
    expect(await host.next()).toEqual({ t: 'leave', id: b.id });
    host.ws.terminate();
    expect(await c.next()).toEqual({ t: 'closed' });
    await c.closed;
    const late = await raw();
    late.send({ t: 'join', code });
    expect(await late.next()).toEqual({ t: 'error', code: 'not-found' });
  });

  it('refuses a ninth player and unknown codes', async () => {
    const { code } = await party(7);
    const ninth = await raw();
    ninth.send({ t: 'join', code });
    expect(await ninth.next()).toEqual({ t: 'error', code: 'full' });
    for (const bad of ['IIII', 7, null, '__proto__']) {
      const x = await raw();
      x.send({ t: 'join', code: bad });
      expect(await x.next()).toEqual({ t: 'error', code: 'not-found' });
    }
  });

  it('drops oversized and malformed messages, and closes on huge frames', async () => {
    const { host, guests: [a] } = await party(1);
    a.send({ t: 'msg', d: { s: 'x'.repeat(17000) } });
    for (const junk of ['{', 'null', '[]', '7', '{"t":"msg"}', '{"t":"msg","d":"text"}', '{"t":"nope"}']) a.send(junk);
    a.ws.send(new Uint8Array([1, 2, 3]));
    a.send({ t: 'msg', d: { ok: true } });
    expect(await host.next()).toEqual({ t: 'msg', from: a.id, d: { ok: true } });
    a.send('x'.repeat(100000));
    expect(await a.closed).toBe(1009);
    expect(await host.next()).toEqual({ t: 'leave', id: a.id });
  });

  it('lets 30 Hz to seven guests through but not a flood', async () => {
    const { host, guests: [a] } = await party(1);
    for (let i = 0; i < 1500; i++) a.send({ t: 'msg', d: { i } });
    a.send({ t: 'leave' }); // dropped too
    await new Promise((r) => setTimeout(r, 400));
    expect(host.inbox.length).toBeGreaterThanOrEqual(500);
    expect(host.inbox.length).toBeLessThan(1000);
  });
});

describe('ws client', () => {
  const url = () => `ws://127.0.0.1:${port}/ws`;
  const got = (r: NetRoom) => new Promise<[string, any]>((done) => { r.onMessage = (from, m) => done([from, m]); });

  it('behaves as a NetRoom and keeps early events until handlers are set', async () => {
    const host = await openWs(url());
    const guest = await openWs(url(), host.code);
    expect([host.isHost, guest.isHost, guest.hostId, guest.code]).toEqual([true, false, host.myId, host.code]);
    guest.send({ hej: 1 });
    await new Promise((r) => setTimeout(r, 100));
    const order: string[] = [];
    host.onJoin = (id) => order.push('join ' + id);
    host.onMessage = (id, m) => order.push(`msg ${id} ${m.hej}`);
    await new Promise((r) => setTimeout(r, 0));
    expect(order).toEqual([`join ${guest.myId}`, `msg ${guest.myId} 1`]);
    const reply = got(guest);
    host.send({ svar: 'åäö' }, { to: guest.myId, fast: true });
    expect(await reply).toEqual([host.myId, { svar: 'åäö' }]);
    const over = new Promise((r) => { guest.onClosed = r; });
    host.close();
    expect(await over).toBe('host-left');
  });

  it('gives NetError codes', async () => {
    await expect(openWs(url(), 'QQQQ')).rejects.toMatchObject({ code: 'not-found' });
    await expect(openWs('ws://127.0.0.1:1/ws')).rejects.toMatchObject({ code: 'network' });
  });

  it('normalizes codes', () => {
    expect(normalizeCode(' ab-cd ')).toBe('ABCD');
    expect(normalizeCode('i1o0xyzåwq')).toBe('XYZW');
  });
});

describe('http', () => {
  // http.request sends the path as is, fetch would tidy up the dots
  const get = (path: string, headers = {}, method = 'GET') => new Promise<{ status: number; headers: any; body: string }>((done, fail) => {
    http.request({ port, path, headers, method }, (res: any) => {
      let body = '';
      res.on('data', (d: any) => { body += d; });
      res.on('end', () => done({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', fail).end();
  });

  it('answers health', async () => {
    expect(JSON.parse((await get('/health')).body)).toEqual({ ok: true, app: 'sladdrea' });
  });

  it('serves files with type, caching and SPA fallback', async () => {
    const js = await get('/assets/app-abc.js');
    expect(js.headers['content-type']).toContain('text/javascript');
    expect(js.headers['cache-control']).toContain('immutable');
    expect((await get('/assets/app-abc.js', { 'accept-encoding': 'gzip' })).headers['content-encoding']).toBe('gzip');
    const page = await get('/?rum=ABCD');
    expect(page.headers['cache-control']).toBe('no-cache');
    expect((await get('/', { 'if-none-match': page.headers.etag })).status).toBe(304);
    expect((await get('/nagonstans')).body).toBe(page.body);
    expect((await get('/saknas.js')).status).toBe(404);
    expect((await get('/', {}, 'POST')).status).toBe(405);
  });

  it('never leaves the dist folder', async () => {
    for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/..%5csecret.txt',
      '/../dist-other/secret.txt', '//etc/passwd', '/%00', '/%', '/.env']) {
      const r = await get(path);
      expect(r.body, path).not.toContain('hemligt');
      expect(r.body, path).not.toContain('root:');
    }
  });
});
