/**
 * Shopping carts, their drivers, and the things that fly out of the parcels.
 *
 * One kart = one SkinnedMesh with rigid weights (cart, castors, driver) + blob shadow, and while in use:
 * the goods pile, the held item, the shield, the dizzy ring and the name label. All colour is in the vertices.
 * Kart space: +z forward, +x LEFT of the driver, origin on the floor.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CharId, EntityVisual, GoodId, ItemId, KartVisual } from '../shared/types';
import { goodMesh } from './world/goods';
import { DRIFT_YAW, DRIFT_YAW_RATE } from './fx';

export interface KartView { root: THREE.Group; update(v: KartVisual, dt: number, time: number): void; setLabel(name: string | null): void; dispose(): void }
export interface EntityView { root: THREE.Object3D; update(e: EntityVisual, dt: number): void; dispose(): void }

const PLUM = 0x3b1b4a, TOMATO = 0xff5a36, CREAM = 0xfff4e0, MINT = 0x3ed6a8, CORAL = 0xff8a6b, VIOLET = 0x9b6bff,
  MUSTARD = 0xf2b632, KRAFT = 0xc89b6a, LEAF = 0x2f9e6e, COFFEE = 0x8a4b32, SAND = 0xe3be92, STEEL = 0xe6e0ec, RUBBER = 0x4a3a55;
const PAINT: Record<CharId, number> = {
  ella: 0xff9ec4, johan: 0xd62839, sandra: 0x3ed6a8, willy: 0x3f8ee8, julia: 0x9b6bff, kikki: 0xe0567a, ulla: 0xc89b6a, janne: 0x2f9e6e, freddy: 0xff8a1f, lena: 0x3b1b4a,
};
const PI = Math.PI, TAU = PI * 2;
type V3 = [number, number, number];
type Paint = number | ((x: number, y: number, z: number) => number);
interface At { p?: V3; r?: V3; s?: V3 }

// ------------------------------------------------------------------ geometry builder

/** Collects painted primitives into one buffer. `bone` is the bone the next pieces hang on; coordinates are local to it. */
class Geo {
  bone = 0;
  pos: number[] = []; nor: number[] = []; col: number[] = []; skin: number[] = []; idx: number[] = [];
  private m = new THREE.Matrix4(); private n = new THREE.Matrix3(); private v = new THREE.Vector3(); private c = new THREE.Color();

  /** A Paint function is asked once per triangle, in the piece's own coordinates, which gives crisp stripes. */
  add(src: THREE.BufferGeometry, paint: Paint, at: At = {}): this {
    const g = typeof paint === 'function' && src.index ? src.toNonIndexed() : src;
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), A = g.getAttribute('color'), base = this.pos.length / 3;
    const [x, y, z] = at.p ?? [0, 0, 0], [a, b, c] = at.r ?? [0, 0, 0], [i0, j0, k0] = at.s ?? [1, 1, 1];
    this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)), new THREE.Vector3(i0, j0, k0));
    this.n.getNormalMatrix(this.m);
    for (let i = 0; i < P.count; i++) {
      if (typeof paint === 'number') this.c.set(paint);
      else if (i % 3 === 0) this.c.set(paint((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3));
      this.v.fromBufferAttribute(P, i).applyMatrix4(this.m); this.pos.push(this.v.x, this.v.y, this.v.z);
      this.v.fromBufferAttribute(N, i).applyMatrix3(this.n).normalize(); this.nor.push(this.v.x, this.v.y, this.v.z);
      const k = 0.88 + 0.12 * this.v.y; // undersides a little darker, so shapes keep volume in flat light
      if (A) this.col.push(this.c.r * A.getX(i) * k, this.c.g * A.getY(i) * k, this.c.b * A.getZ(i) * k);
      else this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
      this.skin.push(this.bone);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
    if (g !== src) g.dispose();
    src.dispose();
    return this;
  }
  /** Straight tube between two points. */
  tube(a: V3, b: V3, r: number, paint: Paint, sides = 5, r2 = r): this {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const g = new THREE.CylinderGeometry(r2, r, l, sides, 1, sides < 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(g, paint, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
  }
  /** Flat plate from four corners (counter-clockwise from outside), pushed `t` outwards. */
  plate(q: [V3, V3, V3, V3], t: number, paint: number): this {
    const [a, b, c, d] = q.map(p => new THREE.Vector3(...p));
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(t), o = [a, b, c, d].map(p => p.clone().add(n));
    const tri: THREE.Vector3[] = [], f = (p: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3, u: THREE.Vector3) => tri.push(p, r, s, p, s, u);
    f(o[0], o[1], o[2], o[3]); f(d, c, b, a); f(a, b, o[1], o[0]); f(b, c, o[2], o[1]); f(c, d, o[3], o[2]); f(d, a, o[0], o[3]);
    const g = new THREE.BufferGeometry().setFromPoints(tri); g.computeVertexNormals();
    return this.add(g, paint);
  }
  build(skinned = false): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.skin.length;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (skinned) {
      const I = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { I[i * 4] = this.skin[i]; W[i * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    }
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}

/** Segment counts are trimmed to keep a whole kart near 3k triangles. */
const ball = (r: number, a = 12, b = 9) => new THREE.SphereGeometry(r, Math.max(5, Math.round(a * 0.78)), Math.max(3, Math.round(b * 0.73)));
const cyl = (top: number, bottom: number, h: number, n = 10, open = false) => new THREE.CylinderGeometry(top, bottom, h, n, 1, open);
const pill = (r: number, l: number, n = 8) => new THREE.CapsuleGeometry(r, l, 2, n);
const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 1, r);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const ring = (r: number, t: number, a = 5, b = 14, arc = TAU) => new THREE.TorusGeometry(r, t, a > 5 ? 5 : a > 3 ? 4 : 3, b, arc);
const cone = (r: number, h: number, n = 7) => new THREE.ConeGeometry(r, h, n);
const lathe = (p: [number, number][], n = 12, from = 0, len = TAU) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n, from, len);

// ------------------------------------------------------------------ the cart

const B = { cart: 0, swivel: 1, wheel: 5, torso: 9, head: 10, armL: 11, armR: 12, flap: 13, earL: 14, earR: 15, count: 16 } as const;
/** x, z of the castor pivots: front left, front right, rear left, rear right. */
const CASTOR: [number, number][] = [[0.46, 0.74], [-0.46, 0.74], [0.5, -0.64], [-0.5, -0.64]];
const WHEEL_R = 0.16, PIVOT_Y = 0.36, TRAIL = 0.06;
const FLOOR_Y = 0.6; // basket floor
const STAND_Y = 0.84, DRIVER = 1.1; // hips of a standing driver, and driver scale

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Basket corners: rear/front half widths and z at the bottom and the top rim. */
const BK = { zr: [-0.66, -0.8], zf: [0.82, 1.0], wr: [0.48, 0.63], wf: [0.4, 0.53], yr: [FLOOR_Y, 1.16], yf: [FLOOR_Y, 1.08] };
/** Point on the left (+1) or right (-1) basket wall; u = 0 rear..1 front, v = 0 floor..1 rim. */
const wall = (s: number, u: number, v: number): V3 => [
  s * mix(mix(BK.wr[0], BK.wr[1], v), mix(BK.wf[0], BK.wf[1], v), u), mix(mix(BK.yr[0], BK.yr[1], v), mix(BK.yf[0], BK.yf[1], v), u), mix(mix(BK.zr[0], BK.zr[1], v), mix(BK.zf[0], BK.zf[1], v), u)];
/** Point across the rear (u = 0) or front (u = 1) gate; t = -1 right..1 left. */
const gate = (u: number, t: number, v: number): V3 => { const p = wall(1, u, v); return [p[0] * t, p[1], p[2]]; };

function buildCart(g: Geo, paint: number, dark: boolean) {
  const trim = dark ? CORAL : CREAM, seat = dark ? CORAL : PLUM, wire = 0.0135;
  g.bone = B.cart;
  // wires
  for (const s of [1, -1]) {
    for (let i = 0; i <= 8; i++) g.tube(wall(s, i / 8, 0), wall(s, i / 8, 1), wire, STEEL, 3);
    for (const v of [0.28, 0.56, 0.8]) g.tube(wall(s, 0, v), wall(s, 1, v), wire, STEEL, 3);
  }
  for (const u of [0, 1]) {
    for (const t of [-0.66, -0.33, 0, 0.33, 0.66]) g.tube(gate(u, t, 0), gate(u, t, 1), wire, STEEL, 3);
    for (const v of [0.35, 0.7]) g.tube(gate(u, -1, v), gate(u, 1, v), wire, STEEL, 3);
  }
  for (let i = 1; i < 5; i++) g.tube(wall(1, i / 5, 0), wall(-1, i / 5, 0), wire, STEEL, 3);
  for (const t of [-0.5, 0, 0.5]) g.tube(gate(0, t, 0), gate(1, t, 0), wire, STEEL, 3);
  // rims
  for (const [v, r] of [[0, 0.026], [1, 0.036]] as const) {
    for (const s of [1, -1]) g.tube(wall(s, 0, v), wall(s, 1, v), r, STEEL, 6);
    for (const u of [0, 1]) g.tube(gate(u, -1.03, v), gate(u, 1.03, v), r, STEEL, 6);
  }
  // chassis
  for (const s of [1, -1]) {
    g.tube([s * 0.5, PIVOT_Y + 0.04, -0.72], [s * 0.42, PIVOT_Y + 0.04, 0.92], 0.034, STEEL, 6);
    g.tube([s * 0.5, PIVOT_Y + 0.04, -0.7], [s * 0.6, 1.12, -0.86], 0.034, STEEL, 6);
    g.tube([s * 0.42, PIVOT_Y + 0.04, 0.8], [s * 0.4, FLOOR_Y, 0.7], 0.03, STEEL, 5);
    g.tube([s * 0.6, 1.1, -0.84], [s * 0.6, 1.33, -1.03], 0.036, STEEL, 6);
    g.add(ball(0.066, 7, 5), trim, { p: [s * 0.635, 1.34, -1.04] });
  }
  g.add(box(0.84, 0.05, 1.3), dark ? 0x5a3570 : 0x5b4468, { p: [0, PIVOT_Y + 0.05, 0.08] });
  // handle with a coin lock
  g.tube([-0.62, 1.34, -1.04], [0.62, 1.34, -1.04], 0.056, paint, 8);
  g.add(box(0.19, 0.13, 0.13), trim, { p: [0.3, 1.34, -1.04] });
  g.add(box(0.07, 0.016, 0.02), PLUM, { p: [0.3, 1.36, -1.1] });
  // bumpers
  g.add(pill(0.092, 0.98), paint, { p: [0, 0.45, 1.02], r: [0, 0, PI / 2] });
  g.add(cyl(0.1, 0.1, 0.22, 8), trim, { p: [0, 0.45, 1.02], r: [0, 0, PI / 2] });
  g.add(pill(0.078, 0.96), paint, { p: [0, 0.42, -0.84], r: [0, 0, PI / 2] });
  // side panels and tailgate plate in the driver's colour
  for (const s of [1, -1]) {
    const q = (a: number, b: number, c: number, d: number): [V3, V3, V3, V3] => {
      const o = [wall(s, a, c), wall(s, b, c), wall(s, b, d), wall(s, a, d)] as [V3, V3, V3, V3];
      return s > 0 ? [o[1], o[0], o[3], o[2]] : o;
    };
    g.plate(q(0.1, 0.9, 0.12, 0.76), 0.035, paint);
    g.plate(q(0.16, 0.24, 0.12, 0.76), 0.042, trim); g.plate(q(0.28, 0.32, 0.12, 0.76), 0.042, trim);
    // a price tag with a hole
    g.plate(q(0.5, 0.78, 0.28, 0.62), 0.046, trim);
    const h = wall(s, 0.73, 0.45); g.add(cyl(0.026, 0.026, 0.02, 7), paint, { p: [h[0] + s * 0.047, h[1], h[2]], r: [0, 0, PI / 2] });
  }
  const rear = (t: number, v: number, w: number): [V3, V3, V3, V3] => [gate(0, t + w, v), gate(0, t - w, v), gate(0, t - w, v), gate(0, t + w, v)];
  const plate = (t: number, w: number, a: number, b: number, d: number, c: number) => {
    const q = rear(t, a, w), r = rear(t, b, w); g.plate([q[0], q[1], r[1], r[0]], d, c);
  };
  plate(0, 0.9, 0.08, 0.66, 0.035, paint);
  plate(-0.52, 0.22, 0.2, 0.54, 0.045, trim);
  // child seat: back rest and a folding flap
  g.add(box(0.62, 0.36, 0.05), seat, { p: [0, 1.0, -0.5], r: [0.12, 0, 0] });
  g.add(box(0.6, 0.05, 0.28), seat, { p: [0, 0.86, -0.63] });
  // castors
  CASTOR.forEach((_, i) => {
    g.bone = B.swivel + i;
    for (const s of [1, -1]) g.add(box(0.022, 0.24, 0.075), STEEL, { p: [s * 0.072, -0.1, -TRAIL / 2], r: [0.25, 0, 0] });
    g.bone = B.wheel + i;
    g.add(cyl(WHEEL_R, WHEEL_R, 0.105, 11), RUBBER, { r: [0, 0, PI / 2] });
    g.add(cyl(0.09, 0.09, 0.118, 6), trim, { r: [0, 0, PI / 2] });
    g.add(box(0.122, 0.21, 0.04), paint === PLUM ? CORAL : paint); // a spoke, so that spinning shows
  });
}

// ------------------------------------------------------------------ the ten drivers: one family

type FlapKind = 'cloth' | 'spring';
interface Rig {
  z: number;                    // where the torso stands, in kart space
  y?: number;                   // only for a seated driver
  shoulder: V3;                 // left shoulder in torso space (mirrored for the right)
  head: V3;                     // neck in torso space
  arm: { len: number; r: number; sleeve: number; hand: number; hr?: number; cuff?: number };
  flap?: { on: 'torso' | 'head'; p: V3; kind: FlapKind };
  ears?: { p: V3; kind: 'ear' | 'dangle' };
  /** Extra head bob, 1 = normal. */
  loose?: number;
  legs?: number;
  /** Has thin shells that are seen from the inside too. */
  open?: boolean;
  label: number;                // label height
  /** Portrait: how far the left arm is raised, a tilt of the flap, and room for height. */
  pose?: { l?: number; flap?: V3; room?: number };
  draw(g: Geo): void;
}

/** Tapered tube through points: hair, beards, hat tips. */
function strand(pts: V3[], radii: number[], n = 7, seg = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, n), P = g.getAttribute('position'), o = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const f = (i / seg) * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), r = radii[a] + (radii[a + 1] - radii[a]) * (f - a); c.getPointAt(i / seg, o);
    for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; P.setXYZ(k, o.x + (P.getX(k) - o.x) * r, o.y + (P.getY(k) - o.y) * r, o.z + (P.getZ(k) - o.z) * r); }
  }
  return g;
}
/** Flat star facing +z; `inner` is the depth of the notches. */
function star(r: number, inner: number, n = 5) {
  const g = new THREE.CircleGeometry(r, n * 2, PI / 2), P = g.getAttribute('position');
  for (let i = 2; i < P.count; i += 2) P.setXY(i, P.getX(i) * inner, P.getY(i) * inner);
  return g;
}
/** Flat flower with five round petals, facing +z. */
function flower(r: number) {
  const g = new THREE.CircleGeometry(r, 15), P = g.getAttribute('position');
  for (let i = 1; i < P.count; i++) { const k = i % 3 === 1 ? 0.55 : 1; P.setXY(i, P.getX(i) * k, P.getY(i) * k); }
  return g;
}

