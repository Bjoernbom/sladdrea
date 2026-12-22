// SLADDREA: static file server + room relay in one small process.
//   node server/index.mjs          serves dist/
//   node server/index.mjs --dev    runs Vite in middleware mode on the same port
// Nothing about players or their messages is ever logged or stored.
import http from 'node:http';
import { randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip as gzipCb } from 'node:zlib';
import { WebSocketServer } from 'ws';

const gzip = promisify(gzipCb);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(process.env.DIST_DIR || path.join(ROOT, 'dist'));
const PORT = Number(process.env.PORT || 5173);
const DEV = process.argv.includes('--dev');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_PEERS = 8;
const MAX_ROOMS = Number(process.env.MAX_ROOMS || 500);
const MAX_CONNECTIONS = MAX_ROOMS * MAX_PEERS + 100;
const MAX_MESSAGE = 16 * 1024;     // larger messages are dropped
const MAX_FRAME = 64 * 1024;       // larger frames close the connection
const RATE = 300, BURST = 600;     // messages per second and connection (a host may address 7 guests at 30 Hz)
const MAX_STRIKES = 2000;          // dropped messages before a flooding connection is closed
const FAST_BACKLOG = 64 * 1024;    // skip droppable messages to a receiver this far behind
const MAX_BACKLOG = 2 * 1024 * 1024;
const BEAT_MS = 3000, DEAD_MS = 25000, IDLE_MS = 10000;

// ---------------------------------------------------------------- relay

/** @type {Map<string, { code: string, host: any, peers: Map<string, any>, next: number }>} */
const rooms = new Map();
const connections = new Set();

function put(c, text, fast) {
  if (c.ws.readyState !== 1) return;
  if (fast && c.ws.bufferedAmount > FAST_BACKLOG) return;
  if (c.ws.bufferedAmount > MAX_BACKLOG) return c.ws.terminate();
  c.ws.send(text);
}
const tell = (c, msg) => put(c, JSON.stringify(msg), false);

function newCode() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 4; i++) code += ALPHABET[randomInt(ALPHABET.length)];
    if (!rooms.has(code)) return code;
  }
}

function refuse(c, code) {
  tell(c, { t: 'error', code });
  c.ws.close(1000);
}

function enter(c, room) {
  c.room = room;
  c.id = 'p' + room.next++;
  room.peers.set(c.id, c);
  tell(c, { t: 'joined', code: room.code, id: c.id, host: room.host.id });
}

function leave(c) {
  const room = c.room;
  if (!room) return;
  c.room = null;
  room.peers.delete(c.id);
  if (room.host !== c) return tell(room.host, { t: 'leave', id: c.id });
  rooms.delete(room.code);
  for (const p of room.peers.values()) {
    p.room = null;
    tell(p, { t: 'closed' });
    p.ws.close(1000);
  }
}

function receive(c, data, binary) {
  const now = Date.now();
  c.seen = now;
  c.tokens = Math.min(BURST, c.tokens + ((now - c.filled) / 1000) * RATE);
  c.filled = now;
  if (c.tokens < 1) {
    if (++c.strikes > MAX_STRIKES) c.ws.close(1008);
    return;
  }
  c.tokens--;
  if (binary || data.length > MAX_MESSAGE) return;
  let m;
  try { m = JSON.parse(data.toString()); } catch { return; }
  if (!m || typeof m !== 'object') return;

  const room = c.room;
  if (!room) {
    if (m.t === 'create') {
      if (rooms.size >= MAX_ROOMS) return refuse(c, 'busy');
      const made = { code: newCode(), host: c, peers: new Map(), next: 0 };
      rooms.set(made.code, made);
      c.id = 'p0'; // set first, enter() announces the host id
      enter(c, made);
    } else if (m.t === 'join') {
      const found = typeof m.code === 'string' ? rooms.get(m.code) : undefined;
      if (!found) return refuse(c, 'not-found');
      if (found.peers.size >= MAX_PEERS) return refuse(c, 'full');
      enter(c, found);
      tell(found.host, { t: 'join', id: c.id });
    }
    return;
  }
  if (m.t === 'leave') {
    leave(c);
    c.ws.close(1000);
  } else if (m.t === 'msg') {
    if (!m.d || typeof m.d !== 'object') return;
    // The sender id is always ours, whatever the client claims.
    const text = JSON.stringify({ t: 'msg', from: c.id, d: m.d });
    const fast = m.f === 1;
    if (m.to === undefined) {
      for (const p of room.peers.values()) if (p !== c) put(p, text, fast);
    } else if (typeof m.to === 'string' && m.to !== c.id) {
      const p = room.peers.get(m.to);
      if (p) put(p, text, fast);
    }
  }
}

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME, perMessageDeflate: false, clientTracking: false });

