/** Geometry builder, texture atlas and seeded random used by every part of the world. */
import * as THREE from 'three';
import type { Track } from '../../sim/track';

export const C = {
  plum: 0x3b1b4a, tomato: 0xff5a36, cream: 0xfff4e0, mint: 0x3ed6a8, coral: 0xff8a6b, violet: 0x9b6bff,
  mustard: 0xf2b632, kraft: 0xc89b6a, white: 0xffffff, dark: 0x241030, steel: 0xb9bec9, wood: 0xb87945,
  oak: 0xe0b27c, leaf: 0x2f9e6e, leaf2: 0x57b96f, snow: 0xe9eeff,
};
export const FONT = 'ui-rounded, "Arial Rounded MT Bold", "SF Pro Rounded", "Nunito", system-ui, sans-serif';

export type Rnd = (() => number) & { r(a: number, b: number): number; pick<T>(a: readonly T[]): T; chance(p: number): boolean };
export function seeded(seed: string): Rnd {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  const f = (() => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rnd;
  f.r = (lo, hi) => lo + (hi - lo) * f();
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}

const colCache = new Map<number, THREE.Color>();
export function col(hex: number) {
  let c = colCache.get(hex);
  if (!c) colCache.set(hex, c = new THREE.Color(hex));
  return c;
}
/** Mix two hex colours (sRGB), t = 0..1. */
export function mix(a: number, b: number, t: number) {
  const f = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t) << sh;
  return f(16) | f(8) | f(0);
}
export const css = (hex: number) => '#' + hex.toString(16).padStart(6, '0');