interface Face {
  skin: number; s?: V3; eye?: number; nose?: number; brow?: number; browT?: number; lash?: boolean; cheek?: number;
  /** A closed smile in this colour, or an open one with teeth. */
  lip?: number; mouth?: 'grin'; my?: number; mr?: number; mz?: number;
}
const HEAD_R = 0.27, HEAD_Y = 0.26, HEAD_Z = 0.02;
/** Head, ears, eyes, brows, cheeks, nose and mouth. Returns the depth of the skin at a point of the face, to hang things on. */
function face(g: Geo, f: Face) {
  const [sx, sy, sz] = f.s ?? [1, 1, 1], r = f.eye ?? 0.054, my = f.my ?? 0.135, mr = f.mr ?? 0.075;
  const at = (x: number, y: number) => HEAD_Z + sz * Math.sqrt(Math.max(0, HEAD_R ** 2 - (x / sx) ** 2 - ((y - HEAD_Y) / sy) ** 2));
  const warm = new THREE.Color(f.skin).lerp(new THREE.Color(0xe8694f), 0.28).getHex(), blush = f.cheek ?? new THREE.Color(f.skin).lerp(new THREE.Color(0xf0604f), 0.42).getHex();
  g.bone = B.head;
  g.add(new THREE.SphereGeometry(HEAD_R, 10, 8, -0.25, PI + 0.5), f.skin, { p: [0, HEAD_Y, HEAD_Z], s: [sx, sy, sz] });
  for (const s of [1, -1]) {
    g.add(ball(0.06, 6, 5), f.skin, { p: [s * (HEAD_R * sx + 0.005), 0.235, 0.0], s: [0.6, 1.1, 0.85] });
    const ex = 0.1 * sx, ez = at(ex, 0.27);
    g.add(ball(r, 9, 7), 0xffffff, { p: [s * ex, 0.275, ez - r * 0.25], s: [1, 1.18, 0.6], r: [0, s * 0.3, 0] });
    g.add(ball(r * 0.6, 8, 6), 0x35203f, { p: [s * ex * 0.93, 0.27, ez + r * 0.14], s: [1, 1.18, 0.55], r: [0, s * 0.2, 0] });
    g.add(new THREE.OctahedronGeometry(r * 0.23, 0), 0xffffff, { p: [s * ex * 0.93 + r * 0.2, 0.27 + r * 0.28, ez + r * 0.44] });
    if (f.lash) g.add(ring(r * 1.06, 0.011, 3, 6, PI * 0.8), PLUM, { p: [s * ex, 0.28, ez + 0.006], r: [0, s * 0.35, PI * 0.1], s: [1, 1.18, 1] });
    if (f.brow !== undefined) { const y = 0.275 + r * 1.18 + 0.028, z = at(ex, 0.36) + 0.012; g.add(strand([[s * (ex - 0.045), y - 0.004, z + 0.01], [s * ex, y + 0.012, z + 0.004], [s * (ex + 0.055), y - 0.006, z - 0.03]], [(f.browT ?? 0.014) * 0.8, f.browT ?? 0.014, 0.004], 4, 4), f.brow); }
    g.add(ball(0.05, 7, 5), blush, { p: [s * 0.17 * sx, 0.165, at(0.17 * sx, 0.165) - 0.006], s: [1, 0.72, 0.35], r: [0, s * 0.7, 0] });
  }
  const n = f.nose ?? 0.042; g.add(ball(n, 8, 6), warm, { p: [0, 0.205, at(0, 0.205) + n * 0.35] });
  if (f.mouth === 'grin') {
    const z = at(mr * 0.45, my) + (f.mz ?? 0);
    g.add(new THREE.SphereGeometry(mr, 9, 4, 0, TAU, PI / 2, PI / 2), 0x8e2740, { p: [0, my, z], s: [1, 0.95, 0.42] });
    g.add(ball(mr * 0.97, 10, 5), 0xffffff, { p: [0, my, z + 0.004], s: [1, 0.24, 0.45] });
    g.add(ball(mr * 0.5, 6, 4), 0xf0788a, { p: [0, my - mr * 0.66, z + mr * 0.16], s: [1, 0.5, 0.45] });
  } else g.add(ring(mr, f.lip === undefined ? 0.013 : 0.019, 4, 8, PI * 0.7), f.lip ?? PLUM, { p: [0, my + mr * 0.45, at(mr * 0.5, my) + 0.004], r: [0.18, 0, PI * 1.15] });
  return at;
}
/** Round spectacles in front of the eyes, with bows back to the ears. */
function glasses(g: Geo, c: number, r: number, z: number, t = 0.013, y = 0.27, x = 0.112) {
  for (const s of [1, -1]) {
    g.add(ring(r, t, 3, 13), c, { p: [s * x, y, z], r: [0, s * 0.18, 0] });
    g.tube([s * (x + r * 0.95), y + 0.015, z - 0.02], [s * 0.285, y + 0.01, 0.0], t * 0.9, c, 4);
  }
  g.tube([-(x - r) - 0.005, y + 0.015, z + 0.008], [x - r + 0.005, y + 0.015, z + 0.008], t, c, 4);
}

