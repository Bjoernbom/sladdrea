import * as THREE from 'three';
import './ui/style.css';
import type { CharId, Controls, LobbyState, NetRoom, PlayerInfo, ResultRow } from './shared/types';
import { NetError } from './shared/types';
import { TRACKS, trackById } from './tracks';
import { Track } from './sim/track';
import { Race, type GridEntry } from './race';
import { charPortrait } from './render/karts';
import { CHAR_NAME, CHAR_SHORT } from './render/icons';
import { audio } from './audio/audio';
import { createRoom, joinRoom, normalizeCode } from './net/room';
import { Ui } from './ui/ui';
import { ControlsInput } from './ui/controls';

const CHARS = Object.keys(CHAR_NAME) as CharId[], MAX = 8, POINTS = [12, 9, 7, 5, 4, 3, 2, 1];
const canvas = document.getElementById('game') as HTMLCanvasElement, root = document.getElementById('ui')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance' });
let quality = Math.min(devicePixelRatio, 2);

let room: NetRoom | null = null, solo: { track: string; bots: boolean } | null = null, me = 'me';
let lobby: LobbyState | null = null, race: Race | null = null, input: ControlsInput;
let hostGoAt: number | null = null, owesReady = false;
let goAt = Infinity, offset = 0, bestRtt = 1e9, paused = false, pausedAt = 0, waiting = new Set<string>(), readyTimer = 0, pingTimer = 0, showing = false, session = 0;

const ui = new Ui(root, {
  create: () => enter(() => createRoom()), join: c => enter(() => joinRoom(normalizeCode(c)), normalizeCode(c)),
  solo(track, bots) { audio.unlock(); solo = { track, bots }; me = 'me'; startSolo(); },
  profile(name, char) { if (room && lobby) room.isHost ? setPlayer(me, { name, char }) : hello(); },
  vote(id) { if (!room) return; room.isHost ? setPlayer(me, { vote: id }) : room.send({ t: 'vote', id }); },
  fillBots(on) { if (room?.isHost && lobby) { lobby.fillBots = on; pushLobby(); } },
  start() { if (room?.isHost && lobby && !lobby.racing) hostStart(); },
  leave: () => goMenu(),
  backToLobby() { if (solo) return startSolo(); if (room?.isHost && lobby) { lobby.racing = false; lobby.players.forEach(p => (p.vote = null)); room.send({ t: 'tolobby' }); pushLobby(); toLobby(); } },
  mute: on => audio.setMuted(on),
  pause(on) { if (!solo || !race || on === paused) return; paused = on; if (on) { pausedAt = performance.now(); audio.suspend(); } else { goAt += performance.now() - pausedAt; audio.resume(); } },
});
input = new ControlsInput(root);
const clean = (s: unknown) => ((typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 12) || 'Kund');
const cleanChar = (c: unknown): CharId => (CHARS.includes(c as CharId) ? (c as CharId) : 'ella');