/** Growing vertex buffer. */
export class Geo {
  pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = []; idx: number[] = [];
  get n() { return this.pos.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, k = 1, u = 0, v = 0) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c.r * k, c.g * k, c.b * k); this.uv.push(u, v);
    return this.pos.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** Cut into squares of floor, without uv. */
  squares(size: number) {
    const cells = new Map<string, { geo: Geo; seen: Map<number, number> }>();
    for (let i = 0; i < this.idx.length; i += 3) {
      const v0 = this.idx[i] * 3, key = Math.floor(this.pos[v0] / size) + ',' + Math.floor(this.pos[v0 + 2] / size); let c = cells.get(key); if (!c) cells.set(key, c = { geo: new Geo(), seen: new Map() });
      for (let j = 0; j < 3; j++) {
        const v = this.idx[i + j]; let n = c.seen.get(v);
        if (n === undefined) { n = c.geo.n; c.seen.set(v, n); for (const q of ['pos', 'nor', 'col'] as const) c.geo[q].push(this[q][v * 3], this[q][v * 3 + 1], this[q][v * 3 + 2]); }
        c.geo.idx.push(n);
      }
    }
    return [...cells.values()].map(c => c.geo);
  }
  build(uv = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export interface Rect { u0: number; v0: number; u1: number; v1: number; a: number }
export type Ctx2D = CanvasRenderingContext2D;

export function canvas(w: number, h: number, draw: (c: Ctx2D, w: number, h: number) => void) {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  draw(el.getContext('2d')!, w, h);
  return el;
}
export function texture(w: number, h: number, draw: (c: Ctx2D, w: number, h: number) => void, repeat = true) {
  return picture(canvas(w, h, draw), repeat);
}
export function picture(c: HTMLCanvasElement, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function rr(c: Ctx2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
/** Text that shrinks to fit the width. */
export function fitText(c: Ctx2D, s: string, x: number, y: number, maxW: number, px: number, weight = 900) {
  do { c.font = `${weight} ${px}px ${FONT}`; px -= 2; } while (c.measureText(s).width > maxW && px > 8);
  c.fillText(s, x, y);
}

/** All signs and pictures share one texture. */
export class Atlas {
  readonly el = document.createElement('canvas');
  private c: Ctx2D; private y = 4; private rows: { x: number; y: number; h: number }[] = []; private map = new Map<string, Rect>();
  /** density < 1 draws everything a bit smaller, for themes with very many signs. */
  constructor(readonly size = 2048, readonly density = 1) {
    this.el.width = this.el.height = size;
    this.c = this.el.getContext('2d')!;
    this.c.fillStyle = '#888'; this.c.fillRect(0, 0, size, size);
  }
  rect(key: string, dw: number, dh: number, draw: (c: Ctx2D, w: number, h: number) => void): Rect {
    const old = this.map.get(key);
    if (old) return old;
    const D = this.density, w = Math.round(dw * D), h = Math.round(dh * D);
    // Rows of different heights: the tightest row with room, or a new one while there is space.
    const fits = this.rows.filter(q => q.h >= h && q.x + w + 4 <= this.size).sort((p, q) => p.h - q.h), room = this.y + h + 4 <= this.size;
    let row = fits[0]; if (room && (!row || row.h > h * 1.35)) { this.rows.push(row = { x: 4, y: this.y, h }); this.y += h + 6; }
    if (!row) throw new Error('atlas full: ' + key);
    const c = this.c, x = row.x, y = row.y, S = this.size;
    c.save(); c.translate(x, y); c.beginPath(); c.rect(-2, -2, w + 4, h + 4); c.clip();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (D !== 1) c.scale(D, D); draw(c, dw, dh); c.restore();
    row.x += w + 6;
    const r = { u0: (x + 1) / S, v0: 1 - (y + h - 1) / S, u1: (x + w - 1) / S, v1: 1 - (y + 1) / S, a: dw / dh };
    this.map.set(key, r);
    return r;
  }
  /** Plain board with text. */
  board(text: string, bg: number, fg: number, w = 384, h = 96, border?: number) {
    return this.rect(`b|${text}|${bg}|${fg}|${w}|${h}`, w, h, c => {
      c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4);
      if (border !== undefined) { c.strokeStyle = css(border); c.lineWidth = h * 0.06; rr(c, h * .08, h * .08, w - h * .16, h - h * .16, h * .16); c.stroke(); }
      c.fillStyle = css(fg); fitText(c, text, w / 2, h * 0.54, w - h * 0.5, h * 0.66);
    });
  }
  /** Price tag: name and price. */
  price(name: string, price: string, bg = C.cream, fg = C.plum, hot = C.tomato) {
    return this.rect(`p|${name}|${price}|${bg}`, 192, 144, (c, w, h) => {
      c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4);
      c.fillStyle = css(hot); c.fillRect(-2, h * .42, w + 4, h);
      c.fillStyle = css(fg); fitText(c, name, w / 2, h * .23, w - 20, 38);
      c.fillStyle = css(C.cream); fitText(c, price, w / 2, h * .73, w - 24, 74);
    });
  }
  /** Fat direction arrow, dir +1 = points right as seen by the reader. */
  arrow(dir: number, bg: number, fg: number) {
    return this.rect(`a|${dir}|${bg}|${fg}`, 192, 192, (c, w, h) => {
      c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4);
      c.translate(w / 2, h / 2); c.scale(dir, 1);
      c.strokeStyle = css(fg); c.lineWidth = 34; c.lineJoin = c.lineCap = 'round';
      c.beginPath(); c.moveTo(-8, -58); c.lineTo(50, 0); c.lineTo(-8, 58); c.stroke();
      c.beginPath(); c.moveTo(-58, 0); c.lineTo(34, 0); c.stroke();
    });
  }
}