const RIG: Record<CharId, Rig> = {
  // Kneels in the child seat with her boots out through the gate. Two pigtails that never rest.
  ella: {
    z: -0.63, y: 0.94, shoulder: [0.17, 0.36, 0], head: [0, 0.42, 0.02], label: 2.6, loose: 1.5,
    arm: { len: 0.36, r: 0.064, sleeve: 0xfff4e0, hand: 0xfad2b8, hr: 0.075 },
    ears: { p: [0.25, 0.42, -0.08], kind: 'ear' },
    draw(g) {
      const skin = 0xfad2b8, hair = 0xffd257, dress = TOMATO, boot = 0x26b88c;
      g.bone = B.torso;
      g.add(lathe([[0.3, -0.06], [0.29, 0.0], [0.2, 0.2], [0.19, 0.3], [0, 0.3]], 14), (_x, y) => (y < -0.01 ? CREAM : dress));
      g.add(lathe([[0.185, 0.29], [0.17, 0.37], [0.09, 0.43], [0, 0.44]]), CREAM);
      for (const s of [1, -1]) {
        g.add(strand([[s * 0.1, 0.27, -0.18], [s * 0.115, 0.42, -0.08], [s * 0.115, 0.42, 0.08], [s * 0.1, 0.27, 0.18]], [0.026, 0.026], 4, 4), dress); // straps
        g.add(ball(0.03, 6, 4), CREAM, { p: [s * 0.1, 0.27, 0.19] });
        g.tube([s * 0.13, 0.03, -0.1], [s * 0.15, 0.06, -0.36], 0.062, skin, 7);
        g.tube([s * 0.148, 0.055, -0.31], [s * 0.152, 0.06, -0.44], 0.082, boot, 8);
        g.add(ring(0.082, 0.016, 4, 9), CREAM, { p: [s * 0.148, 0.055, -0.31] });
        g.add(ball(0.095, 8, 6), boot, { p: [s * 0.152, 0.01, -0.46], s: [0.95, 1.4, 0.75] });
        g.add(ball(0.09, 8, 5), CREAM, { p: [s * 0.152, 0.005, -0.505], s: [0.75, 1.12, 0.4] }); // soles
      }
      g.add(star(0.085, 0.48), CREAM, { p: [0, 0.2, 0.215], r: [-0.2, 0, 0] });
      const at = face(g, { skin, eye: 0.064, nose: 0.033, mouth: 'grin', mr: 0.1, my: 0.15, brow: 0xd9a53a, browT: 0.011, s: [1.03, 0.98, 1] });
      g.add(ball(0.29, 14, 10), hair, { p: [0, 0.3, -0.04], s: [1.04, 0.98, 0.96] });
      for (const [x, z, a] of [[0.1, 0, -0.45], [-0.06, 0, 0.35]]) g.add(ball(0.12, 9, 6), hair, { p: [x, 0.455, at(x, 0.45) - 0.02 + z], s: [1.15, 0.5, 0.45], r: [-0.5, 0, a] }); // fringe
      for (const s of [1, -1] as const) {
        g.bone = s > 0 ? B.earL : B.earR;
        g.add(strand([[0, 0, 0], [s * 0.16, 0.08, -0.01], [s * 0.27, -0.06, -0.02], [s * 0.27, -0.26, -0.01], [s * 0.33, -0.36, 0]], [0.05, 0.115, 0.125, 0.09, 0.005], 7, 7), hair);
        g.add(ring(0.055, 0.026, 4, 9), 0x26b88c, { p: [s * 0.055, 0.035, 0], r: [0, PI / 2, 0] });
        for (const k of [1, -1]) g.add(ball(0.075, 7, 5), 0x26b88c, { p: [s * 0.05, 0.1, k * 0.065], s: [0.5, 0.75, 1.05], r: [k * -0.6, 0, 0] });
      }
    },
  },
  // A proper tomte: tall red hat with a tip of its own mind, a beard for all seasons, homespun coat.
  johan: {
    z: -0.08, shoulder: [0.33, 0.48, 0], head: [0, 0.58, 0.02], label: 2.95,
    arm: { len: 0.33, r: 0.1, sleeve: 0x8a8792, hand: 0xd62839, hr: 0.12, cuff: 0xf5f1f7 }, legs: 0x5b5866,
    flap: { on: 'head', p: [0, 0.43, -0.03], kind: 'spring' }, pose: { room: 1.2 },
    draw(g) {
      const skin = 0xf6c0a0, coat = 0x8a8792, red = 0xd62839, white = 0xfaf7fb, belt = 0x5a3426;
      g.bone = B.torso;
      g.add(lathe([[0.42, -0.04], [0.41, 0.06], [0.39, 0.2], [0.35, 0.42], [0.24, 0.58], [0, 0.64]], 16), coat);
      g.add(lathe([[0.415, 0.09], [0.42, 0.1], [0.41, 0.2], [0.4, 0.21]], 16), belt);
      g.add(rbox(0.17, 0.15, 0.05, 0.02), MUSTARD, { p: [0, 0.15, 0.405] }); g.add(box(0.09, 0.07, 0.055), belt, { p: [0, 0.15, 0.41] });
      g.add(ring(0.2, 0.06, 5, 14), red, { p: [0, 0.57, 0], r: [PI / 2, 0, 0] });
      const at = face(g, { skin, eye: 0.05, nose: 0.075, s: [1.04, 1, 1], my: 0.06, mr: 0.05 });
      // beard: one big soft drop, whiskers up to the hat, and a moustache on top
      g.add(strand([[0, 0.17, 0.09], [0, 0.03, 0.13], [0, -0.16, 0.18], [0, -0.33, 0.24], [0.02, -0.46, 0.27]], [0.2, 0.275, 0.25, 0.16, 0.005], 10, 7), white, { s: [1.06, 1, 1] });
      for (const s of [1, -1]) {
        g.add(ball(0.095, 8, 6), white, { p: [s * 0.255, 0.16, 0.06], s: [0.8, 1.5, 1.05], r: [0, 0, s * 0.12] });
        g.add(strand([[0, 0.135, at(0, 0.13) + 0.05], [s * 0.1, 0.1, 0.33], [s * 0.2, 0.06, 0.29], [s * 0.27, 0.1, 0.24]], [0.05, 0.068, 0.05, 0.004], 6, 5), 0xffffff);
        g.add(ball(0.06, 7, 5), white, { p: [s * 0.115, 0.375, 0.27], s: [1.25, 0.5, 0.55], r: [0, s * 0.3, s * -0.2] });
      }
      g.add(ball(0.283, 12, 7), white, { p: [0, 0.23, -0.05], s: [1.02, 0.9, 0.92] });
      // hat: the band sits, the rest is soft and flops
      g.add(lathe([[0.27, -0.055], [0.32, -0.045], [0.335, 0], [0.32, 0.045], [0.27, 0.06]], 16), 0xa81b2c, { p: [0, 0.425, -0.025], r: [-0.14, 0, 0] });
      g.bone = B.flap;
      g.add(strand([[0, -0.03, 0.01], [0, 0.14, -0.02], [-0.01, 0.29, -0.05], [-0.06, 0.42, -0.11], [-0.18, 0.49, -0.18], [-0.31, 0.41, -0.23], [-0.37, 0.24, -0.25]], [0.295, 0.265, 0.21, 0.155, 0.115, 0.085, 0.045], 12, 11), red);
      g.add(ball(0.08, 9, 7), white, { p: [-0.38, 0.2, -0.25] });
    },
  },
  // Long brown hair in two heavy halves, sunglasses parked on top, and a list longer than the shop.
  sandra: {
    z: -0.1, shoulder: [0.27, 0.51, 0], head: [0, 0.62, 0.02], label: 2.8,
    arm: { len: 0.35, r: 0.078, sleeve: 0x3ed6a8, hand: 0xf6c7a6, cuff: 0xd9fff1 }, legs: 0x3f4f7a,
    flap: { on: 'torso', p: [-0.3, 0.34, -0.17], kind: 'cloth' }, ears: { p: [0.095, 0.34, -0.17], kind: 'dangle' },
    draw(g) {
      const skin = 0xf6c7a6, hair = 0x75421f, wool = MINT;
      g.bone = B.torso;
      g.add(lathe([[0.31, -0.02], [0.33, 0.06], [0.28, 0.24], [0.29, 0.42], [0.2, 0.57], [0.12, 0.62], [0, 0.63]], 14), (_x, y) => (y > 0.28 && y < 0.4 ? 0xd9fff1 : wool), { s: [1, 1, 0.88] });
      g.add(ring(0.13, 0.05, 5, 12), 0x2cbf93, { p: [0, 0.6, 0.01], r: [PI / 2, 0, 0] });
      g.add(rbox(0.05, 0.15, 0.17, 0.02), 0x2cbf93, { p: [-0.29, 0.29, -0.09], r: [0, 0.35, 0.1] }); // pocket
      g.bone = B.flap; // the list
      g.add(box(0.2, 0.86, 0.014).translate(0, -0.4, 0), 0xffffff);
      for (let i = 0; i < 7; i++) for (const s of [1, -1]) g.add(new THREE.PlaneGeometry(i % 3 ? 0.12 : 0.08, 0.028), i === 2 || i === 4 ? TOMATO : PLUM, { p: [(i % 3 ? 0.015 : 0.035) * s, -0.12 - i * 0.1, s * 0.011], r: [0, s > 0 ? 0 : PI, 0] });
      face(g, { skin, eye: 0.057, lash: true, brow: 0x5c3217, mouth: 'grin', mr: 0.075, nose: 0.036, s: [0.98, 1.03, 1] });
      g.add(ball(0.295, 14, 10), hair, { p: [0, 0.3, -0.045], s: [1.02, 1, 0.98] });
      for (const s of [1, -1]) { // centre parting: a curtain on each side of the face
        g.add(strand([[s * 0.01, 0.535, 0.13], [s * 0.13, 0.47, 0.215], [s * 0.25, 0.32, 0.13], [s * 0.285, 0.12, 0.06], [s * 0.27, -0.1, 0.05], [s * 0.23, -0.24, 0.08]], [0.03, 0.055, 0.072, 0.08, 0.075, 0.01], 6, 7), hair);
        g.add(cyl(0.085, 0.085, 0.022, 10), 0x2b1a38, { p: [s * 0.1, 0.545, 0.135], r: [0.95, 0, 0] });
        g.add(ring(0.085, 0.014, 3, 10), CORAL, { p: [s * 0.1, 0.551, 0.143], r: [0.95 - PI / 2, 0, 0] });
      }
      g.tube([-0.03, 0.56, 0.15], [0.03, 0.56, 0.15], 0.014, CORAL, 4);
      for (const s of [1, -1] as const) {
        g.bone = s > 0 ? B.earL : B.earR;
        g.add(strand([[0, 0.12, 0.02], [s * 0.03, -0.1, -0.06], [s * 0.05, -0.34, -0.12], [s * 0.0, -0.56, -0.1], [s * 0.03, -0.72, -0.16]], [0.1, 0.17, 0.175, 0.13, 0.008], 7, 7), hair);
      }
    },
  },
  // Cap on backwards, so from behind it is the right way round. An allen key where others keep a pencil.
  willy: {
    z: -0.09, shoulder: [0.35, 0.51, 0], head: [0, 0.62, 0.02], label: 2.75,
    arm: { len: 0.33, r: 0.096, sleeve: 0x3f8ee8, hand: 0xeeb48f, hr: 0.1, cuff: 0x2a6cbd }, legs: 0x3a3f5c,
    draw(g) {
      const skin = 0xeeb48f, beard = 0x5b3724, hood = 0x3f8ee8, dk = 0x2a6cbd, cap = 0x2c2a52;
      g.bone = B.torso;
      g.add(lathe([[0.32, -0.02], [0.36, 0.03], [0.375, 0.2], [0.37, 0.42], [0.25, 0.57], [0.12, 0.62], [0, 0.63]], 14), (_x, y) => (y < 0.04 ? dk : hood), { s: [1, 1, 0.82] });
      g.add(box(0.36, 0.17, 0.05), dk, { p: [0, 0.16, 0.29], r: [-0.02, 0, 0] }); // belly pocket
      g.add(ring(0.19, 0.075, 6, 14), dk, { p: [0, 0.59, -0.02], r: [PI / 2 + 0.2, 0, 0], s: [1.1, 1, 1] }); // hood, down
      g.add(ball(0.21, 11, 9), hood, { p: [0, 0.5, -0.29], s: [1.15, 0.95, 0.62], r: [0.25, 0, 0] });
      g.add(ball(0.13, 9, 6), dk, { p: [0, 0.6, -0.26], s: [1.2, 0.5, 0.8] });
      for (const s of [1, -1]) { g.tube([s * 0.08, 0.54, 0.22], [s * 0.1, 0.32, 0.325], 0.014, CREAM, 5); g.add(ball(0.024, 6, 4), TOMATO, { p: [s * 0.1, 0.31, 0.328] }); }
      // beard first: the mouth lies on it
      const at = face(g, { skin, eye: 0.052, brow: beard, browT: 0.02, nose: 0.052, mouth: 'grin', mr: 0.062, my: 0.105, mz: 0.02, s: [1.02, 1.03, 1.05] });
      g.add(new THREE.SphereGeometry(0.296, 14, 4, 0, TAU, PI * 0.6, PI * 0.4), beard, { p: [0, 0.255, 0.012], s: [1.02, 1.05, 1.02] });
      for (const s of [1, -1]) {
        g.add(strand([[0, 0.155, at(0, 0.155) + 0.022], [s * 0.06, 0.145, at(0.06, 0.145) + 0.02], [s * 0.115, 0.085, at(0.115, 0.08) + 0.016]], [0.024, 0.026, 0.016], 5, 4), beard);
        g.add(ball(0.09, 7, 5), beard, { p: [s * 0.25, 0.235, 0.05], s: [0.42, 1.25, 0.8] });
      }
      g.add(ball(0.28, 12, 7), beard, { p: [0, 0.24, -0.035], s: [1.0, 0.85, 0.95] });
      g.add(lathe([[0.27, 0], [0.297, 0], [0.297, 0.07], [0.27, 0.17], [0.16, 0.25], [0, 0.275]], 16), (x, _y, z) => (Math.floor((Math.atan2(x, z) + 7) / (TAU / 4)) % 2 ? cap : 0x3b3870), { p: [0, 0.35, -0.02], r: [-0.1, 0, 0] });
      g.add(ball(0.035, 7, 4), CORAL, { p: [0, 0.625, -0.045] });
      g.add(new THREE.CylinderGeometry(0.25, 0.25, 0.034, 14, 1, false), CORAL, { p: [0, 0.36, -0.285], r: [-0.22, 0, 0], s: [1, 1, 1.0] });
      // allen key over the ear
      g.tube([0.31, 0.32, -0.12], [0.325, 0.345, 0.17], 0.019, 0xc9c3d6, 6); g.tube([0.325, 0.345, 0.16], [0.328, 0.24, 0.175], 0.019, 0xc9c3d6, 6);
    },
  },
  // Red curls that arrive a moment before she does, round tinted glasses, and earrings with their own weather.
  julia: {
    z: -0.1, shoulder: [0.27, 0.52, 0], head: [0, 0.64, 0.02], label: 3.0,
    arm: { len: 0.35, r: 0.08, sleeve: 0x9b6bff, hand: 0xf8cfb4, cuff: 0x6d3fd0 },
    flap: { on: 'head', p: [0, 0.12, -0.14], kind: 'spring' }, ears: { p: [0.31, 0.12, 0.17], kind: 'dangle' },
    draw(g) {
      const skin = 0xf8cfb4, coat = VIOLET, dk = 0x6d3fd0;
      g.bone = B.torso;
      g.add(lathe([[0.33, -0.03], [0.31, 0.08], [0.27, 0.24], [0.3, 0.44], [0.2, 0.57], [0, 0.62]], 14), coat, { s: [1, 1, 0.88] });
      g.add(ball(0.2, 9, 8), CREAM, { p: [0, 0.38, 0.125], s: [0.62, 1.2, 0.75] });
      for (const s of [1, -1]) g.add(strand([[s * 0.05, 0.12, 0.27], [s * 0.13, 0.36, 0.27], [s * 0.17, 0.57, 0.1], [s * 0.08, 0.63, -0.12]], [0.02, 0.055, 0.06, 0.05], 5, 6), dk);
      g.add(ring(0.292, 0.026, 4, 14), dk, { p: [0, 0.17, 0], r: [PI / 2, 0, 0], s: [1, 0.88, 1] });
      const at = face(g, { skin, eye: 0.05, brow: 0xa83412, nose: 0.036, lip: 0xc92f4a, mr: 0.08, my: 0.11 });
      for (const s of [1, -1]) { // tinted lenses lie behind the pupils, so that the eyes still show
        g.add(cyl(0.092, 0.092, 0.014, 14), 0xe9c9ff, { p: [s * 0.112, 0.27, at(0.1, 0.27) + 0.008], r: [PI / 2, 0, s * -0.18] });
        g.add(ball(0.036, 9, 7), 0x35203f, { p: [s * 0.1, 0.268, at(0.1, 0.27) + 0.018], s: [1, 1.2, 0.45] });
        g.add(ball(0.012, 5, 4), 0xffffff, { p: [s * 0.1 + 0.012, 0.285, at(0.1, 0.27) + 0.035] });
      }
      glasses(g, 0x5a2a9c, 0.097, at(0.1, 0.27) + 0.018, 0.017);
      g.bone = B.flap; // a cloud with curls all over it, open round the face
      g.add(ball(0.4, 13, 10), 0xc9441a, { p: [0, 0.15, -0.05], s: [1, 1, 0.76] });
      for (let i = 0; i < 27; i++) {
        const y = 1 - (i + 0.5) / 13.5, k = Math.sqrt(1 - y * y), x = Math.cos(i * 2.4 + 0.5) * k, z = Math.sin(i * 2.4 + 0.5) * k;
        if (z < 0.5) g.add(ball(0.125 + 0.025 * Math.sin(i * 5), 8, 6), [0xe2541f, 0xef6829, 0xd84c1c][i % 3], { p: [x * 0.36, 0.15 + y * 0.37, z * 0.27 - 0.05] });
      }
      ([[0, 0.375, 0.27, 0.11], [0.17, 0.33, 0.26, 0.105], [-0.17, 0.34, 0.26, 0.105], [0.29, 0.21, 0.19, 0.105], [-0.29, 0.21, 0.19, 0.105]] as const).forEach(([x, y, z, r], i) => g.add(ball(r, 8, 6), i % 2 ? 0xe2541f : 0xef6829, { p: [x, y, z] }));
      for (const s of [1, -1] as const) {
        g.bone = s > 0 ? B.earL : B.earR;
        g.add(ring(0.075, 0.02, 5, 12), MUSTARD, { p: [s * 0.02, -0.09, 0.03] }); g.add(ball(0.035, 7, 5), MINT, { p: [s * 0.02, -0.165, 0.03] });
      }
    },
  },
  // Platinum bob, coral everything, and a bun in the hand that should be steering.
  kikki: {
    z: -0.1, shoulder: [0.28, 0.51, 0], head: [0, 0.62, 0.02], label: 2.75, open: true,
    arm: { len: 0.34, r: 0.08, sleeve: 0xf078a0, hand: 0xf6c9ac, cuff: 0xffd9e6 },
    flap: { on: 'torso', p: [0.1, 0.6, -0.25], kind: 'cloth' }, pose: { l: 2.4 },
    draw(g) {
      const skin = 0xf6c9ac, hair = 0xfff1cc, knit = 0xf078a0, red = 0xff5f4e;
      const dots = (w: number, h: number, z: number, s: number) => { for (let i = 0; i < 7; i++) g.add(new THREE.CircleGeometry(0.032, 6), CREAM, { p: [((i % 2) - 0.5) * w * 0.52 * (1 - i * 0.03), -0.07 - (i / 7) * h, z], r: [0, s > 0 ? 0 : PI, 0] }); };
      g.bone = B.torso;
      g.add(lathe([[0.34, -0.03], [0.335, 0.1], [0.3, 0.3], [0.29, 0.43], [0.19, 0.57], [0, 0.63]], 14), knit, { s: [1, 1, 0.92] });
      g.add(box(0.075, 0.5, 0.05), 0xffd9e6, { p: [0, 0.22, 0.29], r: [-0.13, 0, 0] });
      for (const y of [0.08, 0.2, 0.32]) g.add(ball(0.026, 6, 4), red, { p: [0, y, 0.338 - y * 0.13] });
      g.add(ring(0.17, 0.075, 6, 15), (x, y, z) => (Math.floor((Math.atan2(y, x) + 7) * 4.8) % 3 === 0 && z > -0.03 ? CREAM : red), { p: [0, 0.59, 0], r: [-PI / 2, 0, 0], s: [1.08, 1, 0.9] });
      g.add(ball(0.075, 8, 6), red, { p: [0.1, 0.59, -0.24], s: [1.1, 0.9, 0.9] });
      g.bone = B.flap;
      g.add(box(0.25, 0.56, 0.03).translate(0, -0.27, 0), red); dots(0.25, 0.5, -0.0165, -1); dots(0.25, 0.5, 0.0165, 1);
      g.add(box(0.17, 0.4, 0.03), 0xe04a3c, { p: [0.12, -0.2, 0.03], r: [0, 0, 0.35] });
      g.bone = B.armL; // cinnamon bun, already tasted by nobody
      g.add(cyl(0.135, 0.15, 0.09, 12), 0xd9924a, { p: [0.03, -0.46, 0.07], r: [0.5, 0, 0.25] });
      for (const [r, y] of [[0.105, 0.045], [0.055, 0.055]]) g.add(ring(r, 0.024, 4, 10), 0x8a4a22, { p: [0.03 - y * 0.25, -0.46 + y, 0.07 + y * 0.5], r: [0.5 + PI / 2, 0, 0.25] });
      for (let i = 0; i < 5; i++) { const a = i * 2.4; g.add(box(0.026, 0.02, 0.026), 0xffffff, { p: [0.02 + Math.sin(a) * 0.085, -0.4 - Math.cos(a) * 0.04, 0.095 + Math.cos(a) * 0.08], r: [0.5, a, 0] }); }
      const at = face(g, { skin, eye: 0.05, lash: true, brow: 0xd9b878, browT: 0.011, lip: 0xf0402f, mr: 0.075, my: 0.12, nose: 0.038 });
      // the bob: straight edge at the bottom, open in front
      g.add(lathe([[0.24, 0.055], [0.355, 0.03], [0.368, 0.1], [0.35, 0.28], [0.31, 0.4], [0.24, 0.49], [0.13, 0.56], [0, 0.58]], 16, 0.8, TAU - 1.6), hair, { p: [0, 0, -0.01] });
      g.add(ball(0.29, 12, 8), hair, { p: [0, 0.31, -0.03], s: [1, 0.96, 0.92] });
      g.add(strand([[-0.24, 0.3, 0.16], [-0.17, 0.42, 0.21], [0, 0.475, 0.2], [0.17, 0.44, 0.19], [0.27, 0.28, 0.14]], [0.03, 0.07, 0.085, 0.075, 0.02], 7, 7), hair); // swept fringe
      glasses(g, 0xf0402f, 0.082, at(0.1, 0.27) + 0.024, 0.016);
      for (const s of [1, -1]) g.add(cone(0.03, 0.08, 5), 0xf0402f, { p: [s * 0.19, 0.345, at(0.17, 0.33) + 0.03], r: [0, 0, s * -0.9] }); // winged corners
    },
  },
  // A silver bun with knitting needles, and a big triangular shawl.
  ulla: {
    z: -0.1, shoulder: [0.27, 0.48, 0], head: [0, 0.57, 0.03], label: 2.95,
    arm: { len: 0.33, r: 0.078, sleeve: 0x7a5aa0, hand: 0xf4c9ae, cuff: 0xfff0d8 },
    flap: { on: 'torso', p: [0, 0.52, -0.31], kind: 'cloth' },
    draw(g) {
      const skin = 0xf4c9ae, hair = 0xdedbea, shawl = 0xfff0d8, dress = 0x7a5aa0, teal = 0x2f9c98;
      g.bone = B.torso;
      g.add(lathe([[0.36, -0.03], [0.34, 0.12], [0.27, 0.42], [0.17, 0.58], [0, 0.61]], 14), dress);
      g.add(lathe([[0.375, 0.24], [0.375, 0.27], [0.32, 0.44], [0.19, 0.6], [0.12, 0.63]], 16), (_x, y) => (y > 0.31 && y < 0.42 ? teal : shawl), { s: [1.02, 1, 0.98] });
      g.add(ball(0.05, 9, 7), TOMATO, { p: [0, 0.47, 0.285] });
      g.bone = B.flap; // tip of the shawl
      for (const [w, h, y, z, c] of [[0.28, 0.54, 0, 0, shawl], [0.19, 0.35, -0.06, -0.012, teal], [0.095, 0.17, -0.11, -0.024, shawl]] as const)
        g.plate([[w, y, z], [-w, y, z], [-0.02, y - h, z], [0.02, y - h, z]], 0.03, c);
      for (const [x, y] of [[0, -0.56], [0.105, -0.36], [-0.105, -0.36], [0.2, -0.17], [-0.2, -0.17]]) g.add(ball(0.042, 6, 4), TOMATO, { p: [x, y, -0.01] });
      const at = face(g, { skin, eye: 0.048, brow: 0xb9b4cc, browT: 0.012, nose: 0.045, my: 0.125, mr: 0.08, lip: 0xc2525e, s: [1.02, 0.98, 1] });
      g.add(ball(0.295, 14, 10), hair, { p: [0, 0.3, -0.045], s: [1.04, 0.98, 0.96] });
      for (const s of [1, -1]) g.add(strand([[0, 0.53, 0.14], [s * 0.14, 0.46, 0.2], [s * 0.25, 0.32, 0.14], [s * 0.27, 0.2, 0.03]], [0.03, 0.055, 0.055, 0.02], 6, 6), 0xeceaf4); // soft waves from the parting
      g.add(ball(0.19, 13, 10), hair, { p: [0, 0.63, -0.11], s: [1.1, 0.92, 1.05] });
      g.add(ring(0.12, 0.022, 4, 12), 0xb9b4cc, { p: [0, 0.68, -0.13], r: [PI / 2 - 0.25, 0, 0] });
      g.add(ring(0.135, 0.034, 5, 13), teal, { p: [0, 0.5, -0.085], r: [PI / 2 - 0.15, 0, 0] });
      for (const s of [1, -1]) {
        g.tube([s * 0.36, 0.86, -0.15], [s * -0.29, 0.48, -0.1], 0.018, s > 0 ? TOMATO : MINT, 5);
        g.add(ball(0.05, 8, 6), s > 0 ? TOMATO : MINT, { p: [s * 0.37, 0.865, -0.15] });
      }
      glasses(g, 0x6a4a8a, 0.08, at(0.1, 0.27) + 0.024);
    },
  },
  // Flat tweed cap, bow tie, braces outside the cardigan for safety, and a moustache in its Sunday best.
  janne: {
    z: -0.09, shoulder: [0.31, 0.5, 0], head: [0, 0.61, 0.02], label: 2.75,
    arm: { len: 0.34, r: 0.088, sleeve: 0x2f9e6e, hand: 0xf1bf9f, hr: 0.098, cuff: 0xfff4e0 }, legs: 0x6e5a48,
    draw(g) {
      const skin = 0xf1bf9f, knit = LEAF, white = 0xfbf8fc, brace = 0x8c2f3a;
      const tweed: Paint = (x, y, z) => [0x938060, 0x87744f, 0x9c8966, 0x8c7958][(Math.floor(x * 11 + 40) + Math.floor(z * 11 + y * 5 + 40) * 3) & 3];
      g.bone = B.torso;
      g.add(lathe([[0.34, -0.03], [0.355, 0.08], [0.35, 0.28], [0.32, 0.44], [0.21, 0.58], [0, 0.63]], 14), knit, { s: [1, 1, 0.88] });
      g.add(ring(0.345, 0.03, 4, 15), 0x23805a, { p: [0, 0.02, 0], r: [PI / 2, 0, 0], s: [1, 0.88, 1] });
      g.add(ball(0.22, 9, 8), CREAM, { p: [0, 0.42, 0.11], s: [0.6, 1.0, 0.86] });
      for (const s of [1, -1]) {
        g.add(strand([[s * 0.19, 0.04, 0.27], [s * 0.185, 0.36, 0.268], [s * 0.18, 0.58, 0.11], [s * 0.14, 0.59, -0.14], [s * 0.05, 0.38, -0.3], [s * 0.02, 0.2, -0.32]], [0.03, 0.03], 4, 11), brace); // meet in a Y on the back
        g.add(strand([[s * 0.015, 0.0, 0], [s * 0.09, 0.0, 0], [s * 0.15, 0.0, 0]], [0.02, 0.045, 0.07], 6, 2), TOMATO, { p: [0, 0.585, 0.245], s: [1, 1, 0.6] });
        g.add(ball(0.069, 7, 4), TOMATO, { p: [s * 0.15, 0.585, 0.245], s: [0.35, 1, 0.6] });
      }
      g.tube([0, 0.23, -0.318], [0, 0.04, -0.315], 0.03, brace, 5); g.add(rbox(0.09, 0.07, 0.03, 0.012), MUSTARD, { p: [0, 0.24, -0.33] });
      g.add(ball(0.034, 7, 5), 0xd6402a, { p: [0, 0.585, 0.26] });
      const at = face(g, { skin, eye: 0.048, nose: 0.06, s: [1, 1.02, 1.02], my: 0.055, mr: 0.05 });
      for (const s of [1, -1]) {
        g.add(strand([[0, 0.15, at(0, 0.15) + 0.03], [s * 0.09, 0.125, at(0.09, 0.12) + 0.035], [s * 0.19, 0.09, at(0.19, 0.12) + 0.03], [s * 0.27, 0.155, 0.2]], [0.045, 0.066, 0.05, 0.004], 6, 7), white);
        g.add(ball(0.06, 7, 5), white, { p: [s * 0.115, 0.363, at(0.11, 0.36) + 0.026], s: [1.35, 0.55, 0.6], r: [0, s * 0.3, s * -0.12] });
        g.add(ball(0.08, 7, 5), 0xe4e0ea, { p: [s * 0.245, 0.27, 0.0], s: [0.65, 1.15, 1.1] });
      }
      g.add(ball(0.28, 12, 7), 0xe4e0ea, { p: [0, 0.22, -0.045], s: [1, 0.8, 0.93] });
      // cap: a flat disc pulled forward over a short peak
      g.add(new THREE.SphereGeometry(0.34, 14, 8), tweed, { p: [0, 0.485, -0.005], s: [1, 0.42, 1.03], r: [-0.02, 0, 0] });
      g.add(cyl(0.285, 0.285, 0.07, 14), 0x6b5a3e, { p: [0, 0.42, -0.02], r: [-0.12, 0, 0] });
      g.add(new THREE.SphereGeometry(0.2, 12, 5), 0x7d6a4a, { p: [0, 0.445, 0.27], s: [1.1, 0.16, 0.75], r: [0.05, 0, 0] });
      g.add(ball(0.034, 7, 4), 0x6b5a3e, { p: [0, 0.63, -0.005] });
    },
  },
  // On holiday since the car park. Straw hat, a garland, and sunglasses worn where they do no harm.
  freddy: {
    z: -0.1, shoulder: [0.31, 0.51, 0], head: [0, 0.62, 0.02], label: 2.85,
    arm: { len: 0.34, r: 0.092, sleeve: 0xff8a1f, hand: 0xeab08a, hr: 0.098 }, legs: 0xd9c7a0, loose: 1.3,
    draw(g) {
      const skin = 0xeab08a, shirt = 0xff8a1f, grey = 0xc9c6d2, petals = [CREAM, 0xe0567a, 0xffe08a];
      g.bone = B.torso;
      g.add(lathe([[0.37, -0.03], [0.365, 0.1], [0.345, 0.3], [0.31, 0.45], [0.2, 0.58], [0, 0.63]], 15), shirt);
      const bloom = (a: number, y: number, r: number, i: number) => { const d = (y < 0.3 ? 0.367 - y * 0.07 : 0.35 - (y - 0.3) * 0.28) + 0.013, tilt = y > 0.3 ? -0.3 : -0.08;
        for (const [q, c, o] of [[flower(r), petals[i % 3], 0], [new THREE.CircleGeometry(r * 0.3, 5), i % 3 === 2 ? TOMATO : 0x3b9a6e, 0.006]] as const) g.add(q.rotateX(tilt), c, { p: [Math.sin(a) * (d + o), y, Math.cos(a) * (d + o)], r: [0, a, 0] }); };
      for (let i = 0; i < 14; i++) bloom(i * 2.4 + 0.3, [0.24, 0.42, 0.1][i % 3], 0.095, i >> 1);
      for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; g.add(ball(0.072, 6, 4), [0xe0567a, CREAM, VIOLET, 0xffe08a, MINT][i % 5], { p: [Math.sin(a) * 0.225, 0.56 - Math.cos(a) * 0.075, Math.cos(a) * 0.235], s: [1, 0.85, 1] }); }
      const at = face(g, { skin, eye: 0.05, brow: grey, browT: 0.017, nose: 0.05, lip: 0x9c3f3a, my: 0.095, mr: 0.07 });
      // neat goatee with a moustache
      g.add(strand([[0, 0.06, 0.235], [0, -0.01, 0.235], [0, -0.09, 0.245]], [0.075, 0.075, 0.012], 9, 5), grey, { s: [1.05, 1, 1] });
      for (const s of [1, -1]) {
        g.add(strand([[0, 0.158, at(0, 0.155) + 0.012], [s * 0.05, 0.148, at(0.05, 0.145) + 0.014], [s * 0.1, 0.105, at(0.1, 0.105) + 0.008]], [0.02, 0.024, 0.012], 6, 4), grey);
        g.add(ball(0.08, 7, 5), grey, { p: [s * 0.25, 0.28, -0.01], s: [0.6, 1.2, 1.1] });
      }
      g.add(ball(0.28, 12, 7), grey, { p: [0, 0.24, -0.045], s: [1, 0.82, 0.93] });
      // hat pushed back, sunglasses on the crown
      const tilt = -0.2, hy = 0.4;
      g.add(lathe([[0.2, -0.005], [0.4, -0.02], [0.52, 0.005], [0.52, 0.03], [0.4, 0.02], [0.288, 0.035], [0.27, 0.14], [0.225, 0.22], [0.12, 0.25], [0, 0.235]], 17), (x, y, z) => (y > 0.035 && y < 0.14 && Math.hypot(x, z) < 0.3 ? 0xe0567a : Math.floor(Math.hypot(x, z) * 18 + y * 9) % 2 ? 0xf3d58c : 0xe5c070), { p: [0, hy, -0.03], r: [tilt, 0, 0] });
      for (const s of [1, -1]) { g.add(ball(0.082, 11, 8), 0x2b1a38, { p: [s * 0.098, 0.525, 0.232], s: [1.08, 0.78, 0.3], r: [tilt - 0.1, s * 0.3, 0] }); g.add(ball(0.09, 11, 8), 0xffffff, { p: [s * 0.098, 0.526, 0.224], s: [1.08, 0.8, 0.28], r: [tilt - 0.1, s * 0.3, 0] }); }
      g.tube([-0.03, 0.545, 0.25], [0.03, 0.545, 0.25], 0.013, 0xffffff, 5);
    },
  },
  // Sweatband, towel, whistle. The ponytail does the interval training.
  lena: {
    z: -0.1, shoulder: [0.29, 0.52, 0], head: [0, 0.64, 0.02], label: 2.85, loose: 1.2,
    arm: { len: 0.35, r: 0.08, sleeve: 0x57296b, hand: 0xf2bd9c, cuff: 0xff8a6b }, legs: 0x57296b,
    flap: { on: 'head', p: [0, 0.5, -0.27], kind: 'cloth' }, pose: { flap: [0.55, 0, 0.75] },
    draw(g) {
      const skin = 0xf2bd9c, hair = 0xd5d2e2, lite = 0xefedf6, suit = 0x57296b;
      g.bone = B.torso;
      g.add(lathe([[0.29, -0.03], [0.31, 0.03], [0.28, 0.22], [0.3, 0.33], [0.31, 0.43], [0.21, 0.57], [0, 0.63]], 14), (_x, y) => (y > 0.33 && y < 0.43 ? CORAL : y < 0.02 ? CORAL : suit), { s: [1, 1, 0.86] });
      g.add(box(0.022, 0.5, 0.02), CREAM, { p: [0, 0.24, 0.262] });
      // towel round the neck, whistle on a string
      g.add(ring(0.185, 0.07, 6, 15), CREAM, { p: [0, 0.59, -0.02], r: [PI / 2 + 0.12, 0, 0], s: [1.12, 1, 0.9] });
      for (const s of [1, -1]) g.add(strand([[s * 0.17, 0.6, 0.08], [s * 0.17, 0.52, 0.21], [s * 0.165, 0.36, 0.265], [s * 0.17, 0.17, 0.275]], [0.06, 0.07, 0.06, 0.075], 6, 7), (_x, y) => (y < 0.25 ? MINT : CREAM));
      for (const s of [1, -1]) g.tube([s * 0.09, 0.56, 0.24], [0, 0.32, 0.3], 0.01, TOMATO, 4);
      g.add(ball(0.05, 8, 6), TOMATO, { p: [0, 0.29, 0.31] }); g.add(box(0.085, 0.04, 0.045), TOMATO, { p: [0.05, 0.312, 0.31] });
      face(g, { skin, eye: 0.054, lash: true, brow: 0xa9a4bc, mouth: 'grin', mr: 0.072, my: 0.135, nose: 0.038, s: [0.97, 1.02, 1] });
      g.add(ball(0.288, 14, 10), hair, { p: [0, 0.305, -0.04], s: [1.01, 0.98, 0.97] });
            g.add(lathe([[0.27, -0.045], [0.303, -0.038], [0.303, 0.038], [0.27, 0.045]], 18), CORAL, { p: [0, 0.4, -0.03], r: [-0.2, 0, 0], s: [0.99, 1, 1] });
      g.add(ring(0.07, 0.032, 5, 10), CORAL, { p: [0, 0.5, -0.29], r: [0.5, 0, 0] });
      g.bone = B.flap;
      g.add(strand([[0, 0.0, 0.04], [0, 0.07, -0.12], [0, -0.05, -0.24], [0, -0.28, -0.24], [0, -0.48, -0.16], [0.02, -0.62, -0.22]], [0.05, 0.1, 0.135, 0.13, 0.09, 0.005], 8, 9), lite);
    },
  },
};