// -------------------------------------------------------------------- rooms
async function enter(open: () => Promise<NetRoom>, code?: string) {
  audio.unlock(); solo = null; const my = ++session; ui.busy('Hämtar kundvagn …');
  try {
    const r = await open(); if (my !== session) return r.close();
    room = r; me = r.myId; offset = 0; bestRtt = 1e9; hostGoAt = null; owesReady = false; retries = 0;
    r.onMessage = (from, m) => { if (m && typeof m === 'object') onMessage(from, m); };
    r.onLeave = id => { if (!lobby) return; const gone = lobby.players.find(p => p.id === id), k = keys.get(id); if (gone && k) saved.set(k, gone.points); keys.delete(id); lobby.players = lobby.players.filter(p => p.id !== id); waiting.delete(id); race?.drop(id); r.send({ t: 'left', id }); pushLobby(); checkReady(); };
    r.onClosed = why => { if (room !== r) return;
      if (!r.isHost && why === 'network') return void rejoin(r.code);
      goMenu(r.isHost ? 'Tappade nätet. Skapa ett nytt rum.' : why === 'host-left' ? 'Värden lämnade varuhuset.' : 'Tappade kontakten med rummet.'); };
    if (r.isHost) { lobby = { code: r.code, players: [player(me, ui.profile.name, ui.profile.char, true)], fillBots: true, racing: false, raceNo: 0 }; toLobby(); }
    else { hello(); clearInterval(pingTimer); for (let i = 0; i < 4; i++) setTimeout(ping, i * 160); pingTimer = window.setInterval(ping, 2500); }
    history.replaceState(null, '', `?rum=${r.code}${keep()}`); wake();
  } catch (e) {
    if (my !== session) return;
    if (retries > 0 && code && !(e instanceof NetError && e.code === 'full')) return void rejoin(code);
    const c = e instanceof NetError ? e.code : 'network';
    ui.menu({ code: code && new URLSearchParams(location.search).get('rum') ? code : undefined, error: { 'not-found': 'Hittar inget rum med den koden.', full: 'Rummet är fullt (8 vagnar).', network: 'Ingen kontakt. Kolla nätet och försök igen.', timeout: 'Det tog för lång tid. Försök igen.' }[c] });
  }
}
/** Lost the network (locked phone, lift, other wifi): try to get back into the same room. */
let retries = 0;
function rejoin(code: string) {
  if (++retries > 5) { retries = 0; goMenu('Tappade kontakten med rummet.', code); return; }
  const n = retries; if (room || race) goMenu(undefined, code); retries = n; const my = session;
  ui.busy('Tappade nätet. Letar efter kön …');
  setTimeout(() => { if (my === session) { void enter(() => joinRoom(code), code); retries = n; } }, n === 1 ? 300 : 2500);
}
/** Random and only ever sent to the host, so that points survive a reconnect. */
const key = (() => { const make = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); try { let k = sessionStorage.getItem('sladdrea.key'); if (!k) sessionStorage.setItem('sladdrea.key', (k = make())); return k; } catch { return make(); } })();
const keys = new Map<string, string>(), saved = new Map<string, number>();
function hello() { room?.send({ t: 'hello', name: ui.profile.name, char: ui.profile.char, key }, { to: room.hostId }); }
const keep = () => { const n = new URLSearchParams(location.search).get('net'); return n ? `&net=${n}` : ''; };
const player = (id: string, name: unknown, char: unknown, host = false): PlayerInfo => ({ id, name: clean(name), char: cleanChar(char), bot: false, host, points: 0, vote: null });
function setPlayer(id: string, p: Partial<PlayerInfo>) { const q = lobby?.players.find(x => x.id === id); if (q) { if ('name' in p) q.name = clean(p.name); if ('char' in p) q.char = cleanChar(p.char); if ('vote' in p) q.vote = p.vote ?? null; pushLobby(); } }
function pushLobby() { if (!lobby || !room?.isHost) return; room.send({ t: 'lobby', s: lobby }); if (!race && !showing) ui.lobby(lobby, me); }
function ping() { room?.send({ t: 'ping', c: performance.now() }, { to: room.hostId }); }

function onMessage(from: string, m: any) {
  if (!room) return;
  const host = room.isHost, fromHost = from === room.hostId;
  if (host) {
    if (m.t === 'ping' && typeof m.c === 'number') return room.send({ t: 'pong', c: m.c, h: performance.now() }, { to: from });
    if (m.t === 'hello' && lobby) {
      if (lobby.players.some(p => p.id === from)) return setPlayer(from, { name: m.name, char: m.char });
      if (lobby.players.length < MAX) {
        const p = player(from, m.name, m.char);
        if (typeof m.key === 'string' && m.key.length === 24) { keys.set(from, m.key); p.points = saved.get(m.key) ?? 0; }
        lobby.players.push(p); audio.sfx('good'); pushLobby(); } return;
    }
    if (m.t === 'vote') return setPlayer(from, { vote: TRACKS.some(t => t.id === m.id) ? m.id : null });
    if (m.t === 'ready') { waiting.delete(from); return checkReady(); }
  } else if (fromHost) {
    if (m.t === 'pong') { const now = performance.now(), rtt = now - m.c; if (rtt < bestRtt + 5) { bestRtt = Math.min(bestRtt, rtt); offset = m.h + rtt / 2 - now; if (hostGoAt !== null) goAt = hostGoAt - offset; } if (owesReady) { owesReady = false; room.send({ t: 'ready' }, { to: from }); } return; }
    if (m.t === 'lobby' && Array.isArray(m.s?.players)) { lobby = m.s; if (!race && !showing) toLobby(); return; }
    if (m.t === 'race' && Array.isArray(m.grid) && m.grid.some((g: any) => g.id === me)) { load(m.track, m.seed, m.grid, m.laps); if (bestRtt < 1e9) room.send({ t: 'ready' }, { to: from }); else { owesReady = true; ping(); } return; }
    if (m.t === 'go' && typeof m.at === 'number') { hostGoAt = m.at; goAt = m.at - offset; return; }
    if (m.t === 'left') return race?.drop(m.id);
    if (m.t === 'results' && Array.isArray(m.rows)) return showResults(m.rows);
    if (m.t === 'tolobby') return toLobby();
  }
  race?.receive(from, m, fromHost);
}