// ---- rounded box topology, shared by all boxes ----
const boxV: { a: number; s: number[] }[] = [];
for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) boxV.push({ a, s: [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1] });
const BOTTOM = 12;   // where the two triangles facing down start in boxFaces
const boxFaces: number[] = [], boxEdges: number[] = [];
{
  const P = (i: number) => new THREE.Vector3(...boxV[i].s.map((q, k) => q * (k === boxV[i].a ? 1 : 0.8)) as [number, number, number]);
  const tri = (out: number[], a: number, b: number, c: number) => {
    const pa = P(a), n = P(b).sub(pa).cross(P(c).sub(pa));
    out.push(...(n.dot(pa.add(P(b)).add(P(c))) > 0 ? [a, b, c] : [a, c, b]));
  };
  for (let a = 0; a < 3; a++) {
    const b = 1 << ((a + 1) % 3), c = 1 << ((a + 2) % 3);
    for (const s of [0, 1 << a]) { const o = a * 8 + s; tri(boxFaces, o, o + b, o + b + c); tri(boxFaces, o, o + b + c, o + c); }
    const a2 = (a + 1) % 3; // edge between axes a and a2, running along c
    for (let k = 0; k < 4; k++) {
      const base = (k & 1 ? 1 << a : 0) + (k & 2 ? 1 << a2 : 0);
      tri(boxEdges, a * 8 + base, a * 8 + base + c, a2 * 8 + base + c); tri(boxEdges, a * 8 + base, a2 * 8 + base + c, a2 * 8 + base);
    }
  }
  for (let c = 0; c < 8; c++) tri(boxEdges, c, 8 + c, 16 + c);
}

/** How big things are at their longest and how far away they are still drawn, metres. */
export const SIZES = [{ under: Infinity, to: Infinity }, { under: 2, to: 125 }, { under: 1, to: 75 }].reverse();
/** Sides of a round thing seen from afar. */
const fewer = (seg: number) => (seg < 5 ? seg : Math.max(4, Math.ceil(seg * 0.6)));
export interface PO { ry?: number; rx?: number; rz?: number; glow?: boolean; b?: number; smooth?: boolean; caps?: boolean; k?: number }
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Matrix4();

/** Collects coloured primitives into a few merged meshes. Local frame: y = 0 is the floor, +z is the front. */
export class Builder {
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private base = 0; private cell = '0';
  /** The same cells in a cheaper version for the distance, when `lod` is on: plain boxes, fewer sides, nothing tiny. Sorted by size, because the small things disappear first. */
  far = SIZES.map(() => new Map<string, Geo>()); lod = false;
  solid = new Map<string, Geo>(); glow = new Geo(); signs = new Geo(); shadows = new Geo(); lights = new Geo();
  /** Names the part of the building a thing stands in, so that parts out of sight can be left out. */
  part?: (x: number, y: number, z: number) => string;
  constructor(public atlas: Atlas, public cellSize = 0, public ao = true) {}