function buildArms(g: Geo, r: Rig) {
  if (r.y === undefined) { // legs down to the basket floor
    g.bone = B.torso;
    for (const s of [1, -1]) g.add(cyl(0.11, 0.1, 0.24, 6, true), r.legs ?? PLUM, { p: [s * 0.14, -0.1, 0] });
  }
  for (const b of [B.armL, B.armR]) {
    g.bone = b;
    g.add(pill(r.arm.r, r.arm.len - r.arm.r, 6), r.arm.sleeve, { p: [0, -r.arm.len / 2, 0] });
    if (r.arm.cuff !== undefined) g.add(cyl(r.arm.r * 1.1, r.arm.r * 1.18, 0.055, 7, true), r.arm.cuff, { p: [0, -r.arm.len + 0.045, 0] });
    g.add(ball(r.arm.hr ?? r.arm.r * 1.12, 8, 6), r.arm.hand, { p: [0, -r.arm.len - 0.03, 0] });
  }
}

// ------------------------------------------------------------------ items: in the hand and on the floor

function drawPot(g: Geo, color: number, p: V3 = [0, 0, 0], s = 1) {
  const at = (x: number, y: number, z: number): V3 => [p[0] + x * s, p[1] + y * s, p[2] + z * s];
  g.add(cyl(0.13, 0.17, 0.32, 10), color, { p: at(0, 0.16, 0), s: [s, s, s] });
  g.add(cyl(0.157, 0.169, 0.1, 10, true), CREAM, { p: at(0, 0.1, 0), s: [s, s, s] });
  g.add(cyl(0.02, 0.135, 0.09, 10), CREAM, { p: at(0, 0.36, 0), s: [s, s, s] });
  g.add(ball(0.032, 6, 4), PLUM, { p: at(0, 0.43, 0), s: [s, s, s] });
  g.tube(at(0.12, 0.14, 0), at(0.26, 0.31, 0), 0.038 * s, color, 6, 0.024 * s);
  g.add(ring(0.085, 0.024, 5, 8, PI), PLUM, { p: at(-0.14, 0.18, 0), r: [0, 0, PI / 2], s: [s, s, s] });
}

