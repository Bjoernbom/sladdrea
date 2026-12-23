import { traits } from './sim/stats';
import * as THREE from 'three';
import { BALL, DOOR, HAPPENINGS, LASTS, WARN, WHEN, ballAt, discount, doorPlace, live, planned, type Happening } from './sim/happenings';
import { createHappeningView, type HappeningView } from './render/happenings';
import type { CharId, HappeningKind, Controls, Spell, Tally, EntityVisual, GoodId, HudState, ItemId, KartVisual, ResultRow, TrackDef } from './shared/types';
import { Kart, T, clamp } from './sim/kart';
import { Bot } from './sim/bot';
import { Entity, GIFT, drawItem, rng, type Spawn } from './sim/items';
import { Track, angDiff } from './sim/track';
import { nextAisle } from './sim/aisles';
import { buildWorld, type WorldView } from './render/world';
import { createEntityView, createKartView, type KartView } from './render/karts';
import { Fx } from './render/fx';
import { CHAR_COLOR, GOOD_NAME, ITEM_NAME, SUPER_NAME } from './render/icons';
import { noTally } from './awards';
import type { Moment } from './ui/pa';
import { audio } from './audio/audio';

export interface GridEntry { id: string; name: string; char: CharId; bot: boolean }
export interface RaceHooks {
  send(msg: any, fast?: boolean): void;
  finished(rows: Omit<ResultRow, 'gained' | 'points'>[], tally: Record<string, Tally>): void;  // host/solo only
  banner(text: string, tone?: 'good' | 'bad' | 'info', hold?: boolean): void;   // hold: others may not push it away at once
  feed(text: string): void;
  countdown(n: 3 | 2 | 1 | 0): void;
  pa(moment: Moment, name?: string): void;   // the store loudspeaker
}
const DT = 1 / 60, DELAY = 0.13, SEND = 1 / 15;
const GOODS: GoodId[] = ['lamp', 'plant', 'chair', 'pillow', 'sofa', 'bed', 'table', 'shelf'];
const ITEMS: ItemId[] = ['coffee', 'coffee3', 'meatball', 'pillow', 'vacuum', 'rug', 'flatpack', 'bubble', 'lamp', 'rush'];
const SPELLS: Spell[] = ['tangle', 'wobble', 'receipt', 'ghost', 'notice'];
const THINGS: EntityVisual['type'][] = ['meatball', 'pillow', 'vacuum', 'rug', 'flatpack', 'ball', 'gift', 'ramp'];
/** How many metres away the tricks reach, and how long they last. */
const REACH = { garn: 60, semester: 35, motion: 28 }, LAST = { tangle: 2.2, wobble: 3, notice: 3.5, receipt: 14, ghost: 5 };
/** Shouted when it begins. */
const CALL: Record<HappeningKind, string> = { rea: 'BLIXTREA!', boll: 'AKTA KÖTTBULLEN!', dorr: 'GENVÄG! KÖR GENOM DÖRREN!', paket: 'DU FICK ETT PAKET!', bona: 'HALT GOLV!' };
const COLS = [-0.6, -0.2, 0.2, 0.6];
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

interface Snap extends KartVisual { t: number; dist: number }
interface Runner {
  id: string; name: string; char: CharId; bot: boolean;
  kart: Kart | null; brain: Bot | null;              // set for karts simulated here
  snaps: Snap[]; vis: KartVisual; view: KartView;
  px: number; py: number; pz: number; ph: number;    // previous step, for render interpolation
  dist: number; s: number; d: number; fin: number | null; gone: boolean;
  round: number; got: Set<GoodId>; last: string | null; tricks: number; trickT: number; receipt: number; tally: Tally; was: { spin: boolean; level: number; boost: number; low: number }; spot: number; leapt?: number; // spot = where the last list was completed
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
  private acc = 0; private sendT = 0; private nextId = 0; private count = 4; private itemHeld = false; private trickHeld = false;
  private cam = { h: 0, x: 0, y: 0, z: 0, shake: 0, kick: 0 };
  private rnd: () => number; private firstFin: number | null = null; private reported = false;
  private flash = 0; private wrongT = 0; private lastLap = 0;
  /** What the store is up to. Never more than one at a time. met = has the meatball behind them. */
  private happens: { h: Happening; view: HappeningView; begun: boolean; near: Map<string, number>; used: Set<string>; met: Set<string> }[] = []; private plan: HappeningKind[]; private planned = 0;
  time = -99;

  constructor(readonly def: TrackDef, private seed: number, grid: GridEntry[], private meId: string, private host: boolean, private hooks: RaceHooks) {
    this.track = new Track(def); this.rnd = rng(seed ^ (host ? 77 : grid.findIndex(g => g.id === meId) * 991));
    this.world = buildWorld(this.track);
    this.scene.add(this.world.group); this.scene.background = this.world.background;
    this.scene.fog = new THREE.Fog(this.world.fog.color, this.world.fog.near, this.world.fog.far);
    this.fx = new Fx(this.scene);
    this.plan = planned(seed);
    this.boxes = def.boxes.flatMap(() => [0, 0, 0, 0]);
    grid.forEach((g, i) => {
      const own = g.id === meId || (g.bot && host), view = createKartView(g.char), k = new Kart(g.id, g.char, this.track);
      k.assist = g.bot ? 0 : 1;
      k.place(-5 - Math.floor(i / 2) * 4.2 - (i % 2) * 2, i % 2 ? 2.6 : -2.6);
      view.setLabel(g.id === meId || g.bot ? null : g.name); this.scene.add(view.root);
      const vis = this.copy(k);
      this.runners.push({ ...g, kart: own ? k : null, brain: own ? new Bot(k, g.bot ? 0.45 + 0.5 * this.rnd() : 0.8, this.rnd) : null, snaps: [], vis, view,
        px: k.x, py: k.y, pz: k.z, ph: k.h, dist: k.dist, s: k.s, d: k.d, fin: null, gone: false, round: 0, got: new Set(), last: null, spot: -1, tricks: 0, trickT: 0, receipt: 0, tally: noTally(), was: { spin: false, level: 0, boost: 0, low: 0 } });
    });
    this.me = this.runners.find(r => r.id === meId)!;
    this.world.setBoxes(this.boxes.map(() => true)); this.showGoods();
    const k = this.me.kart!; this.cam.h = k.h; this.cam.x = k.x; this.cam.y = k.y; this.cam.z = k.z;
    this.updateCamera(1, true);
  }

