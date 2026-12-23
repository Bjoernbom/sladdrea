import { traits } from './sim/stats';
import * as THREE from 'three';
import type { CharId, Controls, EntityVisual, GoodId, HudState, ItemId, KartVisual, ResultRow, TrackDef } from './shared/types';
import { Kart, T, clamp } from './sim/kart';
import { Bot } from './sim/bot';
import { Entity, drawItem, rng, type Spawn } from './sim/items';
import { Track, angDiff } from './sim/track';
import { buildWorld, type WorldView } from './render/world';
import { createEntityView, createKartView, type KartView } from './render/karts';
import { Fx } from './render/fx';
import { GOOD_NAME, ITEM_NAME } from './render/icons';
import { audio } from './audio/audio';

export interface GridEntry { id: string; name: string; char: CharId; bot: boolean }
export interface RaceHooks {
  send(msg: any, fast?: boolean): void;
  finished(rows: Omit<ResultRow, 'gained' | 'points'>[]): void;  // host/solo only
  banner(text: string, tone?: 'good' | 'bad' | 'info'): void;
  feed(text: string): void;
  countdown(n: 3 | 2 | 1 | 0): void;
}
const DT = 1 / 60, DELAY = 0.13, SEND = 1 / 15;
const GOODS: GoodId[] = ['lamp', 'plant', 'chair', 'pillow', 'sofa', 'bed', 'table', 'shelf'];
const ITEMS: ItemId[] = ['coffee', 'coffee3', 'meatball', 'pillow', 'vacuum', 'rug', 'flatpack', 'bubble', 'lamp', 'rush'];
const COLS = [-0.6, -0.2, 0.2, 0.6];
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

interface Snap extends KartVisual { t: number; dist: number }
interface Runner {
  id: string; name: string; char: CharId; bot: boolean;
  kart: Kart | null; brain: Bot | null;              // set for karts simulated here
  snaps: Snap[]; vis: KartVisual; view: KartView;
  px: number; py: number; pz: number; ph: number;    // previous step, for render interpolation
  dist: number; s: number; d: number; fin: number | null; gone: boolean;
  round: number; got: Set<GoodId>; last: string | null; spot: number; // spot = where the last list was completed
}