function drawMeatball(g: Geo, r: number) {
  const b = new THREE.IcosahedronGeometry(r, 3), P = b.getAttribute('position'), v = new THREE.Vector3();
  const lump = (n: THREE.Vector3) => 1 + 0.05 * Math.sin(n.x * 7 + 1) * Math.sin(n.y * 6 + 2) + 0.035 * Math.sin(n.z * 11 + n.x * 5) * Math.cos(n.y * 9);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const k = lump(v) * r; P.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  b.computeVertexNormals();
  g.add(b, (x, y, z) => { const n = Math.sin(x / r * 5.1 + 2) * Math.sin(y / r * 4.3) * Math.cos(z / r * 4.7 + 1); return n > 0.32 ? 0x6f3823 : n < -0.38 ? 0xa86543 : COFFEE; });
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 20; i++) { // parsley and spice, golden-angle spread
    const y = 1 - (i + 0.5) / 10, a = i * 2.4, w = Math.sqrt(1 - y * y);
    v.set(Math.cos(a) * w, y, Math.sin(a) * w); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); e.setFromQuaternion(q);
    const d = r * lump(v) * 0.995;
    g.add(ball(r * 0.1, 5, 4), i % 3 ? 0x4fbf5f : SAND, { p: [v.x * d, v.y * d, v.z * d], r: [e.x, e.y, e.z], s: [1.5, 0.35, 0.8] });
  }
}

function pillowGeo(w: number, h: number, puff: number, side: number) {
  const g = new THREE.PlaneGeometry(2, 2, 8, 8), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = Math.pow(Math.max(0, (1 - x ** 4) * (1 - y ** 4)), 0.55);
    p.setXYZ(i, x * w * (1 - 0.13 * (1 - y * y)), y * h * (1 - 0.13 * (1 - x * x)), k * puff);
  }
  if (side < 0) g.rotateY(PI);
  g.computeVertexNormals();
  return g;
}
/** Lies flat, face on the front (+z) edge. */
function drawPillow(g: Geo, k: number) {
  for (const s of [1, -1]) { let t = 0; g.add(pillowGeo(0.5, 0.42, 0.21, s), () => { const c = (t++ >> 1) % 8; return c === 1 || c === 6 ? CREAM : VIOLET; }, { r: [-PI / 2, 0, 0], s: [k, k, k] }); }
  for (const s of [1, -1]) {
    g.add(ball(0.05, 7, 5), 0xffffff, { p: [s * 0.13 * k, 0.14 * k, 0.27 * k], s: [k, k * 1.2, k * 0.7] });
    g.add(ball(0.028, 6, 4), PLUM, { p: [s * 0.12 * k, 0.14 * k, 0.305 * k], s: [k, k * 1.2, k * 0.7] });
    g.add(box(0.13, 0.03, 0.03), PLUM, { p: [s * 0.13 * k, 0.21 * k, 0.28 * k], r: [0, 0, s * 0.4], s: [k, k, k] });
  }
}
function drawWing(g: Geo, s: number, k: number) {
  ([[0.2, 0.42, 0.12, 0.25], [0.33, 0.5, 0.0, 0.05], [0.42, 0.42, -0.13, -0.2]] as const).forEach(([x, l, z, a], i) =>
    g.add(ball(0.5, 8, 5), i === 1 ? 0xffffff : CREAM, { p: [s * x * k, 0, z * k], r: [0, s * -a, 0], s: [l * 1.15 * k, 0.07 * k, 0.2 * k] }));
}
function drawVacuum(g: Geo, k: number) {
  const s: V3 = [k, k, k], at = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k];
  g.add(lathe([[0.5, 0.05], [0.56, 0.09], [0.56, 0.22], [0.5, 0.28]], 20), VIOLET, { s });
  g.add(lathe([[0.51, 0.275], [0.45, 0.33], [0, 0.37]], 20), PLUM, { s });
  g.add(ring(0.36, 0.035, 5, 20), MINT, { p: at(0, 0.345, 0), r: [PI / 2, 0, 0], s });
  // one cross eye, angry lid, teeth of a dust grille
  g.add(ball(0.2, 12, 8), 0xffffff, { p: at(0, 0.36, 0.2), s: [k, k * 0.95, k] });
  g.add(ball(0.095, 8, 6), PLUM, { p: at(0, 0.39, 0.345), s });
  g.add(ball(0.035, 5, 4), 0xffffff, { p: at(0.04, 0.44, 0.415), s });
  for (const x of [1, -1]) g.add(rbox(0.28, 0.1, 0.24, 0.03), TOMATO, { p: at(x * 0.115, 0.52, 0.24), r: [0.25, 0, x * 0.42], s });
  for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) g.add(cone(0.05, 0.11, 4), CREAM, { p: at(x, 0.15, Math.sqrt(0.57 * 0.57 - x * x)), r: [PI, 0, 0], s });
  g.tube(at(-0.16, 0.34, -0.26), at(-0.24, 0.72, -0.36), 0.018 * k, STEEL, 5);
  g.add(ball(0.06, 7, 5), TOMATO, { p: at(-0.24, 0.74, -0.36), s });
}