  private copy(k: KartVisual): KartVisual {
    return { id: k.id, x: k.x, y: k.y, z: k.z, h: k.h, speed: k.speed, steer: k.steer, drift: k.drift, level: k.level, air: k.air, slope: k.slope, spin: k.spin, boost: k.boost, shield: k.shield, rush: k.rush, trick: k.trick, slowed: k.slowed, trip: k.trip, goods: k.goods, item: k.item, charged: k.charged, spell: k.spell };
  }
  /** More shopping lists than this nobody can have completed yet, however fast. Counted by the clock, since positions may be missing after a lost connection. */
  private maxLists(r: Runner) { const n = Math.min(this.def.laps + 0.1, this.time * 40 / this.track.length + 1) * this.def.goods.length; return r.char === 'projekt' ? Math.floor(n / 2) + 1 : Math.floor(n / 3); }   // one trick fetches things by itself
  private listFor(round: number): GoodId[] {
    const r = rng(this.seed + round * 101), pool = [...GOODS], out: GoodId[] = [];
    while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  }
  private onGrid = true;
  private showGoods() {
    const l = this.listFor(this.me.round);
    const L = this.track.length; this.onGrid = this.me.kart!.dist < 0;   // what stands among the carts on the grid waits until they have left, and cannot be fetched there
    this.world.setGoods(this.def.goods.map((g, i) => (this.me.got.has(l[i % 3]) || (this.onGrid && g.u * L > L - 30) ? null : l[i % 3])));
  }
  ranking() { return [...this.runners].filter(r => !r.gone).sort((a, b) => (a.fin ?? 1e9) - (b.fin ?? 1e9) || b.dist - a.dist); }
  private place(r: Runner) { return this.ranking().indexOf(r) + 1; }

  // ---------------------------------------------------------------- messages
  receive(from: string, m: any, fromHost: boolean) {
    if (m.rs !== undefined && m.rs !== this.seed) return;   // kept back by a dead connection, from a race that is over
    const age = num(m.at) ? Math.max(0, this.time - m.at) : 0, late = age > 1.5;   // old tricks are counted but no longer strike
    const allowed = (id: unknown) => { const r = this.runners.find(q => q.id === id); return r && !r.kart && (r.id === from || (r.bot && fromHost)) ? r : null; };
    if (m.t === 'k' && num(m.at) && Array.isArray(m.k)) {
      for (const a of m.k.slice(0, 8)) {
        if (!Array.isArray(a)) continue;
        const r = allowed(a[0]); if (!r || !this.sane(a, m.at)) continue;
        const last = r.snaps[r.snaps.length - 1]; if (last && m.at <= last.t) continue;
        const f = a[9] | 0;
        r.snaps.push({ id: r.id, t: m.at, x: a[1], y: a[2], z: a[3], h: a[4], speed: a[5], steer: a[6], drift: Math.sign(a[7]) as -1 | 0 | 1, level: clamp(a[8] | 0, 0, 3) as 0 | 1 | 2 | 3,
          air: !!(f & 1), shield: !!(f & 2), rush: !!(f & 4), trick: !!(f & 8), slowed: !!(f & 16), trip: !!(f & 32), charged: !!(f & 64), spell: SPELLS[a[16]] ?? null, spin: a[10], boost: a[11], dist: a[12], slope: num(a[15]) ? a[15] : 0,
          goods: String(a[13] ?? '').slice(0, 3).split('').map(c => GOODS[+c]).filter(Boolean), item: ITEMS[a[14]] ?? null });
        if (r.snaps.length > 12) r.snaps.shift();
        if (performance.now() - this.drawn > 500) { const L = this.track.length; r.dist = a[12]; r.s = ((r.dist % L) + L) % L; }   // hidden page: nobody else moves them along
      }
    } else if (m.t === 'spawn' && m.sp && ['x', 'z', 'h', 's', 'd'].every(k => num(m.sp[k])) && ['x', 'z'].every(k => Math.abs(m.sp[k]) < 5000) && Math.abs(m.sp.d) < 40 && THINGS.includes(m.sp.type)) {
      if (allowed(m.sp.owner) && this.ents.size < 90) this.addEntity({ ...m.sp, id: String(m.sp.id).slice(0, 40), s: ((m.sp.s % this.track.length) + this.track.length) % this.track.length });
    } else if (m.t === 'gone') this.removeEntity(String(m.id), true);
    else if (m.t === 'box' && num(m.i) && m.i in this.boxes) this.boxes[m.i] = this.time + 4;
    else if (m.t === 'list' && num(m.n)) { const r = allowed(m.id); if (r && r.fin === null && m.n === Math.floor(m.n) && m.n > r.round && m.n <= this.maxLists(r)) r.round = m.n; }
    else if (m.t === 'dark') { const r = allowed(m.id); if (r && !late) this.lightsOut(r); }
    else if (m.t === 'super' && Array.isArray(m.to)) { const r = allowed(m.id); if (r && r.fin === null && r.tricks < r.round) this.cast(r, m.to.slice(0, 8).map(String), age); }
    else if (m.t === 'event' && fromHost && HAPPENINGS.includes(m.kind) && ['at', 's', 'd'].every(k => num(m[k])) && Math.abs(m.at - this.time) < 120 && Math.abs(m.d) < 12 && this.planned < WHEN.length) { this.planned++; this.announce({ kind: m.kind, at: m.at, s: ((m.s % this.track.length) + this.track.length) % this.track.length, d: m.d }); }
    else if (m.t === 'refund') { const r = allowed(m.id), o = this.runners.find(q => q.id === m.to); if (r && o && r.receipt > this.time - age - 1) { r.receipt = 0; if (!late) this.refunded(r, o); } }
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
    if (what === 'receipt') { if (o && o !== v) o.tally.hits++; return; }   // everybody has already heard about it
    const n = what === 'gift' ? 'KLAPP' : ITEM_NAME[what as ItemId]; if (!n || (what !== 'gift' && !ITEMS.includes(what as ItemId))) return;
    if (o && o !== v) o.tally.hits++;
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
    else if (it === 'lamp') { this.lightsOut(r); this.hooks.send({ t: 'dark', id: r.id, at: this.time }); }
    else { k.rushT = 6; k.dark = 0; sfx('list'); }
    if (--k.itemCount <= 0) { k.item = null; k.itemCount = 0; }
  }