// -------------------------------------------------------------------- flow
function fill(grid: GridEntry[], n: number) {
  const same = (c: CharId) => grid.some(g => g.name.trim().toLowerCase() === CHAR_SHORT[c].toLowerCase());   // a namesake drives only if nobody else is left
  const free = CHARS.filter(c => !grid.some(g => g.char === c)).sort(() => Math.random() - 0.5).sort((a, b) => Number(same(a)) - Number(same(b)));
  for (let i = 0; grid.length < n; i++) { const char = free[i % free.length]; grid.push({ id: `bot${i}`, name: CHAR_SHORT[char], char, bot: true }); }
  return grid;
}
function hostStart() {
  const l = lobby!, votes = l.players.map(p => p.vote).filter((v): v is string => !!v);   // every vote is a lottery ticket
  const track = votes.length ? votes[Math.floor(Math.random() * votes.length)] : TRACKS[Math.floor(Math.random() * TRACKS.length)].id;
  const people = [...l.players].sort((a, b) => a.points - b.points).map(p => ({ id: p.id, name: p.name, char: p.char, bot: false }));
  const grid = l.fillBots ? [...fill([...people], MAX).filter(g => g.bot), ...people] : people, seed = (Math.random() * 1e9) | 0;
  try { l.racing = true; l.raceNo++; waiting = new Set(l.players.filter(p => p.id !== me).map(p => p.id));
  room!.send({ t: 'race', track, seed, grid, laps: testLaps }); pushLobby(); load(track, seed, grid, testLaps); }
  catch (e) { console.error(e); l.racing = false; room!.send({ t: 'tolobby' }); pushLobby(); toLobby(); return; }
  clearTimeout(readyTimer); readyTimer = window.setTimeout(() => { waiting.clear(); checkReady(); }, 9000); checkReady();
}
function checkReady() {
  if (!room?.isHost || !race || waiting.size || goAt !== Infinity) return;
  clearTimeout(readyTimer); goAt = performance.now() + 5600; room.send({ t: 'go', at: goAt });
}
function startSolo() {
  const s = solo!, grid = s.bots ? fill([{ id: me, name: clean(ui.profile.name), char: ui.profile.char, bot: false }], MAX).reverse() : [{ id: me, name: clean(ui.profile.name), char: ui.profile.char, bot: false }];
  load(s.track, (Math.random() * 1e9) | 0, grid, testLaps); goAt = performance.now() + 5600; wake();
}
let testLaps: number | undefined;   // shorter races for the end-to-end test
function load(trackId: string, seed: number, grid: GridEntry[], laps?: number) {
  race?.dispose(); goAt = Infinity; hostGoAt = null; paused = false; showing = false;
  const base = trackById(trackId), def = laps && laps >= 1 && laps <= 9 ? { ...base, laps: Math.floor(laps) } : base, host = !!solo || !!room?.isHost;
  race = new Race(def, seed, grid.slice(0, MAX).map(g => ({ id: String(g.id), name: clean(g.name), char: cleanChar(g.char), bot: !!g.bot })), me, host, {
    send: (m, fast) => room?.send(m, { fast }), banner: (t, tone) => ui.banner(t, tone), feed: t => ui.feed(t), countdown: n => ui.countdown(n),
    finished(rows) {
      const out: ResultRow[] = rows.map((r, i) => { const p = lobby?.players.find(q => q.id === r.id), gained = r.time === null ? 0 : POINTS[i] ?? 0; if (p) p.points += gained; return { ...r, gained, points: p ? p.points : gained }; });
      room?.send({ t: 'results', rows: out }); pushLobby(); showResults(out);
    },
  });
  resize(); renderer.compile(race.scene, race.camera); renderer.render(race.scene, race.camera);
  ui.intro(def); ui.hud(true, maps[def.id]); input.enable(true); audio.music(def.theme);
}
function showResults(rows: ResultRow[]) {
  if (!race) return;
  let best = false; const mine = rows.find(r => r.id === me), key = 'sladdrea.best.' + race.def.id;
  if (mine?.time) try { const old = +(localStorage.getItem(key) ?? 0); if (!old || mine.time < old) { best = !!old; localStorage.setItem(key, String(mine.time)); } } catch { /* private mode */ }
  race.over = true; showing = true; input.enable(false); ui.hud(false); audio.music('results');
  ui.results(rows, me, { isHost: !!room?.isHost, solo: !!solo, best });
}
function endRace() { race?.dispose(); race = null; goAt = Infinity; showing = false; paused = false; input.enable(false); ui.hud(false); audio.engine(null); }
function toLobby() { if (race) endRace(); if (lobby) { ui.lobby(lobby, me); audio.music('menu'); } }
function goMenu(error?: string, code?: string) {
  if (!code) { retries = 0; keys.clear(); saved.clear(); unwake(); }
  session++; clearInterval(pingTimer); clearTimeout(readyTimer); const r = room; room = null; lobby = null; solo = null; r?.close(); if (paused) audio.resume(); endRace();
  history.replaceState(null, '', code ? `?rum=${code}${keep()}` : location.pathname + (keep() ? '?' + keep().slice(1) : '')); ui.menu({ error, code }); audio.music('menu');
}