const DRAW_ITEM: Record<ItemId, (g: Geo) => void> = {
  coffee: g => drawPot(g, TOMATO),
  coffee3: g => { drawPot(g, TOMATO, [0, 0, 0.12], 0.8); drawPot(g, MINT, [0.17, 0, -0.1], 0.8); drawPot(g, VIOLET, [-0.17, 0, -0.1], 0.8); },
  meatball: g => { const h = new Geo(); drawMeatball(h, 0.2); const b = h.build(); g.add(b, 0xffffff, { p: [0, 0.2, 0] }); },
  pillow: g => { const h = new Geo(); drawPillow(h, 0.55); drawWing(h, 1, 0.42); drawWing(h, -1, 0.42); g.add(h.build(), 0xffffff, { p: [0, 0.16, 0], r: [0.3, PI, 0] }); },
  vacuum: g => { const h = new Geo(); drawVacuum(h, 0.44); g.add(h.build(), 0xffffff, { p: [0, 0.1, 0], r: [-0.7, PI, 0] }); },
  rug: g => {
    g.add(cyl(0.105, 0.105, 0.64, 8), CREAM, { p: [0, 0.14, 0], r: [0, 0, PI / 2 + 0.12] });
    g.add(cyl(0.12, 0.12, 0.54, 12), CORAL, { p: [0, 0.14, 0], r: [0, 0, PI / 2 + 0.12] });
    for (const x of [-0.12, 0.12]) g.add(ring(0.125, 0.017, 4, 12), MUSTARD, { p: [x, 0.14 + x * -0.12, 0], r: [0, PI / 2, 0.12] });
  },
  flatpack: g => {
    g.add(box(0.54, 0.4, 0.12), KRAFT, { p: [0, 0.22, 0], r: [0, 0, 0.1] }); g.add(box(0.1, 0.41, 0.13), CREAM, { p: [0.05, 0.225, 0], r: [0, 0, 0.1] });
    g.tube([-0.16, 0.12, -0.075], [-0.16, 0.3, -0.075], 0.02, MINT, 6); g.tube([-0.16, 0.3, -0.075], [-0.04, 0.3, -0.075], 0.02, MINT, 6);
  },
  bubble: g => {
    g.add(cyl(0.17, 0.17, 0.4, 12), 0xb79aff, { p: [0, 0.2, 0] });
    for (let i = 0; i < 24; i++) { const a = (i % 8) * TAU / 8 + (Math.floor(i / 8) % 2) * 0.39; g.add(ball(0.058, 6, 4), 0xe6dcff, { p: [Math.sin(a) * 0.17, 0.08 + Math.floor(i / 8) * 0.12, Math.cos(a) * 0.17] }); }
    g.add(cyl(0.07, 0.07, 0.42, 8), KRAFT, { p: [0, 0.2, 0] });
  },
  lamp: g => {
    g.add(lathe([[0.27, 0], [0.25, 0.08], [0.13, 0.22], [0.06, 0.26], [0, 0.27]], 14), (_x, y) => (y < 0.06 ? CREAM : MUSTARD), { p: [0, 0.12, 0] });
    g.add(cyl(0.27, 0.02, 0.02, 14), PLUM, { p: [0, 0.115, 0] }); g.add(ball(0.08, 8, 6), 0x5f3a75, { p: [0, 0.1, 0] }); g.tube([0, 0.38, 0], [0, 0.52, 0], 0.016, PLUM, 5);
  },
  rush: g => {
    const tag = new THREE.Shape([[-0.22, 0], [0.22, 0], [0.22, 0.32], [0.1, 0.46], [-0.1, 0.46], [-0.22, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)));
    g.add(new THREE.ExtrudeGeometry(tag, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), TOMATO, { p: [0, 0, -0.025] });
    g.add(cyl(0.035, 0.035, 0.11, 8), CREAM, { p: [0, 0.39, 0], r: [PI / 2, 0, 0] });
    for (const s of [1, -1]) {
      g.add(box(0.035, 0.27, 0.012), CREAM, { p: [0, 0.17, s * 0.048], r: [0, 0, s * 0.62] });
      for (const [x, y] of [[0.09, 0.24], [-0.09, 0.1]]) g.add(ring(0.038, 0.014, 4, 9), CREAM, { p: [x * -s, y, s * 0.048] });
    }
  },
};

const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
let flat: THREE.MeshLambertMaterial | null = null;
const flatMat = () => (flat ??= lambert());
const itemGeo = new Map<ItemId, THREE.BufferGeometry>();
function heldGeo(id: ItemId) { let g = itemGeo.get(id); if (!g) { const b = new Geo(); DRAW_ITEM[id](b); itemGeo.set(id, g = b.build()); } return g; }

/** All goods in the basket as one mesh: one on each side of the driver, where the chase camera sees them, and the third balanced on the left one. */
const PILE: { p: V3; r: V3 }[] = [{ p: [0.4, 0.76, 0.36], r: [0.05, 0.35, -0.18] }, { p: [-0.4, 0.76, 0.36], r: [0.05, -0.4, 0.18] }, { p: [0.42, 1.38, 0.46], r: [-0.08, 0.3, -0.06] }];
function pileGeo(goods: GoodId[]) {
  const g = new Geo();
  goods.slice(0, 3).forEach((id, i) => {
    const o = goodMesh(id); o.updateMatrixWorld(true);
    o.traverse(m => {
      if (!(m instanceof THREE.Mesh)) return;
      const mat = Array.isArray(m.material) ? m.material[0] : m.material, geo = (m.geometry as THREE.BufferGeometry).clone().applyMatrix4(m.matrixWorld);
      if (!mat.vertexColors) geo.deleteAttribute('color');
      g.add(geo, mat.color ? mat.color.getHex() : 0xffffff, { p: PILE[i].p, r: PILE[i].r, s: [0.92, 0.92, 0.92] });
    });
  });
  return g.build();
}

// ------------------------------------------------------------------ shared flat things

let shadowMat: THREE.MeshBasicMaterial | null = null, shadowGeo: THREE.PlaneGeometry | null = null;
function shadow(w: number, l: number) {
  if (!shadowMat || !shadowGeo) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
    g.addColorStop(0, 'rgba(45,18,60,.62)'); g.addColorStop(0.55, 'rgba(45,18,60,.46)'); g.addColorStop(1, 'rgba(45,18,60,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    shadowMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    shadowGeo = new THREE.PlaneGeometry(1, 1); shadowGeo.rotateX(-PI / 2);
  }
  const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.set(w, 1, l); m.position.y = 0.03; m.renderOrder = 3;
  return m;
}

let bubbleMat: THREE.ShaderMaterial | null = null, bubbleGeo: THREE.SphereGeometry | null = null;
/** Bubble wrap: rows of shiny blisters on a clear shell, denser towards the rim. */
function bubbleShell() {
  bubbleGeo ??= new THREE.SphereGeometry(1, 28, 18);
  bubbleMat ??= new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vF; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vF=1.-abs(dot(n,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vF; uniform float uT;
      void main(){
        float rows=13., row=floor(vUv.y*rows), lat=(row+.5)/rows, n=max(3.,floor(26.*sin(lat*3.14159)));
        vec2 c=vec2(fract(vUv.x*n+mod(row,2.)*.5),fract(vUv.y*rows))-.5;
        float r=length(c), dot_=1.-smoothstep(.36,.43,r), rim=smoothstep(.22,.38,r)*dot_;
        float hi=1.-smoothstep(.06,.13,length(c-vec2(-.13,.15)));
        float f=pow(vF,2.2), sweep=smoothstep(.0,.12,.12-abs(fract(vUv.x+vUv.y*.6-uT*.35)-.5));
        vec3 col=mix(vec3(.61,.42,1.),vec3(.93,.89,1.),clamp(dot_*.55+hi+sweep*.5,0.,1.)); col=mix(col,vec3(.24,.84,.66),f*.35*(1.-hi));
        gl_FragColor=vec4(pow(col,vec3(2.2)),clamp(.07+dot_*.13+rim*.24+hi*.75+f*.6+sweep*.12,0.,.92));
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(bubbleGeo, bubbleMat); m.renderOrder = 10;
  return m;
}

let dizzyGeo: THREE.BufferGeometry | null = null;
function dizzyRing() {
  if (!dizzyGeo) {
    const g = new Geo();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, p: V3 = [Math.sin(a) * 0.5, Math.sin(a * 2) * 0.07, Math.cos(a) * 0.5];
      if (i % 2) { g.add(box(0.17, 0.12, 0.03), i === 1 ? TOMATO : MINT, { p, r: [0, a, 0.3] }); g.add(ball(0.02, 5, 4), CREAM, { p: [p[0], p[1] + 0.02, p[2]], s: [1, 1, 2] }); }
      else { g.add(ring(0.075, 0.024, 5, 9, PI * 1.6), i ? CORAL : MUSTARD, { p, r: [0, a, i] }); g.add(ball(0.03, 5, 4), VIOLET, { p }); }
    }
    dizzyGeo = g.build();
  }
  return new THREE.Mesh(dizzyGeo, flatMat());
}

function labelSprite(name: string) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, font = '800 34px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  x.font = font;
  const text = name.length > 14 ? name.slice(0, 13) + '…' : name, w = Math.ceil(Math.min(330, x.measureText(text).width)) + 40;
  c.width = w; c.height = 56; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(59,27,74,.86)'; x.beginPath(); x.roundRect(2, 4, w - 4, 48, 15); x.fill();
  x.fillStyle = '#FFF4E0'; x.fillText(text, w / 2, 30, w - 28);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })), at = new THREE.Vector3(), eye = new THREE.Vector3();
  s.renderOrder = 30;
  const size = (d: number) => { const h = 0.3 * Math.min(4, Math.max(1, d / 11)); s.scale.set(h * w / 56, h, 1); };
  size(0);
  s.onBeforeRender = (_r, _s, cam) => size(at.setFromMatrixPosition(s.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld)));
  return s;
}