  at(x: number, y: number, z: number, ry: number, fn: () => void, scale = 1) {
    const top = this.stack[this.stack.length - 1], m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(scale, scale, scale)).premultiply(top);
    const root = this.stack.length === 1, oldBase = this.base, oldCell = this.cell;
    this.stack.push(m);
    if (root) { this.base = y; if (this.cellSize) this.cell = (this.part?.(x, y, z) ?? '') + ':' + Math.floor(m.elements[12] / this.cellSize) + ',' + Math.floor(m.elements[14] / this.cellSize); }
    fn();
    this.stack.pop(); this.base = oldBase; this.cell = oldCell;
  }
  private target(o?: PO) {
    if (o?.glow) return this.glow;
    let g = this.solid.get(this.cell);
    if (!g) this.solid.set(this.cell, g = new Geo());
    return g;
  }
  /** Far version of the current cell; null when there is none or the thing, `size` across at its longest, would not be seen. */
  private distant(size: number, o?: PO) {
    if (!this.lod || o?.glow) return null;
    size *= this.stack[this.stack.length - 1].getMaxScaleOnAxis(); if (size < 0.3) return null;
    const to = this.far[SIZES.findIndex(q => size < q.under)]; let g = to.get(this.cell);
    if (!g) to.set(this.cell, g = new Geo());
    return g;
  }
  private mat(x: number, y: number, z: number, o?: PO) {
    E.set(o?.rx ?? 0, o?.ry ?? 0, o?.rz ?? 0, 'YXZ');
    return M.compose(P.set(x, y, z), Q.setFromEuler(E), V1).premultiply(this.stack[this.stack.length - 1]);
  }
  private put(g: Geo, m: THREE.Matrix4, x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, o?: PO, u = 0, v = 0) {
    P.set(x, y, z).applyMatrix4(m); N.set(nx, ny, nz).transformDirection(m);
    const k = (o?.k ?? 1) * (o?.glow || !this.ao ? 1 : 0.62 + 0.38 * Math.min(1, Math.max(0, (P.y - this.base) / 1.3)));
    return g.v(P.x, P.y, P.z, N.x, N.y, N.z, c, k, u, v);
  }

  /** Box standing on y. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, o?: PO) {
    const s = Math.min(w, h, d), b = o?.b ?? (s > 0.28 ? Math.min(0.14, s * 0.22) : 0), f = this.distant(Math.max(w, h, d), o);
    this.boxTo(this.target(o), x, y, z, w, h, d, color, b, o); if (f) this.boxTo(f, x, y, z, w, h, d, color, 0, o);
  }
  private boxTo(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, color: number, b: number, o?: PO) {
    const m = this.mat(x, y + h / 2, z, o), c = col(color), H = [w / 2, h / 2, d / 2], n0 = g.n;
    for (const v of boxV) {
      const p = v.s.map((q, i) => q * (H[i] - (i === v.a ? 0 : b))), n = [0, 0, 0]; n[v.a] = v.s[v.a];
      this.put(g, m, p[0], p[1], p[2], n[0], n[1], n[2], c, o);
    }
    // Nobody sees the underside of what stands on the ground floor.
    const sunk = this.lod && !o?.rx && !o?.rz && this.base < 0.1 && m.elements[13] - h / 2 * m.elements[5] < 0.05;
    for (let i = 0; i < boxFaces.length; i++) if (!sunk || i < BOTTOM || i >= BOTTOM + 6) g.idx.push(n0 + boxFaces[i]);
    if (b > 0) for (const i of boxEdges) g.idx.push(n0 + i);
  }
  /** Surface of revolution. Profile = [radius, y] from bottom to top. */
  lathe(x: number, y: number, z: number, prof: [number, number][], seg: number, color: number, o?: PO) {
    this.latheTo(this.target(o), x, y, z, prof, seg, color, o);
    let r = 0, lo = Infinity, hi = -Infinity; for (const p of prof) { r = Math.max(r, p[0]); lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    const f = this.distant(Math.max(r * 2, hi - lo), o); if (f) this.latheTo(f, x, y, z, prof, fewer(seg), color, o);
  }
  private latheTo(g: Geo, x: number, y: number, z: number, prof: [number, number][], seg: number, color: number, o?: PO) {
    const m = this.mat(x, y, z, o), c = col(color), L = prof.length;
    const sn: [number, number][] = [];
    for (let i = 0; i < L - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    const nrm = (i: number, s: number): [number, number] => {
      if (!o?.smooth) return sn[s];
      const a = sn[Math.max(0, i - 1)], b = sn[Math.min(L - 2, i)], q = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(q[0], q[1]) || 1;
      return [q[0] / l, q[1] / l];
    };
    for (let s = 0; s < L - 1; s++) {
      const [r0, y0] = prof[s], [r1, y1] = prof[s + 1], a = nrm(s, s), b = nrm(s + 1, s), n0 = g.n;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2, sx = Math.sin(t), cz = Math.cos(t);
        this.put(g, m, sx * r0, y0, cz * r0, sx * a[0], a[1], cz * a[0], c, o);
        this.put(g, m, sx * r1, y1, cz * r1, sx * b[0], b[1], cz * b[0], c, o);
      }
      for (let i = 0; i < seg; i++) {
        const k = n0 + i * 2;
        if (r0 > 1e-4) g.tri(k, k + 2, k + 1);
        if (r1 > 1e-4) g.tri(k + 1, k + 2, k + 3);
      }
    }
  }
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, color: number, seg = 10, o?: PO) {
    this.lathe(x, y, z, [[0, 0], [r0, 0], [r1, h], [0, h]], seg, color, o);
  }
  /** Ellipsoid with its centre at y. */
  ball(x: number, y: number, z: number, r: number, color: number, o?: PO & { seg?: number; sy?: number }) {
    const seg = o?.seg ?? 10, sy = o?.sy ?? 1, f = this.distant(r * 2 * Math.max(1, sy), o), O = { ...o, smooth: true };
    const pr = (n: number) => { const rows = Math.max(3, Math.round(n * 0.6)), p: [number, number][] = []; for (let i = 0; i <= rows; i++) { const t = i / rows * Math.PI; p.push([Math.sin(t) * r, -Math.cos(t) * r * sy]); } return p; };
    this.latheTo(this.target(o), x, y, z, pr(seg), seg, color, O); if (f) this.latheTo(f, x, y, z, pr(fewer(seg)), fewer(seg), color, O);
  }
  /** Slice of a surface of revolution around the origin, profile scaled by r. */
  wedge(r: number, a0: number, da: number, prof: number[][], color: number, o?: PO) {
    for (const g of [this.target(o), this.distant(r, o)]) if (g) this.wedgeTo(g, r, a0, da, prof, color, o);
  }
  private wedgeTo(g: Geo, r: number, a0: number, da: number, prof: number[][], color: number, o?: PO) {
    const m = this.mat(0, 0, 0, o), c = col(color), n = 3, n0 = g.n, L = prof.length;
    for (let i = 0; i <= n; i++) { const a = a0 + da * i / n, s = Math.sin(a), q = Math.cos(a); for (const p of prof) this.put(g, m, s * p[0] * r, p[1] * r, q * p[0] * r, s * p[0], p[1], q * p[0], c, o); }
    for (let i = 0; i < n; i++) for (let j = 0; j < L - 1; j++) { const k = n0 + i * L + j; g.tri(k, k + L, k + 1); g.tri(k + 1, k + L, k + L + 1); }
  }
  /** Pipe through points. */
  tube(pts: number[][], r: number, color: number, seg = 6, o?: PO) {
    this.tubeTo(this.target(o), pts, r, color, seg, o);
    const e = pts[pts.length - 1], f = r < 0.045 ? null : this.distant(Math.max(r * 2, pts.length * Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2])), o);
    if (f) this.tubeTo(f, pts.length > 12 ? [...pts.filter((_, i) => i % 2 === 0 && i < pts.length - 1), e] : pts, r, color, r > 0.4 ? fewer(seg) : 3, o);
  }
  private tubeTo(g: Geo, pts: number[][], r: number, color: number, seg: number, o?: PO) {
    const m = this.mat(0, 0, 0, o), c = col(color), n0 = g.n;
    const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), up = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3();
    v.forEach((p, i) => {
      t.copy(v[Math.min(v.length - 1, i + 1)]).sub(v[Math.max(0, i - 1)]).normalize();
      if (i === 0) up.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0);
      a.crossVectors(up, t).normalize(); b.crossVectors(t, a).normalize(); up.copy(b);
      for (let k = 0; k <= seg; k++) {
        const q = k / seg * Math.PI * 2, s = Math.sin(q), e = Math.cos(q), nx = a.x * e + b.x * s, ny = a.y * e + b.y * s, nz = a.z * e + b.z * s;
        this.put(g, m, p.x + nx * r, p.y + ny * r, p.z + nz * r, nx, ny, nz, c, o);
      }
    });
    for (let i = 0; i < v.length - 1; i++) for (let k = 0; k < seg; k++) {
      const q = n0 + i * (seg + 1) + k, w = q + seg + 1;
      g.tri(q, q + 1, w); g.tri(q + 1, w + 1, w);
    }
  }
  /** Flat outline in the xy plane pushed out along z, centred on z. */
  prism(x: number, y: number, z: number, outline: number[][], depth: number, color: number, o?: PO) {
    this.prismTo(this.target(o), x, y, z, outline, depth, color, true, o);
    let r = 0; for (const p of outline) r = Math.max(r, Math.hypot(p[0], p[1]) * 2);
    const f = this.distant(Math.max(r, depth), o); if (f) this.prismTo(f, x, y, z, outline, depth, color, depth > 0.12, o);
  }
  private prismTo(g: Geo, x: number, y: number, z: number, outline: number[][], depth: number, color: number, rim: boolean, o?: PO) {
    const m = this.mat(x, y, z, o), c = col(color);
    const pts = outline.map(p => new THREE.Vector2(p[0], p[1]));
    if (THREE.ShapeUtils.area(pts) < 0) pts.reverse();
    const f = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const s of [1, -1]) {
      const n0 = g.n;
      for (const p of pts) this.put(g, m, p.x, p.y, s * depth / 2, 0, 0, s, c, o);
      for (const t of f) s > 0 ? g.tri(n0 + t[0], n0 + t[1], n0 + t[2]) : g.tri(n0 + t[0], n0 + t[2], n0 + t[1]);
    }
    if (rim) pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], l = p.distanceTo(q) || 1, nx = (q.y - p.y) / l, ny = -(q.x - p.x) / l;
      const a = this.put(g, m, p.x, p.y, depth / 2, nx, ny, 0, c, o), b = this.put(g, m, q.x, q.y, depth / 2, nx, ny, 0, c, o);
      const d = this.put(g, m, p.x, p.y, -depth / 2, nx, ny, 0, c, o), e = this.put(g, m, q.x, q.y, -depth / 2, nx, ny, 0, c, o);
      g.tri(a, d, b); g.tri(b, d, e);
    });
  }
  /** Picture from the atlas, centred on (x, y, z), facing +z. */
  sign(x: number, y: number, z: number, w: number, h: number, r: Rect, o?: PO & { two?: boolean; tint?: number }) {
    const m = this.mat(x, y, z, o), c = col(o?.tint ?? 0xffffff), g = this.signs;
    for (const s of o?.two ? [1, -1] : [1]) {
      const q = (a: number, b: number) => this.put(g, m, a * s * w / 2, b * h / 2, s * 0.02, 0, 0, s, c, { k: o?.k, glow: true }, a < 0 ? r.u0 : r.u1, b < 0 ? r.v0 : r.v1);
      const a = q(-1, -1), b = q(1, -1), d = q(1, 1), e = q(-1, 1);
      g.tri(a, b, d); g.tri(a, d, e);
    }
  }
  private flat(g: Geo, x: number, y: number, z: number, w: number, d: number, color: number, k: number) {
    const m = this.mat(x, y, z), c = col(color), o = { glow: true, k };
    const a = this.put(g, m, -w / 2, 0, d / 2, 0, 1, 0, c, o, 0, 0), b = this.put(g, m, w / 2, 0, d / 2, 0, 1, 0, c, o, 1, 0);
    const e = this.put(g, m, w / 2, 0, -d / 2, 0, 1, 0, c, o, 1, 1), f = this.put(g, m, -w / 2, 0, -d / 2, 0, 1, 0, c, o, 0, 1);
    g.tri(a, b, e); g.tri(a, e, f);
  }
  /** Soft contact shadow on the floor. */
  shadow(x: number, z: number, w: number, d: number, y = 0.02) { this.flat(this.shadows, x, y, z, w * 1.35, d * 1.35, 0xffffff, 1); }
  /** Faint light cone, brightest at the top. Needs a vertical fade, so it writes to the light layer. */
  cone(x: number, y: number, z: number, r0: number, r1: number, h: number, color: number) {
    const g = this.lights, m = this.mat(x, y, z), c = col(color), n0 = g.n, seg = 10;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); this.put(g, m, s * r0, 0, q * r0, s, 0, q, c, { glow: true, k: 0.09 }, 0.5, 0.5); this.put(g, m, s * r1, -h, q * r1, s, 0, q, c, { glow: true, k: 0 }, 0.5, 0.5); }
    for (let i = 0; i < seg; i++) { const k = n0 + i * 2; g.tri(k, k + 1, k + 2); g.tri(k + 1, k + 3, k + 2); }
  }
  /** Glow around a lamp: two crossed soft discs. */
  halo(x: number, y: number, z: number, r: number, color: number, k = 1) {
    const g = this.lights, m = this.mat(x, y, z), c = col(color), o = { glow: true, k };
    for (const [ax, az] of [[1, 0], [0, 1]]) { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => this.put(g, m, p * ax * r, q * r, p * az * r, 0, 0, 1, c, o, (p + 1) / 2, (q + 1) / 2)); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
  }
  /** Pool of light on the floor. */
  pool(x: number, z: number, r: number, color: number, k = 1, y = 0.05) { this.flat(this.lights, x, y, z, r * 2, r * 2, color, k); }
}