  // ---------------------------------------------------------------- super tricks
  private spawnAt(r: Runner, type: EntityVisual['type'], s: number, d: number) {
    const L = this.track.length; s = ((s % L) + L) % L; const p = this.track.pos(s, d);
    const sp: Spawn = { id: `${r.id}:${this.nextId++}`, type, owner: r.id, x: p.x, z: p.z, h: p.h, s, d, t: this.time };
    this.addEntity(sp); this.hooks.send({ t: 'spawn', sp });
  }
  /** Whoever a trick is aimed at. Chosen by the one who uses it, so that every phone agrees. */
  private aim(r: Runner): string[] {
    const others = this.runners.filter(q => q !== r && !q.gone && q.fin === null), gap = (q: Runner) => q.dist - r.dist;
    const near = (m: number) => others.filter(q => Math.abs(gap(q)) < m);
    if (r.char === 'garn') { const back = near(REACH.garn).filter(q => gap(q) < 0); return (back.length ? back : near(REACH.garn)).map(q => q.id); }   // nobody behind: throw it forwards
    if (r.char === 'semester') return near(REACH.semester).map(q => q.id);
    if (r.char === 'motion') return near(REACH.motion).filter(q => gap(q) < 0).map(q => q.id);
    if (r.char === 'tonaring') return others.sort((a, b) => b.dist - a.dist).slice(0, 1).map(q => q.id);
    return [];
  }
  /** Test only: tell the others that a list is done, so that the trick is accepted. */
  freeTrick() { this.hooks.send({ t: 'list', id: this.me.id, n: this.me.round }); this.showGoods(); }
  private useSuper(r: Runner) {
    const k = r.kart!; if (!k.charged || k.spin > 0 || r.fin !== null) return;
    k.charged = false; const to = this.aim(r), w = this.track.at(k.s).w;
    this.hooks.send({ t: 'super', id: r.id, to, at: this.time }); this.cast(r, to);
    if (r.char === 'rymling') for (let i = 0; i < 8; i++) this.spawnAt(r, 'ball', k.s - 4 - (i % 3) * 3.5 - this.rnd() * 2, (-0.88 + i * 0.25) * w);
    else if (r.char === 'inredare') for (const d of [-0.62, 0, 0.62]) this.spawnAt(r, 'flatpack', k.s - 4, d * w);
    else if (r.char === 'skruv') this.spawnAt(r, 'ramp', k.s + 13, clamp(k.d, -w + 2, w - 2));
    else if (r.char === 'tomte') {
      // Where the leader will be when they land, or the one closest behind when that is us. The last three are for whoever comes next.
      const on = this.ranking().filter(q => q.fin === null), aim = on[0] === r ? on[1] : on[0], v = aim ? (aim.kart ?? aim.vis).speed : 0, from = aim ? aim.s : k.s - 40;
      for (let i = 0; i < 9; i++) this.spawnAt(r, 'gift', from + v * [0.95, 1.15, 1.6][Math.floor(i / 3)] + this.rnd() * 2, (-0.62 + (i % 3) * 0.62 + (this.rnd() - 0.5) * 0.2) * w);
    }
    else if (r.char === 'projekt') { const next = this.listFor(r.round).find(g => !r.got.has(g)); if (next) this.collect(r, next, -1); k.addBoost(1.6); }
    else if (r.char === 'genvag') { k.ghostT = LAST.ghost; k.tangleT = k.wobbleT = k.noticeT = 0; k.addBoost(1); }
    else if (r.char === 'bulle') { k.shield = true; k.addBoost(1.3); k.tangleT = k.wobbleT = k.noticeT = 0; }
    else if (r.char === 'kvitto') { k.receiptT = LAST.receipt; k.addBoost(1); }
    else if (r.char === 'motion') k.addBoost(2);
    else k.addBoost(1.1);   // those that only bother others: never quite wasted, even with nobody near
    if (r.char === 'rymling' || r.char === 'inredare') k.addBoost(1.1);
  }
  /** Seen by everybody. Each phone does it to the carts it drives. */
  private cast(r: Runner, to: string[], age = 0) {
    r.tricks++; const v = r.vis, mine = r === this.me, near = Math.hypot(v.x - this.me.vis.x, v.z - this.me.vis.z) < 60;
    if (r.char === 'kvitto') r.receipt = this.time - age + LAST.receipt;
    if (age > 1.5) return;
    this.fx.burst('super', v.x, v.y + 1.2, v.z, CHAR_COLOR[r.char]);
    const extra = ({ rymling: 'balls', garn: 'yarn', semester: 'notes', tomte: 'gift' } as const)[r.char as 'garn']; if (extra) this.fx.burst(extra, v.x, v.y + 1.4, v.z);
    if (mine || near) audio.sfx(({ garn: 'yarn', semester: 'song', kvitto: 'receipt', tomte: 'gift' } as const)[r.char as 'garn'] ?? 'super', mine ? undefined : { vol: 0.5 });
    if (!mine) this.hooks.feed(`${r.name}: ${SUPER_NAME[r.char]}`); if (mine) { this.hooks.banner(`${SUPER_NAME[r.char]}!`, 'good'); navigator.vibrate?.([30, 40, 60]); }
    for (const q of this.runners) {
      const k = q.kart; if (!k || q === r || q.fin !== null || !to.includes(q.id)) continue;
      if (r.char === 'motion') { k.addBoost(1.2); if (q === this.me) this.hooks.banner('HÄNG PÅ!', 'good'); continue; }
      const kind = ({ garn: 'tangle', semester: 'wobble', tonaring: 'notice' } as Partial<Record<CharId, 'tangle' | 'wobble' | 'notice'>>)[r.char]; if (!kind) continue;
      if (k.refund()) { this.giveBack(q, r); continue; }
      if (k.curse(kind, LAST[kind]) && q === this.me) { audio.sfx(kind === 'notice' ? 'notice' : 'hit'); this.hooks.banner({ tangle: 'INTRASSLAD!', wobble: 'ALLSÅNG!', notice: 'DU HAR EN NOTIS' }[kind], 'bad'); }
    }
  }
  private giveBack(v: Runner, o: Runner) { v.receipt = 0; this.hooks.send({ t: 'refund', id: v.id, to: o.id, at: this.time }); this.refunded(v, o); }
  private refunded(v: Runner, o: Runner) {
    this.hooks.feed(`${v.name} lämnade tillbaka den till ${o.name}`);
    if (v === this.me) this.hooks.banner('ÖPPET KÖP!', 'good');
    if (o.kart && o.fin === null && o.kart.hit()) { v.tally.hits++; this.hooks.send({ t: 'hit', id: o.id, by: v.id, what: 'receipt' }); if (o === this.me) this.hooks.banner('RETUR TILL AVSÄNDAREN', 'bad'); }
  }
  /** Something from the list lands in the cart. spot = which pickup place it came from, -1 = none. */
  private collect(r: Runner, good: GoodId, spot: number) {
    const k = r.kart!, mine = r === this.me;
    r.got.add(good); k.goods = [...r.got]; k.addBoost(k.own.goods);
    if (r.got.size === 3) {
      r.got.clear(); r.round++; r.spot = spot; r.trickT = 1 + this.rnd() * 5; this.hooks.send({ t: 'list', id: r.id, n: r.round });
      if (k.charged) k.rushT = Math.max(k.rushT, 2.8); else k.addBoost(1.2);   // a trick already waiting: a rush instead
      if (spot >= 0 || r.char !== 'projekt') k.charged = true;   // a list that the trick itself finished does not pay for the next trick
      if (mine) { audio.sfx('list'); audio.sfx('ready'); this.hooks.banner('LISTAN KLAR! +1 POÄNG', 'good'); this.fx.burst('confetti', k.x, k.y + 1.5, k.z); this.hooks.pa('list', r.name); }
    } else if (mine) audio.sfx('good');
    if (mine) { this.fx.burst('pickup', k.x, k.y + 1, k.z); this.showGoods(); }
  }
  private giveItem(r: Runner) {
    const k = r.kart!, it = drawItem(this.place(r), this.runners.length, this.rnd());
    k.item = it; k.itemCount = it === 'coffee3' ? 3 : 1; k.roulette = k.own.open; if (r === this.me) audio.sfx('roulette'); if (r.brain) r.brain.itemT = 2 + this.rnd() * 5;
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
        if (!k.item) this.giveItem(r);
      });
    });
    if (mine && this.onGrid && k.dist >= 0) this.showGoods();
    const list = this.listFor(r.round);
    if (k.dist >= 0) this.def.goods.forEach((g, i) => {
      const s = g.u * L, good = list[i % 3], near = Math.abs(this.track.delta(k.s, s)) <= 1.5;
      if (!near) { if (r.spot === i) r.spot = -1; return; }
      if (r.spot === i || r.got.has(good)) return;
      const d = g.d * this.track.at(s).w; if (Math.abs(k.d - d) > 1.9) return;
      this.collect(r, good, i);
    });
    for (const [id, { e }] of this.ents) if (e.touches(k)) {
      const drop = () => { this.removeEntity(id, true); this.hooks.send({ t: 'gone', id }); };
      if (e.type === 'ramp') { if (k.launch() && mine) audio.sfx('trick'); continue; }
      if (e.type === 'gift' && e.age > GIFT.soft) { if (!k.item) { drop(); this.fx.burst('gift', e.x, e.y + 1, e.z); this.giveItem(r); } continue; }
      if (k.ghostT > 0) continue;
      const from = this.runners.find(q => q.id === e.owner);
      if (from && from !== r && k.refund()) { drop(); this.giveBack(r, from); continue; }
      if (e.type === 'ball') { drop(); if (!k.rush && !k.shield) { k.speed *= 0.62; k.knock((k.x - e.x) * 3, (k.z - e.z) * 3); k.events.push('bump'); } continue; }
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
      if (e === 'receipt') audio.sfx('receipt');
      else if (e === 'spin') { this.hooks.pa('crash', r.name); audio.sfx('hit'); this.cam.shake = 0.6; navigator.vibrate?.(120); }
      else if (e === 'bump') { audio.sfx('bump'); this.cam.shake = Math.max(this.cam.shake, 0.2); }
      else if (e === 'boost') { audio.sfx('boost'); this.cam.kick = 1; }
      else if (e === 'stumble') { audio.sfx('bump'); this.hooks.banner('HICK!', 'info'); }
      else if (e === 'draft') this.hooks.banner('DRAGSUG!', 'info');
      else if (e === 'lap') { if (k.lap > this.lastLap && k.lap < this.def.laps) { this.lastLap = k.lap; const last = k.lap === this.def.laps - 1; audio.sfx(last ? 'finallap' : 'lap'); this.hooks.pa(last ? 'lastlap' : 'midrace', this.ranking()[0]?.name); this.hooks.banner(last ? 'SISTA VARVET!' : `VARV ${k.lap + 1}`, 'info'); if (last) audio.tempo(1.13); } }
      else if (e !== 'pad') { audio.sfx(e); if (e.startsWith('charge')) navigator.vibrate?.(12); }
    }
    k.events = [];
  }

  // ---------------------------------------------------------------- what the store is up to
  /** Host only: is it time for something? */
  private happen() {
    const on = this.ranking().filter(r => r.fin === null), first = on[0]; if (performance.now() < this.holdUntil || this.until - this.time > 0.3) return;   // running to catch up: the others would hear of it too late
    if (this.planned >= WHEN.length || !first || this.time < 8) return;
    const far = first.dist / (this.def.laps * this.track.length); if (far > WHEN[this.planned] + 0.12) { this.planned++; return; }   // missed it: leave the last stretch alone
    if (far < WHEN[this.planned] || this.ranking().some(r => r.fin !== null)) return;
    if (this.happens.some(q => this.time < q.h.at + LASTS[q.h.kind] + 3)) return;
    this.force(this.plan[this.planned++]);
  }
  /** Decides where. The door opens in front of those who are behind, the meatball starts well ahead of the leader. */
  force(kind: HappeningKind) {
    const on = this.ranking().filter(r => r.fin === null), at = Math.round((this.time + WARN) * 100) / 100; if (!on.length) return;
    let s = on[0].dist + 24 * WARN + BALL.ahead, d = this.rnd() * 2 - 1;
    if (kind === 'dorr') {
      // In front of those who are behind, but not of the leader, and nobody may be carried across the finishing line.
      const L = this.track.length, side = this.rnd() < 0.5 ? -1 : 1, goal = this.def.laps * L, fits = (from: number) => {
        const p = doorPlace(this.track, from, side); if (!p) return null; const at = from + ((((p.s - from) % L) + L) % L);
        return (on.length < 2 || at < on[0].dist + 24 * WARN) && on.every(r => { const n = Math.ceil((r.dist - at) / L), next = at + n * L; return next > goal || next + DOOR.jump < goal; }) ? p : null;
      };
      let p: ReturnType<typeof fits> = null; for (let i = Math.floor(on.length * 0.6); i < on.length && !p; i++) p = fits(on[i].dist + 24 * WARN + 35);
      if (p) ({ s, d } = p); else kind = this.spare();
    }
    const h: Happening = { kind, at, s: Math.round((((s % this.track.length) + this.track.length) % this.track.length) * 100) / 100, d: Math.round(d * 100) / 100 };
    this.hooks.send({ t: 'event', ...h }); this.announce(h);
  }
  private announce(h: Happening) {
    if (Math.max(this.time, this.until) > h.at + LASTS[h.kind]) return;   // we were away
    const view = createHappeningView(h, this.track); this.scene.add(view.root);
    this.happens.push({ h, view, begun: false, near: new Map(), used: new Set(), met: new Set() });
    if (this.me.fin === null) {
      audio.sfx('warn'); this.hooks.pa(h.kind); const miss = h.kind === 'dorr' && !this.reach(h);
      // Where one has to aim, the shout comes now and is gone in time for the thing itself. The other two are called out when they begin.
      if (h.kind !== 'rea' && h.kind !== 'paket') this.hooks.banner(miss ? 'GENVÄG FÖR DEM BAKOM!' : CALL[h.kind], miss ? 'info' : h.kind === 'dorr' ? 'good' : 'bad', true);
    }
  }
  /** Instead of a door that fits nowhere: something that this race has not planned. */
  private spare() { return HAPPENINGS.find(k => k !== 'dorr' && !this.plan.includes(k))!; }
  private warmed: HappeningView[] = [];
  /** Puts the looks of what may happen in the scene while the pictures are prepared, so that nothing stutters later. */
  warm(prepare: () => void) {
    this.warmed = [...new Set<HappeningKind>([...this.plan, this.spare()])].map(kind => createHappeningView({ kind, at: 1e4, s: 40, d: 0 }, this.track));
    for (const v of this.warmed) this.scene.add(v.root); prepare(); for (const v of this.warmed) this.scene.remove(v.root);
  }
  private happening(kind: HappeningKind) { return this.happens.find(q => q.h.kind === kind && live(q.h, this.time)); }
  /** Can we get to the door before it closes? */
  private reach(h: Happening) { const g = this.track.delta(this.me.kart!.s, h.s); return g > 0 && g < 24 * (h.at + LASTS.dorr - Math.max(this.time, h.at)); }
  /** Before the carts move: what is in force right now. */
  private stepHappenings() {
    if (this.host && !this.over) this.happen();
    for (const q of [...this.happens]) {
      if (this.time > q.h.at + LASTS[q.h.kind] + 1) { this.scene.remove(q.view.root); q.view.dispose(); this.happens.splice(this.happens.indexOf(q), 1); continue; }
      if (q.begun || this.time < q.h.at) continue;
      q.begun = true; const now = Math.max(this.time, this.until), fresh = now < q.h.at + 1;
      if (this.me.fin === null && now < q.h.at + LASTS[q.h.kind]) {
        if (q.h.kind === 'rea' || q.h.kind === 'paket') this.hooks.banner(q.h.kind === 'paket' && this.me.kart!.item ? 'FULL VAGN: EXTRA FART!' : CALL[q.h.kind], 'good', true); if (fresh) audio.sfx(q.h.kind === 'boll' ? 'warn' : 'list'); }
      if (q.h.kind !== 'paket' || this.time > q.h.at + LASTS.paket) continue;
      for (const r of this.runners) if (r.kart && r.fin === null) { if (r.kart.item) r.kart.addBoost(1); else this.giveItem(r); this.fx.burst('gift', r.vis.x, r.vis.y + 1.6, r.vis.z); }
    }
    const sale = this.happening('rea'), wax = this.happening('bona'), order = sale ? this.ranking().filter(r => r.fin === null) : [];
    for (const r of this.runners) if (r.kart) {
      r.kart.sale = sale && r.fin === null ? discount(order.indexOf(r) + 1, order.length) : 1;
      r.kart.polish = wax && r.fin === null ? 1 : 0;
    }
  }
  /** The meatball and the door, for one of the carts driven here. */
  private meet(r: Runner) {
    const k = r.kart!, mine = r === this.me, boll = this.happening('boll'), dorr = this.happening('dorr');
    if (boll) {
      const b = ballAt(boll.h, this.time, this.track), gap = this.track.delta(k.s, b.s), side = Math.abs(k.d - b.d), level = Math.abs(k.y - b.y) < BALL.r * 1.6, was = boll.near.get(r.id) ?? 0;
      if (level && k.ghostT <= 0 && Math.hypot(k.x - b.x, k.z - b.z) < BALL.r + 0.7) {
        boll.used.add(r.id); const out = Math.sign(k.d - b.d) || 1, c = this.track.at(k.s);
        if (k.hit()) { k.knock(c.rx * out * 9, c.rz * out * 9); if (mine) this.hooks.banner('PLATT SOM EN PLÄTT', 'bad', true); }
      } else if (k.ghostT <= 0 && was > 0 && gap <= 0 && gap > -8 && level && side < BALL.r + 0.7 + BALL.dodge && !boll.used.has(r.id)) { boll.used.add(r.id); k.addBoost(1.2); if (mine) this.hooks.banner('NÄRA ÖGAT!', 'good'); }
      if (was > 0 && gap <= 0) boll.met.add(r.id);
      boll.near.set(r.id, Math.abs(gap) < 30 ? gap : 0);
    }
    if (dorr && !dorr.used.has(r.id) && k.spin <= 0 && k.speed > 3 && Math.abs(this.track.delta(k.s, dorr.h.s)) < 1.2 && Math.abs(k.d - dorr.h.d) < DOOR.half && Math.abs(k.y - this.track.ground(k.s, k.d)) < 3) {
      dorr.used.add(r.id); this.fx.burst('super', k.x, k.y + 1.2, k.z, 0x9b6bff); k.warp(dorr.h.s + DOOR.jump, k.d);
      r.px = k.x; r.py = k.y; r.pz = k.z; r.ph = k.h; this.fx.burst('super', k.x, k.y + 1.2, k.z, 0x9b6bff);
      if (mine) { this.cam.y = k.y; this.cam.h = k.h; this.cam.kick = 1; audio.sfx('super'); this.hooks.banner('GENOM LAGRET!', 'good', true); }
      else if (Math.hypot(k.x - this.me.vis.x, k.z - this.me.vis.z) < 60) this.hooks.feed(`${r.name} tog genvägen`);
    }
  }

  // ---------------------------------------------------------------- step
  private find(id: string) { const r = this.runners.find(q => q.id === id); return r && !r.gone ? { s: r.s, d: r.d, x: r.vis.x, z: r.vis.z } : undefined; }
  private step(inp: Controls) {
    const t = this.time, hum = Math.max(...this.runners.filter(r => !r.bot && !r.gone && r.fin === null).map(r => r.dist), -1e9);
    this.stepHappenings();
    for (const { e } of this.ents.values()) e.step(DT, id => this.find(id));
    for (const [id, q] of this.ents) if (q.e.dead) this.removeEntity(id, false);
    const boll = this.happening('boll'), goal = this.happening('dorr')?.h, ball = boll && { s: ballAt(boll.h, t, this.track).s, r: BALL.r, speed: BALL.speed, dAt: (sec: number) => ballAt(boll.h, t + sec, this.track).d }, danger = [...this.ents.values()].filter(q => !q.e.moving && q.e.type !== 'ramp' && !(q.e.type === 'gift' && q.e.age > GIFT.soft)).map(q => q.e);
    for (const r of this.runners) {
      const k = r.kart; if (!k) continue;
      r.px = k.x; r.py = k.y; r.pz = k.z; r.ph = k.h;
      const auto = r !== this.me || r.fin !== null || this.autopilot;
      if (r.bot && hum > -1e8) k.topSpeed = clamp(0.89 + (hum - k.dist) / 900, 0.8, 1);
      const c = auto ? r.brain!.think(DT, t, danger, goal, ball) : inp;
      k.step(c, DT, t);
      if (k.roulette > 0) { k.roulette -= DT; if (k.roulette <= 0 && r === this.me) audio.sfx('gotitem'); }
      if (auto && k.item && k.roulette <= 0 && (r.brain!.itemT -= DT) < 0 && r.fin === null) { this.useItem(r); r.brain!.itemT = 1.5 + this.rnd() * 3; }
      if (auto && k.charged && r.fin === null && (r.trickT -= DT) < 0) this.useSuper(r);
      for (const o of this.runners) if (o !== r && !o.gone && k.collide(o.kart ?? o.vis, traits(o.char).mass)) this.giveBack(r, o);
      k.draft(this.runners.filter(o => o !== r && !o.gone).map(o => o.kart ?? o.vis), DT);
      if (r.fin === null) { this.interact(r); this.meet(r); }
      r.dist = k.dist; r.s = k.s; r.d = k.d;
      if (r.fin === null && k.dist >= this.def.laps * this.track.length) this.finish(r);
      this.events(r);
    }
    if (this.host) this.takeNotes();
  }
  /** Notes for the prizes. Taken from what everybody can see, so phones and computers are judged alike. */
  private takeNotes() {
    const lap = this.track.length;
    // Of the others only what they have said lately counts: an old picture would go on flying for as long as they are away.
    const seen = (r: Runner) => { if (r.kart) return r.kart; const q = r.snaps[r.snaps.length - 1]; return q && this.time - q.t < 0.5 ? q : null; };
    const racing = this.runners.filter(r => !r.gone && r.fin === null), all = racing.every(seen), done = this.runners.filter(r => !r.gone).length - racing.length;
    for (const r of racing) {
      const v = seen(r), t = r.tally, w = r.was; if (!v) continue;
      const spin = v.spin > 0, at = ((v.dist % lap) + lap) % lap;
      if (spin && !w.spin) t.spin++; w.spin = spin;
      if (w.level === 3 && v.level === 0 && v.boost > w.boost) t.drift++; w.level = v.level; w.boost = v.boost;   // one that ended in a wall gave no boost
      if (v.air) t.air += DT; if (v.slowed) t.slow += DT;
      if (v.speed > 4 && Math.abs(angDiff(v.h, this.track.at(at).h)) > 2) t.wrong += DT;
      if (all && v.dist > lap * 0.5) w.low = Math.max(w.low, done + 1 + racing.filter(o => seen(o)!.dist > v.dist).length);
    }
  }
  private finish(r: Runner) {
    r.fin = Math.round((this.time - (r.dist - this.def.laps * this.track.length) / Math.max(5, r.kart!.speed)) * 1000);
    this.hooks.send({ t: 'fin', id: r.id, time: r.fin });
    if (!r.bot) this.firstFin ??= this.time;
    if (r !== this.me) return;
    const p = this.place(r); r.kart!.dark = 0; audio.sfx('finish'); audio.tempo(1); this.fx.burst('confetti', r.kart!.x, r.kart!.y + 2, r.kart!.z);
    this.hooks.pa('finish', r.name); this.hooks.banner(p === 1 ? 'FÖRST I KASSAN!' : `${p}:A I KASSAN`, p <= 3 ? 'good' : 'info', true);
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
    const order = this.ranking(), tally: Record<string, Tally> = {};
    order.forEach((r, i) => { tally[r.id] = { ...r.tally, lists: r.round, climb: Math.max(0, r.was.low - i - 1) }; });
    this.hooks.finished(order.map((r, i) => ({ id: r.id, name: r.name, char: r.char, bot: r.bot, place: i + 1, time: r.fin, lists: r.round })), tally);
  }

  /** time = race clock in seconds (negative before the start). */
  frame(time: number, dt: number, inp: Controls) {
    const n = Math.ceil(-time);
    if (time < 0 && n <= 3 && n < this.count) { this.count = n; this.hooks.countdown(n as 1 | 2 | 3); audio.sfx('count'); }
    if (time >= 0 && this.count > 0) {
      this.count = 0; this.hooks.countdown(0); audio.sfx('go'); setTimeout(() => { if (!this.over) this.hooks.pa('start'); }, 1500);
      if (this.held > 0.08 && this.held < 0.95) { this.me.kart!.addBoost(this.me.kart!.own.start); this.hooks.banner('RIVSTART!', 'good'); }
    }
    if (time - this.time > 0.5 && this.time > -90 && time > 0) this.catchUp(time);
    this.held = time < 0 && inp.drift ? this.held + dt : time < 0 ? 0 : this.held;
    this.time = time;
    if (time >= 0) {
      if (inp.item && !this.itemHeld && this.me.fin === null) this.useItem(this.me);
      this.itemHeld = inp.item;
      if (inp.trick && !this.trickHeld) this.useSuper(this.me);
      this.trickHeld = inp.trick;
      this.acc = Math.min(0.2, this.acc + dt);
      while (this.acc >= DT) { this.acc -= DT; this.step(inp); }
      this.checkOver();
    }
    if ((this.sendT += dt) >= SEND) { this.sendT %= SEND; this.sendState(); }
    this.present(dt);
  }
  private held = 0;
  /** Phone was locked or in another app: run the missed time without drawing. Our own cart waits politely. */
  private until = -99; private drawn = 0;   // where a catch-up is heading, and when we last drew a picture
  catchUp(time: number) {
    this.until = time;
    if (this.host && this.time > 0 && time - this.time > 2) this.holdUntil = Math.max(this.holdUntil, performance.now() + 4000); // somebody may have finished meanwhile
    const from = Math.max(0, this.time, time - 60); let n = Math.floor((time - from) / DT);
    for (let t = from; n-- > 0; ) { t += DT; this.time = t; this.step({ steer: 0, drift: false, brake: this.me.kart!.speed > 0.5, item: false, trick: false }); }
    this.time = Math.max(this.time, time); this.acc = 0; this.checkOver();
    if (this.count > 0 && time >= 0) this.count = 0;
    this.sendState();
  }

  private sendState() {
    const r2 = (v: number) => Math.round(v * 100) / 100, k: any[] = [];
    for (const r of this.runners) if (r.kart) {
      const q = r.kart, f = +q.air | +q.shield << 1 | +q.rush << 2 | +q.trick << 3 | +q.slowed << 4 | +q.trip << 5 | +q.charged << 6;
      k.push([r.id, r2(q.x), r2(q.y), r2(q.z), r2(q.h % (Math.PI * 2)), r2(q.speed), r2(q.steer), q.drift, q.level, f, r2(q.spin), r2(q.boost), r2(q.dist), q.goods.map(g => GOODS.indexOf(g)).join(''), q.item && q.roulette <= 0 ? ITEMS.indexOf(q.item) : -1, r2(q.slope), q.spell ? SPELLS.indexOf(q.spell) : -1]);
    }
    this.hooks.send({ t: 'k', at: Math.round(this.time * 1000) / 1000, k }, true);
  }

  private present(dt: number) {
    this.drawn = performance.now();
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
    for (const { h, view } of this.happens) view.update(this.time, dt, this.me.vis);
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
    const leap = (p: Snap, q: Snap) => q.dist - p.dist > (q.t - p.t) * 45 + 30;   // through the staff door: not along a straight line between the two
    if (i > 0 && leap(S[i - 1], a) && r.leapt !== a.t) {
      r.leapt = a.t; if (this.happening('dorr')) { for (const p of [S[i - 1], a]) this.fx.burst('super', p.x, p.y + 1.2, p.z, 0x9b6bff); if (Math.hypot(a.x - this.me.vis.x, a.z - this.me.vis.z) < 60) this.hooks.feed(`${r.name} tog genvägen`); }
    }
    if (b && !leap(a, b) && t >= a.t) {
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

  /** The shopping list with the aisle of the next place that has each thing. */
  private slip(r: Runner): Pick<HudState, 'list' | 'near'> {
    const L = this.track.length, list = this.listFor(r.round).map((good, i) => ({ good, got: r.got.has(good), at: r.got.has(good) || r.fin !== null ? null : nextAisle(this.def, L, i, Math.max(0, r.kart!.dist), this.def.laps * L, r.spot) }));
    const first = Math.min(...list.map(q => q.at?.left ?? Infinity));
    return { list: list.map(({ good, got, at }) => ({ good, got, aisle: at?.aisle ?? null, next: !!at && at.left === first })), near: r.kart!.dist > 0 && first < 60 };
  }
  hud(): HudState {
    const k = this.me.kart!, r = this.me, lv = [0, ...T.charge, T.charge[2]];
    this.wrongT = k.wrongWay ? this.wrongT + 1 / 60 : 0;
    return {
      place: this.place(r), count: this.runners.filter(q => !q.gone).length, lap: Math.min(this.def.laps, k.lap + 1), laps: this.def.laps,
      timeMs: Math.max(0, r.fin ?? this.time * 1000), item: k.item, itemCount: k.itemCount, rolling: k.roulette > 0,
      driftLevel: k.level, driftCharge: k.drift ? (k.level === 3 ? 1 : clamp((k.charge - lv[k.level]) / (lv[k.level + 1] - lv[k.level]), 0, 1)) : 0,
      ...this.slip(r), wrongWay: this.wrongT > 0.8, dark: this.flash, speed: Math.abs(k.speed) / 24,
      charged: k.charged && r.fin === null ? r.char : null, notice: clamp(k.noticeT / 0.4, 0, 1),
      event: this.happens.filter(q => r.fin === null && q.h.kind !== 'paket' && live(q.h, this.time) && !q.met.has(r.id) && (q.h.kind !== 'dorr' || (!q.used.has(r.id) && this.reach(q.h)))).map(q => ({ kind: q.h.kind, left: 1 - (this.time - q.h.at) / LASTS[q.h.kind] }))[0] ?? null,
      map: this.runners.filter(q => !q.gone).map(q => ({ id: q.id, u: q.s / this.track.length, x: q.vis.x, z: q.vis.z, char: q.char, me: q === r })),
    };
  }
  dispose() {
    audio.engine(null); audio.tempo(1); this.fx.dispose();
    for (const id of [...this.ents.keys()]) this.removeEntity(id, false);
    for (const q of this.happens) { this.scene.remove(q.view.root); q.view.dispose(); } this.happens = []; for (const v of this.warmed) v.dispose();
    for (const r of this.runners) { this.scene.remove(r.view.root); r.view.dispose(); }
    this.world.dispose(); this.scene.clear();
  }
}