// ------------------------------------------------------------------ kart view

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Damped spring, stepped in small slices so that slow frames stay stable. */
class Spring {
  v = 0;
  constructor(public x = 0, private k = 180, private c = 14) {}
  step(to: number, dt: number) { for (let t = dt; t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); this.v += ((to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}

interface Skeleton { mesh: THREE.SkinnedMesh; bones: THREE.Bone[]; mat: THREE.MeshLambertMaterial }
/** Builds mesh and bones. Geometry is authored in bone space, so the inverse bind matrices are identity. */
function assemble(char: CharId, withCart: boolean): Skeleton {
  const r = RIG[char], g = new Geo();
  if (withCart) buildCart(g, PAINT[char], PAINT[char] === PLUM);
  buildArms(g, r); r.draw(g);
  const bones = Array.from({ length: B.count }, () => new THREE.Bone());
  const cart = bones[B.cart], torso = bones[B.torso], head = bones[B.head];
  CASTOR.forEach(([x, z], i) => {
    const s = bones[B.swivel + i], w = bones[B.wheel + i];
    cart.add(s); s.add(w); s.position.set(x, PIVOT_Y, z); w.position.set(0, WHEEL_R - PIVOT_Y, -TRAIL);
  });
  cart.add(torso); torso.position.set(0, r.y ?? STAND_Y, r.z); torso.scale.setScalar(DRIVER);
  torso.add(head, bones[B.armL], bones[B.armR]); head.position.set(...r.head);
  bones[B.armL].position.set(...r.shoulder); bones[B.armR].position.set(-r.shoulder[0], r.shoulder[1], r.shoulder[2]);
  (r.flap?.on === 'head' ? head : torso).add(bones[B.flap]); if (r.flap) bones[B.flap].position.set(...r.flap.p);
  head.add(bones[B.earL], bones[B.earR]);
  if (r.ears) { const [x, y, z] = r.ears.p; bones[B.earL].position.set(x, y, z); bones[B.earR].position.set(-x, y, z); }
  const mat = lambert(); if (r.open) mat.side = THREE.DoubleSide;
  const mesh = new THREE.SkinnedMesh(g.build(true), mat);
  mesh.add(cart);
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.6); // fixed: never recomputed from the pose
  return { mesh, bones, mat };
}

const GLOW = new THREE.Color('#FFD98A');

export function createKartView(char: CharId): KartView {
  const rig = RIG[char], { mesh, bones, mat } = assemble(char, true);
  const root = new THREE.Group(); root.name = `kart-${char}`;
  const tilt = new THREE.Group(), body = new THREE.Group(); // tilt: pitch with the floor; body: yaw, lean, squash
  root.add(tilt); tilt.add(body); body.add(mesh);
  const blob = shadow(1.95, 2.7); root.add(blob);
  const shield = bubbleShell(); shield.position.y = 1.15; shield.visible = false; body.add(shield);
  const dizzy = dizzyRing(); dizzy.visible = false; body.add(dizzy);
  const pile = new THREE.Mesh(new THREE.BufferGeometry(), flatMat()); pile.visible = false; bones[B.cart].add(pile);
  const hand = new THREE.Mesh(heldGeo('coffee'), flatMat()); hand.visible = false; body.add(hand);
  for (const m of [pile, hand, dizzy]) m.frustumCulled = false; // small; the kart itself is culled
  let label: THREE.Sprite | null = null, pileKey = '', pileN = 0, held: ItemId | null = null;

  const [cart, torso, head, armL, armR, flap, earL, earR] = [B.cart, B.torso, B.head, B.armL, B.armR, B.flap, B.earL, B.earR].map(i => bones[i]);
  const headTop = rig.label - 0.36, torsoY = torso.position.y;
  let yaw = 0, roll = 0, lean = 0, look = 0, pitch = 0, steer = 0, boost = 0, rush = 0, item = 0, itemPop = 0, spd = 0;
  let spinTotal = 0, lastSpin = 0, wasAir = false, lastY = NaN, vy = 0, floorY = 0, flatY = 0, flatAge = 9, wheelA = 0, shieldS = 0, trickT = 1, trickN = 0, wasTrick = false, shieldOn = false;
  let airLift = 0;
  const swivel = [0, 0, 0, 0];
  const squash = new Spring(0, 320, 15), pop = new Spring(0, 300, 13), swayX = new Spring(0, 120, 7), swayZ = new Spring(0, 110, 7), handP = new THREE.Vector3();

  function update(v: KartVisual, dtIn: number, time: number) {
    const dt = clamp(dtIn, 0, 0.1), first = Number.isNaN(lastY);
    root.position.set(v.x, v.y, v.z); root.rotation.y = v.h;
    if (first) { lastY = floorY = flatY = v.y; wasAir = v.air; }
    const nvy = dt > 0 ? clamp((v.y - lastY) / dt, -20, 20) : vy; lastY = v.y;
    const acc = v.air ? 0 : nvy - vy; vy = damp(vy, nvy, 25, dt);
    spd = damp(spd, v.speed, 8, dt);
    const fast = clamp(spd / 26, 0, 1.4), spinning = v.spin > 0;

    // --- where is the floor? The visual does not say while airborne, so remember it.
    if (Math.abs(v.slope) < 0.06 && !v.air) { flatY = v.y; flatAge = 0; } else flatAge += dt;
    if (!v.air) floorY = v.y;
    else if (!wasAir && v.slope > 0.13 && flatAge < 1.3 && v.y - flatY < 3) floorY = flatY; // left a ramp: the floor is where it began
    floorY = Math.min(floorY, v.y);
    const height = v.y - floorY; airLift = height;

    // --- hop, landing, squash and stretch
    if (v.air && !wasAir) squash.v += 3.2;
    if (!v.air && wasAir) { squash.v -= clamp(3.2 + Math.abs(vy) * 0.55, 3.2, 8); swayX.v += 5; }
    wasAir = v.air;
    const sq = clamp(squash.step(v.air ? 0.05 : 0, dt), -0.28, 0.25);

    // --- body
    yaw = damp(yaw, -v.drift * DRIFT_YAW, DRIFT_YAW_RATE, dt);
    steer = damp(steer, clamp(v.steer, -1, 1), 12, dt);
    boost = damp(boost, v.boost > 0 ? 1 : 0, 9, dt); rush = damp(rush, v.rush ? 1 : 0, 6, dt);
    const turn = steer * Math.min(1, fast * 1.6);
    roll = damp(roll, -(v.drift ? v.drift * (0.1 + 0.03 * v.level) + turn * 0.03 : turn * 0.055), 9, dt);
    pitch = damp(pitch, v.air ? clamp(-vy * 0.022, -0.22, 0.28) : -Math.atan(v.slope), v.air ? 5 : 16, dt);
    if (v.spin > lastSpin + 0.02) spinTotal = v.spin;
    lastSpin = v.spin;
    let spinYaw = 0;
    if (spinning && spinTotal > 0) { const p = 1 - v.spin / spinTotal; spinYaw = TAU * 2 * (1 - (1 - p) * (1 - p)); }
    if (v.trick && !wasTrick) { trickT = 0; trickN++; }
    wasTrick = v.trick; trickT = Math.min(1, trickT + dt / 0.6);
    const te = trickT * trickT * (3 - 2 * trickT), arc = Math.sin(trickT * PI), dir = trickN % 2 ? 1 : -1, tr = trickT < 1 ? arc : 0;
    const jitter = (v.air ? 0 : 1) * fast * (v.slowed ? 2.6 : 1);
    tilt.rotation.x = pitch;
    body.rotation.set(-0.075 * boost - tr * 0.35, yaw + spinYaw + (trickT < 1 ? te * TAU * dir : 0), roll + Math.sin(time * 31) * 0.006 * jitter + tr * 0.22 * dir);
    body.position.y = Math.abs(Math.sin(roll)) * 0.52 + Math.abs(Math.sin(time * 23)) * 0.012 * jitter + tr * 0.25;
    body.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55);
    cart.rotation.z = spinning ? Math.sin(time * 14) * 0.05 : 0;

    // --- castors: trail behind the travel direction, shimmy, spin
    wheelA += (spinning ? spd * 0.4 : spd) / WHEEL_R * dt;
    for (let i = 0; i < 4; i++) {
      const front = i < 2, want = -yaw - (front ? steer * 0.5 : -steer * 0.12) + (v.air ? Math.sin(time * 9 + i * 2) * 0.7 : 0) + (spinning ? time * 11 + i : 0);
      swivel[i] = spinning ? want : damp(((swivel[i] + PI) % TAU + TAU) % TAU - PI, want, 14, dt);
      bones[B.swivel + i].rotation.y = swivel[i] + Math.sin(time * 38 + i * 1.7) * 0.13 * fast * (front ? 1 : 0.5);
      bones[B.wheel + i].rotation.x = wheelA + i;
    }

    // --- driver: hangs into the turn like a sidecar passenger
    lean = damp(lean, turn * 0.2 + v.drift * 0.32, 8, dt);
    look = damp(look, -(steer * 0.34 + v.drift * 0.2), 9, dt);
    swayX.step(clamp(-acc * 0.02, -0.4, 0.4), dt); swayZ.step(lean * 0.9, dt);
    const bob = Math.sin(time * 9 + rig.z * 20), idle = Math.sin(time * 2.4);
    const wob = spinning ? 1 : 0, sit = rig.y === undefined ? 1 : 0.6;
    torso.rotation.set(0.05 + fast * 0.09 - boost * 0.2 + swayX.x * 0.3 - tr * 0.2, 0, (lean + wob * Math.sin(time * 13) * 0.25) * sit);
    torso.position.y = torsoY + (0.012 * bob * fast + idle * 0.006) + Math.max(0, sq) * 0.25 + tr * 0.22;
    head.rotation.set(-0.06 - fast * 0.05 + boost * 0.12 + swayX.x * 0.4 + wob * Math.cos(time * 13) * 0.25, look, (-lean * 0.45 + wob * Math.sin(time * 13 + 1) * 0.35 + bob * 0.02 * fast) * (rig.loose ?? 1));

    // --- arms: on the rim, right one lifts the item, both up for tricks, flailing in a spin
    item = damp(item, v.item ? 1 : 0, 11, dt);
    const up = Math.max(tr, wob * 0.8), fl = wob * Math.sin(time * 21) * 0.5;
    const rest = 0.82 + idle * 0.03, fwd = -0.5 - turn * 0.15;
    const pose = (b: THREE.Object3D, s: number, raise: number) => b.rotation.set(mix(fwd * (1 + 0.25 * s * steer), -0.2, raise) + boost * 0.35 * (1 - raise), 0, s * mix(rest, 2.62 + fl * s, raise));
    pose(armL, 1, up); pose(armR, -1, Math.max(up, item));

    // --- loose bits
    const wind = clamp(spd / 26, 0, 1.5);
    if (rig.flap) {
      const k = rig.flap.kind;
      if (k === 'cloth') flap.rotation.set(0.12 + wind * (rig.flap.on === 'head' ? 0.4 : 0.95) + Math.sin(time * 17) * 0.13 * wind + swayX.x, 0, -swayZ.x * 0.5 + Math.sin(time * 11) * 0.1 * wind);
      else flap.rotation.set(-wind * 0.12 + swayX.x * 0.6, 0, -swayZ.x * 0.55 + swayZ.v * 0.03 + Math.sin(time * 12) * 0.035 * wind);
    }
    if (rig.ears) for (const [e, s] of [[earL, 1], [earR, -1]] as const) {
      if (rig.ears.kind === 'ear') e.rotation.set(wind * 0.35, 0, s * (wind * 0.42 + Math.abs(swayX.x) * 1.2 + clamp(-vy * 0.05, 0, 0.9) + Math.sin(time * 15 + s) * 0.07 * wind) - swayZ.x * 0.6);
      else e.rotation.set(wind * 0.45 + swayX.x, 0, -swayZ.x * 0.9 + s * 0.08 * wind + Math.sin(time * 14 + s) * 0.06 * wind);
    }

    // --- goods
    const key = v.goods.join();
    if (key !== pileKey) {
      if (v.goods.length) { pile.geometry.dispose(); pile.geometry = pileGeo(v.goods); }
      pile.visible = v.goods.length > 0;
      if (v.goods.length > pileN && !first) { pop.x = -0.45; pop.v = 5; }
      pileKey = key; pileN = v.goods.length;
    }
    if (pile.visible) { const p = pop.step(0, dt); pile.scale.set(1 - p * 0.18, 1 + p * 0.5, 1 - p * 0.18); pile.rotation.z = -swayZ.x * 0.09 + Math.sin(time * 27) * 0.01 * jitter; pile.position.y = FLOOR_Y * -p * 0.5; }

    // --- held item floats just above the raised hand and stays upright
    if (v.item && v.item !== held) { held = v.item; hand.geometry = heldGeo(held); itemPop = 0; }
    if (!v.item && item < 0.4) held = null;
    itemPop = damp(itemPop, v.item ? 1 : 0, v.item ? 9 : 22, dt);
    hand.visible = held !== null && itemPop > 0.03;

    // --- shield, dizzy ring, glow
    if (v.shield !== shieldOn) { shieldOn = v.shield; if (shieldOn) shieldS = 0.3; }
    shieldS = shieldOn ? damp(shieldS, 1, 10, dt) : damp(shieldS, 0, 26, dt);
    shield.visible = shieldS > 0.05;
    if (shield.visible) {
      const w = Math.sin(time * 5) * 0.02, s = shieldS * (1 + (shieldOn ? 0 : 0.2));
      shield.scale.set((1.32 + w) * s, (1.42 - w) * s, (1.5 + w) * s); shield.rotation.y = time * 0.25; (shield.material as THREE.ShaderMaterial).uniforms.uT.value = time;
    }
    dizzy.visible = spinning;
    if (spinning) { dizzy.position.set(0, headTop - 0.02, rig.z + rig.head[2]); dizzy.rotation.y = time * 7 - body.rotation.y; dizzy.scale.setScalar(1.5 * Math.min(1, v.spin * 5)); }
    const glow = rush * (0.34 + 0.16 * Math.sin(time * 16)) + boost * 0.05;
    mat.emissive.copy(GLOW).multiplyScalar(glow);

    // --- shadow stays on the floor, smaller and fainter with height
    const sh = clamp(1 - height * 0.18, 0.45, 1);
    blob.position.y = 0.03 - height; blob.rotation.set(v.air ? 0 : pitch, yaw, 0, 'YXZ'); blob.scale.set(1.95 * sh, 1, 2.7 * sh);

    if (label) label.position.y = rig.label + tr * 0.3;
    if (hand.visible) {
      // position from the pose just set; the world matrix is needed anyway this frame
      body.updateMatrixWorld(true);
      handP.set(0, -rig.arm.len - 0.1, 0).applyMatrix4(armR.matrixWorld); body.worldToLocal(handP);
      hand.position.copy(handP); hand.position.y += 0.02 + Math.sin(time * 4) * 0.015;
      hand.rotation.set(0, Math.sin(time * 1.8) * 0.4, -lean * 0.4); hand.scale.setScalar(1.12 * itemPop);
    }
  }

  function setLabel(name: string | null) {
    if (label) { root.remove(label); label.material.map?.dispose(); label.material.dispose(); label = null; }
    if (name) { label = labelSprite(name); label.position.y = rig.label; root.add(label); }
  }

  return {
    root, update, setLabel,
    dispose() { setLabel(null); root.removeFromParent(); mesh.geometry.dispose(); mesh.skeleton.dispose(); mat.dispose(); pile.geometry.dispose(); },
  };
}

// ------------------------------------------------------------------ entities

const outBack = (t: number) => { const u = clamp(t, 0, 1) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };

function meatballView(): EntityView {
  const R = 0.55, N = 26, STEP = 0.42, g = new Geo(); drawMeatball(g, R);
  const root = new THREE.Group(), geo = g.build(), m = new THREE.Mesh(geo, flatMat()), blob = shadow(1.5, 1.5);
  // gravy: a ribbon through the last positions, in world space (root stays at the origin)
  const tg = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), idx: number[] = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  tg.setAttribute('position', attr); tg.setIndex(idx);
  const tm = new THREE.MeshBasicMaterial({ color: 0x9a5a34, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const trail = new THREE.Mesh(tg, tm); trail.frustumCulled = false; trail.renderOrder = 2;
  root.add(m, blob, trail);
  const pts: V3[] = [], axis = new THREE.Vector3(), q = new THREE.Quaternion(); let last: V3 | null = null;
  return {
    root,
    update(e) {
      const p: V3 = [e.x, e.y, e.z];
      if (last) {
        const dx = p[0] - last[0], dz = p[2] - last[2], d = Math.hypot(dx, dz);
        if (d > 6) pts.length = 0; else if (d > 1e-4) { axis.set(dz / d, 0, -dx / d); m.quaternion.premultiply(q.setFromAxisAngle(axis, d / R)); }
      }
      last = p;
      const grow = outBack(e.age * 5);
      m.position.set(e.x, e.y + R * grow + Math.abs(Math.sin(e.age * 11)) * 0.06, e.z); m.scale.setScalar(Math.max(0.05, grow));
      blob.position.set(e.x, e.y + 0.035, e.z);
      if (!pts.length || Math.hypot(p[0] - pts[0][0], p[2] - pts[0][2]) > STEP) { pts.unshift(p); if (pts.length > N - 1) pts.pop(); }
      const all = [p, ...pts];
      for (let i = 0; i < N; i++) {
        const a = all[Math.min(i, all.length - 1)], b = all[Math.min(i + 1, all.length - 1)], c = all[Math.max(0, Math.min(i, all.length - 1) - 1)];
        let nx = -(c[2] - b[2]), nz = c[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        const w = 0.33 * (1 - i / (all.length || 1)) * (0.82 + 0.28 * Math.sin((a[0] + a[2]) * 2.3)), k = Math.max(0, w);
        pos.set([a[0] + nx * k, a[1] + 0.025, a[2] + nz * k, a[0] - nx * k, a[1] + 0.025, a[2] - nz * k], i * 6);
      }
      attr.needsUpdate = true;
    },
    dispose() { root.removeFromParent(); geo.dispose(); tg.dispose(); tm.dispose(); },
  };
}

function pillowView(): EntityView {
  const root = new THREE.Group(), fly = new THREE.Group(), g = new Geo(); drawPillow(g, 1.15);
  const geo = g.build(), wings = [1, -1].map(s => { const w = new Geo(); drawWing(w, s, 1.25); const m = new THREE.Mesh(w.build(), flatMat()); m.position.set(s * 0.44, 0.08, -0.05); return m; });
  fly.add(new THREE.Mesh(geo, flatMat()), ...wings);
  const blob = shadow(1.5, 1.2); root.add(fly, blob);
  let h = NaN, bank = 0;
  return {
    root,
    update(e, dtIn) {
      const dt = clamp(dtIn, 0, 0.1), rate = Number.isNaN(h) || dt === 0 ? 0 : clamp((((e.h - h + PI) % TAU + TAU) % TAU - PI) / dt, -4, 4); h = e.h;
      bank = damp(bank, -rate * 0.22, 8, dt);
      root.position.set(e.x, e.y, e.z); root.rotation.y = e.h;
      const beat = Math.sin(e.age * 24), up = clamp(e.age * 5, 0, 1);
      fly.position.y = 0.55 + 0.45 * up + Math.sin(e.age * 5) * 0.08 - beat * 0.05; fly.rotation.set(0.14, 0, bank + Math.sin(e.age * 3) * 0.08); fly.scale.setScalar(0.4 + 0.6 * outBack(e.age * 4));
      wings[0].rotation.z = 0.3 + beat * 0.65; wings[1].rotation.z = -0.3 - beat * 0.65;
    },
    dispose() { root.removeFromParent(); geo.dispose(); for (const w of wings) w.geometry.dispose(); },
  };
}

function vacuumView(): EntityView {
  const root = new THREE.Group(), body = new THREE.Group(), g = new Geo(); drawVacuum(g, 1.25);
  const b = new Geo();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.tube([0, 0.06, 0], [Math.cos(a) * 0.26, 0.03, Math.sin(a) * 0.26], 0.022, i % 2 ? MUSTARD : CREAM, 3); }
  const geo = g.build(), bg = b.build(), brushes = [1, -1].map(s => { const m = new THREE.Mesh(bg, flatMat()); m.position.set(s * 0.52, 0, 0.5); return m; });
  body.add(new THREE.Mesh(geo, flatMat()), ...brushes);
  const blob = shadow(2.0, 2.0); root.add(body, blob);
  return {
    root,
    update(e) {
      root.position.set(e.x, e.y, e.z); root.rotation.y = e.h;
      const k = Math.max(0.1, outBack(e.age * 4)), t = e.age;
      body.scale.setScalar(k); body.position.y = Math.abs(Math.sin(t * 19)) * 0.035;
      body.rotation.set(Math.sin(t * 27) * 0.025 + 0.03, Math.sin(t * 7) * 0.13, Math.sin(t * 22) * 0.03);
      brushes[0].rotation.y = t * 17; brushes[1].rotation.y = -t * 17;
    },
    dispose() { root.removeFromParent(); geo.dispose(); bg.dispose(); },
  };
}

function rugView(seed = 0.4): EntityView {
  // folds baked into a grid; stripes and zigzag per triangle; fringe at both ends
  const g = new Geo(), W = 1.15, L = 0.95, nx = 22, nz = 14, p = new THREE.PlaneGeometry(W * 2, L * 2, nx, nz).rotateX(-PI / 2), P = p.getAttribute('position');
  const flatP = p.clone();
  const fold = (x: number, z: number) => 0.05 + 0.13 * Math.max(0, Math.sin(x * 4.6 + z * 1.1 + 0.6)) * (0.55 + 0.45 * Math.cos(z * 2.2)) + 0.1 * Math.exp(-((x - 0.95) ** 2 + (z - 0.75) ** 2) * 9) * 2 + 0.07 * Math.exp(-((x + 0.9) ** 2 + (z + 0.7) ** 2) * 7) * 2;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, x * 0.92 + 0.05 * Math.sin(z * 4), fold(x, z), z + 0.06 * Math.sin(x * 5)); }
  p.computeVertexNormals();
  const F = flatP.toNonIndexed().getAttribute('position'); let t = 0;
  g.add(p, () => {
    const i = t++ * 3, x = (F.getX(i) + F.getX(i + 1) + F.getX(i + 2)) / 3, z = (F.getZ(i) + F.getZ(i + 1) + F.getZ(i + 2)) / 3;
    if (Math.abs(z) > 0.8 || Math.abs(x) > 1.03) return CORAL;
    const zig = Math.abs((((x + 5) / 0.42) % 1) - 0.5) * 0.4, q = Math.abs(z) - zig;
    return q > 0.2 && q < 0.36 ? CREAM : q > 0.42 && q < 0.55 ? MUSTARD : Math.abs(z) < 0.12 + zig * 0.3 ? PLUM : TOMATO;
  });
  flatP.dispose();
  for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const z = -0.9 + i * 0.15, x = s * W; g.add(box(0.17, 0.03, 0.05), CREAM, { p: [x * 0.92 + 0.05 * Math.sin(z * 4) + s * 0.07, fold(x, z) - 0.01, z + 0.06 * Math.sin(x * 5)], r: [0, (i % 3 - 1) * 0.2, 0] }); }
  const root = new THREE.Group(), geo = g.build(), m = new THREE.Mesh(geo, flatMat()), blob = shadow(3.1, 2.7); root.add(m, blob); m.rotation.y = (seed - 0.5) * 0.7;
  return {
    root,
    update(e) {
      root.position.set(e.x, e.y, e.z); root.rotation.y = e.h;
      const a = outBack(e.age * 3.2), settle = Math.exp(-e.age * 5);
      m.scale.set(Math.max(0.12, a), 1 + settle * 2.5 * Math.cos(e.age * 16), Math.max(0.3, Math.min(1.05, a * 1.05))); m.position.y = 0.01;
      blob.scale.set(3.1 * Math.max(0.2, a), 1, 2.7);
    },
    dispose() { root.removeFromParent(); geo.dispose(); },
  };
}

