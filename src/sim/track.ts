import type { Feature, TrackDef } from '../shared/types';

export interface Proj { i: number; s: number; d: number }
export interface Sample {
  x: number; y: number; z: number;
  h: number;            // heading of the road
  tx: number; tz: number; // unit tangent
  rx: number; rz: number; // unit vector to the right
  w: number; sl: number; sr: number; // half width, shoulders
  k: number;            // curvature 1/m, + = turns right
  slope: number;        // dy/ds
}

export const wrap = (a: number, n: number) => ((a % n) + n) % n;
export const angDiff = (a: number, b: number) => {
  const d = wrap(a - b + Math.PI, Math.PI * 2) - Math.PI;
  return d;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Centripetal Catmull-Rom point for four scalars with knot times. */
function cr(p: number[], t: number[], u: number) {
  const L = (a: number, b: number, ta: number, tb: number) => ((tb - u) * a + (u - ta) * b) / (tb - ta);
  const a1 = L(p[0], p[1], t[0], t[1]), a2 = L(p[1], p[2], t[1], t[2]), a3 = L(p[2], p[3], t[2], t[3]);
  const b1 = L(a1, a2, t[0], t[2]), b2 = L(a2, a3, t[1], t[3]);
  return L(b1, b2, t[1], t[2]);
}

/** A track sampled every ~1 m, with fast projection from world to (s, d). */
export class Track {
  readonly length: number;
  readonly n: number;
  readonly step: number;
  readonly samples: Sample[] = [];
  readonly bounds = { minX: 1e9, maxX: -1e9, minZ: 1e9, maxZ: -1e9 };

  constructor(readonly def: TrackDef) {
    const P = def.points, N = P.length;
    type R = { x: number; y: number; z: number; w: number; sl: number; sr: number; l: number };
    const raw: R[] = [];
    let len = 0;
    for (let i = 0; i < N; i++) {
      const q = [P[wrap(i - 1, N)], P[i], P[(i + 1) % N], P[(i + 2) % N]];
      const t = [0];
      for (let j = 1; j < 4; j++) t.push(t[j - 1] + Math.max(0.01, Math.sqrt(Math.hypot(q[j].x - q[j - 1].x, q[j].z - q[j - 1].z))));
      for (let k = 0; k < 60; k++) {
        const f = k / 60, u = lerp(t[1], t[2], f), e = f * f * (3 - 2 * f);
        const x = cr(q.map(p => p.x), t, u), z = cr(q.map(p => p.z), t, u);
        const last = raw[raw.length - 1];
        if (last) len += Math.hypot(x - last.x, z - last.z);
        raw.push({
          x, z, l: len,
          y: lerp(q[1].y ?? 0, q[2].y ?? 0, e),
          w: lerp(q[1].w ?? def.halfW, q[2].w ?? def.halfW, e),
          sl: lerp(q[1].sl ?? def.shoulder, q[2].sl ?? def.shoulder, e),
          sr: lerp(q[1].sr ?? def.shoulder, q[2].sr ?? def.shoulder, e),
        });
      }
    }
    const last = raw[raw.length - 1];
    len += Math.hypot(raw[0].x - last.x, raw[0].z - last.z);
    raw.push({ ...raw[0], l: len });
    this.length = len;
    this.n = Math.round(len);
    this.step = len / this.n;
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const l = i * this.step;
      while (raw[j + 1].l < l) j++;
      const a = raw[j], b = raw[j + 1], f = (l - a.l) / Math.max(1e-6, b.l - a.l);
      this.samples.push({
        x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), z: lerp(a.z, b.z, f),
        w: lerp(a.w, b.w, f), sl: lerp(a.sl, b.sl, f), sr: lerp(a.sr, b.sr, f),
        h: 0, tx: 0, tz: 0, rx: 0, rz: 0, k: 0, slope: 0,
      });
    }
    const S = this.samples;
    for (let i = 0; i < this.n; i++) {
      const a = S[wrap(i - 1, this.n)], b = S[(i + 1) % this.n], c = S[i];
      const dx = b.x - a.x, dz = b.z - a.z, m = Math.hypot(dx, dz) || 1;
      c.tx = dx / m; c.tz = dz / m; c.rx = -c.tz; c.rz = c.tx;
      c.h = Math.atan2(c.tx, c.tz); c.slope = (b.y - a.y) / (2 * this.step);
      this.bounds.minX = Math.min(this.bounds.minX, c.x); this.bounds.maxX = Math.max(this.bounds.maxX, c.x);
      this.bounds.minZ = Math.min(this.bounds.minZ, c.z); this.bounds.maxZ = Math.max(this.bounds.maxZ, c.z);
    }
    for (let i = 0; i < this.n; i++) S[i].k = -angDiff(S[(i + 2) % this.n].h, S[wrap(i - 2, this.n)].h) / (4 * this.step);
  }

  /** Interpolated road frame at distance s (any value, wraps). */
  at(s: number): Sample {
    const f = wrap(s, this.length) / this.step, i = Math.floor(f) % this.n, t = f - Math.floor(f);
    const a = this.samples[i], b = this.samples[(i + 1) % this.n];
    const h = a.h + angDiff(b.h, a.h) * t, tx = Math.sin(h), tz = Math.cos(h);
    return {
      x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), h, tx, tz, rx: -tz, rz: tx,
      w: lerp(a.w, b.w, t), sl: lerp(a.sl, b.sl, t), sr: lerp(a.sr, b.sr, t), k: lerp(a.k, b.k, t), slope: lerp(a.slope, b.slope, t),
    };
  }

  /** World position of (s, d), including ramps. */
  pos(s: number, d: number) {
    const c = this.at(s);
    return { x: c.x + c.rx * d, y: this.ground(s, d), z: c.z + c.rz * d, h: c.h };
  }

  /** Nearest (s, d). Give the previous index as hint so that bridges and close aisles never mix. */
  project(x: number, z: number, hint = -1): Proj {
    let best = 1e18, bi = 0;
    const test = (i: number) => {
      const c = this.samples[i], q = (c.x - x) ** 2 + (c.z - z) ** 2;
      if (q < best) { best = q; bi = i; }
    };
    if (hint < 0) for (let i = 0; i < this.n; i++) test(i);
    else for (let k = -14; k <= 14; k++) test(wrap(hint + k, this.n));
    const c = this.samples[bi];
    const along = (x - c.x) * c.tx + (z - c.z) * c.tz;
    const s = wrap(bi * this.step + Math.max(-this.step, Math.min(this.step, along)), this.length);
    const f = this.at(s);
    return { i: bi, s, d: (x - f.x) * f.rx + (z - f.z) * f.rz };
  }

  /** Signed shortest distance from a to b along the lap. */
  delta(a: number, b: number) {
    const L = this.length;
    return wrap(b - a + L / 2, L) - L / 2;
  }

  /** Floor height at (s, d) with ramps on top. */
  ground(s: number, d: number) {
    const c = this.at(s);
    let y = c.y;
    for (const f of this.def.features) {
      if (f.kind !== 'ramp') continue;
      const a = wrap(s - f.u * this.length, this.length);
      if (a <= f.len && Math.abs(d - f.d * c.w) <= f.width / 2) y += f.h * (a / f.len);
    }
    return y;
  }

  /** Metres from (x, z) to the outer wall of the nearest part of the track. Negative = inside the track. For placing decor. Give y to look at one storey only. */
  clearance(x: number, z: number, y?: number) {
    let m = 1e9;
    for (const c of this.samples) {
      if (y !== undefined && Math.abs(c.y - y) > 5) continue;
      const dx = x - c.x, dz = z - c.z, side = dx * c.rx + dz * c.rz;
      m = Math.min(m, Math.hypot(dx, dz) - c.w - (side > 0 ? c.sr : c.sl));
    }
    return m;
  }

  /** Is (s, d) inside a rectangular feature? */
  inside(f: Extract<Feature, { len: number }> | Extract<Feature, { kind: 'boost' }>, s: number, d: number) {
    const w = this.at(s).w;
    if (f.kind === 'boost') return Math.abs(this.delta(f.u * this.length, s)) <= 2.8 && Math.abs(d - f.d * w) <= 1.9;
    return wrap(s - f.u * this.length, this.length) <= f.len && Math.abs(d - f.d * w) <= f.width / 2;
  }

  /** Where a mover is at race time t (seconds). d in metres; dir = which way it is heading across. */
  mover(f: Extract<Feature, { kind: 'mover' }>, t: number) {
    const a = (t / f.period + f.phase) * Math.PI * 2, s = f.u * this.length, c = this.at(s);
    const d = Math.sin(a) * f.amp * c.w;
    return { s, d, x: c.x + c.rx * d, y: c.y, z: c.z + c.rz * d, h: c.h - Math.sign(Math.cos(a)) * Math.PI / 2 };
  }
}
