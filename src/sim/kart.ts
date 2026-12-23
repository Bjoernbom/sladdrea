import type { CharId, GoodId, ItemId, KartVisual, Spell } from '../shared/types';
import { Track, angDiff, wrap } from './track';
import { traits } from './stats';

/** All driving feel lives here. Metres, seconds, radians. */
export const T = {
  vmax: 24, accel: 1.15, brake: 26, reverse: -5,
  steerRate: 14, turn: 1.55,
  hopV: 3.7, gravity: 27,
  // Help for people (bots drive without it): how fast the cart straightens up along the road, how hard the edge pushes back.
  // Keep these low: tests/feel.test.ts checks that a resting thumb does not win races.
  align: 0.8, edge: 0.4,
  // Drift for people: neutral thumb = this share of the bend you are in plus a bit; inwards and outwards is added to that.
  driftFollow: 0.8, driftBase: 0.12, driftIn: 0.85, driftOut: 0.8,
  driftMin: 0.3, driftSpan: 1.5, driftSlide: 3.4, driftSpeed: 0.97,
  charge: [0.55, 1.2, 2.0] as const, boostTime: [0.65, 1.15, 1.9] as const,
  boostMul: 1.36, rushMul: 1.3, slowMul: 0.55,
  radius: 1.05, spinTime: 1.15, immune: 1.6,
};