export interface Spot { x: number; z: number; y: number; ry: number; s: number; side: number }
interface Obb { y?: number; x: number; z: number; ux: number; uz: number; hw: number; hd: number }

/** Finds free floor beside the road. */
export class Placer {
  private used: Obb[] = [];
  /** Extra rule from the theme: is this spot on a floor? */
  allow?: (x: number, z: number, y: number) => boolean;
  constructor(readonly track: Track, readonly storeys = false) {}
  private hit(o: Obb) {
    for (const q of this.used) {
      if (o.y !== undefined && q.y !== undefined && Math.abs(o.y - q.y) > 5) continue;   // another storey
      const dx = q.x - o.x, dz = q.z - o.z;
      if (Math.hypot(dx, dz) > Math.hypot(o.hw, o.hd) + Math.hypot(q.hw, q.hd)) continue;
      let sep = false;
      for (const a of [[o.ux, o.uz], [-o.uz, o.ux], [q.ux, q.uz], [-q.uz, q.ux]]) {
        const pr = (b: Obb) => Math.abs(b.ux * a[0] + b.uz * a[1]) * b.hw + Math.abs(-b.uz * a[0] + b.ux * a[1]) * b.hd;
        if (Math.abs(dx * a[0] + dz * a[1]) >= pr(o) + pr(q) - 0.05) { sep = true; break; }
      }
      if (!sep) return true;
    }
    return false;
  }
  /** Reserve a w x d rectangle centred on x, z whose front points along ry. With y only that storey counts. */
  take(x: number, z: number, ry: number, w: number, d: number, gap: number, y?: number) {
    const o: Obb = { x, z, y, ux: Math.cos(ry), uz: -Math.sin(ry), hw: w / 2, hd: d / 2 }, fx = Math.sin(ry), fz = Math.cos(ry);
    const nx = Math.max(1, Math.ceil(w / 3)), nz = Math.max(1, Math.ceil(d / 3));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      if (i > 0 && i < nx && j > 0 && j < nz) continue;
      const a = (i / nx - 0.5) * w, b = (j / nz - 0.5) * d;
      const px = x + o.ux * a + fx * b, pz = z + o.uz * a + fz * b;
      if (this.track.clearance(px, pz, y) < gap || (y !== undefined && this.allow && !this.allow(px, pz, y))) return false;
    }
    if (this.hit(o)) return false;
    this.used.push(o);
    return true;
  }
  /** Spot beside the road at distance s; the front faces the road. */
  beside(s: number, side: number, w: number, d: number, gap: number, slack = 2.5): Spot | null {
    const c = this.track.at(s), edge = c.w + (side > 0 ? c.sr : c.sl), ry = Math.atan2(-side * c.rx, -side * c.rz);
    for (let e = 0; e <= slack; e += 0.5) {
      const q = side * (edge + gap + 0.15 + e + d / 2), x = c.x + c.rx * q, z = c.z + c.rz * q;
      if (this.take(x, z, ry, w, d, gap, this.storeys ? c.y : undefined)) return { x, z, y: c.y, ry, s, side };
    }
    return null;
  }
}