// -------------------------------------------------------------------- frame
const maps: Record<string, { path: string; box: string }> = {};
{
  const svg: Record<string, string> = {};
  for (const def of TRACKS) {
    const t = new Track(def), b = t.bounds, pts = t.samples.filter((_, i) => i % 6 === 0).map(c => `${c.x.toFixed(0)} ${c.z.toFixed(0)}`);
    const path = 'M' + pts.join('L') + 'Z', box = `${b.minX - 16} ${b.minZ - 16} ${b.maxX - b.minX + 32} ${b.maxZ - b.minZ + 32}`;
    maps[def.id] = { path, box };
    svg[def.id] = `<svg viewBox="${box}" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="15" stroke-linejoin="round"/></svg>`;
  }
  ui.setTrackMaps(svg);
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(w, h, false);
  if (race) { race.camera.aspect = w / h; race.camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize);
let lock: any = null;
async function wake() { if (lock && !lock.released) return; try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { lock = null; } }
function unwake() { lock?.release?.(); lock = null; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.suspend(); if (solo && race && !race.over && !paused) ui.pause(true); else if (race && !solo) ticker?.postMessage(1); } else { ticker?.postMessage(0); if (!paused) audio.resume(); if (race || room) wake(); } });
addEventListener('pointerdown', () => { audio.unlock(); }, { capture: true });

// Page timers stop in a hidden tab, worker timers mostly do not: the host keeps the computer drivers moving while checking a message.
let ticker: Worker | null = null;
try {
  ticker = new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),100)}'], { type: 'text/javascript' })));
  ticker.onmessage = () => { if (document.hidden && race && !solo && !race.over && goAt !== Infinity) { const t = (performance.now() - goAt) / 1000; if (t > 0) race.catchUp(t); } };
} catch { /* the race catches up when the page returns */ }

let hadLevel = 0, last = performance.now(), slow = 0, frames = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
  if (!race || paused) return;
  race.frame(goAt === Infinity ? -9 : (performance.now() - goAt) / 1000, dt, (lastInput = input.read()));
  if (!showing) { const h = race.hud(); if (hadLevel && !h.driftLevel) input.gotIt(); hadLevel = h.driftLevel; ui.updateHud(h); }
  renderer.render(race.scene, race.camera);
  // Step the resolution down on phones that cannot keep up.
  if (raw < 0.25) { slow += raw; if (++frames >= 90) { if (slow / frames > 0.0215 && quality > 1) { quality = Math.max(1, quality - 0.25); resize(); } slow = frames = 0; } }
}
{
  const p = {} as Record<CharId, string>; for (const c of CHARS) p[c] = charPortrait(renderer, c, 192); ui.setPortraits(p);
  resize(); const code = new URLSearchParams(location.search).get('rum'); ui.menu(code ? { code: normalizeCode(code) } : undefined); audio.music('menu');
  requestAnimationFrame(frame);
}
let lastInput: Controls = { steer: 0, drift: false, brake: false, item: false };
/** Read-only peek for the end-to-end test, plus an autopilot so it can finish a race. */
(window as any).__sladd = {
  get state() { return { lobby, racing: !!race, showing, time: race?.time, quality, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, me, hud: race?.hud(), pos: race?.runners.map(r => ({ id: r.id, x: r.vis.x, z: r.vis.z, dist: r.dist, fin: r.fin })) }; },
  controls: () => lastInput,
  laps(n: number) { testLaps = n; },
  solo(track: string) { solo = { track, bots: true }; me = 'me'; startSolo(); },
  auto(on: boolean) { if (race) race.autopilot = on; },
};