export class Race {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.2, 420);
  readonly track: Track;
  readonly runners: Runner[] = [];
  world: WorldView; fx: Fx;
  autopilot = false;
  over = false;
  private me: Runner;
  private boxes: number[]; private ents = new Map<string, { e: Entity; view: ReturnType<typeof createEntityView> }>();
  private acc = 0; private sendT = 0; private nextId = 0; private count = 4; private itemHeld = false;
  private cam = { h: 0, x: 0, y: 0, z: 0, shake: 0, kick: 0 };
  private rnd: () => number; private firstFin: number | null = null; private reported = false;
  private flash = 0; private wrongT = 0; private lastLap = 0;
  time = -99;

  constructor(readonly def: TrackDef, private seed: number, grid: GridEntry[], private meId: string, private host: boolean, private hooks: RaceHooks) {
    this.track = new Track(def); this.rnd = rng(seed ^ (host ? 77 : grid.findIndex(g => g.id === meId) * 991));
    this.world = buildWorld(this.track);
    this.scene.add(this.world.group); this.scene.background = this.world.background;
    this.scene.fog = new THREE.Fog(this.world.fog.color, this.world.fog.near, this.world.fog.far);
    this.fx = new Fx(this.scene);
    this.boxes = def.boxes.flatMap(() => [0, 0, 0, 0]);
    grid.forEach((g, i) => {
      const own = g.id === meId || (g.bot && host), view = createKartView(g.char), k = new Kart(g.id, g.char, this.track);
      k.assist = g.bot ? 0 : 1;
      k.place(-5 - Math.floor(i / 2) * 4.2 - (i % 2) * 2, i % 2 ? 2.6 : -2.6);
      view.setLabel(g.id === meId || g.bot ? null : g.name); this.scene.add(view.root);
      const vis = this.copy(k);
      this.runners.push({ ...g, kart: own ? k : null, brain: own ? new Bot(k, g.bot ? 0.45 + 0.5 * this.rnd() : 0.8, this.rnd) : null, snaps: [], vis, view,
        px: k.x, py: k.y, pz: k.z, ph: k.h, dist: k.dist, s: k.s, d: k.d, fin: null, gone: false, round: 0, got: new Set(), last: null, spot: -1 });
    });
    this.me = this.runners.find(r => r.id === meId)!;
    this.world.setBoxes(this.boxes.map(() => true)); this.showGoods();
    const k = this.me.kart!; this.cam.h = k.h; this.cam.x = k.x; this.cam.y = k.y; this.cam.z = k.z;
    this.updateCamera(1, true);
  }

  private copy(k: KartVisual): KartVisual {
    return { id: k.id, x: k.x, y: k.y, z: k.z, h: k.h, speed: k.speed, steer: k.steer, drift: k.drift, level: k.level, air: k.air, slope: k.slope, spin: k.spin, boost: k.boost, shield: k.shield, rush: k.rush, trick: k.trick, slowed: k.slowed, trip: k.trip, goods: k.goods, item: k.item };
  }
  /** More shopping lists than this nobody can have completed yet, however fast. Counted by the clock, since positions may be missing after a lost connection. */
  private maxLists() { return Math.floor(Math.min(this.def.laps + 0.1, this.time * 40 / this.track.length + 1) * this.def.goods.length / 3); }
  private listFor(round: number): GoodId[] {
    const r = rng(this.seed + round * 101), pool = [...GOODS], out: GoodId[] = [];
    while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  }
  private showGoods() {
    const l = this.listFor(this.me.round);
    this.world.setGoods(this.def.goods.map((_, i) => (this.me.got.has(l[i % 3]) ? null : l[i % 3])));
  }
  ranking() { return [...this.runners].filter(r => !r.gone).sort((a, b) => (a.fin ?? 1e9) - (b.fin ?? 1e9) || b.dist - a.dist); }
  private place(r: Runner) { return this.ranking().indexOf(r) + 1; }

  // ---------------------------------------------------------------- messages
  receive(from: string, m: any, fromHost: boolean) {
    const allowed = (id: unknown) => { const r = this.runners.find(q => q.id === id); return r && !r.kart && (r.id === from || (r.bot && fromHost)) ? r : null; };
    if (m.t === 'k' && num(m.at) && Array.isArray(m.k)) {
      for (const a of m.k.slice(0, 8)) {
        if (!Array.isArray(a)) continue;
        const r = allowed(a[0]); if (!r || !this.sane(a, m.at)) continue;
        const last = r.snaps[r.snaps.length - 1]; if (last && m.at <= last.t) continue;
        const f = a[9] | 0;
        r.snaps.push({ id: r.id, t: m.at, x: a[1], y: a[2], z: a[3], h: a[4], speed: a[5], steer: a[6], drift: Math.sign(a[7]) as -1 | 0 | 1, level: clamp(a[8] | 0, 0, 3) as 0 | 1 | 2 | 3,
          air: !!(f & 1), shield: !!(f & 2), rush: !!(f & 4), trick: !!(f & 8), slowed: !!(f & 16), trip: !!(f & 32), spin: a[10], boost: a[11], dist: a[12], slope: num(a[15]) ? a[15] : 0,
          goods: String(a[13] ?? '').slice(0, 3).split('').map(c => GOODS[+c]).filter(Boolean), item: ITEMS[a[14]] ?? null });
        if (r.snaps.length > 12) r.snaps.shift();
      }
    } else if (m.t === 'spawn' && m.sp && ['x', 'z', 'h', 's', 'd'].every(k => num(m.sp[k])) && ['x', 'z'].every(k => Math.abs(m.sp[k]) < 5000) && Math.abs(m.sp.d) < 40 && ['meatball', 'pillow', 'vacuum', 'rug', 'flatpack'].includes(m.sp.type)) {
      if (allowed(m.sp.owner) && this.ents.size < 60) this.addEntity({ ...m.sp, id: String(m.sp.id).slice(0, 40), s: ((m.sp.s % this.track.length) + this.track.length) % this.track.length });
    } else if (m.t === 'gone') this.removeEntity(String(m.id), true);
    else if (m.t === 'box' && num(m.i) && m.i in this.boxes) this.boxes[m.i] = this.time + 4;
    else if (m.t === 'list' && num(m.n)) { const r = allowed(m.id); if (r && r.fin === null && m.n === Math.floor(m.n) && m.n > r.round && m.n <= this.maxLists()) r.round = m.n; }
    else if (m.t === 'dark') { const r = allowed(m.id); if (r) this.lightsOut(r); }
    else if (m.t === 'hit') { const v = allowed(m.id), o = this.runners.find(r => r.id === m.by); if (v) this.report(v, o, m.what); }
    else if (m.t === 'fin' && num(m.time)) { const r = allowed(m.id); if (r && r.fin === null && (!this.host || this.plausible(r, m.time))) { r.fin = m.time; this.firstFin ??= this.time; this.hooks.feed(`${r.name} är i mål!`); } }
  }
  drop(id: string) { const r = this.runners.find(q => q.id === id); if (r && !r.gone && !r.kart) { r.gone = true; r.view.root.visible = false; this.hooks.feed(`${r.name} gick hem.`); } }

  /** Everything from another client is checked: one bad number would spread to every kart. */
  private sane(a: any[], at: number) {
    if (a.length < 13 || Math.abs(at - this.time) > 60) return false;
    for (let i = 1; i < 13; i++) if (!num(a[i])) return false;
    return Math.abs(a[1]) < 5000 && Math.abs(a[3]) < 5000 && Math.abs(a[2]) < 200 && Math.abs(a[4]) < 100 && Math.abs(a[5]) < 100 && Math.abs(a[6]) < 2 && Math.abs(a[10]) < 10 && Math.abs(a[11]) < 20 && Math.abs(a[12]) < (this.def.laps + 3) * this.track.length;
  }
  private plausible(r: Runner, ms: number) {
    const last = r.snaps[r.snaps.length - 1];
    // Our own connection may have been away: then the news is old, and the last position older still.
    return ms > 0 && ms < this.time * 1000 + 4000 && !!last && ms > last.t * 1000 - 4000 && last.dist + Math.max(0, ms / 1000 - last.t) * 45 > this.def.laps * this.track.length - 90;
  }
  private report(v: Runner, o: Runner | undefined, what: unknown) {
    if (!ITEMS.includes(what as ItemId)) return;
    const n = ITEM_NAME[what as ItemId];
    if (!o || o === v) this.hooks.feed(`${v.name} gick på sin egen ${n}`);
    else { this.hooks.feed(`${o.name} träffade ${v.name}`); if (o === this.me) this.hooks.banner('FULLTRÄFF!', 'good'); }
  }
  private lightsOut(by: Runner) {
    this.hooks.feed(`${by.name} släckte ljuset`);
    for (const r of this.runners) if (r.kart && r !== by && !r.kart.rush) { r.kart.dark = 3; if (r === this.me) { audio.sfx('dark'); this.hooks.banner('VEM SLÄCKTE?', 'bad'); } }
  }
  private addEntity(sp: Spawn) {
    if (this.ents.has(sp.id)) return;
    const e = new Entity(sp, this.track);
    for (let late = Math.min(50, num(sp.t) ? this.time - sp.t! : 0); late > DT && !e.dead; late -= DT) e.step(DT, id => this.find(id));   // thrown while we were away
    if (e.dead) return;
    const view = createEntityView(e.type); this.scene.add(view.root); this.ents.set(sp.id, { e, view });
    if (sp.target === this.meId) this.hooks.banner(sp.type === 'vacuum' ? 'SUGRID JAGAR DIG!' : 'KUDDE BAKOM DIG!', 'bad'), audio.sfx('warn');
  }
  private removeEntity(id: string, smash: boolean) {
    const q = this.ents.get(id); if (!q) return;
    if (smash) this.fx.burst('break', q.e.x, q.e.y + 0.5, q.e.z);
    this.scene.remove(q.view.root); q.view.dispose(); this.ents.delete(id);
  }

  // ---------------------------------------------------------------- items
  private useItem(r: Runner) {
    const k = r.kart!; if (!k.item || k.roulette > 0 || k.spin > 0) return;
    const it = k.item, mine = r === this.me, sfx = (n: Parameters<typeof audio.sfx>[0]) => { if (mine) audio.sfx(n); };
    const spawn = (type: EntityVisual['type'], off: number, target?: string) => {
      const x = k.x + Math.sin(k.h) * off, z = k.z + Math.cos(k.h) * off, q = this.track.project(x, z, k.idx);
      const sp: Spawn = { id: `${r.id}:${this.nextId++}`, type, owner: r.id, x, z, h: k.h, s: q.s, d: q.d, target, t: this.time };
      this.addEntity(sp); this.hooks.send({ t: 'spawn', sp });
    };
    const rank = this.ranking(), pos = rank.indexOf(r);
    if (it === 'coffee' || it === 'coffee3') { k.addBoost(1.5); sfx('use'); }
    else if (it === 'meatball') { spawn('meatball', 2.6); sfx('throw'); }
    else if (it === 'pillow') { spawn('pillow', 2.6, rank[pos - 1]?.fin == null ? rank[pos - 1]?.id : undefined); sfx('throw'); }
    else if (it === 'vacuum') { const l = rank.find(q => q.fin === null); spawn('vacuum', 2.6, l && l !== r ? l.id : rank[pos + 1]?.id); sfx('throw'); }
    else if (it === 'rug') { spawn('rug', -2.6); sfx('throw'); }
    else if (it === 'flatpack') { spawn('flatpack', -3); sfx('break'); }
    else if (it === 'bubble') { k.shield = true; sfx('use'); }
    else if (it === 'lamp') { this.lightsOut(r); this.hooks.send({ t: 'dark', id: r.id }); }
    else { k.rushT = 6; k.dark = 0; sfx('list'); }
    if (--k.itemCount <= 0) { k.item = null; k.itemCount = 0; }
  }

  private interact(r: Runner) {
    const k = r.kart!, mine = r === this.me, L = this.track.length;
    this.def.boxes.forEach((u, row) => {
      const s = u * L; if (Math.abs(this.track.delta(k.s, s)) > 1.3) return;
      const w = this.track.at(s).w;
      COLS.forEach((c, i) => {
        const id = row * 4 + i; if (this.boxes[id] > this.time || Math.abs(k.d - c * w) > 1.5 || k.y - this.track.ground(s, c * w) > 2.5) return;
        this.boxes[id] = this.time + 4; this.hooks.send({ t: 'box', i: id });
        const p = this.track.pos(s, c * w); this.fx.burst('box', p.x, p.y + 1, p.z);
        if (mine) audio.sfx('box');
        if (!k.item) { const it = drawItem(this.place(r), this.runners.length, this.rnd()); k.item = it; k.itemCount = it === 'coffee3' ? 3 : 1; k.roulette = k.own.open; if (mine) audio.sfx('roulette'); if (r.brain) r.brain.itemT = 2 + this.rnd() * 5; }
      });
    });
    const list = this.listFor(r.round);
    this.def.goods.forEach((g, i) => {
      const s = g.u * L, good = list[i % 3], near = Math.abs(this.track.delta(k.s, s)) <= 1.5;
      if (!near) { if (r.spot === i) r.spot = -1; return; }
      if (r.spot === i || r.got.has(good)) return;
      const d = g.d * this.track.at(s).w; if (Math.abs(k.d - d) > 1.9) return;
      r.got.add(good); k.goods = [...r.got]; k.addBoost(k.own.goods);
      if (r.got.size === 3) { r.got.clear(); r.round++; r.spot = i; this.hooks.send({ t: 'list', id: r.id, n: r.round }); k.rushT = Math.max(k.rushT, 2.8); if (mine) { audio.sfx('list'); this.hooks.banner('LISTAN KLAR! +1 POÄNG', 'good'); this.fx.burst('confetti', k.x, k.y + 1.5, k.z); } }
      else if (mine) audio.sfx('good');
      if (mine) { this.fx.burst('pickup', k.x, k.y + 1, k.z); this.showGoods(); }
    });
    for (const [id, { e }] of this.ents) if (e.touches(k)) {
      const had = k.shield, spun = k.hit();
      if (!spun && !had && !k.rush && e.type !== 'flatpack' && k.immune > 0) continue;
      this.removeEntity(id, true); this.hooks.send({ t: 'gone', id });
      if (spun && e.type === 'vacuum') this.steal(r);
      if (spun) { this.hooks.send({ t: 'hit', id: r.id, by: e.owner, what: e.type }); this.report(r, this.runners.find(q => q.id === e.owner), e.type); }
    }
  }

  /** SUGRID vacuums up the last thing you put in the cart, so you have to fetch it again. */
  private steal(r: Runner) {
    const lost = [...r.got].pop(); if (!lost) return;
    r.got.delete(lost); r.kart!.goods = [...r.got];
    if (r === this.me) { this.showGoods(); this.hooks.banner(`SUGRID TOG ${GOOD_NAME[lost]}!`, 'bad'); }
  }
  private events(r: Runner) {
    const k = r.kart!, mine = r === this.me;
    for (const e of k.events) {
      if (e === 'spin') this.fx.burst('hit', k.x, k.y + 1, k.z);   // Fx.kart draws boost and landing itself
      if (!mine) continue;
      if (e === 'spin') { audio.sfx('hit'); this.cam.shake = 0.6; navigator.vibrate?.(120); }
      else if (e === 'bump') { audio.sfx('bump'); this.cam.shake = Math.max(this.cam.shake, 0.2); }
      else if (e === 'boost') { audio.sfx('boost'); this.cam.kick = 1; }
      else if (e === 'stumble') { audio.sfx('bump'); this.hooks.banner('HICK!', 'info'); }
      else if (e === 'draft') this.hooks.banner('DRAGSUG!', 'info');
      else if (e === 'lap') { if (k.lap > this.lastLap && k.lap < this.def.laps) { this.lastLap = k.lap; const last = k.lap === this.def.laps - 1; audio.sfx(last ? 'finallap' : 'lap'); this.hooks.banner(last ? 'SISTA VARVET!' : `VARV ${k.lap + 1}`, 'info'); if (last) audio.tempo(1.13); } }
      else if (e !== 'pad') { audio.sfx(e); if (e.startsWith('charge')) navigator.vibrate?.(12); }
    }
    k.events = [];
  }

  // ---------------------------------------------------------------- step
  private find(id: string) { const r = this.runners.find(q => q.id === id); return r && !r.gone ? { s: r.s, d: r.d, x: r.vis.x, z: r.vis.z } : undefined; }
  private step(inp: Controls) {
    const t = this.time, hum = Math.max(...this.runners.filter(r => !r.bot && !r.gone && r.fin === null).map(r => r.dist), -1e9);
    for (const { e } of this.ents.values()) e.step(DT, id => this.find(id));
    for (const [id, q] of this.ents) if (q.e.dead) this.removeEntity(id, false);
    const danger = [...this.ents.values()].filter(q => !q.e.moving).map(q => q.e);
    for (const r of this.runners) {
      const k = r.kart; if (!k) continue;
      r.px = k.x; r.py = k.y; r.pz = k.z; r.ph = k.h;
      const auto = r !== this.me || r.fin !== null || this.autopilot;
      if (r.bot && hum > -1e8) k.topSpeed = clamp(0.89 + (hum - k.dist) / 900, 0.8, 1);
      const c = auto ? r.brain!.think(DT, t, danger) : inp;
      k.step(c, DT, t);
      if (k.roulette > 0) { k.roulette -= DT; if (k.roulette <= 0 && r === this.me) audio.sfx('gotitem'); }
      if (auto && k.item && k.roulette <= 0 && (r.brain!.itemT -= DT) < 0 && r.fin === null) { this.useItem(r); r.brain!.itemT = 1.5 + this.rnd() * 3; }
      for (const o of this.runners) if (o !== r && !o.gone) k.collide(o.kart ?? o.vis, traits(o.char).mass);
      k.draft(this.runners.filter(o => o !== r && !o.gone).map(o => o.kart ?? o.vis), DT);
      if (r.fin === null) this.interact(r);
      r.dist = k.dist; r.s = k.s; r.d = k.d;
      if (r.fin === null && k.dist >= this.def.laps * this.track.length) this.finish(r);
      this.events(r);
    }
  }
  private finish(r: Runner) {
    r.fin = Math.round((this.time - (r.dist - this.def.laps * this.track.length) / Math.max(5, r.kart!.speed)) * 1000);
    this.hooks.send({ t: 'fin', id: r.id, time: r.fin });
    if (!r.bot) this.firstFin ??= this.time;
    if (r !== this.me) return;
    const p = this.place(r); r.kart!.dark = 0; audio.sfx('finish'); audio.tempo(1); this.fx.burst('confetti', r.kart!.x, r.kart!.y + 2, r.kart!.z);
    this.hooks.banner(p === 1 ? 'FÖRST I KASSAN!' : `${p}:A I KASSAN`, p <= 3 ? 'good' : 'info');
  }
  /** Without a connection the host cannot know who has finished. */
  holdUntil = 0;
  private checkOver() {
    if (this.over || !this.host || performance.now() < this.holdUntil) return;
    const hum = this.runners.filter(r => !r.bot && !r.gone);
    const done = hum.every(r => r.fin !== null), since = this.firstFin === null ? 0 : this.time - this.firstFin;
    if (!(done && since > 3.5) && since < 35 && this.time < 420) return;
    this.over = true;
    const goal = this.def.laps * this.track.length;
    for (const r of this.runners) if (r.bot && r.fin === null) r.fin = Math.round((this.time + (goal - r.dist) / 21) * 1000); // still on the way: estimate
    this.hooks.finished(this.ranking().map((r, i) => ({ id: r.id, name: r.name, char: r.char, bot: r.bot, place: i + 1, time: r.fin, lists: r.round })));
  }

  /** time = race clock in seconds (negative before the start). */
  frame(time: number, dt: number, inp: Controls) {
    const n = Math.ceil(-time);
    if (time < 0 && n <= 3 && n < this.count) { this.count = n; this.hooks.countdown(n as 1 | 2 | 3); audio.sfx('count'); }
    if (time >= 0 && this.count > 0) {
      this.count = 0; this.hooks.countdown(0); audio.sfx('go');
      if (this.held > 0.08 && this.held < 0.95) { this.me.kart!.addBoost(this.me.kart!.own.start); this.hooks.banner('RIVSTART!', 'good'); }
    }
    if (time - this.time > 0.5 && this.time > -90 && time > 0) this.catchUp(time);
    this.held = time < 0 && inp.drift ? this.held + dt : time < 0 ? 0 : this.held;
    this.time = time;
    if (time >= 0) {
      if (inp.item && !this.itemHeld && this.me.fin === null) this.useItem(this.me);
      this.itemHeld = inp.item;
      this.acc = Math.min(0.2, this.acc + dt);
      while (this.acc >= DT) { this.acc -= DT; this.step(inp); }
      this.checkOver();
    }
    if ((this.sendT += dt) >= SEND) { this.sendT %= SEND; this.sendState(); }
    this.present(dt);
  }
  private held = 0;
  /** Phone was locked or in another app: run the missed time without drawing. Our own cart waits politely. */
  catchUp(time: number) {
    if (this.host && this.time > 0 && time - this.time > 2) this.holdUntil = Math.max(this.holdUntil, performance.now() + 4000); // somebody may have finished meanwhile
    const from = Math.max(0, this.time, time - 60); let n = Math.floor((time - from) / DT);
    for (let t = from; n-- > 0; ) { t += DT; this.time = t; this.step({ steer: 0, drift: false, brake: this.me.kart!.speed > 0.5, item: false }); }
    this.time = Math.max(this.time, time); this.acc = 0; this.checkOver();
    if (this.count > 0 && time >= 0) this.count = 0;
    this.sendState();
  }

  private sendState() {
    const r2 = (v: number) => Math.round(v * 100) / 100, k: any[] = [];
    for (const r of this.runners) if (r.kart) {
      const q = r.kart, f = +q.air | +q.shield << 1 | +q.rush << 2 | +q.trick << 3 | +q.slowed << 4 | +q.trip << 5;
      k.push([r.id, r2(q.x), r2(q.y), r2(q.z), r2(q.h % (Math.PI * 2)), r2(q.speed), r2(q.steer), q.drift, q.level, f, r2(q.spin), r2(q.boost), r2(q.dist), q.goods.map(g => GOODS.indexOf(g)).join(''), q.item && q.roulette <= 0 ? ITEMS.indexOf(q.item) : -1, r2(q.slope)]);
    }
    this.hooks.send({ t: 'k', at: Math.round(this.time * 1000) / 1000, k }, true);
  }

  private present(dt: number) {
    const a = this.acc / DT;
    for (const r of this.runners) {
      if (r.gone) continue;
      if (r.kart) {
        const k = r.kart; r.vis = this.copy(k);
        if (this.time >= 0) { r.vis.x = r.px + (k.x - r.px) * a; r.vis.y = r.py + (k.y - r.py) * a; r.vis.z = r.pz + (k.z - r.pz) * a; r.vis.h = r.ph + angDiff(k.h, r.ph) * a; }
        if (k.roulette > 0) r.vis.item = null;
      } else this.interpolate(r, dt);
      r.view.update(r.vis, dt, this.time); this.fx.kart(r.vis, dt);
    }
    this.declutter();
    for (const { e, view } of this.ents.values()) view.update(e, dt);
    this.world.setBoxes(this.boxes.map(t => t <= this.time));
    this.world.update(this.time, dt);
    const me = this.me.kart!;
    this.flash += ((me.dark > 0 ? 1 : 0) - this.flash) * Math.min(1, dt * 6); this.world.setDark(this.flash); (this.scene.fog as THREE.Fog).color.set(this.world.fog.color);
    this.updateCamera(dt); this.fx.update(dt, this.camera);
    audio.engine(this.over ? null : { speed: Math.abs(me.speed), drift: !!me.drift && !me.air, level: me.level, slowed: me.slowed, air: me.air });
  }
  /** Name labels: steady size, only the nearest few ahead, never on top of each other. Real players first. */
  private declutter() {
    const c = this.camera.position, shown: THREE.Vector3[] = [], v = new THREE.Vector3();
    const near = this.runners.filter(r => r !== this.me && !r.gone).map(r => ({ r, q: Math.hypot(r.vis.x - c.x, r.vis.z - c.z) })).sort((a, b) => +a.r.bot - +b.r.bot || a.q - b.q);
    for (const { r, q } of near) {
      // Nobody between the camera and our own cart. A little slack so that carts do not flicker in and out.
      r.view.root.visible = q > (this.camera.aspect < 1 ? 6 : 5) + (r.view.root.visible ? 0 : 0.6);
      const l = r.view.root.children.find(o => (o as THREE.Sprite).isSprite); if (!l) continue;
      const base = (l.userData.base ??= l.scale.clone()) as THREE.Vector3;
      l.scale.copy(base).multiplyScalar(clamp(q / 13, 0.3, 1.2));
      v.set(r.vis.x, r.vis.y + 3, r.vis.z).project(this.camera);
      const w = this.camera.aspect < 1 ? 0.42 : 0.2;
      l.visible = this.time > 2 && q > 5 && q < (r.bot ? 32 : 70) && v.z < 1 && shown.length < 3 && !shown.some(o => Math.abs(o.x - v.x) < w && Math.abs(o.y - v.y) < 0.07);
      if (l.visible) shown.push(v.clone());
    }
  }
  private interpolate(r: Runner, dt: number) {
    const S = r.snaps; if (!S.length) return;
    const t = this.time - DELAY; let i = S.length - 1; while (i > 0 && S[i].t > t) i--;
    const a = S[i], b = S[i + 1]; let v: KartVisual;
    if (b && t >= a.t) {
      const f = (t - a.t) / (b.t - a.t), m = (p: number, q: number) => p + (q - p) * f;
      v = { ...a, x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), h: a.h + angDiff(b.h, a.h) * f, speed: m(a.speed, b.speed), steer: m(a.steer, b.steer) }; r.dist = m(a.dist, b.dist);
    } else { const e = clamp(t - a.t, 0, 0.3); v = { ...a, x: a.x + Math.sin(a.h) * a.speed * e, z: a.z + Math.cos(a.h) * a.speed * e }; r.dist = a.dist + a.speed * e; }
    // Ease out small network jumps, but do not smear a respawn.
    const o = r.vis, gap = Math.hypot(v.x - o.x, v.z - o.z), q = gap > 8 ? 1 : 1 - Math.exp(-22 * dt);
    r.vis = { ...v, x: o.x + (v.x - o.x) * q, y: o.y + (v.y - o.y) * q, z: o.z + (v.z - o.z) * q, h: o.h + angDiff(v.h, o.h) * q };
    const L = this.track.length, p = this.track.project(r.vis.x, r.vis.z, Math.floor((((r.dist % L) + L) % L) / this.track.step) % this.track.n); r.s = p.s; r.d = p.d;
  }

  private updateCamera(dt: number, snap = false) {
    const v = this.me.vis, k = this.me.kart!, C = this.cam, e = (r: number) => (snap ? 1 : 1 - Math.exp(-r * dt));
    const port = this.camera.aspect < 1, done = this.me.fin !== null;
    // Look where the cart is going and a little into the coming bend: a phone held upright shows very little to the sides.
    const go = v.h + angDiff(k.travel, k.h), peek = clamp(angDiff(this.track.at(k.s + 6 + Math.abs(k.speed) * 0.45).h, go), -0.5, 0.5) * (k.wrongWay || k.spin > 0 || k.speed < 4 ? 0 : port ? 0.8 : 0.35);
    const goal = done ? v.h + this.time * 0.5 : go + peek;
    C.h += angDiff(goal, C.h) * e(done ? 2 : k.spin > 0 ? 2 : 7);
    C.y += (v.y - C.y) * e(9); C.kick = Math.max(0, C.kick - dt * 1.6); C.shake = Math.max(0, C.shake - dt * 1.8);
    const back = (port ? 7.2 : 6.2) + C.kick * 0.9, up = port ? 4.7 : 3.5, sx = Math.sin(C.h), cz = Math.cos(C.h);
    const j = () => (Math.random() - 0.5) * C.shake;
    this.camera.position.set(v.x - sx * back + j(), C.y + up + j(), v.z - cz * back + j());
    this.camera.lookAt(v.x + sx * 9, C.y + (port ? 0.9 : 0.8), v.z + cz * 9);
    const fov = (port ? 72 : 58) + C.kick * 9 + (k.rush ? 4 : 0);
    if (Math.abs(fov - this.camera.fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * e(8); this.camera.updateProjectionMatrix(); }
  }

  hud(): HudState {
    const k = this.me.kart!, r = this.me, list = this.listFor(r.round), lv = [0, ...T.charge, T.charge[2]];
    this.wrongT = k.wrongWay ? this.wrongT + 1 / 60 : 0;
    return {
      place: this.place(r), count: this.runners.filter(q => !q.gone).length, lap: Math.min(this.def.laps, k.lap + 1), laps: this.def.laps,
      timeMs: Math.max(0, r.fin ?? this.time * 1000), item: k.item, itemCount: k.itemCount, rolling: k.roulette > 0,
      driftLevel: k.level, driftCharge: k.drift ? (k.level === 3 ? 1 : clamp((k.charge - lv[k.level]) / (lv[k.level + 1] - lv[k.level]), 0, 1)) : 0,
      list: list.map(good => ({ good, got: r.got.has(good) })), wrongWay: this.wrongT > 0.8, dark: this.flash, speed: Math.abs(k.speed) / 24,
      map: this.runners.filter(q => !q.gone).map(q => ({ id: q.id, u: q.s / this.track.length, x: q.vis.x, z: q.vis.z, char: q.char, me: q === r })),
    };
  }
  dispose() {
    audio.engine(null); audio.tempo(1); this.fx.dispose();
    for (const id of [...this.ents.keys()]) this.removeEntity(id, false);
    for (const r of this.runners) { this.scene.remove(r.view.root); r.view.dispose(); }
    this.world.dispose(); this.scene.clear();
  }
}
