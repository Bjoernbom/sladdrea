import type { EntityVisual, ItemId } from '../shared/types';
import { Track, angDiff } from './track';

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Weights for [leader, middle, last]. Behind = stronger help. */
const ODDS: Record<ItemId, [number, number, number]> = {
  rug: [30, 10, 0], flatpack: [26, 10, 0], bubble: [24, 12, 4], coffee: [12, 20, 10], meatball: [8, 20, 8],
  pillow: [0, 18, 16], coffee3: [0, 8, 24], lamp: [0, 5, 10], vacuum: [0, 3, 10], rush: [0, 2, 20],
};
export function drawItem(place: number, count: number, r: number): ItemId {
  const f = count > 1 ? (place - 1) / (count - 1) : 0.4;
  const w = (Object.keys(ODDS) as ItemId[]).map(k => {
    const [a, b, c] = ODDS[k];
    return [k, f < 0.5 ? a + (b - a) * f * 2 : b + (c - b) * (f - 0.5) * 2] as const;
  });
  let t = r * w.reduce((q, [, v]) => q + v, 0);
  for (const [k, v] of w) if ((t -= v) < 0) return k;
  return 'coffee';
}

export interface Spawn {
  id: string; type: EntityVisual['type']; owner: string;
  x: number; z: number; h: number; s: number; d: number; target?: string; t?: number;
}
const LIFE = { meatball: 6, pillow: 7, vacuum: 14, rug: 45, flatpack: 30, ball: 14, gift: 20, ramp: 12 };
export const HIT_R = { meatball: 1.75, pillow: 1.8, vacuum: 2.1, rug: 1.7, flatpack: 1.9, ball: 1.5, gift: 1.7, ramp: 2.4 };
/** A gift hurts while it lands. After that anybody may open it. */
export const GIFT = { land: 0.85, soft: 1.2 };

/** Runs identically on every client from the spawn message; only the victim decides that it was hit. */
export class Entity implements EntityVisual {
  id: string; type: EntityVisual['type']; owner: string; target?: string;
  x: number; y: number; z: number; h: number; s: number; d: number; age = 0; dead = false;
  private idx: number;
  constructor(sp: Spawn, private track: Track) {
    this.id = sp.id; this.type = sp.type; this.owner = sp.owner; this.target = sp.target;
    this.x = sp.x; this.z = sp.z; this.h = sp.h; this.s = sp.s; this.d = sp.d;
    this.idx = Math.floor(sp.s / track.step) % track.n; this.y = track.ground(sp.s, sp.d);
  }
  get moving() { return this.type === 'meatball' || this.type === 'pillow' || this.type === 'vacuum'; }

  step(dt: number, find: (id: string) => { s: number; d: number; x: number; z: number } | undefined) {
    this.age += dt;
    if (this.age > LIFE[this.type]) this.dead = true;
    if (!this.moving || this.dead) return;
    const tr = this.track;
    if (this.type === 'meatball') {
      this.x += Math.sin(this.h) * 37 * dt; this.z += Math.cos(this.h) * 37 * dt;
      const q = tr.project(this.x, this.z, this.idx), c = tr.at(q.s);
      this.idx = q.i; this.s = q.s; this.d = q.d;
      const lim = (q.d > 0 ? c.w + c.sr : c.w + c.sl) - 0.6;
      if (Math.abs(q.d) > lim) {
        const side = Math.sign(q.d); this.x -= c.rx * (q.d - side * lim); this.z -= c.rz * (q.d - side * lim); this.d = side * lim;
        if (-Math.sin(angDiff(this.h, c.h)) * side > 0) this.h = 2 * c.h - this.h;
      }
    } else {
      const v = this.type === 'pillow' ? 35 : 40, t = this.target ? find(this.target) : undefined;
      const gap = t ? tr.delta(this.s, t.s) : 999, c = tr.at(this.s);
      const k = this.type === 'vacuum' && !t ? 0 : 1;
      this.s = (this.s + v * dt * k / Math.max(0.6, 1 - this.d * c.k) + tr.length) % tr.length;
      const goal = t && gap > -4 && gap < 45 ? t.d : this.type === 'vacuum' ? Math.sin(this.age * 3) * c.w * 0.5 : this.d * 0.98;
      this.d += Math.max(-14 * dt, Math.min(14 * dt, goal - this.d));
      const p = tr.pos(this.s, this.d); this.x = p.x; this.z = p.z; this.h = p.h; this.idx = Math.floor(this.s / tr.step) % tr.n;
    }
    this.y = tr.ground(this.s, this.d);
  }

  /** The owner is safe for a moment after throwing. */
  touches(k: { id: string; x: number; y: number; z: number }) {
    if (this.type === 'gift' && this.age < (k.id === this.owner ? GIFT.soft : GIFT.land)) return false;
    if (this.type !== 'ramp' && this.type !== 'gift' && k.id === this.owner && this.age < (this.moving ? 0.9 : 1.2)) return false;
    if (this.type === 'vacuum' && this.target && k.id !== this.target) return false;
    return Math.hypot(k.x - this.x, k.z - this.z) < HIT_R[this.type] && Math.abs(k.y - this.y) < 1.7;
  }
}