wss.on('connection', (ws) => {
  const now = Date.now();
  const c = { ws, id: '', room: null, seen: now, born: now, tokens: BURST, filled: now, strikes: 0 };
  connections.add(c);
  ws.on('message', (data, binary) => receive(c, data, binary));
  ws.on('pong', () => { c.seen = Date.now(); });
  ws.on('error', () => {});
  ws.on('close', () => { connections.delete(c); leave(c); });
});

const beat = setInterval(() => {
  const now = Date.now();
  for (const c of connections) {
    if (now - c.seen > DEAD_MS || (!c.room && now - c.born > IDLE_MS)) { c.ws.terminate(); continue; }
    if (c.ws.readyState !== 1) continue;
    c.ws.ping();                 // tells us the client is alive
    put(c, '{"t":"hb"}', true);  // tells the client we are alive
  }
}, BEAT_MS);

// ---------------------------------------------------------------- static files

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};
const PACKABLE = /^(text\/|application\/(json|manifest|wasm)|image\/svg)/;
const cache = new Map(); // file -> { tag, body, gz, type }

async function load(file) {
  const s = await stat(file).catch(() => null);
  if (!s?.isFile()) return null;
  const tag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`;
  const hit = cache.get(file);
  if (hit?.tag === tag) return hit;
  const body = await readFile(file);
  const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const gz = PACKABLE.test(type) && body.length > 1024 ? await gzip(body) : null;
  const entry = { tag, body, gz, type };
  cache.set(file, entry);
  return entry;
}

function plain(res, status, text) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(text);
}

async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return plain(res, 405, 'Så gör vi inte här.');
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return plain(res, 400, 'Trasig adress.'); }
  const parts = rel.split(/[\\/]/).filter(Boolean);
  const file = path.resolve(DIST, ...parts);
  if (rel.includes('\0') || parts.some((p) => p.startsWith('.')) || (file !== DIST && !file.startsWith(DIST + path.sep))) {
    return plain(res, 404, 'Hyllan är tom.');
  }
  let entry = parts.length ? await load(file) : null;
  let hashed = entry && parts[0] === 'assets';
  if (!entry) {
    if (path.extname(rel)) return plain(res, 404, 'Hyllan är tom.');
    entry = await load(path.join(DIST, 'index.html'));
    hashed = false;
    if (!entry) return plain(res, 503, 'Spelet är inte byggt än. Kör: npm run build');
  }
  const head = {
    'content-type': entry.type, etag: entry.tag, vary: 'accept-encoding',
    'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
  };
  if (req.headers['if-none-match'] === entry.tag) { res.writeHead(304, head); return res.end(); }
  let body = entry.body;
  if (entry.gz && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) { body = entry.gz; head['content-encoding'] = 'gzip'; }
  head['content-length'] = body.length;
  res.writeHead(200, head);
  res.end(req.method === 'HEAD' ? undefined : body);
}

// ---------------------------------------------------------------- http

const pathOf = (req) => (req.url ?? '/').split(/[?#]/, 1)[0];
let vite = null;

const server = http.createServer((req, res) => {
  const pathname = pathOf(req);
  if (pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    return res.end('{"ok":true,"app":"sladdrea"}');
  }
  if (vite) return vite.middlewares(req, res, () => plain(res, 404, 'Hyllan är tom.'));
  serveStatic(req, res, pathname).catch(() => (res.headersSent ? res.destroy() : plain(res, 500, 'Något gick sönder.')));
});

server.on('upgrade', (req, socket, head) => {
  const isVite = /\bvite-(hmr|ping)\b/.test(req.headers['sec-websocket-protocol'] ?? '');
  if (pathOf(req) === '/ws' && !isVite) {
    if (connections.size >= MAX_CONNECTIONS) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  } else if (!vite) socket.destroy();
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} är upptagen. Prova: PORT=${PORT + 1}` : e.message);
  process.exit(1);
});

if (DEV) {
  const { createServer } = await import('vite');
  vite = await createServer({ root: ROOT, appType: 'spa', server: { middlewareMode: true, ws: { server } } });
}

server.listen(PORT, '0.0.0.0', () => {
  const { port } = server.address();
  console.log(`STORA LAGOM har öppet${DEV ? ' (dev)' : ''}`);
  console.log(`  Här:      http://localhost:${port}/`);
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) console.log(`  Nätverk:  http://${a.address}:${port}/`);
  }
});

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  clearInterval(beat);
  for (const c of connections) c.ws.close(1001);
  server.close();
  setTimeout(() => process.exit(0), 300);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
