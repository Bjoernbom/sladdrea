import * as THREE from 'three';
import './ui/style.css';
import type { Award, CharId, Controls, Cup, CupInfo, LobbyState, NetRoom, PlayerInfo, ResultRow } from './shared/types';
import { NetError } from './shared/types';
import { TRACKS, trackById } from './tracks';
import { Track } from './sim/track';
import { Race, type GridEntry } from './race';
import { charPortrait } from './render/karts';
import { CHAR_NAME } from './render/icons';
import { audio } from './audio/audio';
import { createRoom, hasSeat, joinRoom, normalizeCode, resumeRoom } from './net/room';
import { Ui } from './ui/ui';
import { ControlsInput } from './ui/controls';
import { announce } from './ui/pa';
import { addTally, awards } from './awards'; import type { HappeningKind, Tally } from './shared/types';

const CHARS = Object.keys(CHAR_NAME) as CharId[], MAX = 8, RACES = 4, POINTS = [12, 9, 7, 5, 4, 3, 2, 1];
const canvas = document.getElementById('game') as HTMLCanvasElement, root = document.getElementById('ui')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance' });
let quality = Math.min(devicePixelRatio, 2);

let room: NetRoom | null = null, solo: { track: string | null; bots: boolean; cup: Cup | null } | null = null, me = 'me';
let lobby: LobbyState | null = null, race: Race | null = null, input: ControlsInput;
let hostGoAt: number | null = null, owesReady = false;
let goAt = Infinity, offset = 0, bestRtt = 1e9, paused = false, pausedAt = 0, waiting = new Set<string>(), readyTimer = 0, pingTimer = 0, showing = false, session = 0;

/** performance.now() that also counts the time a phone was asleep, which Safari leaves out. Race clocks depend on it. */
const zero = Date.now() - performance.now(); let slept = 0;
const clock = () => { const d = Date.now() - performance.now() - zero; if (d - slept > 1500) slept = d; return performance.now() + slept; };

const ui = new Ui(root, {
  create: () => enter(() => createRoom()), join(c) { const code = normalizeCode(c); if (hasSeat(code)) { audio.unlock(); solo = null; void resume(code); } else void enter(() => joinRoom(code), code); },
  solo(track, bots) { audio.unlock(); solo = { track, bots, cup: null }; me = 'me'; startSolo(); },
  next() { if (solo) return startSolo(); if (room?.isHost && lobby?.cup && lobby.cup.no < lobby.cup.tracks.length) hostStart(true); },
  tournament(on) { if (room?.isHost && lobby) { lobby.tournament = on; pushLobby(); } },
  profile(name, char) { if (room && lobby) room.isHost ? setPlayer(me, { name, char }) : hello(); },
  vote(id) { if (!room) return; room.isHost ? setPlayer(me, { vote: id }) : room.send({ t: 'vote', id }); },
  fillBots(on) { if (room?.isHost && lobby) { lobby.fillBots = on; pushLobby(); } },
  start() { if (room?.isHost && lobby && !lobby.racing) hostStart(!!lobby.cup && lobby.cup.no < lobby.cup.tracks.length); },
  rematch() { if (room?.isHost && lobby && race?.over) { lobby.tournament = true; lobby.players.forEach(p => (p.vote = null)); hostStart(); } },
  leave: () => goMenu(),
  backToLobby() { if (solo) return startSolo(); if (room?.isHost && lobby) { lobby.racing = false; lobby.cup = null; lobby.players.forEach(p => (p.vote = null)); room.send({ t: 'tolobby' }); pushLobby(); toLobby(); } },
  mute: on => audio.setMuted(on),
  pause(on) { if (!solo || !race || on === paused) return; paused = on; if (on) { pausedAt = clock(); audio.suspend(); } else { goAt += clock() - pausedAt; audio.resume(); } },
});
input = new ControlsInput(root);
const clean = (s: unknown) => ((typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 12) || 'Kund');
const cleanChar = (c: unknown): CharId => (CHARS.includes(c as CharId) ? (c as CharId) : 'rymling');