export interface Input { steer: number; drift: boolean; brake: boolean }
export type KartEvent = 'hop' | 'land' | 'charge1' | 'charge2' | 'charge3' | 'boost' | 'bump' | 'trick' | 'spin' | 'shieldpop' | 'pad' | 'lap' | 'draft' | 'stumble' | 'receipt';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Kart implements KartVisual {
  x = 0; y = 0; z = 0; h = 0; speed = 0; steer = 0;
  drift: -1 | 0 | 1 = 0; level: 0 | 1 | 2 | 3 = 0; charge = 0;
  air = false; slope = 0; spin = 0; boost = 0; shield = false; rush = false; trick = false; slowed = false;
  goods: GoodId[] = []; item: ItemId | null = null;

  itemCount = 0; roulette = 0; rushT = 0; immune = 0; dark = 0;
  s = 0; d = 0; idx = -1; dist = 0;       // dist: metres driven since the start line, only ever counted continuously
  /** Super tricks: ready to use, and seconds left of what others (or we) have done to this cart. */
  charged = false; tangleT = 0; wobbleT = 0; noticeT = 0; receiptT = 0; ghostT = 0;
  get spell(): Spell | null { return this.ghostT > 0 ? 'ghost' : this.tangleT > 0 ? 'tangle' : this.wobbleT > 0 ? 'wobble' : this.noticeT > 0 ? 'notice' : this.receiptT > 0 ? 'receipt' : null; }
  finishT: number | null = null;
  events: KartEvent[] = [];
  private vy = 0; private hopping = false; private armed = 0; private held = false; private rampAir = false;
  private kx = 0; private kz = 0;         // knock-back velocity
  private slide = 0; private stuck = 0; private draftT = 0; private padCd = 0; private bumpCd = 0;
  topSpeed = 1;                           // rubber band for bots
  sale = 1; polish = 0;                   // what the store is up to: extra speed, and 0..1 how newly polished the floor is
  assist = 0;                             // 1 for people
  get trip() { return this.steps > 0; }
  private driftT = 0;
  /** Seconds left of a stumble. */ steps = 0; private stumbleT = 11; private stumbles = 0;

  readonly own: ReturnType<typeof traits>; // what this driver is good and bad at

  constructor(public id: string, public char: CharId, public track: Track) { this.own = traits(char); }

  place(s: number, d: number) {
    const p = this.track.pos(s, d);
    Object.assign(this, { x: p.x, y: p.y, z: p.z, h: p.h, speed: 0, air: false });
    const q = this.track.project(p.x, p.z);
    this.idx = q.i; this.s = q.s; this.d = q.d; this.dist = this.track.delta(0, q.s);
  }
  /** Where the cart is really going: the nose points into the bend while drifting. */
  get travel() { return this.h - Math.atan2(this.slide, Math.max(8, this.speed)); }
  get lap() { return Math.max(0, Math.floor(this.dist / this.track.length)); }
  get wrongWay() { return Math.abs(angDiff(this.h, this.track.at(this.s).h)) > 2 && this.speed > 4; }

  addBoost(t: number) { this.boost = Math.max(this.boost, t); this.events.push('boost'); }

  /** Returns true if the kart really spun. */
  hit(): boolean {
    if (this.rush || this.ghostT > 0 || this.immune > 0 || this.spin > 0) return false;
    if (this.shield) { this.shield = false; this.immune = 0.7; this.events.push('shieldpop'); return false; }
    this.spin = T.spinTime * this.own.spin; this.immune = this.spin + T.immune; this.boost = 0; this.steps = 0; this.endDrift(false);
    this.speed *= 0.35; this.events.push('spin');
    return true;
  }

  /** Kvittogubben's receipt: true if this blow goes back to whoever dealt it. */
  refund(): boolean {
    if (this.receiptT <= 0 || this.rush || this.immune > 0 || this.spin > 0) return false;
    this.receiptT = 0; this.immune = 1; this.events.push('receipt'); return true;
  }
  /** Somebody else's super trick. True if it took hold. */
  curse(what: 'tangle' | 'wobble' | 'notice', t: number): boolean {
    if (this.rush || this.ghostT > 0 || this.immune > 0 || this.spin > 0) return false;
    if (this.shield) { this.shield = false; this.immune = 0.7; this.events.push('shieldpop'); return false; }
    if (what === 'tangle') { this.tangleT = t; this.endDrift(false); } else if (what === 'wobble') this.wobbleT = t; else this.noticeT = t;
    return true;
  }
  /** Up a home-made ramp. */
  launch(): boolean {
    if ((this.air && !this.hopping) || this.spin > 0 || this.speed < 6) return false;
    this.vy = 9; this.air = true; this.hopping = false; this.rampAir = true; this.armed = 0; this.addBoost(1.9); return true;
  }

  private endDrift(reward: boolean) {
    if (reward && this.level > 0) this.addBoost(T.boostTime[this.level - 1] * (this.level === 3 ? this.own.big : 1));
    this.drift = 0; this.level = 0; this.charge = 0;
  }

  step(inp: Input, dt: number, time: number) {
    const tr = this.track, road = tr.at(this.s);
    for (const k of ['spin', 'boost', 'rushT', 'immune', 'dark', 'padCd', 'bumpCd', 'tangleT', 'wobbleT', 'noticeT', 'receiptT', 'ghostT'] as const) (this as any)[k] = Math.max(0, (this as any)[k] - dt);
    this.rush = this.rushT > 0;

    // --- what is under the wheels ---
    let slip = 0, slow = Math.abs(this.d) > road.w, belt = 0;
    if (!this.air) for (const f of tr.def.features) {
      if (f.kind === 'post' || f.kind === 'mover' || f.kind === 'ramp') continue;
      if (!tr.inside(f, this.s, this.d)) continue;
      if (f.kind === 'boost') { if (!this.padCd) { this.padCd = 0.5; this.addBoost(0.95); this.events.push('pad'); } }
      else if (f.kind === 'slip') slip = this.own.grip ? 0 : 1;
      else if (f.kind === 'slow') slow = true;
      else belt = f.push;
    }
    if (this.polish && !this.own.grip && !this.air && !this.rush) slip = Math.max(slip, this.drift ? this.polish : this.polish * 0.45);   // steering must still get you round
    this.slowed = slow && !this.air && !this.boost && !this.rush && !this.ghostT;

    // --- speed ---
    const target = T.vmax * this.own.speed * this.topSpeed * this.sale * (this.boost > 0 ? T.boostMul : 1) * (this.rush ? T.rushMul : 1) * (this.slowed ? 1 - (1 - T.slowMul) * this.own.loss * this.own.rough : 1) * (this.drift ? T.driftSpeed : 1)
      * (this.tangleT > 0 && !this.rush ? 0.62 : 1) * (this.wobbleT > 0 && !this.rush ? 0.88 : 1) * (this.noticeT > 0 && !this.assist ? 0.85 : 1);   // a computer has no screen to cover: it slows down instead
    if (this.spin > 0) this.speed *= Math.exp(-1.6 * dt);
    else if (inp.brake) this.speed = Math.max(T.reverse, this.speed - T.brake * dt);
    else {
      const k = this.speed > target ? (this.slowed ? 3.2 : 1.6) : this.boost > 0 || this.rush ? 5 : T.accel * this.own.accel;
      this.speed += (target - this.speed) * (1 - Math.exp(-k * dt));
    }

    if (this.own.stumble) this.stumble(dt);

    // --- steering and drift ---
    const see = tr.at(this.s + Math.max(0, this.speed) * 0.12), bend = see.k * this.speed;   // bend > 0 = the road turns right, rad/s at this speed
    const want = this.spin > 0 ? 0 : clamp(inp.steer + (this.wobbleT > 0 ? Math.sin(time * 6.5) * 0.6 : 0), -1, 1);
    this.steer += (want - this.steer) * (1 - Math.exp(-T.steerRate * dt));
    const press = inp.drift && !this.held;
    this.held = inp.drift;
    if (press && this.spin <= 0) {
      if (!this.air) { this.vy = T.hopV; this.air = true; this.hopping = true; this.rampAir = false; this.armed = 0.32; this.events.push('hop'); }
      else if (this.rampAir && !this.trick) { this.trick = true; this.events.push('trick'); }
    }
    if (!inp.drift) { if (this.drift) this.endDrift(true); this.armed = 0; }
    if (!this.air && this.armed > 0 && !this.drift && this.spin <= 0) {
      // The hop decides the direction. A short grace period after landing makes it forgiving on touch.
      if (Math.abs(this.steer) > 0.22 && this.speed > T.vmax * 0.45 && !this.tangleT) { this.drift = this.steer > 0 ? 1 : -1; this.charge = 0; this.level = 0; this.armed = 0; this.driftT = 0; }
      else if (!this.assist) this.armed = Math.max(0, this.armed - dt);   // people may hold SLADD early and steer when the bend comes
    }
    // Slipped the wrong way at the very start: follow the thumb instead of punishing it. In a bend that suits the drift it is only a correction.
    if (this.drift && this.assist && (this.driftT += dt) < 0.3 && want * this.drift < -0.5 && bend * this.drift < 0.15) { this.drift = this.drift > 0 ? -1 : 1; this.charge = 0; }
    if (this.drift && this.speed < T.vmax * 0.35) this.endDrift(false);

    // Road help. rel > 0 = going left of the road; it only counts when driving roughly along the road.
    const rel = angDiff(this.travel, see.h), along = this.assist * clamp((1.1 - Math.abs(rel)) / 0.4, 0, 1) * clamp(this.speed / 9, 0, 1);
    const out = clamp((Math.abs(this.d) - road.w * 0.55) / (road.w * 0.45), 0, 1), side = Math.sign(this.d);
    const edge = along * T.edge * out * clamp(0.5 - rel * side * 3, 0, 1) * -side;      // only while heading outwards
    let yaw: number;
    if (this.drift) {
      const into = (this.steer * this.drift + 1) / 2;                       // 0 = countersteer, 1 = full lock
      if (along > 0) {
        const st = this.steer * this.drift, own = Math.max(0, bend * this.drift);
        const free = T.driftMin + T.driftSpan * into, mid = T.driftBase + T.driftFollow * own + clamp(rel * this.drift, -0.3, 0.3) * 0.9;
        yaw = this.drift * (free + (clamp(mid + st * (st > 0 ? T.driftIn : T.driftOut), -0.25, 2.1) - free) * along) + edge;
      } else yaw = this.drift * (T.driftMin + T.driftSpan * into);
      // People charge in bends only: otherwise drifting down a straight would be free speed.
      if (!this.air) this.charge += dt * this.own.charge * (1 + 0.6 * this.polish) * (0.55 + 0.75 * into) * (this.assist ? clamp(bend * this.drift / 0.35, this.own.straight, 1) : 1);
      const lv = this.charge >= T.charge[2] ? 3 : this.charge >= T.charge[1] ? 2 : this.charge >= T.charge[0] ? 1 : 0;
      if (lv > this.level) { this.level = lv; this.events.push(`charge${lv}` as KartEvent); }
    } else yaw = this.steer * T.turn * clamp(Math.abs(this.speed) / 9, 0, 1) * Math.sign(this.speed || 1) * (this.air && !this.hopping ? 0.45 : 1);
    if (!this.drift && along > 0 && !(this.air && !this.hopping)) yaw += along * rel * T.align * (1 - 0.7 * Math.abs(this.steer)) + edge;
    if (slip && !this.drift) yaw *= 1 - 0.5 * slip;
    this.h -= yaw * dt;
    // The cart keeps sliding outwards while the nose points in: that is the drift feeling.
    const slideT = this.drift ? -this.drift * T.driftSlide * (1 + 0.7 * slip) : -this.steer * 4.5 * slip;
    const before = this.travel;
    this.slide += (slideT - this.slide) * (1 - Math.exp(-(6 - 4 * slip) * dt));
    // The nose swings, the path does not: neither starting nor letting go of a drift throws the cart sideways.
    if (this.assist && !slip) this.h += before - this.travel;

    // --- move ---
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    this.x += (sh * this.speed - ch * this.slide + road.tx * belt + this.kx) * dt;
    this.z += (ch * this.speed + sh * this.slide + road.tz * belt + this.kz) * dt;
    const kd = Math.exp(-5 * dt); this.kx *= kd; this.kz *= kd;
    this.posts(time);
    this.locate();
    this.walls();

    // --- height ---
    const g = tr.ground(this.s, this.d);
    if (this.air) {
      this.vy -= T.gravity * dt; this.y += this.vy * dt;
      if (this.y <= g && this.vy <= 1) {
        const hard = this.vy < -5; this.y = g; this.vy = 0; this.air = false; this.hopping = false;
        if (hard || this.trick) this.events.push('land');
        if (this.trick) { this.trick = false; this.addBoost(0.75); }
        this.rampAir = false;
      }
    } else {
      const drop = this.y - g;
      if (drop > 0.3) { this.air = true; this.rampAir = true; this.hopping = false; this.vy = clamp(this.vy, 2, 8.5); }
      else { this.vy = clamp((g - this.y) / dt, -10, 9); this.y = g; }
    }
    this.slope = this.air ? this.vy / 30 : clamp(this.vy / Math.max(6, this.speed), -0.4, 0.4);

    // --- never stay stuck ---
    this.stuck = Math.abs(this.speed) < 3 && this.spin <= 0 && !inp.brake ? this.stuck + dt : 0;
    if (this.stuck > 1.6 && this.speed < 3) this.rescue();
  }

  /** Trips to one side, loses a little speed, and catches up with a shove. Never in a bend that needs both hands. */
  private stumble(dt: number) {
    if (this.steps > 0 && (this.steps -= dt) <= 0) { this.steps = 0; this.addBoost(1); }
    if (this.speed < T.vmax * 0.6 || this.air || this.drift || this.spin > 0 || this.boost > 0 || Math.abs(this.steer) > 0.6) return;
    if ((this.stumbleT -= dt) > 0) return;
    const side = this.stumbles++ % 2 ? 1 : -1, c = this.track.at(this.s), to = Math.abs(this.d) > c.w * 0.4 ? -Math.sign(this.d) : side; // never into the wall
    this.stumbleT = 10 + (this.stumbles * 3.7) % 6; this.steps = 0.6; this.speed *= 0.85;
    this.knock(c.rx * to * 5, c.rz * to * 5); this.events.push('stumble');
  }

  rescue() {
    const c = this.track.at(this.s);
    this.x = c.x; this.z = c.z; this.y = c.y + 1.5; this.h = c.h; this.air = true; this.vy = 0; this.speed = 8; this.stuck = 0; this.immune = 1.5;
    this.kx = this.kz = this.slide = this.steps = 0; this.endDrift(false); this.locate();
  }

  /** In through one door and out through another, on along the road. */
  warp(s: number, d: number) {
    const p = this.track.pos(s, d); this.endDrift(false);
    Object.assign(this, { x: p.x, y: p.y, z: p.z, h: p.h, air: false }); this.hopping = this.rampAir = this.trick = false;
    this.vy = this.kx = this.kz = this.slide = this.steps = 0; this.spin = 0; this.immune = Math.max(this.immune, 1);
    this.idx = Math.floor(wrap(s, this.track.length) / this.track.step) % this.track.n; this.locate();   // the hint keeps us on the right storey
    this.speed = Math.max(this.speed, T.vmax); this.addBoost(1.2);
  }
  locate() {
    const q = this.track.project(this.x, this.z, this.idx), before = this.lap;
    this.dist += this.track.delta(this.s, q.s);
    this.idx = q.i; this.s = q.s; this.d = q.d;
    if (this.lap > before) this.events.push('lap');
  }

  private walls() {
    const c = this.track.at(this.s), lim = this.d > 0 ? c.w + c.sr - 0.8 : c.w + c.sl - 0.8;
    if (Math.abs(this.d) <= lim) return;
    const side = Math.sign(this.d), over = Math.abs(this.d) - lim;
    this.x -= c.rx * side * over; this.z -= c.rz * side * over; this.d = side * lim;
    const rel = angDiff(this.h, c.h);                      // >0 = pointing left
    const into = -Math.sin(rel) * side;                    // how much we drive into the wall
    if (into > 0.02 && this.speed > 0) {
      if (into > 0.3 && this.speed > 9 && !this.bumpCd) {
        this.bumpCd = 0.4;
        this.events.push('bump'); this.kx = -c.rx * side * 7 * into; this.kz = -c.rz * side * 7 * into;
        this.speed *= 1 - 0.4 * into * this.own.loss * this.own.crash; if (into > 0.7) this.endDrift(false);
      } else this.speed *= 0.992;
      const goal = Math.abs(rel) < Math.PI / 2 ? c.h : c.h + Math.PI;   // slide along the wall instead of sticking to it
      this.h += clamp(angDiff(goal, this.h), -1, 1) * 0.16;
    }
  }

  private posts(time: number) {
    if (this.ghostT > 0) return;
    for (const f of this.track.def.features) {
      if (f.kind !== 'post' && f.kind !== 'mover') continue;
      const s = f.u * this.track.length;
      if (Math.abs(this.track.delta(this.s, s)) > 8) continue;
      const m = f.kind === 'mover' ? this.track.mover(f, time) : this.track.pos(s, f.d * this.track.at(s).w);
      const dx = this.x - m.x, dz = this.z - m.z, q = Math.hypot(dx, dz) || 0.01, min = f.r + T.radius * 0.8;
      if (q >= min || Math.abs(this.y - m.y) > 2.2) continue;
      this.x += dx / q * (min - q); this.z += dz / q * (min - q);
      if (f.kind === 'mover' && !this.rush) { this.hit(); this.knock(dx / q * 6, dz / q * 6); }
      else if (this.speed > 6) {
        const head = -(Math.sin(this.h) * dx + Math.cos(this.h) * dz) / q;   // 1 = dead centre
        if (head > 0.2) { this.speed *= 1 - Math.min(0.75, 0.55 * this.own.loss * this.own.crash) * head; this.events.push('bump'); }
        this.knock(dx / q * 6, dz / q * 6);
      }
    }
  }
  knock(x: number, z: number) { this.kx += x; this.kz += z; const m = Math.hypot(this.kx, this.kz); if (m > 12) { this.kx *= 12 / m; this.kz *= 12 / m; } }

  /** Push away from another kart. Each client moves only the karts it owns. True if a ramming went back on the receipt. */
  collide(o: { x: number; y: number; z: number; rush: boolean; speed: number; spell?: Spell | null }, mass = 1): boolean {
    if (this.ghostT > 0 || o.spell === 'ghost') return false;
    const dx = this.x - o.x, dz = this.z - o.z, q = Math.hypot(dx, dz), min = T.radius * 1.85;
    if (q >= min || q < 0.001 || Math.abs(this.y - o.y) > 1.6) return false;
    const give = mass / (mass + this.own.mass);           // equal carts give way half each
    this.x += dx / q * (min - q) * give; this.z += dz / q * (min - q) * give;
    const back = o.rush && this.refund();
    if (back) { /* already dealt with */ } else if (o.rush && !this.rush) this.hit(); else if (Math.hypot(this.kx, this.kz) < 2) this.events.push('bump');
    this.knock(dx / q * 7 * give, dz / q * 7 * give); return back;
  }

  /** Slipstream: stay close behind somebody for a while and get pulled past. */
  draft(others: { x: number; z: number; h: number; speed: number }[], dt: number) {
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    const on = !this.air && !this.boost && this.speed > 18 && others.some(o => {
      const dx = o.x - this.x, dz = o.z - this.z, f = dx * sh + dz * ch;
      return f > 2.5 && f < 11 && Math.abs(dx * ch - dz * sh) < 1.5 && o.speed > 15 && Math.abs(angDiff(o.h, this.h)) < 0.5;
    });
    this.draftT = on ? this.draftT + dt : Math.max(0, this.draftT - 2 * dt);
    if (this.draftT > this.own.draft) { this.draftT = 0; this.addBoost(0.8); this.events.push('draft'); }
  }
}
export { clamp, wrap };