function flatpackView(): EntityView {
  const W = 3.2, H = 1.95, D = 0.5, T = 0.09;
  interface Plank { s: V3; p: V3; c: number; at: number }
  const planks: Plank[] = [{ s: [W, T, D], p: [0, T / 2, 0], c: KRAFT, at: 0 }];
  [-1, -1 / 3, 1 / 3, 1].forEach((x, i) => planks.push({ s: [T, H - T * 2, D], p: [x * (W - T) / 2, H / 2, 0], c: i % 3 ? SAND : KRAFT, at: 0.07 + i * 0.035 }));
  planks.push({ s: [W, T, D], p: [0, H - T / 2, 0], c: KRAFT, at: 0.26 });
  [-1, 0, 1].forEach((x, i) => planks.push({ s: [(W - T) / 3 - T, T * 0.8, D * 0.94], p: [x * (W - T) / 3, H * (i === 1 ? 0.6 : 0.47), 0], c: CREAM, at: 0.2 + i * 0.04 }));
  planks.push({ s: [(W - T) / 3 - 0.02, H * 0.52, 0.05], p: [0, H * 0.31, 0], c: CORAL, at: 0.33 });
  const geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshLambertMaterial(), boards = new THREE.InstancedMesh(geo, mat, planks.length);
  planks.forEach((k, i) => boards.setColorAt(i, new THREE.Color(k.c)));
  boards.frustumCulled = false;
  // contents, screws and a warning strip arrive last
  const g = new Geo(); let x = -1.46; const low = T, mid = H * 0.47 + T * 0.4;
  [[0.09, 0.5, TOMATO], [0.07, 0.42, CREAM], [0.1, 0.54, VIOLET], [0.08, 0.46, MINT], [0.1, 0.5, PLUM]].forEach(([w, h, c]) => { g.add(box(w, h, 0.32), c, { p: [x + w / 2, mid + h / 2, 0] }); x += w + 0.012; });
  g.add(box(0.09, 0.5, 0.32), MUSTARD, { p: [x + 0.12, mid + 0.24, 0], r: [0, 0, 0.3] });
  g.add(rbox(0.62, 0.42, 0.36, 0.05), MINT, { p: [-1.05, low + 0.21, 0] }); g.add(box(0.2, 0.07, 0.38), CREAM, { p: [-1.05, low + 0.26, 0] });
  g.add(cyl(0.15, 0.11, 0.22, 10), TOMATO, { p: [1.08, low + 0.11, 0] }); g.add(ball(0.2, 8, 6), LEAF, { p: [1.08, low + 0.38, 0], s: [1, 0.9, 0.9] });
  g.add(ball(0.17, 10, 8), CORAL, { p: [0.85, mid + 0.17, 0] }); g.add(cyl(0.11, 0.15, 0.36, 10), VIOLET, { p: [1.25, mid + 0.18, 0] });
  g.add(rbox(0.5, 0.3, 0.32, 0.05), VIOLET, { p: [-0.12, H * 0.6 + 0.2, 0] }); g.add(ball(0.12, 8, 6), MUSTARD, { p: [0.32, H * 0.6 + 0.16, 0] });
  for (const s of [1, -1]) for (const sx of [1, -1]) g.add(cyl(0.045, 0.045, 0.03, 6), PLUM, { p: [sx * (W - T) / 2, H - T / 2, s * D / 2], r: [PI / 2, 0, 0] });
  for (const s of [1, -1]) { g.tube([0.0, 0.42, s * 0.045], [0, 0.82, s * 0.045], 0.04, CREAM, 6); g.tube([0.0, 0.82, s * 0.045], [s * 0.26, 0.82, s * 0.045], 0.04, CREAM, 6); } // the hex key
  const stuffGeo = g.build(), stuff = new THREE.Mesh(stuffGeo, flatMat()), root = new THREE.Group(), blob = shadow(4.1, 1.5); root.add(boards, stuff, blob);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); let done = false;
  return {
    root,
    update(e) {
      root.position.set(e.x, e.y, e.z); root.rotation.y = e.h;
      if (!done || e.age < 0.8) {
        planks.forEach((k, i) => {
          const t = clamp((e.age - k.at) / 0.24, 0, 1), o = t >= 1 ? 1 : outBack(t), r = 1 - Math.min(1, o);
          P.set(k.p[0] * o, 0.25 + (k.p[1] - 0.25) * o + Math.sin(t * PI) * 0.7, k.p[2] + r * (i % 2 ? 0.9 : -0.9)); e3.set(r * (i % 2 ? 2.4 : -2), r * 1.3, r * (i % 3 - 1) * 2.2);
          S.set(k.s[0], k.s[1], k.s[2]).multiplyScalar(t <= 0 ? 0.001 : 0.35 + 0.65 * Math.min(1, t * 2));
          boards.setMatrixAt(i, M.compose(P, q.setFromEuler(e3), S));
        });
        boards.instanceMatrix.needsUpdate = true; done = e.age >= 0.8;
      }
      const s = clamp((e.age - 0.42) / 0.2, 0, 1); stuff.visible = s > 0; stuff.scale.set(1, Math.max(0.01, outBack(s)), 1);
      blob.scale.set(4.1 * clamp(e.age * 3, 0.2, 1), 1, 1.5);
      root.rotation.z = e.age < 1 ? Math.sin(e.age * 30) * 0.02 * (1 - e.age) : 0;
    },
    dispose() { root.removeFromParent(); boards.dispose(); geo.dispose(); mat.dispose(); stuffGeo.dispose(); },
  };
}

export function createEntityView(type: EntityVisual['type']): EntityView {
  switch (type) {
    case 'meatball': return meatballView();
    case 'pillow': return pillowView();
    case 'vacuum': return vacuumView();
    case 'rug': return rugView(Math.random());
    case 'flatpack': return flatpackView();
  }
}

// ------------------------------------------------------------------ portraits

/** Driver from the front at an angle, transparent background, framed to fill the square. Leaves the renderer as it was. */
export function charPortrait(renderer: THREE.WebGLRenderer, char: CharId, size: number): string {
  const { mesh, bones, mat } = assemble(char, false), rig = RIG[char];
  bones[B.armL].rotation.set(-0.4, 0, rig.pose?.l ?? 0.6); bones[B.armR].rotation.set(-0.3, 0, -0.6);
  bones[B.head].rotation.set(0.02, 0.17, 0.05); if (rig.ears?.kind === 'ear') { bones[B.earL].rotation.z = 0.15; bones[B.earR].rotation.z = -0.15; }
  const scene = new THREE.Scene(); scene.add(mesh, new THREE.HemisphereLight(0xfff6ea, 0xb79ad0, 2.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2, 3, 4); const rim = new THREE.DirectionalLight(0xffd2b8, 1.1); rim.position.set(-3, 2, -2); scene.add(key, rim);
  if (rig.pose?.flap) bones[B.flap].rotation.set(...rig.pose.flap);
  mesh.updateMatrixWorld(true);
  // frame the head and the shoulders: everything above the middle of the torso, but only an arm that is raised. The lists crop the square to 1.22:1.
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), yaw = 0.42, P = mesh.geometry.getAttribute('position'), I = mesh.geometry.getAttribute('skinIndex'), v = new THREE.Vector3();
  const cut = torsoCut(rig), dirX = Math.sin(yaw), dirZ = Math.cos(yaw);
  let l = 9, r = -9, b = 9, t = -9;
  for (let i = 0; i < P.count; i++) {
    const o = I.getX(i); if ((o === B.armL && (rig.pose?.l ?? 0) < 1) || o === B.armR) continue;
    v.fromBufferAttribute(P, i).applyMatrix4(bones[o].matrixWorld); if (v.y < cut) continue;
    const x = v.x * dirZ - v.z * dirX; l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, v.y); t = Math.max(t, v.y);
  }
  const half = Math.max((r - l) * 1.04, (t - b) * (rig.pose?.room ?? 1.12)) / 2, cx = (l + r) / 2, cy = t - half * 0.8, dist = half / Math.tan(cam.fov * PI / 360) + 0.25;
  cam.position.set(cx * dirZ + dirX * dist, cy + dist * 0.09, -cx * dirX + dirZ * dist); cam.lookAt(cx * dirZ, cy, -cx * dirX);

  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const prev = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  const px = new Uint8Array(size * size * 4);
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
  renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
  renderer.setRenderTarget(prev); renderer.setClearColor(color, alpha); renderer.autoClear = auto;
  rt.dispose(); mesh.geometry.dispose(); mesh.skeleton.dispose(); mat.dispose();

  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d')!, img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  for (let i = 0; i < img.data.length; i += 4) { const a = img.data[i + 3]; if (a && a < 255) for (let k = 0; k < 3; k++) img.data[i + k] = Math.min(255, img.data[i + k] * 255 / a); } // edges were blended with black
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}
const torsoCut = (r: Rig) => (r.y ?? STAND_Y) + r.head[1] * (r.y === undefined ? 0.45 : 0.75) * DRIVER;