// -------------------------------------------------------------------- rooms
async function enter(open: () => Promise<NetRoom>, code?: string) {
  audio.unlock(); solo = null; const my = ++session; ui.busy('Hämtar kundvagn …');
  try {
    const r = await open(); if (my !== session) return r.close();
    room = r; me = r.myId; offset = 0; bestRtt = 1e9; hostGoAt = null; owesReady = false; retries = 0;
    r.onMessage = (from, m) => { if (m && typeof m === 'object') onMessage(from, m); };
    r.onAway = (id, away) => {
      if (!r.isHost) return ui.status(away ? 'Värden är snart tillbaka' : null);
      const p = lobby?.players.find(q => q.id === id); if (!p) return;
      p.away = away || undefined; if (away) { waiting.delete(id); checkReady(); } pushLobby();
    };
    r.onLink = (up, peers, away) => {
      if (race) race.holdUntil = up ? performance.now() + 1500 : Infinity;
      if (!up) return ui.status('Kopplar upp igen …');
      ui.status(!r.isHost && away?.includes(r.hostId) ? 'Värden är snart tillbaka' : null);
      if (race && !race.over && goAt !== Infinity && clock() > goAt) race.catchUp((clock() - goAt) / 1000);   // before the missed messages are read
      if (!r.isHost) { bestRtt = 1e9; for (let i = 0; i < 4; i++) setTimeout(ping, i * 160); }
      else if (lobby) { seats(peers ?? [], away ?? []); if (peers?.some(id => !lobby!.players.some(p => p.id === id))) r.send({ t: 'who' }); pushLobby(); }
    };
    r.onLeave = id => { if (!lobby) return; const gone = lobby.players.find(p => p.id === id), k = keys.get(id); if (gone && k) { saved.set(k, gone.points); if (lobby.cup?.points[id]) savedCup.set(k, lobby.cup.points[id]); const t = lobby.cup?.tally?.[id]; if (t) { savedTally.set(k, t); delete lobby.cup!.tally![id]; } } keys.delete(id); lobby.players = lobby.players.filter(p => p.id !== id); waiting.delete(id); race?.drop(id); r.send({ t: 'left', id }); pushLobby(); checkReady(); };
    r.onClosed = why => { if (room !== r) return;
      if (!r.isHost && why === 'network') return void rejoin(r.code); if (why === 'moved') return goMenu('Rummet är öppet i en annan flik.');
      goMenu(r.isHost ? 'Rummet hann stänga. Skapa ett nytt.' : why === 'host-left' ? 'Värden lämnade varuhuset.' : 'Tappade kontakten med rummet.'); };
    if (r.isHost && r.resumed && restore(r)) toLobby();
    else if (r.isHost) { lobby = { code: r.code, players: [player(me, ui.profile.name, ui.profile.char, true)], fillBots: true, racing: false, raceNo: 0, tournament: true, cup: null }; toLobby(); }
    else { hello(!!r.resumed); if (r.resumed?.away.includes(r.hostId)) ui.status('Värden är snart tillbaka'); clearInterval(pingTimer); for (let i = 0; i < 4; i++) setTimeout(ping, i * 160); pingTimer = window.setInterval(ping, 2500); }
    history.replaceState(null, '', `?rum=${r.code}${keep()}`); wake();
  } catch (e) {
    if (my !== session) return;
    if (retries > 0 && code && !(e instanceof NetError && e.code === 'full')) return void rejoin(code);
    const c = e instanceof NetError ? e.code : 'network';
    ui.menu({ code: code && new URLSearchParams(location.search).get('rum') ? code : undefined, error: { 'not-found': 'Hittar inget rum med den koden.', full: 'Rummet är fullt (8 vagnar).', network: 'Ingen kontakt. Kolla nätet och försök igen.', timeout: 'Det tog för lång tid. Försök igen.' }[c] });
  }
}
/** The room as the host last saw it, for when the phone throws the page away while another app is in front. */
const LOBBY = 'sladdrea.lobby';
function keepLobby() { try { sessionStorage.setItem(LOBBY, JSON.stringify({ lobby, keys: [...keys], saved: [...saved], savedCup: [...savedCup], savedTally: [...savedTally] })); } catch { /* private mode */ } }
function restore(r: NetRoom) {
  try {
    const o = JSON.parse(sessionStorage.getItem(LOBBY) ?? 'null'); if (o?.lobby?.code !== r.code || !Array.isArray(o.lobby.players)) return false;
    lobby = { ...o.lobby, racing: false }; for (const [a, b] of o.keys) keys.set(a, b); for (const [a, b] of o.saved) saved.set(a, b); for (const [a, b] of o.savedCup ?? []) savedCup.set(a, b); for (const [a, b] of o.savedTally ?? []) savedTally.set(a, b);
    if (lobby!.cup && lobby!.cup.no >= lobby!.cup.tracks.length) lobby!.cup = null;   // that one had its podium
    seats(r.resumed!.peers, r.resumed!.away); r.send({ t: 'tolobby' }); r.send({ t: 'who' }); pushLobby(); return true;
  } catch { return false; }
}
/** Who is still here, according to the server. */
function seats(peers: string[], away: string[]) {
  for (const p of [...lobby!.players]) if (p.id !== me && !peers.includes(p.id)) room!.onLeave(p.id);
  for (const p of lobby!.players) p.away = away.includes(p.id) || undefined;
}
async function resume(code: string) {
  const my = ++session; ui.busy('Går tillbaka till rummet …');
  let r: NetRoom | null = null, lost = false; try { r = await resumeRoom(code); } catch { lost = true; }
  if (my !== session) return void r?.close();
  if (r) return void enter(async () => r!, code);
  if (!lost) return void enter(() => joinRoom(code), code);   // the seat is gone, the room may not be
  history.replaceState(null, '', `?rum=${code}${keep()}`); ui.menu({ code, error: 'Ingen kontakt. Kolla nätet och försök igen.' }); audio.music('menu');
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
const keys = new Map<string, string>(), saved = new Map<string, number>(), savedCup = new Map<string, number>(), savedTally = new Map<string, Tally>();
function hello(fresh = false) { room?.send({ t: 'hello', name: ui.profile.name, char: ui.profile.char, key, fresh }, { to: room.hostId }); }
const keep = () => { const n = new URLSearchParams(location.search).get('net'); return n ? `&net=${n}` : ''; };
const player = (id: string, name: unknown, char: unknown, host = false): PlayerInfo => ({ id, name: clean(name), char: cleanChar(char), bot: false, host, points: 0, vote: null });
function setPlayer(id: string, p: Partial<PlayerInfo>) { const q = lobby?.players.find(x => x.id === id); if (q) { if ('name' in p) q.name = clean(p.name); if ('char' in p) q.char = cleanChar(p.char); if ('vote' in p) q.vote = p.vote ?? null; pushLobby(); } }
function pushLobby() { if (!lobby || !room?.isHost) return; keepLobby(); room.send({ t: 'lobby', s: lobby }); if (!race && !showing) ui.lobby(lobby, me); }
function ping() { room?.send({ t: 'ping', c: clock() }, { to: room.hostId, fast: true }); }

function onMessage(from: string, m: any) {
  if (!room) return;
  const host = room.isHost, fromHost = from === room.hostId;
  if (host) {
    if (m.t === 'ping' && typeof m.c === 'number') return room.send({ t: 'pong', c: m.c, h: clock() }, { to: from, fast: true });
    if (m.t === 'hello' && lobby) {
      if (m.fresh) { race?.drop(from); waiting.delete(from); room.send({ t: 'left', id: from }); checkReady(); }   // that phone loaded the page again
      if (lobby.players.some(p => p.id === from)) return setPlayer(from, { name: m.name, char: m.char });
      if (lobby.players.length < MAX) {
        const p = player(from, m.name, m.char);
        if (typeof m.key === 'string' && m.key.length === 24) { keys.set(from, m.key); p.points = saved.get(m.key) ?? 0; if (lobby.cup && savedCup.has(m.key)) lobby.cup.points[from] = savedCup.get(m.key)!; const t = savedTally.get(m.key); if (lobby.cup && t) { (lobby.cup.tally ??= {})[from] = t; savedTally.delete(m.key); } }
        lobby.players.push(p); audio.sfx('good'); pushLobby(); } return;
    }
    if (m.t === 'vote') return setPlayer(from, { vote: TRACKS.some(t => t.id === m.id) ? m.id : null });
    if (m.t === 'ready') { if (m.rs !== undefined && m.rs !== raceSeed) return; waiting.delete(from); return checkReady(); }
  } else if (fromHost) {
    if (m.t === 'pong') { const now = clock(), rtt = now - m.c; if (rtt < bestRtt + 5) { bestRtt = Math.min(bestRtt, rtt); offset = m.h + rtt / 2 - now; if (hostGoAt !== null) goAt = hostGoAt - offset; } if (owesReady) { owesReady = false; room.send({ t: 'ready', rs: raceSeed }, { to: from }); } return; }
    if (m.t === 'lobby' && Array.isArray(m.s?.players)) { lobby = m.s; if (!m.s.racing || (!race && !showing)) toLobby(); return; }
    if (m.t === 'race' && Array.isArray(m.grid) && m.grid.some((g: any) => g.id === me)) { load(m.track, m.seed, m.grid, m.laps, cupInfo(m.cup)); if (bestRtt < 1e9) room.send({ t: 'ready', rs: raceSeed }, { to: from }); else { owesReady = true; ping(); } return; }
    if (m.t === 'race') return toLobby();   // it started without us: wait in the lobby, not on the last receipt
    if (m.t === 'who') return hello();
    if (m.t === 'go' && typeof m.at === 'number') { hostGoAt = m.at; goAt = m.at - offset; return; }
    if (m.t === 'left') return race?.drop(m.id);
    if (m.t === 'results' && Array.isArray(m.rows)) return showResults(m.rows, cupInfo(m.cup), prizeList(m.awards));
    if (m.t === 'tolobby') return toLobby();
  }
  race?.receive(from, m, fromHost);
}

// -------------------------------------------------------------------- flow
function fill(grid: GridEntry[], n: number) {
  const free = CHARS.filter(c => !grid.some(g => g.char === c)).sort(() => Math.random() - 0.5);
  for (let i = 0; grid.length < n; i++) grid.push({ id: `bot${i}`, name: `Dator ${i + 1}`, char: free[i % free.length], bot: true });
  return grid;
}
const shuffled = <T>(a: T[]) => a.map(x => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map(x => x[1]);
/** The tracks people voted for come first, the rest by chance. No track twice. */
function newCup(votes: string[] = [], last: string[] = []): Cup {
  const wish = [...new Set(shuffled(votes))].slice(0, RACES), all = shuffled(TRACKS.map(t => t.id).filter(t => !wish.includes(t)));
  const rest = [...all.filter(t => !last.includes(t)), ...all.filter(t => last.includes(t))];   // a rematch goes somewhere new
  return { tracks: shuffled([...wish, ...rest.slice(0, RACES - wish.length)]), no: 0, bots: [], points: {}, tally: {} };
}
/** The same computer drivers all the way, as long as there is room and nobody else has picked them. */
function lineup(cup: Cup | null, people: GridEntry[], bots: boolean): GridEntry[] {
  const was = cup?.bots.filter(b => !people.some(p => p.char === b.char)).slice(0, MAX - people.length) ?? [];
  const used = new Set(was.map(b => b.id)), more = bots ? fill([...people, ...was], MAX).slice(people.length + was.length) : [];
  let n = 0; for (const b of more) { while (used.has(`bot${n}`)) n++; used.add(b.id = `bot${n}`); b.name = `Dator ${n + 1}`; }
  const all = bots ? [...was, ...more] : []; if (cup) cup.bots = all;
  const pts = (g: GridEntry) => cup?.points[g.id] ?? 0;
  return [...all.sort((a, b) => pts(a) - pts(b)), ...people];   // people start at the back, the leader last
}
function hostStart(next = false) {
  const l = lobby!, votes = l.players.map(p => p.vote).filter((v): v is string => !!v);   // every vote is a lottery ticket
  if (!next) { l.cup = l.tournament ? newCup(votes, l.cup?.tracks) : null; savedCup.clear(); savedTally.clear(); }
  const cup = l.cup, track = cup ? cup.tracks[cup.no] : votes.length ? votes[Math.floor(Math.random() * votes.length)] : TRACKS[Math.floor(Math.random() * TRACKS.length)].id;
  const total = (p: PlayerInfo) => cup ? cup.points[p.id] ?? 0 : p.points;
  const people = l.players.filter(p => !p.away)
    .sort((a, b) => total(a) - total(b)).map(p => ({ id: p.id, name: p.name, char: p.char, bot: false }));
  const grid = lineup(cup, people, l.fillBots), seed = (Math.random() * 1e9) | 0;
  try { l.racing = true; l.raceNo++; waiting = new Set(l.players.filter(p => p.id !== me && !p.away).map(p => p.id));
  const info = cup && { no: cup.no + 1, races: cup.tracks.length };
  room!.send({ t: 'race', track, seed, grid, laps: testLaps, cup: info }); pushLobby(); load(track, seed, grid, testLaps, info); }
  catch (e) { console.error(e); l.racing = false; room!.send({ t: 'tolobby' }); pushLobby(); toLobby(); return; }
  clearTimeout(readyTimer); readyTimer = window.setTimeout(() => { waiting.clear(); checkReady(); }, 9000); checkReady();
}
function checkReady() {
  if (!room?.isHost || !race || waiting.size || goAt !== Infinity) return;
  clearTimeout(readyTimer); goAt = clock() + 5600; room.send({ t: 'go', at: goAt });
}
function startSolo() {
  const s = solo!, mine = { id: me, name: clean(ui.profile.name), char: ui.profile.char, bot: false };
  if (s.track === null && (!s.cup || s.cup.no >= s.cup.tracks.length)) s.cup = newCup([], s.cup?.tracks);
  load(s.track ?? s.cup!.tracks[s.cup!.no], (Math.random() * 1e9) | 0, lineup(s.cup, [mine], s.bots), testLaps, s.cup && { no: s.cup.no + 1, races: s.cup.tracks.length }); goAt = clock() + 5600; wake();
}
let raceSeed = 0;   // which race a late message belongs to
let testLaps: number | undefined;   // shorter races for the end-to-end test
const cupInfo = (c: any): CupInfo | null => (c && Number.isInteger(c.no) && Number.isInteger(c.races) ? { no: c.no, races: c.races } : null);
const prizeList = (a: any): Award[] => (Array.isArray(a) ? a.slice(0, MAX).filter(w => w && typeof w.title === 'string' && typeof w.why === 'string').map(w => ({ id: String(w.id), title: w.title.slice(0, 40), why: w.why.slice(0, 90) })) : []);
function load(trackId: string, seed: number, grid: GridEntry[], laps?: number, cup: CupInfo | null = null) {
  race?.dispose(); goAt = Infinity; hostGoAt = null; paused = false; showing = false; raceSeed = seed;
  const base = trackById(trackId), def = laps && laps >= 1 && laps <= 9 ? { ...base, laps: Math.floor(laps) } : base, host = !!solo || !!room?.isHost;
  race = new Race(def, seed, grid.slice(0, MAX).map(g => ({ id: String(g.id), name: clean(g.name), char: cleanChar(g.char), bot: !!g.bot })), me, host, {
    send: (m, fast) => room?.send(fast ? m : { ...(m as object), rs: seed }, { fast }), banner: (t, tone) => ui.banner(t, tone), feed: t => ui.feed(t), countdown: n => ui.countdown(n),
    pa: (moment, name) => announce(moment, { say: t => { audio.sfx('pa'); ui.pa(t); }, muted: () => audio.muted, name }),
    finished(rows, tally) {
      const cup = solo ? solo.cup : lobby?.cup ?? null; if (cup) { cup.no++; addTally(cup.tally ??= {}, tally); }
      const last = !!cup && cup.no >= cup.tracks.length;   // the last race counts double, so that nearly everybody can still win
      const out: ResultRow[] = rows.map((r, i) => {
        const p = lobby?.players.find(q => q.id === r.id), gained = ((r.time === null ? 0 : POINTS[i] ?? 0) + r.lists) * (last ? 2 : 1); if (p) p.points += gained;
        if (cup) cup.points[r.id] = (cup.points[r.id] ?? 0) + gained;
        return { ...r, gained, points: cup ? cup.points[r.id] : p ? p.points : gained };
      });
      // The podium counts the whole tournament, so whoever missed the last race is on the list too.
      if (cup && last) for (const p of [...(solo ? [] : lobby?.players ?? []), ...cup.bots]) if (cup.points[p.id] && !out.some(r => r.id === p.id))
        out.push({ id: p.id, name: p.name, char: p.char, bot: cup.bots.some(b => b.id === p.id), place: out.length + 1, time: null, lists: 0, gained: 0, points: cup.points[p.id] });
      const info = cup && { no: cup.no, races: cup.tracks.length };
      const won = cup && last ? awards(out.filter(r => !r.bot).map(r => r.id), cup.tally) : [];
      room?.send({ t: 'results', rows: out, cup: info, awards: won }); pushLobby(); showResults(out, info, won);
    },
  });
  resize(); { const r = race; r.warm(() => renderer.compile(r.scene, r.camera)); } renderer.render(race.scene, race.camera);
  ui.intro(def, cup); ui.hud(true, maps[def.id]); input.enable(true); audio.music(def.theme);
}
function showResults(rows: ResultRow[], cup: CupInfo | null, won: Award[] = []) {
  if (!race) return;
  let best = false, before: number | null = null; const mine = rows.find(r => r.id === me), key = 'sladdrea.best.' + race.def.id;
  if (mine?.time) try { const old = +(localStorage.getItem(key) ?? 0); before = old || null; if (!old || mine.time < old) { best = !!old; localStorage.setItem(key, String(mine.time)); } } catch { /* private mode */ }
  race.over = true; showing = true; input.enable(false); ui.hud(false); audio.music('results');
  ui.results(rows, me, { isHost: !!room?.isHost, solo: !!solo, best, before, cup, awards: won });
}
function endRace() { race?.dispose(); race = null; goAt = Infinity; showing = false; paused = false; input.enable(false); ui.hud(false); audio.engine(null); }
function toLobby() { if (race) endRace(); if (lobby) { ui.lobby(lobby, me); audio.music('menu'); } }
function goMenu(error?: string, code?: string) {
  if (!code) { retries = 0; keys.clear(); saved.clear(); savedCup.clear(); savedTally.clear(); unwake(); }
  ui.status(null); session++; clearInterval(pingTimer); clearTimeout(readyTimer); const r = room; room = null; lobby = null; solo = null; r?.close(); if (paused) audio.resume(); endRace();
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
  ticker.onmessage = () => { if (document.hidden && race && !solo && !race.over && goAt !== Infinity) { const t = (clock() - goAt) / 1000; if (t > 0) race.catchUp(t); } };
} catch { /* the race catches up when the page returns */ }

let hadLevel = 0, last = performance.now(), slow = 0, frames = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
  if (!race || paused) return;
  race.frame(goAt === Infinity ? -9 : (clock() - goAt) / 1000, dt, (lastInput = input.read()));
  if (!showing) { const h = race.hud(); if (hadLevel && !h.driftLevel) input.gotIt(); hadLevel = h.driftLevel; ui.updateHud(h); }
  renderer.render(race.scene, race.camera);
  // Step the resolution down on phones that cannot keep up.
  if (raw < 0.25) { slow += raw; if (++frames >= 90) { if (slow / frames > 0.0215 && quality > 1) { quality = Math.max(1, quality - 0.25); resize(); } slow = frames = 0; } }
}
{
  const p = {} as Record<CharId, string>; for (const c of CHARS) p[c] = charPortrait(renderer, c, 192); ui.setPortraits(p);
  resize(); const code = new URLSearchParams(location.search).get('rum'); if (code && hasSeat(normalizeCode(code))) void resume(normalizeCode(code)); else { ui.menu(code ? { code: normalizeCode(code) } : undefined); audio.music('menu'); }
  requestAnimationFrame(frame);
}
let lastInput: Controls = { steer: 0, drift: false, brake: false, item: false, trick: false };
/** Read-only peek for the end-to-end test, plus an autopilot so it can finish a race. */
(window as any).__sladd = {
  get state() { return { lobby, cup: solo ? solo.cup : lobby?.cup, racing: !!race, showing, time: race?.time, quality, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, me, hud: race?.hud(), pos: race?.runners.map(r => ({ id: r.id, x: r.vis.x, z: r.vis.z, dist: r.dist, fin: r.fin })) }; },
  controls: () => lastInput,
  laps(n: number) { testLaps = n; },
  solo(track: string | null) { solo = { track, bots: true, cup: null }; me = 'me'; startSolo(); },
  charge() { const k = race?.runners.find(r => r.id === me)?.kart; if (k && race) { k.charged = true; race.runners.find(r => r.id === me)!.round++; race.freeTrick(); } },
  happen(kind: HappeningKind) { race?.force(kind); },
  auto(on: boolean) { if (race) race.autopilot = on; },
};
