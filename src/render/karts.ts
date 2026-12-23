/**
 * Shopping carts, their drivers, and the things that fly out of the parcels.
 *
 * One kart = one SkinnedMesh with rigid weights (cart, castors, driver) + blob shadow, and while in use:
 * the goods pile, the held item, the shield, the dizzy ring and the name label. All colour is in the vertices.
 * Kart space: +z forward, +x LEFT of the driver, origin on the floor.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CharId, EntityVisual, GoodId, ItemId, KartVisual, Spell } from '../shared/types';
import { goodMesh } from './world/goods';
import { DRIFT_YAW, DRIFT_YAW_RATE } from './fx';

export interface KartView { root: THREE.Group; update(v: KartVisual, dt: number, time: number): void; setLabel(name: string | null): void; dispose(): void }
export interface EntityView { root: THREE.Object3D; update(e: EntityVisual, dt: number): void; dispose(): void }

const PLUM = 0x3b1b4a, TOMATO = 0xff5a36, CREAM = 0xfff4e0, MINT = 0x3ed6a8, CORAL = 0xff8a6b, VIOLET = 0x9b6bff,
  MUSTARD = 0xf2b632, KRAFT = 0xc89b6a, LEAF = 0x2f9e6e, COFFEE = 0x8a4b32, SAND = 0xe3be92, STEEL = 0xe6e0ec, RUBBER = 0x4a3a55;
const PAINT: Record<CharId, number> = {
  tonaring: 0xa9cf2b, rymling: 0xff9ec4, tomte: 0xd62839, projekt: 0x3ed6a8, genvag: 0x3f8ee8, inredare: 0x9b6bff, bulle: 0xe0567a, garn: 0xc89b6a, kvitto: 0x2f9e6e, semester: 0xff8a1f, motion: 0x3b1b4a, skruv: 0xf2b632,
};
/** Our own shop sign on the carts: a per cent sign in plum and cream. */
const SIGN = PLUM, SIGN_IN = CREAM;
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
    shopSign(g, (u, v) => { const p = wall(s, s > 0 ? 0.86 - u * 0.48 : 0.38 + u * 0.48, 0.17 + v * 0.54); return [p[0] + s * 0.046, p[1], p[2]]; }, [s, -0.24, 0.06]); // reads from left to right on both sides
  }
  const rear = (t: number, v: number, w: number): [V3, V3, V3, V3] => [gate(0, t + w, v), gate(0, t - w, v), gate(0, t - w, v), gate(0, t + w, v)];
  const plate = (t: number, w: number, a: number, b: number, d: number, c: number) => {
    const q = rear(t, a, w), r = rear(t, b, w); g.plate([q[0], q[1], r[1], r[0]], d, c);
  };
  plate(0, 0.9, 0.08, 0.66, 0.035, paint);
  shopSign(g, (u, v) => { const p = gate(0, 0.56 - u * 1.12, 0.12 + v * 0.5); return [p[0], p[1], p[2] - 0.046]; }, [0, -0.24, -1]);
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

// ------------------------------------------------------------------ the twelve drivers: shoppers everybody has met

type FlapKind = 'cloth' | 'spring' | 'level';
interface Rig {
  z: number;                    // where the torso stands, in kart space
  y?: number;                   // only for a seated driver
  shoulder: V3;                 // left shoulder in torso space (mirrored for the right)
  head: V3;                     // neck in torso space
  arm: { len: number; r: number; sleeve: number; hand: number; hr?: number; cuff?: number; short?: boolean; mitt?: boolean };
  flap?: { on: 'torso' | 'head' | 'armL'; p: V3; kind: FlapKind }; // 'level' stays upright whatever the arm does
  ears?: { p: V3; kind: 'ear' | 'dangle' };
  /** Extra head bob, 1 = normal. */
  loose?: number;
  legs?: number;
  /** Posture: how far the back leans forward, and how much taller than the others while standing. */
  stoop?: number; up?: number;
  /** Left arm at rest, 0 = hanging, PI / 2 = straight out. */
  rest?: number;
  /** Holds a phone in the left hand and looks at nothing else. */
  phone?: boolean;
  /** Sways a little all the time. */
  tipsy?: boolean;
  /** Has thin shells that are seen from the inside too. */
  open?: boolean;
  label: number;                // label height
  /** Portrait: how far the left arm is raised, a tilt of the flap (which may then leave the picture), room for height, and how much of the width to show, from the face outwards. */
  pose?: { l?: number; flap?: V3; room?: number; crop?: number };
  draw(g: Geo): void;
  /** Own things on the handle, outside the rear gate where the chase camera sees them. Not in portraits. */
  gear?(g: Geo): void;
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

type Pair = [left: number, right: number];
interface Face {
  skin: number; s?: V3; eye?: number; iris?: number; nose?: number; noseC?: number; noseS?: V3; brow?: number; browT?: number; lash?: boolean; cheek?: number;
  /** Eyelids 0 open .. 1 shut, their colour, and where the eyes look. */
  lid?: Pair; lidC?: number; look?: [x: number, y: number];
  /** Brows: tilt > 0 = stern, lift in metres. Wider or narrower chin. */
  tilt?: Pair; lift?: Pair; jaw?: number;
  /** Mouth: height, half width, how far it opens, curl of the corners, one corner higher, extra depth on top of a beard. */
  my?: number; mr?: number; open?: number; curl?: number; smirk?: number; mz?: number; lip?: number;
  /** Laugh lines. */
  old?: boolean;
}
const HEAD_R = 0.27, HEAD_Y = 0.26, HEAD_Z = 0.02;
type Depth = (x: number, y: number) => number;
/** Decal between two curves over t = -1..1, laid on the skin. */
function decal(at: Depth, w: number, top: (t: number) => number, low: (t: number) => number, off: number, n = 8) {
  const v: number[] = [], idx: number[] = [], g = new THREE.BufferGeometry();
  for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n, x = w * t, a = top(t), b = low(t); v.push(x, a, at(x, a) + off, x, b, at(x, b) + off); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Head, ears, eyes, lids, brows, cheeks, nose and mouth. Returns the depth of the skin at a point of the face, to hang things on. */
function face(g: Geo, f: Face): Depth {
  const [sx, sy, sz] = f.s ?? [1, 1, 1], r = f.eye ?? 0.054, my = f.my ?? 0.125, mr = f.mr ?? 0.085, jaw = f.jaw ?? 0;
  const wide = (y: number) => 1 + jaw * Math.max(0, HEAD_Y - y) / HEAD_R;
  const at: Depth = (x, y) => HEAD_Z + sz * Math.sqrt(Math.max(0, HEAD_R ** 2 - (x / sx / wide(y)) ** 2 - ((y - HEAD_Y) / sy) ** 2));
  const tint = (c: number, k: number) => new THREE.Color(f.skin).lerp(new THREE.Color(c), k).getHex(), warm = f.noseC ?? tint(0xe8694f, 0.28), blush = f.cheek ?? tint(0xff6f66, 0.3), crease = tint(0x8a3a30, 0.4);
  g.bone = B.head;
  const skull = new THREE.SphereGeometry(HEAD_R, 11, 8, -0.25, PI + 0.5), S = skull.getAttribute('position');
  for (let i = 0; i < S.count; i++) S.setX(i, S.getX(i) * (1 + jaw * Math.max(0, -S.getY(i)) / HEAD_R));
  g.add(skull, f.skin, { p: [0, HEAD_Y, HEAD_Z], s: [sx, sy, sz] });
  const [gx, gy] = f.look ?? [0, 0];
  for (const s of [1, -1]) {
    const k = s > 0 ? 0 : 1, lid = f.lid?.[k] ?? 0, tilt = f.tilt?.[k] ?? 0, lift = f.lift?.[k] ?? 0;
    g.add(ball(0.06, 6, 5), f.skin, { p: [s * (HEAD_R * sx + 0.005), 0.235, 0.0], s: [0.6, 1.1, 0.85] });
    const ex = 0.1 * sx, ez = at(ex, 0.27), eye: V3 = [1, 1.18, 0.6];
    g.add(ball(r, 10, 6), 0xffffff, { p: [s * ex, 0.275, ez - r * 0.25], s: eye, r: [0, s * 0.3, 0] });
    const px = s * ex * 0.93 + gx * r, py = 0.27 + gy * r;
    const disc = (q: number, n: number, x: number, y: number, z: number, c: number) => g.add(new THREE.CircleGeometry(r * q, n), c, { p: [x, y, ez + r * z], s: [1, 1.15, 1], r: [-0.08, s * 0.22, 0] });
    disc(0.7, 11, px, py, 0.365, f.iris ?? 0x6b4028); disc(0.5, 9, px, py, 0.4, 0x2a1833); disc(0.2, 6, px + r * 0.24, py + r * 0.28, 0.44, 0xffffff);
    if (lid > 0) g.add(new THREE.SphereGeometry(r * 1.14, 8, 3, 0, TAU, 0, PI * (0.2 + 0.26 * lid)).rotateX(0.5).rotateZ(-s * tilt * 0.4), f.lidC ?? tint(0xc9563f, 0.16), { p: [s * ex, 0.277, ez - r * 0.2], s: [1, 1.18, 0.78], r: [0, s * 0.3, 0] });
    if (f.lash) g.add(ring(r * 1.06, 0.011, 3, 6, PI * 0.8), PLUM, { p: [s * ex, 0.28, ez + 0.006], r: [0, s * 0.35, PI * 0.1], s: [1, 1.18, 1] });
    if (f.brow !== undefined) {
      const y = 0.275 + r * 1.18 + 0.03 + lift, t = f.browT ?? 0.014, z = (x: number, h: number) => at(x, h) + 0.012;
      g.add(strand([[s * (ex - 0.052), y - tilt * 0.05, z(ex - 0.052, y)], [s * ex, y + 0.012, z(ex, y)], [s * (ex + 0.06), y - 0.008 + tilt * 0.05, z(ex + 0.06, y)]], [t, t * 1.1, 0.004], 5, 4), f.brow);
    }
    const cx = 0.168 * sx, bw = 0.046;
    g.add(decal((x, y) => at(x + s * cx, y), bw, t => 0.165 + 0.036 * Math.sqrt(1 - t * t), t => 0.165 - 0.036 * Math.sqrt(1 - t * t), 0.007, 6), blush, { p: [s * cx, 0, 0] });
    if (f.old) for (const [x, y, l] of [[ex, 0.198, 0.04], [0.205 * sx, 0.262, 0.026]]) g.add(strand([[s * (x - l), y + 0.004, at(x - l, y) + 0.004], [s * x, y - 0.008, at(x, y) + 0.004], [s * (x + l * 0.8), y + 0.008, at(x + l * 0.8, y) + 0.004]], [0.002, 0.0065, 0.002], 3, 3), crease);
  }
  const n = f.nose ?? 0.042; g.add(ball(n, 9, 7), warm, { p: [0, 0.205, at(0, 0.205) + n * 0.35], s: f.noseS ?? [1, 1, 1] });
  const curl = f.curl ?? 0.03, sm = f.smirk ?? 0, open = f.open ?? 0, mz = f.mz ?? 0, top = (t: number) => my + curl * t * t + sm * t, round = (t: number) => Math.sqrt(Math.max(0, 1 - t * t));
  if (open > 0) {
    const low = (t: number) => top(t) - open * round(t);
    if (f.lip !== undefined) g.add(decal(at, mr * 1.16, t => top(t) + 0.014 * round(t), t => top(t) - (open + 0.018) * round(t), 0.007 + mz), f.lip);
    g.add(decal(at, mr, top, low, 0.011 + mz), 0x7a1f38);
    g.add(decal(at, mr * 0.94, t => top(t * 0.94) - 0.001, t => Math.max(low(t * 0.94), top(t * 0.94) - open * 0.3), 0.015 + mz), 0xffffff);
    g.add(decal(at, mr * 0.55, t => top(t * 0.55) - open * (1 - 0.34 * round(t)), t => low(t * 0.55) + 0.004, 0.015 + mz, 5), 0xf0788a);
  } else {
    const p = [-1, -0.5, 0, 0.5, 1].map((t): V3 => [mr * t, top(t) - 0.01, at(mr * t, top(t)) + 0.006 + mz]), t = f.lip === undefined ? 0.011 : 0.021;
    g.add(strand(p, [0.004, t, t * 1.15, t, 0.004], 5, 8), f.lip ?? 0x7a2f42);
    if (f.lip !== undefined) g.add(decal(at, mr * 0.8, t => top(t * 0.8) - 0.0075, t => top(t * 0.8) - 0.0125, 0.026 + mz, 5), 0x8e1f34);
  }
  return at;
}
/** Round spectacles in front of the eyes, with bows back to the ears. */
function glasses(g: Geo, c: number, r: number, z: number, t = 0.013, y = 0.27, x = 0.112) {
  for (const s of [1, -1]) {
    g.add(ring(r, t, 3, 11), c, { p: [s * x, y, z], r: [0, s * 0.18, 0] });
    g.tube([s * (x + r * 0.95), y + 0.015, z - 0.02], [s * 0.285, y + 0.01, 0.0], t * 0.9, c, 4);
  }
  g.tube([-(x - r) - 0.005, y + 0.015, z + 0.008], [x - r + 0.005, y + 0.015, z + 0.008], t, c, 4);
}

const RIG: Record<CharId, Rig> = {
  // Four years old, wanted over the loudspeakers, and in no hurry to be found. Kneels in the child seat with the socks out through the gate.
  rymling: {
    z: -0.63, y: 0.94, shoulder: [0.17, 0.36, 0], head: [0, 0.42, 0.02], label: 2.6, loose: 1.5,
    arm: { len: 0.36, r: 0.064, sleeve: 0xff9ec4, hand: 0xa9683f, hr: 0.075, cuff: CREAM },
    flap: { on: 'torso', p: [0.17, 0.08, -0.2], kind: 'cloth' },
    draw(g) {
      const skin = 0xa9683f, hair = 0x2c1a22, sock = 0x59c8f0, balls = [TOMATO, MINT, 0xffdb3d, VIOLET, 0x59c8f0];
      g.bone = B.torso;
      g.add(new THREE.LatheGeometry([[0.24, -0.06], [0.245, 0], [0.235, 0.06], [0.225, 0.12], [0.21, 0.18], [0.2, 0.24], [0.185, 0.3], [0.15, 0.38], [0, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)), 13), (_x, y) => (y < 0 ? 0x4a6fb5 : Math.floor(y / 0.06) % 2 ? CREAM : 0xf0609a));
      // the sticker: a face with a question mark's worth of worry, so that staff know what to look for
      g.add(cyl(0.135, 0.135, 0.02, 14), 0xffffff, { p: [0, 0.23, -0.212], r: [PI / 2 - 0.16, 0, 0] }); g.add(cyl(0.112, 0.112, 0.026, 14), TOMATO, { p: [0, 0.23, -0.213], r: [PI / 2 - 0.16, 0, 0] });
      g.add(ring(0.04, 0.015, 3, 8, PI * 1.45), 0xffffff, { p: [0, 0.262, -0.228], r: [0, PI, -0.7] }); g.add(box(0.028, 0.045, 0.02), 0xffffff, { p: [0, 0.2, -0.23] }); g.add(box(0.03, 0.026, 0.02), 0xffffff, { p: [0, 0.152, -0.237] });
      g.add(cyl(0.075, 0.075, 0.016, 11), 0xffffff, { p: [0.08, 0.25, 0.195], r: [PI / 2 - 0.25, 0, -0.3] }); g.add(cyl(0.058, 0.058, 0.022, 10), TOMATO, { p: [0.08, 0.25, 0.196], r: [PI / 2 - 0.25, 0, -0.3] }); g.add(ring(0.022, 0.009, 3, 7, PI * 1.45), 0xffffff, { p: [0.082, 0.266, 0.208], r: [0, 0.3, -0.7] }); g.add(ball(0.01, 5, 4), 0xffffff, { p: [0.085, 0.215, 0.216] });
      for (const s of [1, -1]) { // ball-pit socks with rubber dots
        g.tube([s * 0.13, 0.03, -0.1], [s * 0.15, 0.06, -0.36], 0.064, 0x4a6fb5, 7);
        g.tube([s * 0.148, 0.055, -0.3], [s * 0.152, 0.06, -0.44], 0.074, sock, 8); g.add(ring(0.074, 0.018, 3, 8), CREAM, { p: [s * 0.148, 0.055, -0.31] });
        g.add(ball(0.1, 9, 7), sock, { p: [s * 0.152, 0.0, -0.46], s: [0.95, 1.5, 0.75], r: [0, 0, s * -0.12] });
        for (const [x, y] of [[0, 0.07], [-0.04, 0.0], [0.04, 0.0], [0, -0.08]]) g.add(new THREE.CircleGeometry(0.02, 6), CREAM, { p: [s * 0.152 + x, y, -0.537 + y * y * 1.6 + Math.abs(x) * 0.12], r: [0, PI, 0] });
      }
      const at = face(g, { skin, eye: 0.068, nose: 0.034, iris: 0x4a2a1c, look: [-0.2, 0.1], mr: 0.1, my: 0.15, open: 0.09, curl: 0.04, smirk: 0.012, brow: hair, browT: 0.012, lift: [0.024, 0.006], jaw: -0.06, s: [1.04, 0.98, 1] });
      g.add(box(0.032, 0.03, 0.012), 0x7a1f38, { p: [0.024, 0.137, at(0.02, 0.134) + 0.016] }); // a tooth is out
      g.add(ball(0.3, 11, 7), hair, { p: [0, 0.31, -0.045], s: [1.04, 0.98, 0.95] });
      for (let i = 0; i < 12; i++) { // curls
        const a = i * 2.4, y = 0.92 - i * 0.085, k = Math.sqrt(1 - y * y), z = Math.sin(a) * k;
        if (y > 0.35 || z < 0.1) g.add(ball(0.115, 7, 5), i % 2 ? hair : 0x3d2530, { p: [Math.cos(a) * k * 0.27, 0.33 + y * 0.24, z * 0.22 - 0.05] });
      }
      ([[0.17, 0.57, 0.08, 0], [-0.12, 0.61, -0.06, 1], [0.03, 0.44, -0.33, 2], [-0.27, 0.42, -0.12, 3], [0.26, 0.34, -0.2, 1], [-0.17, 0.5, 0.17, 2]] as const).forEach(([x, y, z, c]) => g.add(ball(0.082, 9, 7), balls[c], { p: [x, y, z] })); // souvenirs
      g.bone = B.flap; // the reins, with nobody at the other end
      g.add(strand([[0, 0, 0], [0.03, -0.12, -0.1], [-0.04, -0.28, -0.16], [0.05, -0.44, -0.2]], [0.02, 0.022, 0.022], 4, 7), 0xffdb3d); g.add(ring(0.06, 0.018, 3, 9), 0xffdb3d, { p: [0.06, -0.5, -0.21] });
    },
    gear(g) { // a string bag of balls that were surely free
      const x = -0.42, y = 1.12, z = -1.19; g.bone = B.cart;
      for (const [a, b, c, k] of [[0, 0, 0, 0], [0.13, 0.03, 0.02, 1], [-0.11, 0.05, 0.03, 2], [0.05, 0.14, 0, 3], [-0.06, 0.16, 0.03, 4]] as const) g.add(ball(0.085, 8, 6), [TOMATO, MINT, 0xffdb3d, VIOLET, 0x59c8f0][k], { p: [x + a, y + b, z + c] });
      for (const s of [1, -1]) g.tube([x + s * 0.15, y + 0.06, z], [x, 1.36, -1.09], 0.012, CREAM, 3); g.add(ring(0.17, 0.012, 3, 10), CREAM, { p: [x, y + 0.08, z], r: [PI / 2, 0, 0] });
    },
  },
  // Headphones, hood, phone. Has not seen the shop yet, but has rated it.
  tonaring: {
    z: -0.09, shoulder: [0.29, 0.5, 0], head: [0, 0.6, 0.03], label: 2.85, phone: true, stoop: 0.16, loose: 0.7,
    arm: { len: 0.35, r: 0.092, sleeve: 0x4a4660, hand: 0xf7d9c4, cuff: 0xb9e030 }, legs: 0x6f8fc0,
    flap: { on: 'torso', p: [0, 0.5, -0.27], kind: 'cloth' },
    draw(g) {
      const skin = 0xf7d9c4, hood = 0x4a4660, dk = 0x35324a, lime = 0xb9e030, hair = 0xf0609a;
      g.bone = B.torso;
      g.add(lathe([[0.34, -0.06], [0.36, 0], [0.35, 0.2], [0.33, 0.42], [0.22, 0.57], [0, 0.63]], 13), (_x, y) => (y < -0.02 ? lime : hood), { s: [1, 1, 0.86] });
      g.add(box(0.36, 0.16, 0.05), dk, { p: [0, 0.14, 0.3] });
      for (const s of [1, -1]) { g.tube([s * 0.07, 0.55, 0.22], [s * 0.09, 0.3, 0.315], 0.014, lime, 4); g.add(ball(0.024, 6, 4), CREAM, { p: [s * 0.09, 0.29, 0.318] }); }
      // rucksack, slung low, with one badge and no homework
      g.add(rbox(0.42, 0.44, 0.2, 0.07), lime, { p: [0, 0.14, -0.38] }); g.add(rbox(0.3, 0.19, 0.08, 0.03), 0x8fb01c, { p: [0, 0.05, -0.49] }); g.add(box(0.3, 0.018, 0.02), dk, { p: [0, 0.23, -0.483] });
      g.add(ball(0.05, 7, 5), TOMATO, { p: [0.12, 0.28, -0.48], s: [1, 1, 0.4] });
      for (const s of [1, -1]) g.add(strand([[s * 0.17, 0.34, -0.28], [s * 0.2, 0.56, -0.08], [s * 0.21, 0.5, 0.17], [s * 0.23, 0.24, 0.28]], [0.035, 0.035], 4, 6), 0x8fb01c);
      g.add(ring(0.2, 0.075, 5, 12), dk, { p: [0, 0.58, -0.02], r: [PI / 2 + 0.2, 0, 0], s: [1.1, 1, 1] });
      const at = face(g, { skin, eye: 0.052, iris: 0x4a8a9c, lid: [0.62, 0.62], look: [0, -0.3], brow: 0x8a4a5e, browT: 0.013, lift: [0.004, 0.02], tilt: [-0.1, -0.1], mr: 0.055, my: 0.118, curl: -0.004, smirk: 0.01, nose: 0.038, jaw: -0.12, s: [0.97, 1.03, 1] });
      // hood up: open round the face, a point at the back
      const cap = new THREE.SphereGeometry(0.345, 14, 8, PI * 0.5 + 0.85, TAU - 1.7);
      g.add(cap, hood, { p: [0, 0.29, -0.035], s: [1, 1.05, 1.02] }); g.add(cap.clone().scale(-0.96, 0.96, 0.96), dk, { p: [0, 0.29, -0.035], s: [1, 1.05, 1.02] });
      g.add(strand([[0, 0.5, -0.2], [0, 0.48, -0.36], [0, 0.38, -0.45]], [0.17, 0.12, 0.01], 7, 4), hood);
      // the fringe is the only part that has been outside
      g.add(strand([[-0.2, 0.44, 0.17], [-0.05, 0.5, 0.25], [0.1, 0.42, 0.295], [0.2, 0.27, 0.25]], [0.05, 0.09, 0.075, 0.006], 6, 6), hair);
      g.add(strand([[-0.12, 0.46, 0.2], [-0.02, 0.42, at(0, 0.42) + 0.03], [0.05, 0.33, at(0.05, 0.33) + 0.03]], [0.04, 0.06, 0.005], 5, 4), 0xd8447f);
      // headphones over the hood
      g.add(ring(0.385, 0.04, 4, 13, PI), lime, { p: [0, 0.28, -0.03], s: [1, 1.04, 1.6] });
      for (const s of [1, -1]) {
        g.add(cyl(0.165, 0.165, 0.09, 12), dk, { p: [s * 0.37, 0.25, -0.03], r: [0, 0, PI / 2] }); g.add(cyl(0.14, 0.165, 0.06, 12), lime, { p: [s * 0.44, 0.25, -0.03], r: [0, 0, s * -PI / 2] });
        g.add(cyl(0.065, 0.065, 0.02, 9), CREAM, { p: [s * 0.476, 0.25, -0.03], r: [0, 0, PI / 2] });
      }
      g.bone = B.armL; drawPhone(g, 0.35);
      g.bone = B.flap; g.tube([0.13, -0.26, -0.24], [0.13, -0.42, -0.25], 0.008, CREAM, 3); g.add(ball(0.05, 7, 5), 0xffdb3d, { p: [0.13, -0.46, -0.25] }); // a charm on the rucksack
    },
    gear(g) { // power bank, plugged into something important
      g.bone = B.cart; g.add(rbox(0.2, 0.3, 0.07, 0.025), CREAM, { p: [-0.38, 1.2, -1.13], r: [0.05, 0, 0.06] });
      for (let i = 0; i < 4; i++) g.add(box(0.022, 0.022, 0.01), i > 2 ? 0x9b93ad : LEAF, { p: [-0.33 - i * 0.035, 1.28, -1.172] });
      g.add(strand([[-0.38, 1.05, -1.13], [-0.36, 0.93, -1.16], [-0.18, 0.95, -1.17], [-0.08, 1.14, -1.14], [-0.02, 1.32, -1.1]], [0.012, 0.012], 4, 10), 0xb9e030);
    },
  },
  // Has a list. Has laminated the list. Is reachable on channel four.
  projekt: {
    z: -0.1, shoulder: [0.28, 0.51, 0], head: [0, 0.62, 0.02], label: 3.0, up: 0.03,
    arm: { len: 0.35, r: 0.08, sleeve: 0x25a883, hand: 0x7a4830, cuff: CREAM }, legs: 0x2d3350,
    flap: { on: 'torso', p: [-0.3, 0.36, -0.2], kind: 'cloth' },
    draw(g) {
      const skin = 0x7a4830, hair = 0x241620, jacket = 0x25a883, dk = 0x17805f;
      g.bone = B.torso;
      g.add(lathe([[0.33, -0.05], [0.33, 0.04], [0.28, 0.22], [0.31, 0.43], [0.21, 0.57], [0, 0.63]], 14), jacket, { s: [1, 1, 0.86] });
      g.add(ball(0.2, 9, 8), CREAM, { p: [0, 0.4, 0.12], s: [0.55, 1.1, 0.78] });
      for (const s of [1, -1]) g.add(strand([[s * 0.04, 0.14, 0.27], [s * 0.13, 0.38, 0.265], [s * 0.16, 0.58, 0.09], [s * 0.07, 0.62, -0.12]], [0.016, 0.055, 0.055, 0.045], 5, 6), dk);
      // lanyard, pass and whistle
      for (const s of [1, -1]) g.tube([s * 0.13, 0.58, 0.17], [0.02, 0.3, 0.3], 0.014, TOMATO, 4);
      g.add(box(0.15, 0.19, 0.016), 0xffffff, { p: [0.02, 0.2, 0.315], r: [-0.06, 0, 0] }); g.add(box(0.15, 0.05, 0.02), TOMATO, { p: [0.02, 0.27, 0.313], r: [-0.06, 0, 0] }); g.add(ball(0.034, 6, 4), skin, { p: [0.02, 0.19, 0.325], s: [1, 1.1, 0.4] });
      // walkie-talkie on the hip, aerial always up
      g.add(rbox(0.13, 0.24, 0.09, 0.025), 0x3a3448, { p: [0.29, 0.2, -0.2], r: [0, 0.4, -0.08] }); g.tube([0.33, 0.3, -0.21], [0.4, 0.68, -0.25], 0.017, 0x3a3448, 5, 0.012); g.add(ball(0.026, 6, 4), TOMATO, { p: [0.4, 0.69, -0.25] }); g.add(box(0.08, 0.045, 0.02), MINT, { p: [0.27, 0.26, -0.255], r: [0, 0.4, -0.08] });
      g.add(ring(0.315, 0.026, 3, 13), dk, { p: [0, 0.1, 0], r: [PI / 2, 0, 0], s: [1, 0.88, 1] });
      g.bone = B.flap; // the list: laminated, and therefore true
      g.add(box(0.27, 0.6, 0.018).translate(0, -0.3, 0), 0xcfeeff); g.add(box(0.22, 0.53, 0.026).translate(0, -0.31, 0), 0xffffff);
      for (let i = 0; i < 5; i++) { g.add(box(0.036, 0.036, 0.034), i < 3 ? LEAF : 0xb8b0c4, { p: [0.07, -0.12 - i * 0.095, 0] }); g.add(box(i % 2 ? 0.08 : 0.11, 0.024, 0.032), PLUM, { p: [i % 2 ? -0.015 : -0.03, -0.12 - i * 0.095, 0] }); }
      const at = face(g, { skin, eye: 0.056, iris: 0x4a2a1c, lash: true, brow: hair, browT: 0.017, tilt: [0.16, -0.05], lift: [0.002, 0.03], mr: 0.082, my: 0.122, smirk: 0.012, curl: 0.022, lip: 0xc23a5c, nose: 0.043, jaw: -0.12, s: [0.98, 1.03, 1] });
      g.add(ball(0.288, 13, 8), hair, { p: [0, 0.305, -0.045], s: [1.02, 1, 0.98] });
      g.add(strand([[-0.27, 0.3, 0.08], [-0.17, 0.455, at(0.17, 0.42) + 0.0], [0, 0.505, at(0, 0.48)], [0.17, 0.455, at(0.17, 0.42) + 0.0], [0.27, 0.3, 0.08]], [0.02, 0.035, 0.035, 0.035, 0.02], 5, 8), hair); // hairline, combed to order
      // a big natural puff on top, used for storing pens
      g.add(ring(0.12, 0.045, 4, 11), 0xffdb3d, { p: [0, 0.55, -0.1], r: [PI / 2 - 0.25, 0, 0] });
      g.add(ball(0.225, 11, 9), hair, { p: [0, 0.72, -0.14], s: [1.1, 0.95, 1.05] });
      for (let i = 0; i < 7; i++) { const a = i * 0.9; g.add(ball(0.11, 7, 5), i % 2 ? 0x34222e : hair, { p: [Math.cos(a) * 0.17, 0.73 + Math.sin(i * 2.1) * 0.08, -0.14 + Math.sin(a) * 0.16] }); }
      for (const [s, c] of [[1, TOMATO], [-1, 0x59c8f0]] as const) { g.tube([s * 0.33, 0.9, -0.17], [s * -0.1, 0.62, -0.08], 0.022, c, 5); g.add(cone(0.022, 0.06, 5), CREAM, { p: [s * 0.355, 0.916, -0.172], r: [0, 0, s * -0.99] }); }
      g.add(ball(0.045, 8, 6), 0xffdb3d, { p: [0.02, 0.112, at(0, 0.11) + 0.045] }); g.add(box(0.07, 0.034, 0.045), 0xffdb3d, { p: [0.06, 0.127, at(0, 0.11) + 0.04] }); // whistle, in place
    },
    gear(g) { // the plan for the plan
      const at = { p: [-0.38, 1.33, -1.13] as V3, r: [0.28, 0, 0.05] as V3 }, on = (b: THREE.BufferGeometry, x: number, y: number, z: number, c: number) => g.add(b.translate(x, y, z), c, at); g.bone = B.cart;
      on(box(0.35, 0.42, 0.025), 0, 0, 0, KRAFT); on(box(0.3, 0.36, 0.01), 0, -0.015, -0.017, 0xffffff); on(box(0.13, 0.05, 0.035), 0, 0.19, -0.015, 0x9b93ad);
      for (let i = 0; i < 4; i++) on(box(0.09, 0.05, 0.006), 0.09 - i * 0.06, 0.1 - i * 0.075, -0.024, [TOMATO, MINT, VIOLET, 0xffdb3d][i]); // a Gantt chart
    },
  },
  // Knows a quicker way. The map agrees, seen from the other side.
  genvag: {
    z: -0.09, shoulder: [0.31, 0.51, 0], head: [0, 0.63, 0.02], label: 2.85, up: 0.07, stoop: -0.05, rest: 1.62, open: true,
    arm: { len: 0.35, r: 0.084, sleeve: 0x3f8ee8, hand: 0xe6b184, cuff: 0x2a6cbd, short: true }, legs: 0xb5a274,
    flap: { on: 'armL', p: [0, -0.38, 0], kind: 'level' }, pose: { l: 2.15, crop: 0.82 },
    draw(g) {
      const skin = 0xe6b184, hair = 0x2a2026, vest = 0xc2ac78, dk = 0x9a8455;
      g.bone = B.torso;
      g.add(lathe([[0.3, -0.05], [0.31, 0.04], [0.3, 0.24], [0.32, 0.43], [0.21, 0.57], [0, 0.63]], 14), vest, { s: [1, 1, 0.84] });
      g.add(ball(0.2, 9, 8), 0x3f8ee8, { p: [0, 0.4, 0.105], s: [0.42, 1.15, 0.86] }); g.add(ring(0.16, 0.045, 4, 11), 0x2a6cbd, { p: [0, 0.58, 0], r: [PI / 2, 0, 0] });
      for (const s of [1, -1]) for (const y of [0.12, 0.33]) { g.add(box(0.14, 0.13, 0.05), dk, { p: [s * 0.165, y, 0.25], r: [0, s * 0.35, 0] }); g.add(ball(0.018, 5, 4), CREAM, { p: [s * 0.175, y + 0.03, 0.283] }); }
      g.add(cyl(0.065, 0.065, 0.03, 10), 0xffdb3d, { p: [0.03, 0.3, 0.3], r: [PI / 2, 0, 0] }); g.add(box(0.014, 0.08, 0.01), TOMATO, { p: [0.03, 0.3, 0.32], r: [0, 0, 0.7] }); // compass
      // rucksack with a sleeping mat, in case it is not quicker
      g.add(rbox(0.42, 0.44, 0.22, 0.08), 0x2f7fd6, { p: [0, 0.27, -0.36] }); g.add(rbox(0.28, 0.17, 0.09, 0.03), 0x2a6cbd, { p: [0, 0.16, -0.48] });
      g.add(cyl(0.095, 0.095, 0.56, 9), TOMATO, { p: [0, 0.56, -0.36], r: [0, 0, PI / 2] }); for (const s of [1, -1]) { g.add(cyl(0.05, 0.05, 0.575, 7), CREAM, { p: [0, 0.56, -0.36], r: [0, 0, PI / 2] }); g.add(ring(0.1, 0.016, 3, 9), PLUM, { p: [s * 0.14, 0.56, -0.36], r: [0, PI / 2, 0] }); }
      const at = face(g, { skin, eye: 0.05, iris: 0x3a2620, brow: hair, browT: 0.02, tilt: [-0.1, -0.1], lift: [0.034, 0.018], nose: 0.05, noseS: [0.9, 1, 1.2], look: [0.3, 0.12], mr: 0.095, my: 0.125, open: 0.05, curl: 0.034, smirk: 0.012, jaw: 0.06, s: [0.98, 1.06, 1] });
      for (const s of [1, -1]) g.add(strand([[0, 0.163, at(0, 0.16) + 0.012], [s * 0.05, 0.168, at(0.05, 0.16) + 0.012], [s * 0.1, 0.146, at(0.1, 0.14) + 0.008]], [0.012, 0.016, 0.004], 5, 4), hair);
      g.add(ball(0.282, 11, 7), hair, { p: [0, 0.27, -0.045], s: [1.01, 0.95, 0.96] });
      for (const s of [1, -1]) g.add(ball(0.08, 7, 5), hair, { p: [s * 0.245, 0.28, 0.03], s: [0.5, 1.3, 0.9] });
      // bucket hat, chin strap, and a feather from somewhere
      g.add(lathe([[0.27, 0.0], [0.45, -0.07], [0.46, -0.05], [0.31, 0.035], [0.295, 0.1], [0.25, 0.23], [0.15, 0.27], [0, 0.275]], 14), (_x, y) => (y > 0.03 && y < 0.11 ? TOMATO : y > 0.24 ? 0xd2bd8a : vest), { p: [0, 0.38, -0.02], r: [-0.1, 0, 0] });
      g.add(ball(0.12, 7, 5), CREAM, { p: [-0.3, 0.62, -0.08], s: [0.18, 1.35, 0.45], r: [0.3, 0, 0.35] });
      g.bone = B.flap; // the map: four folds, a dotted route, and north at the bottom
      const fold = (z: number, c: (i: number) => number, w: number, h: number) => { for (let i = 0; i < 4; i++) g.add(box(w, h, 0.012).rotateY(i % 2 ? 0.32 : -0.32), c(i), { p: [0.14 + (i - 1.5) * 0.15, 0.16, z] }); };
      fold(0.05, i => (i % 2 ? 0xcfe9c4 : CREAM), 0.158, 0.44);
      for (const s of [1, -1]) {
        for (const [x, y] of [[-0.2, 0.12], [-0.11, 0.05], [-0.02, 0.08], [0.06, 0.0]]) g.add(box(0.055, 0.022, 0.012), TOMATO, { p: [0.14 + x, 0.16 + y, 0.05 + s * 0.03], r: [0, 0, y * 3] });
        g.add(cone(0.06, 0.13, 3), 0x3f8ee8, { p: [0.33, 0.08, 0.05 + s * 0.025], r: [PI, 0, 0], s: [1, 1, 0.3] }); g.add(box(0.1, 0.1, 0.01), 0x9fd0f5, { p: [0.0, 0.05, 0.05 + s * 0.03] });
      }
    },
    gear(g) { // the way-out arrow. It came off by itself.
      g.bone = B.cart; const on = (b: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => g.add(b.translate(x, y, z), c, { p: [-0.38, 1.42, -1.14], r: [0.1, 0, 0.22] });
      on(box(0.44, 0.3, 0.03), 0x2f9e6e, 0, 0, 0); on(box(0.2, 0.075, 0.012), 0xffffff, 0.05, 0, -0.02); on(cone(0.11, 0.13, 3).rotateX(PI / 2).rotateY(PI / 2).rotateX(0).scale(1, 1, 0.12), 0xffffff, -0.08, 0, -0.02);
      for (const [x, y, a] of [[0.17, 0.16, 0.5], [0.05, 0.17, -0.4], [-0.1, 0.155, 0.7]]) on(box(0.09, 0.07, 0.03).rotateZ(a), 0x2f9e6e, x, y, 0); // torn edge
      on(box(0.03, 0.16, 0.02), 0xc9c3d6, 0.19, 0.2, 0); on(cyl(0.022, 0.022, 0.03, 6).rotateX(PI / 2), 0xc9c3d6, -0.18, 0.11, -0.02);
    },
  },
  // Only going to look. Has already moved your sofa.
  inredare: {
    z: -0.1, shoulder: [0.26, 0.53, 0], head: [0, 0.67, 0.02], label: 3.0, up: 0.09, stoop: -0.06, open: true,
    arm: { len: 0.37, r: 0.07, sleeve: 0x3a2f4c, hand: 0xd49a6c, cuff: VIOLET }, legs: 0x3a2f4c,
    flap: { on: 'torso', p: [-0.1, 0.58, -0.24], kind: 'cloth' }, pose: { l: 2.6, crop: 0.88 }, rest: 1.3,
    draw(g) {
      const skin = 0xd49a6c, black = 0x3a2f4c, silver = 0xe9e6f2, dk = 0x6d3fd0, tape = 0xffdb3d;
      g.bone = B.torso;
      g.add(lathe([[0.3, -0.05], [0.28, 0.06], [0.25, 0.24], [0.285, 0.45], [0.18, 0.59], [0, 0.65]], 14), black, { s: [1, 1, 0.86] });
      // scarf: more scarf than man
      const stripe: Paint = (x, y) => (Math.floor((Math.atan2(y, x) + 7) * 2.6) % 3 ? VIOLET : CORAL);
      g.add(ring(0.175, 0.1, 5, 13), stripe, { p: [0, 0.6, 0], r: [-PI / 2 + 0.08, 0, 0], s: [1.1, 1, 0.85] }); g.add(ring(0.16, 0.075, 4, 12), dk, { p: [0, 0.7, 0], r: [-PI / 2 - 0.12, 0, 0], s: [1.1, 1, 0.85] });
      g.bone = B.flap; g.add(new THREE.BoxGeometry(0.24, 0.72, 0.035, 1, 9, 1).translate(0, -0.35, 0), (_x, y) => (Math.floor((y + 0.72) / 0.08) % 3 ? VIOLET : CORAL)); for (const x of [-0.09, -0.03, 0.03, 0.09]) g.add(box(0.025, 0.09, 0.02), CORAL, { p: [x, -0.75, 0] });
      g.bone = B.torso; // measuring tape over both shoulders
      for (const s of [1, -1]) { g.add(strand([[s * 0.2, 0.62, -0.08], [s * 0.2, 0.55, 0.2], [s * 0.15, 0.32, 0.262], [s * 0.15, s > 0 ? 0.02 : 0.12, 0.285]], [0.028, 0.028], 4, 7), tape); for (const y of [0.18, 0.26, 0.34]) g.add(box(0.035, 0.01, 0.012), PLUM, { p: [s * 0.15, y, 0.3], r: [-0.1, 0, 0] }); }
      const at = face(g, { skin, eye: 0.05, iris: 0x4a3a28, brow: 0x8f8a9e, browT: 0.017, tilt: [0.1, -0.25], lift: [0.018, 0.05], lid: [0.3, 0.3], nose: 0.05, noseS: [0.8, 1.1, 1.25], mr: 0.055, my: 0.105, curl: 0.006, smirk: 0.014, jaw: -0.14, s: [0.94, 1.08, 1], old: true });
      g.add(strand([[0, 0.055, at(0, 0.07) - 0.01], [0, 0.01, at(0, 0.05) - 0.01], [0, -0.05, at(0, 0.05) - 0.04]], [0.045, 0.04, 0.005], 6, 3), silver); // small beard, exactly the right one
      for (const s of [1, -1]) g.add(strand([[0, 0.155, at(0, 0.15) + 0.012], [s * 0.06, 0.15, at(0.06, 0.15) + 0.016], [s * 0.12, 0.185, at(0.12, 0.17) + 0.014]], [0.012, 0.016, 0.003], 5, 4), silver);
      glasses(g, TOMATO, 0.1, at(0.1, 0.27) + 0.022, 0.022);
      g.add(ball(0.278, 12, 7), 0x9a94ac, { p: [0, 0.27, -0.045], s: [0.98, 0.98, 0.96] });
      // the wave: a silver crest that has its own insurance
      g.add(strand([[0.17, 0.42, 0.2], [0.06, 0.6, 0.22], [-0.12, 0.72, 0.06], [-0.26, 0.6, -0.14], [-0.22, 0.4, -0.27]], [0.07, 0.15, 0.17, 0.13, 0.02], 8, 9), silver);
      g.add(strand([[0.22, 0.38, 0.14], [0.17, 0.58, 0.08], [0.02, 0.66, -0.1], [-0.1, 0.5, -0.25], [-0.06, 0.32, -0.3]], [0.05, 0.11, 0.13, 0.1, 0.02], 7, 8), 0xd3cfe0);
      g.bone = B.armL; // colour fan: forty whites and three real colours
      [0xffffff, 0xfff4e0, 0xffdb3d, CORAL, TOMATO, 0xe0567a, VIOLET, 0x3f8ee8, MINT].forEach((c, i) => g.add(box(0.075, 0.34, 0.012).translate(0, -0.2, 0), c, { p: [0, -0.4, 0.04 + i * 0.006], r: [0, 0, -0.95 + i * 0.235] }));
    },
    gear(g) { // the big shopping bag, and a lamp that called out from its shelf
      g.bone = B.cart; shopBag(g, -0.36, 1.03);
      g.add(cone(0.12, 0.14, 9), CORAL, { p: [-0.3, 1.36, -1.17], r: [0, 0, -0.3] }); g.tube([-0.32, 1.28, -1.17], [-0.36, 1.08, -1.17], 0.018, CREAM, 5); g.add(cyl(0.05, 0.05, 0.3, 7), MINT, { p: [-0.48, 1.24, -1.17], r: [0, 0, 0.2] });
    },
  },
  // Threw the instructions away first. It went faster that way, and the shelf leans in a good way.
  skruv: {
    z: -0.09, shoulder: [0.38, 0.5, 0], head: [0, 0.6, 0.02], label: 2.75, up: 0.02, stoop: 0.06,
    arm: { len: 0.33, r: 0.108, sleeve: TOMATO, hand: 0xcf8d62, hr: 0.115, cuff: 0xffd978, short: true }, legs: 0x3f6a9c,
    draw(g) {
      const skin = 0xcf8d62, beard = 0x352530, lite = 0x54404c, denim = 0x3f6a9c, dk = 0x2f5078, steel = 0xd9d4e4;
      g.bone = B.torso;
      g.add(new THREE.LatheGeometry([[0.37, -0.05], [0.41, 0.06], [0.41, 0.15], [0.4, 0.24], [0.39, 0.33], [0.37, 0.42], [0.26, 0.56], [0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 14), (x, y, z) => (y < 0.15 ? denim : (Math.min(3, Math.floor((y - 0.15) / 0.09)) + Math.floor((Math.atan2(x, z) + TAU) / (TAU / 14))) % 2 ? TOMATO : 0xb8301c), { s: [1, 1, 0.84] }); // lumberjack check
      for (const s of [1, -1]) g.add(strand([[s * 0.17, 0.3, 0.31], [s * 0.2, 0.52, 0.2], [s * 0.19, 0.59, -0.04], [s * 0.1, 0.46, -0.28], [s * -0.04, 0.32, -0.34], [s * -0.17, 0.16, -0.34]], [0.034, 0.034], 4, 8), denim);
      g.add(ring(0.4, 0.038, 3, 13), COFFEE, { p: [0, 0.08, 0], r: [PI / 2, 0, 0], s: [1, 0.85, 1] }); g.add(box(0.14, 0.13, 0.08), 0xffdb3d, { p: [-0.36, 0.07, -0.16], r: [0, -2.0, 0] });
      // the big hex key on his back: the small one was not enough
      for (const [a, b] of [[[0.24, 0.0, -0.4], [-0.2, 0.66, -0.4]], [[-0.2, 0.66, -0.4], [-0.44, 0.5, -0.4]]] as [V3, V3][]) g.tube(a, b, 0.044, steel, 6);
      g.add(ball(0.046, 6, 4), steel, { p: [-0.2, 0.66, -0.4] });
      const at = face(g, { skin, eye: 0.052, iris: 0x4a3324, brow: beard, browT: 0.03, tilt: [0.12, -0.05], lift: [0.0, 0.026], nose: 0.064, noseS: [1.1, 0.95, 1.05], mr: 0.08, my: 0.085, open: 0.05, curl: 0.034, mz: 0.09, s: [1.04, 1.0, 1.04], jaw: 0.05 });
      g.add(ball(0.272, 16, 11), skin, { p: [0, 0.262, 0.0], s: [1.04, 1.0, 1.02] }); // polished
      for (const [x, y, z, r, k] of [[0.42, 0.72, -0.55, 0.055, 0.6], [0.35, 0.82, 0.46, 0.05, 0.55]] as const) {
        const n = new THREE.Vector3(x, y, z).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
        g.add(new THREE.CircleGeometry(r, 9), 0xfff6ec, { p: [n.x * 0.289, 0.262 + n.y * 0.278, n.z * 0.283], r: [e.x, e.y, e.z], s: [1, k, 1] });
      }
      // the beard: forked, wide enough to show from behind, and home to two screws
      g.add(new THREE.SphereGeometry(0.31, 13, 5, 0, TAU, PI * 0.6, PI * 0.4), beard, { p: [0, 0.255, 0.018], s: [1.06, 1.05, 1.03] });
      for (const s of [1, -1]) {
        g.add(strand([[s * 0.06, 0.08, 0.05], [s * 0.12, -0.06, 0.14], [s * 0.17, -0.24, 0.23], [s * 0.2, -0.4, 0.25]], [0.24, 0.23, 0.15, 0.01], 8, 6), beard);
        g.add(ball(0.13, 8, 6), beard, { p: [s * 0.27, 0.11, 0.03], s: [0.9, 1.35, 1] });
        g.add(strand([[0, 0.17, at(0, 0.16) + 0.05], [s * 0.08, 0.165, at(0.08, 0.15) + 0.075], [s * 0.17, 0.12, at(0.15, 0.1) + 0.09], [s * 0.26, 0.2, at(0.2, 0.12) + 0.08]], [0.036, 0.048, 0.036, 0.004], 6, 6), lite);
        g.add(ring(0.085, 0.022, 3, 8), 0xffdb3d, { p: [s * 0.17, -0.24, 0.23], r: [PI / 2 + 0.4, 0, 0] });
        g.tube([s * 0.12, 0.0, 0.36], [s * 0.15, -0.09, 0.4], 0.014, steel, 5); g.add(cyl(0.034, 0.034, 0.018, 6), steel, { p: [s * 0.118, 0.006, 0.362], r: [0.35, 0, s * 0.3] });
      }
      g.tube([0.3, 0.33, -0.2], [0.315, 0.35, 0.2], 0.026, steel, 6); g.tube([0.315, 0.35, 0.19], [0.318, 0.21, 0.21], 0.026, steel, 6); // the hex key behind the ear
    },
    gear(g) { // the jar of leftovers: they were surely not important
      const [x, y, z] = holder(g, -0.38, 0.13); g.add(cyl(0.125, 0.125, 0.26, 10), 0xd5eef5, { p: [x, y + 0.13, z] }); g.add(cyl(0.135, 0.135, 0.05, 10), TOMATO, { p: [x, y + 0.285, z] });
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + PI * 0.7; g.add(cyl(0.012, 0.012, 0.09, 4), 0x8c86a0, { p: [x + Math.sin(a) * 0.125, y + 0.07 + (i % 3) * 0.045, z + Math.cos(a) * 0.125], r: [i, a, i * 0.8] }); }
      g.add(box(0.15, 0.08, 0.012), CREAM, { p: [x, y + 0.14, z - 0.128] }); g.add(box(0.06, 0.018, 0.016), TOMATO, { p: [x, y + 0.14, z - 0.13] }); g.add(box(0.018, 0.06, 0.016), TOMATO, { p: [x, y + 0.14, z - 0.13] });
    },
  },
  // Runs on cinnamon. So does everybody within ten metres.
  bulle: {
    z: -0.1, shoulder: [0.33, 0.5, 0], head: [0, 0.6, 0.02], label: 3.0, up: -0.03,
    arm: { len: 0.32, r: 0.1, sleeve: 0xe0567a, hand: 0xf5c6a5, hr: 0.105, cuff: CREAM, short: true }, legs: 0xe0567a,
    flap: { on: 'torso', p: [0, 0.14, -0.38], kind: 'cloth' }, pose: { l: 2.4 }, rest: 1.25,
    draw(g) {
      const skin = 0xf5c6a5, hair = 0xc97b35, swirl = 0x7a3d1c, dress = 0xe0567a;
      const bun = (r: number, p: V3, rot: V3, both = false) => { // a real one: dough, swirl, pearl sugar
        const h = new Geo(); h.add(ball(r, 13, 7), 0xe8ae66, { s: [1, 0.48, 1] }); h.add(ring(r * 0.985, r * 0.055, 3, 11), swirl, { r: [PI / 2, 0, 0] });
        for (const k of both ? [1, -1] : [1]) { h.add(ring(r * 0.64, r * 0.12, 3, 10), swirl, { p: [0, k * r * 0.35, 0], r: [PI / 2, 0, 0] }); h.add(ring(r * 0.27, r * 0.12, 3, 7), swirl, { p: [0, k * r * 0.45, 0], r: [PI / 2, 0, 0] }); }
        for (let i = 0; i < 5; i++) { const a = i * 2.4; h.add(box(r * 0.17, r * 0.13, r * 0.17), 0xffffff, { p: [Math.sin(a) * r * 0.52, r * 0.42, Math.cos(a) * r * 0.52], r: [0, a, 0] }); }
        g.add(h.build(), 0xffffff, { p, r: rot });
      };
      g.bone = B.torso;
      g.add(lathe([[0.43, -0.06], [0.44, 0.05], [0.38, 0.22], [0.37, 0.4], [0.24, 0.56], [0, 0.62]], 14), dress, { s: [1, 1, 0.92] });
      g.add(lathe([[0.452, -0.05], [0.455, 0.05], [0.4, 0.2], [0.385, 0.4]], 7, -0.95, 1.9), CREAM, { s: [1, 1, 0.92] }); // apron
      g.add(ball(0.09, 7, 5), CORAL, { p: [0.12, 0.08, 0.39], s: [1, 0.9, 0.25] }); g.add(ring(0.4, 0.03, 3, 14), CREAM, { p: [0, 0.17, 0], r: [PI / 2, 0, 0], s: [1.02, 0.94, 1] });
      for (const s of [1, -1]) { g.add(ball(0.11, 8, 6), CREAM, { p: [s * 0.13, 0.19, -0.4], s: [1.2, 0.8, 0.4], r: [0, 0, s * 0.3] }); g.add(strand([[s * 0.17, 0.4, 0.31], [s * 0.2, 0.56, 0.12], [s * 0.18, 0.55, -0.12], [s * 0.08, 0.2, -0.37]], [0.032, 0.032], 4, 6), CREAM); }
      g.bone = B.flap; for (const s of [1, -1]) g.plate([[s * 0.02 + 0.045, 0, 0], [s * 0.02 - 0.045, 0, 0], [s * 0.13 - 0.06, -0.4, -0.02], [s * 0.13 + 0.06, -0.4, -0.02]], 0.02, CREAM);
      const at = face(g, { skin, eye: 0.054, iris: 0x5a8a4a, lash: true, brow: 0x9a5a24, browT: 0.014, lift: [0.024, 0.024], lip: 0xd9405a, mr: 0.1, my: 0.125, open: 0.055, curl: 0.045, nose: 0.045, jaw: 0.16, cheek: 0xf08a7a, s: [1.06, 0.98, 1], old: true });
      for (const [x, y] of [[0.17, 0.2], [0.14, 0.225], [-0.18, 0.215]]) g.add(ball(0.02, 5, 4), 0xffffff, { p: [x, y, at(x, y) + 0.004], s: [1, 1, 0.5] }); // flour
      g.add(ball(0.29, 13, 8), hair, { p: [0, 0.29, -0.045], s: [1.06, 0.98, 0.97] });
      for (const s of [1, -1]) { g.add(strand([[s * 0.02, 0.5, 0.18], [s * 0.15, 0.47, 0.2], [s * 0.26, 0.34, 0.13], [s * 0.29, 0.18, 0.04]], [0.04, 0.065, 0.06, 0.015], 6, 5), hair); g.add(ball(0.04, 7, 5), CREAM, { p: [s * 0.29, 0.13, 0.03] }); }
      // head scarf, and a crown in the only style she recognises
      g.add(ring(0.3, 0.05, 4, 14, PI * 1.04), TOMATO, { p: [0, 0.27, -0.02], r: [-0.2, 0, -0.06], s: [1.04, 1, 1.5] });
      for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.585; g.add(ball(0.026, 5, 4), CREAM, { p: [Math.cos(a) * 0.35, 0.27 + Math.sin(a) * 0.345, 0.035 - Math.sin(a) * 0.06] }); }
      bun(0.27, [0, 0.64, -0.13], [-0.55, 0, 0]);
      g.bone = B.armL; bun(0.17, [0.02, -0.45, 0.07], [PI / 2 - 0.2, 0, 0.3], true);
    },
    gear(g) { // thermos, for the buns
      const [x, y, z] = holder(g, -0.36, 0.105); g.add(cyl(0.1, 0.1, 0.4, 10), TOMATO, { p: [x, y + 0.18, z] }); g.add(cyl(0.102, 0.102, 0.07, 10, true), CREAM, { p: [x, y + 0.2, z] }); g.add(cyl(0.075, 0.09, 0.12, 9), 0xc9c3d6, { p: [x, y + 0.44, z] });
      g.add(ring(0.075, 0.02, 3, 7, PI), PLUM, { p: [x - 0.1, y + 0.2, z], r: [0, 0, PI / 2] });
    },
  },
  // One metre forty-two with the bun. The ball is not to be discussed.
  garn: {
    z: -0.1, shoulder: [0.23, 0.42, 0], head: [0, 0.5, 0.04], label: 2.75,
    stoop: 0.24, up: -0.16, rest: 1.35, pose: { l: 1.5, crop: 0.85 },
    arm: { len: 0.31, r: 0.07, sleeve: 0x2f8f95, hand: 0xc58a63, cuff: CREAM }, legs: 0x5a3a6a,
    flap: { on: 'torso', p: [0, 0.44, -0.27], kind: 'cloth' },
    draw(g) {
      const skin = 0xc58a63, hair = 0xf4f1f8, dress = 0x2f8f95, shawl = 0xf3c25a, yarn = 0xe8447a;
      g.bone = B.torso;
      g.add(lathe([[0.31, -0.03], [0.3, 0.1], [0.24, 0.36], [0.15, 0.5], [0, 0.54]], 13), dress);
      g.add(lathe([[0.325, 0.2], [0.325, 0.23], [0.28, 0.38], [0.17, 0.52], [0.11, 0.55]], 12), (_x, y) => (y > 0.27 && y < 0.36 ? TOMATO : shawl), { s: [1.02, 1, 0.98] }); g.add(ball(0.045, 8, 6), VIOLET, { p: [0, 0.4, 0.255] });
      g.bone = B.flap; // granny squares, in formation
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const x = (i - (2 - r) / 2) * 0.17, y = -0.08 - r * 0.16; g.add(box(0.165, 0.155, 0.03), [shawl, 0x8fd0c8, CORAL][(i + r) % 3], { p: [x, y, 0] }); g.add(box(0.085, 0.08, 0.042), [TOMATO, CREAM, VIOLET][(i + r) % 3], { p: [x, y, 0] }); }
      for (const [x, y] of [[0, -0.5], [0.1, -0.34], [-0.1, -0.34], [0.19, -0.18], [-0.19, -0.18]]) g.add(ball(0.035, 6, 4), TOMATO, { p: [x, y, 0] });
      const at = face(g, { skin, eye: 0.06, iris: 0x3a2a22, old: true, brow: 0xd6d2e0, browT: 0.014, tilt: [-0.15, -0.15], lift: [0.05, 0.05], nose: 0.045, my: 0.112, mr: 0.08, curl: 0.045, jaw: 0.04, s: [1.0, 0.94, 1] });
      g.add(ball(0.282, 13, 8), hair, { p: [0, 0.285, -0.05], s: [1.03, 0.97, 0.95] });
      for (const s of [1, -1]) { g.add(ball(0.1, 7, 5), hair, { p: [s * 0.12, 0.485, 0.15], s: [1.2, 0.6, 0.7], r: [0, 0, s * -0.4] }); g.add(ball(0.085, 7, 5), hair, { p: [s * 0.25, 0.33, 0.06], s: [0.7, 1.3, 1] }); }
      g.add(ball(0.155, 10, 8), hair, { p: [0, 0.59, -0.12], s: [1.15, 0.9, 1.05] }); g.add(ring(0.125, 0.032, 3, 10), yarn, { p: [0, 0.5, -0.1], r: [PI / 2 - 0.15, 0, 0] });
      for (const s of [1, -1]) { g.tube([s * 0.4, 0.82, -0.16], [s * -0.25, 0.46, -0.1], 0.021, s > 0 ? TOMATO : MINT, 5); g.add(ball(0.055, 7, 5), s > 0 ? TOMATO : MINT, { p: [s * 0.41, 0.825, -0.16] }); }
      glasses(g, 0x6a3f9c, 0.105, at(0.1, 0.27) + 0.03, 0.019, 0.262, 0.118); // sees everything, twice as large
      g.bone = B.armL; const c: V3 = [0.05, -0.5, 0.02], R = 0.27; // the ball
      g.add(ball(R, 13, 11), yarn, { p: c });
      for (const [a, b, k] of [[0.3, 0.4, 0xff7aa5], [1.2, -0.3, 0xb82a5c], [0.8, 1.1, 0xff7aa5], [-0.5, 0.8, 0xb82a5c], [1.6, 0.5, 0xff7aa5]]) g.add(ring(R * 0.985, 0.02, 3, 12), k, { p: c, r: [a, b, 0] });
    },
    gear(g) { // a jumper for the cart, one sleeve so far
      const x = -0.38, y = 1.14; g.bone = B.cart;
      g.add(new THREE.BoxGeometry(0.28, 0.36, 0.03, 1, 5, 1), (_x, h) => (Math.floor((h + 0.18) / 0.072) % 2 ? CREAM : 0xe8447a), { p: [x, y, -1.125], r: [0.08, 0, 0] }); g.add(box(0.1, 0.24, 0.03), 0xe8447a, { p: [x - 0.17, y + 0.02, -1.125], r: [0.08, 0, -0.45] });
      g.tube([x - 0.19, 1.34, -1.13], [x + 0.2, 1.33, -1.13], 0.016, 0xffdb3d, 5); g.add(ball(0.035, 6, 4), TOMATO, { p: [x + 0.2, 1.33, -1.13] });
    },
  },
  // Keeps every receipt since the shop opened. This is one of them.
  kvitto: {
    z: -0.09, shoulder: [0.25, 0.52, 0], head: [0, 0.65, 0.03], label: 2.85, up: 0.05, open: true,
    arm: { len: 0.36, r: 0.07, sleeve: CREAM, hand: 0xf0c5a8, hr: 0.085, cuff: 0x59405e }, legs: 0x6e5a48, stoop: 0.14,
    flap: { on: 'torso', p: [0.02, 0.44, -0.3], kind: 'cloth' }, pose: { flap: [0.1, 0.35, 2.25] },
    draw(g) {
      const skin = 0xf0c5a8, vest = 0x2f9e6e, dk = 0x1f7a52, grey = 0xb9b4c4;
      g.bone = B.torso;
      g.add(lathe([[0.28, -0.05], [0.29, 0.06], [0.27, 0.26], [0.27, 0.45], [0.17, 0.59], [0, 0.64]], 14), (_x, y) => (y > 0.46 ? CREAM : vest), { s: [1, 1, 0.86] }); g.add(ball(0.2, 9, 8), CREAM, { p: [0, 0.4, 0.105], s: [0.5, 1.1, 0.78] });
      g.add(ring(0.275, 0.026, 3, 13), dk, { p: [0, 0.0, 0], r: [PI / 2, 0, 0], s: [1.02, 0.88, 1] });
      for (const s of [1, -1]) g.add(cone(0.055, 0.12, 5), TOMATO, { p: [s * 0.06, 0.575, 0.235], r: [0, 0, s * PI / 2], s: [1, 1, 0.6] });
      for (const [x, c] of [[0.1, TOMATO], [0.135, 0x3f8ee8], [0.17, PLUM]]) g.tube([x, 0.3, 0.255], [x, 0.44, 0.255], 0.014, c, 4); g.add(box(0.13, 0.11, 0.03), CREAM, { p: [0.135, 0.29, 0.25], r: [0, 0.3, 0] }); // pocket protector
      // the spool on his back that feeds the receipt
      g.add(cyl(0.13, 0.13, 0.27, 11), 0xffffff, { p: [0.02, 0.43, -0.34], r: [0, 0, PI / 2] }); for (const s of [1, -1]) { g.add(cyl(0.16, 0.16, 0.03, 11), TOMATO, { p: [0.02 + s * 0.15, 0.43, -0.34], r: [0, 0, PI / 2] }); g.add(strand([[0.02 + s * 0.15, 0.43, -0.32], [s * 0.2, 0.57, -0.1], [s * 0.18, 0.5, 0.17], [s * 0.19, 0.3, 0.23]], [0.025, 0.025], 4, 6), COFFEE); }
      g.bone = B.flap; // eleven metres when unfolded
      const N = 15, L = 1.35, W = 0.13, p: number[] = [], idx: number[] = [], z = (t: number) => -0.16 - t * 0.12 - Math.sin(t * 13) * 0.07 * (0.35 + t), at0 = (t: number, x: number) => p.push(x + Math.sin(t * 7) * 0.05 * t, 0.02 - t * L * 0.88, z(t));
      for (let i = 0; i <= N; i++) { at0(i / N, W); at0(i / N, -W); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
      const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); strip.setIndex(idx); strip.computeVertexNormals(); g.add(strip, 0xffffff);
      for (let i = 0; i < 14; i++) { const t = (i + 0.7) / N, big = i % 5 === 4; for (const [x, w] of big ? [[0, 0.2]] : [[0.045, 0.1], [-0.08, 0.045]]) for (const k of [1, -1]) g.add(new THREE.PlaneGeometry(w, big ? 0.036 : 0.02), big ? TOMATO : PLUM, { p: [x + Math.sin(t * 7) * 0.05 * t, 0.02 - t * L * 0.88, z(t) - k * 0.014], r: [0, k > 0 ? PI : 0, 0] }); }
      const at = face(g, { skin, eye: 0.047, iris: 0x4f7a9c, lid: [0.25, 0.1], old: true, brow: grey, browT: 0.026, tilt: [0.1, -0.2], lift: [0.0, 0.03], nose: 0.07, noseS: [0.85, 1.15, 1.35], mr: 0.07, my: 0.09, curl: 0.024, jaw: -0.1, s: [0.94, 1.1, 1], look: [0.1, -0.1] });
      g.add(ball(0.265, 16, 11), skin, { p: [0, 0.28, -0.01], s: [0.96, 1.08, 1] });
      for (const s of [1, -1]) { g.add(ball(0.11, 8, 6), grey, { p: [s * 0.235, 0.25, -0.06], s: [0.75, 1.1, 1.2] }); g.add(ball(0.09, 7, 5), grey, { p: [s * 0.12, 0.17, -0.23], s: [1.4, 0.9, 0.7] }); }
      for (const [x, k] of [[-0.05, 0], [0.0, 0.02], [0.05, 0.0]]) g.add(strand([[-0.2, 0.4, x - 0.03], [-0.05, 0.575 + k, x - 0.02], [0.12, 0.55 + k, x], [0.23, 0.4, x + 0.02]], [0.012, 0.017, 0.014, 0.004], 4, 6), grey); // three hairs, all accounted for
      // green eyeshade, as worn by people who add up
      g.add(ring(0.272, 0.03, 4, 14), dk, { p: [0, 0.395, -0.01], r: [PI / 2 - 0.08, 0, 0], s: [0.98, 1.02, 1.3] });
      g.add(new THREE.CylinderGeometry(0.27, 0.4, 0.045, 9, 1, true, -1.15, 2.3), 0x49d18f, { p: [0, 0.4, 0.02], r: [-0.12, 0, 0] });
      glasses(g, PLUM, 0.066, at(0.1, 0.24) + 0.045, 0.012, 0.225, 0.095);
    },
    gear(g) { // adding machine
      g.bone = B.cart; const on = (b: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => g.add(b.translate(x, y, z), c, { p: [-0.38, 1.3, -1.13], r: [0.25, 0, 0.04] });
      on(rbox(0.3, 0.36, 0.08, 0.03), 0x59405e, 0, 0, 0); on(box(0.23, 0.08, 0.02), 0xbfe8c8, 0, 0.11, -0.04); for (let i = 0; i < 9; i++) on(box(0.055, 0.05, 0.03), i === 8 ? TOMATO : CREAM, 0.075 - (i % 3) * 0.075, 0.025 - Math.floor(i / 3) * 0.068, -0.045);
    },
  },
  // On holiday since the car park. The swimming ring stays on, one never knows.
  semester: {
    z: -0.1, shoulder: [0.35, 0.51, 0], head: [0, 0.62, 0.02], label: 2.9,
    arm: { len: 0.33, r: 0.1, sleeve: 0xff8a1f, hand: 0xb8703f, hr: 0.105, cuff: 0xffa94d, short: true }, legs: 0xb8703f, loose: 1.7, tipsy: true, stoop: -0.09, rest: 1.95,
    flap: { on: 'armL', p: [0, -0.38, 0], kind: 'level' }, pose: { l: 2.35 },
    draw(g) {
      const skin = 0xb8703f, shirt = 0xff8a1f, hair = 0x2a1a20, petals = [CREAM, 0xe0567a, 0xffe08a];
      g.bone = B.torso;
      g.add(lathe([[0.37, -0.05], [0.42, 0.08], [0.41, 0.22], [0.36, 0.42], [0.23, 0.57], [0, 0.63]], 13), shirt);
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.3, y = [0.3, 0.44, 0.36][i % 3], d = 0.42 - (y - 0.22) * 0.3 + 0.012;
        for (const [q, c, o] of [[flower(0.1), petals[i % 3], 0], [new THREE.CircleGeometry(0.03, 5), i % 3 === 2 ? TOMATO : LEAF, 0.006]] as const) g.add(q.rotateX(-0.27), c, { p: [Math.sin(a) * (d + o), y, Math.cos(a) * (d + o)], r: [0, a, 0] }); }
      g.add(new THREE.TorusGeometry(0.44, 0.125, 6, 16), (x, y) => (Math.floor((Math.atan2(y, x) + 7) / (TAU / 8)) % 2 ? CREAM : 0x27b7c4), { p: [0, 0.07, 0], r: [PI / 2, 0, 0] }); // swimming ring
      g.add(cyl(0.025, 0.03, 0.05, 6), CREAM, { p: [0.33, 0.19, -0.3] });
      g.add(ball(0.13, 7, 5), skin, { p: [0, 0.54, 0.15], s: [0.8, 1, 0.7] });
      const at = face(g, { skin, eye: 0.05, brow: hair, browT: 0.024, tilt: [-0.2, -0.2], lift: [0.05, 0.05], nose: 0.062, noseC: 0xffffff, mr: 0.115, my: 0.115, open: 0.07, curl: 0.045, jaw: 0.14, cheek: 0xd9553f, s: [1.05, 1, 1] });
      for (const s of [1, -1]) { // moustache; sunglasses, indoors, on principle
        g.add(strand([[0, 0.15, at(0, 0.15) + 0.02], [s * 0.07, 0.15, at(0.07, 0.15) + 0.026], [s * 0.15, 0.105, at(0.15, 0.1) + 0.014]], [0.026, 0.034, 0.004], 6, 5), hair);
        g.add(ball(0.112, 10, 6), 0xffffff, { p: [s * 0.112, 0.278, at(0.1, 0.27) + 0.008], s: [1.05, 0.86, 0.3], r: [0, s * 0.25, 0] }); g.add(ball(0.096, 10, 6), 0x2b1a38, { p: [s * 0.112, 0.276, at(0.1, 0.27) + 0.02], s: [1.05, 0.84, 0.32], r: [0, s * 0.25, 0] });
        g.add(box(0.05, 0.016, 0.01), 0x9fd8ea, { p: [s * 0.112 - 0.025, 0.308, at(0.1, 0.27) + 0.054], r: [0, s * 0.25, 0.5] }); g.tube([s * 0.21, 0.3, 0.2], [s * 0.29, 0.29, 0], 0.016, 0xffffff, 4);
        g.add(ball(0.085, 7, 5), hair, { p: [s * 0.255, 0.27, -0.01], s: [0.6, 1.3, 1.1] });
      }
      g.add(ball(0.285, 11, 6), hair, { p: [0, 0.25, -0.045], s: [1.02, 0.86, 0.95] });
      g.bone = B.flap; // the mug: always upright, whatever he is
      g.add(cyl(0.115, 0.105, 0.24, 10), 0xf2a01e, { p: [0.11, 0.03, 0.03] }); g.add(cyl(0.122, 0.122, 0.035, 10), 0xffe6a8, { p: [0.11, -0.09, 0.03] });
      for (const [x, y, z, r] of [[0.11, 0.16, 0.03, 0.122], [0.05, 0.195, 0.07, 0.066], [0.17, 0.19, 0.0, 0.07]]) g.add(ball(r, 8, 5), 0xffffff, { p: [x, y, z], s: [1, r > 0.1 ? 0.55 : 0.9, 1] });
      for (const a of [0.3, 1.9, 3.4]) g.add(box(0.026, 0.16, 0.012), 0xffc65a, { p: [0.11 + Math.sin(a) * 0.111, 0.02, 0.03 + Math.cos(a) * 0.111], r: [0, a, 0] });
      g.add(ring(0.07, 0.02, 4, 8, PI), 0xffe6a8, { p: [0.0, 0.03, 0.03], r: [0, 0, PI / 2], s: [1, 1.1, 1] });
      g.bone = B.head; // straw hat with a frayed edge and a paper parasol
      g.add(lathe([[0.2, -0.005], [0.4, -0.03], [0.53, -0.01], [0.53, 0.015], [0.4, 0.015], [0.3, 0.035], [0.28, 0.15], [0.23, 0.23], [0.12, 0.26], [0, 0.25]], 13), (x, y, z) => (y > 0.035 && y < 0.15 && Math.hypot(x, z) < 0.3 ? 0x27b7c4 : Math.floor(Math.hypot(x, z) * 18 + y * 9) % 2 ? 0xf3d58c : 0xe5c070), { p: [0, 0.41, -0.03], r: [-0.2, 0, 0] });
      g.tube([0.25, 0.46, -0.1], [0.36, 0.74, -0.15], 0.01, CREAM, 3); g.add(cone(0.14, 0.075, 8), (x, _y, z) => (Math.floor((Math.atan2(x, z) + 7) / (TAU / 8)) % 2 ? 0xe0567a : CREAM), { p: [0.36, 0.73, -0.15], r: [-0.15, 0, -0.38] });
    },
    gear(g) { // sun cream, factor lamp department, and an ice cream
      const [x, y, z] = holder(g, -0.4, 0.075); g.add(cyl(0.07, 0.05, 0.27, 8), 0xffdb3d, { p: [x, y + 0.15, z] }); g.add(cyl(0.04, 0.045, 0.05, 7), TOMATO, { p: [x, y, z] }); g.add(ball(0.045, 7, 5), TOMATO, { p: [x, y + 0.17, z - 0.055], s: [1, 1, 0.4] });
      const [a, b, c] = holder(g, -0.18, 0.07); g.add(cone(0.075, 0.2, 7), SAND, { p: [a, b, c], r: [PI, 0, 0] }); g.add(ball(0.09, 8, 6), CREAM, { p: [a, b + 0.13, c] }); g.add(ball(0.07, 8, 6), 0xff9ec4, { p: [a, b + 0.24, c] });
    },
  },
  // Eleven thousand steps, and it is only the lighting department.
  motion: {
    z: -0.1, shoulder: [0.28, 0.52, 0], head: [0, 0.65, 0.03], label: 2.95, loose: 1.2,
    arm: { len: 0.36, r: 0.074, sleeve: 0x7a3f9c, hand: 0x8d573a, cuff: CORAL }, legs: 0x57296b, stoop: 0.19, up: 0.07,
    flap: { on: 'head', p: [0, 0.4, -0.29], kind: 'cloth' },
    draw(g) {
      const skin = 0x8d573a, hair = 0xf1eef6, neon = 0xd9f532, silver = 0xf4f6fa, suit = 0x7a3f9c;
      g.bone = B.torso;
      g.add(new THREE.LatheGeometry([[0.28, -0.05], [0.29, 0.02], [0.285, 0.08], [0.27, 0.16], [0.275, 0.24], [0.29, 0.32], [0.3, 0.44], [0.2, 0.58], [0, 0.64]].map(([x, y]) => new THREE.Vector2(x, y)), 14), (_x, y) => (y < 0.0 || y > 0.55 ? suit : y > 0.09 && y < 0.16 ? silver : y > 0.24 && y < 0.31 ? silver : neon), { s: [1.05, 1, 0.92] });
      for (const s of [1, -1]) g.add(strand([[s * 0.17, 0.02, -0.262], [s * 0.17, 0.3, -0.268], [s * 0.18, 0.5, -0.2], [s * 0.18, 0.59, -0.02], [s * 0.18, 0.48, 0.22], [s * 0.17, 0.05, 0.26]], [0.03, 0.03], 4, 9), silver);
      // both poles on the back, crossed, tips up: she only needs them for overtaking
      for (const s of [1, -1]) {
        g.tube([s * 0.3, -0.05, -0.33], [s * -0.46, 1.12, -0.36], 0.021, s > 0 ? TOMATO : 0x27b7c4, 5); g.add(cyl(0.034, 0.034, 0.17, 6), PLUM, { p: [s * 0.27, 0.0, -0.33], r: [0, 0, s * 0.575] });
        g.add(cyl(0.07, 0.07, 0.02, 9), PLUM, { p: [s * -0.415, 1.05, -0.358], r: [0, 0, s * 0.575] }); g.add(cone(0.024, 0.09, 5), 0xc9c3d6, { p: [s * -0.485, 1.16, -0.361], r: [0, 0, s * 0.575] });
      }
      const at = face(g, { skin, eye: 0.054, iris: 0x3a2620, old: true, brow: 0xd6d2e0, browT: 0.017, tilt: [0.22, 0.22], lift: [0.0, 0.0], mr: 0.1, my: 0.13, open: 0.06, curl: 0.04, nose: 0.045, jaw: -0.08, s: [0.95, 1.05, 1] });
      g.add(ball(0.278, 13, 8), hair, { p: [0, 0.3, -0.045], s: [1.0, 1, 0.97] });
      for (let i = 0; i < 11; i++) { const a = i * 2.4, y = 0.98 - i * 0.055, k = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k - 0.12).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); g.add(cone(0.1, 0.23, 5), i % 2 ? hair : 0xdcd8e6, { p: [d.x * 0.29, 0.32 + d.y * 0.3, d.z * 0.27 - 0.045], r: [e.x, e.y, e.z] }); } // hair at attention
      g.add(lathe([[0.27, -0.05], [0.302, -0.042], [0.302, 0.042], [0.27, 0.05]], 14), CORAL, { p: [0, 0.385, -0.02], r: [-0.12, 0, 0], s: [0.98, 1, 1] }); g.add(box(0.12, 0.03, 0.01), CREAM, { p: [0, 0.42, at(0, 0.42) + 0.035], r: [-0.3, 0, 0] });
      g.bone = B.flap; for (const s of [1, -1]) g.add(box(0.075, 0.42, 0.02).translate(0, -0.2, 0), CORAL, { r: [0, 0, s * 0.22] }); g.add(ball(0.05, 6, 4), CORAL); // ends of the headband
      g.bone = B.armL; g.add(cyl(0.094, 0.094, 0.05, 9), PLUM, { p: [0, -0.24, -0.03] }); g.add(box(0.11, 0.1, 0.03), MINT, { p: [0.09, -0.24, -0.05], r: [0, PI / 2, 0] }); // counts steps
    },
    gear(g) { // water bottle and a stopwatch that never stops
      const [x, y, z] = holder(g, -0.4, 0.082);
      g.add(lathe([[0, 0], [0.08, 0], [0.08, 0.13], [0.066, 0.16], [0.08, 0.19], [0.08, 0.27], [0.035, 0.31], [0, 0.31]], 10), (_x, h) => (h > 0.28 ? PLUM : h > 0.135 && h < 0.185 ? CREAM : MINT), { p: [x, y, z] }); g.add(cyl(0.022, 0.03, 0.06, 7), TOMATO, { p: [x, y + 0.34, z] });
      g.add(cyl(0.085, 0.085, 0.04, 9), CORAL, { p: [-0.16, 1.24, -1.12], r: [PI / 2, 0, 0] }); g.add(cyl(0.066, 0.066, 0.046, 9), CREAM, { p: [-0.16, 1.24, -1.122], r: [PI / 2, 0, 0] }); g.add(box(0.014, 0.055, 0.01), PLUM, { p: [-0.152, 1.258, -1.147], r: [0, 0, -0.3] }); g.add(box(0.03, 0.04, 0.03), PLUM, { p: [-0.16, 1.335, -1.115] });
    },
  },
  // Off duty until the next one. Dressing gown, curlers in the beard, and out of batteries like everybody else.
  tomte: {
    z: -0.08, shoulder: [0.34, 0.48, 0], head: [0, 0.58, 0.02], label: 2.95,
    arm: { len: 0.33, r: 0.108, sleeve: 0xb3263a, hand: 0xf2b697, hr: 0.105, cuff: 0xf7dfc0 }, legs: 0x9fc4e8,
    flap: { on: 'head', p: [0, 0.43, -0.03], kind: 'spring' }, pose: { room: 1.16 }, up: -0.03, stoop: 0.03,
    draw(g) {
      const skin = 0xf2b697, robe = 0xb3263a, plush = 0xf7dfc0, white = 0xfaf7fb, red = 0xd62839;
      g.bone = B.torso;
      const pr: [number, number][] = [[0.43, -0.1], [0.44, -0.02], [0.41, 0.2], [0.37, 0.4], [0.25, 0.57], [0, 0.62]];
      g.add(lathe(pr, 14), (_x, y) => (y < -0.06 ? plush : robe));
      for (const s of [1, -1]) g.add(strand([[s * 0.03, 0.0, 0.43], [s * 0.1, 0.25, 0.4], [s * 0.2, 0.52, 0.18], [s * 0.15, 0.62, -0.1], [0, 0.6, -0.22]], [0.05, 0.065, 0.075, 0.085, 0.09], 5, 5), plush); // shawl collar
      g.add(ring(0.42, 0.032, 3, 15), CREAM, { p: [0, 0.13, 0], r: [PI / 2, 0, 0] }); for (const s of [1, -1]) { g.add(ring(0.06, 0.02, 3, 7), CREAM, { p: [s * 0.07, 0.13, 0.45], r: [0, 0, 0], s: [1.2, 0.7, 1] }); g.tube([s * 0.02, 0.12, 0.45], [s * 0.08, -0.08, 0.47], 0.02, CREAM, 4); }
      for (const s of [1, -1]) { g.add(ball(0.12, 8, 5), 0x8a6a4a, { p: [s * 0.14, -0.2, 0.05], s: [0.9, 0.6, 1.5] }); g.add(ball(0.05, 6, 4), CREAM, { p: [s * 0.14, -0.15, 0.17] }); } // slippers
      const at = face(g, { skin, eye: 0.05, iris: 0x4a86b8, lid: [0.5, 0.35], old: true, nose: 0.074, noseC: 0xea7f66, s: [1.04, 1, 1], my: 0.075, mr: 0.06, open: 0.03, curl: 0.024, mz: 0.05, brow: white, browT: 0.034, lift: [0.03, 0.05], tilt: [-0.25, -0.25], jaw: 0.08 });
      g.add(strand([[0, 0.12, 0.09], [0, 0.0, 0.13], [0, -0.15, 0.19], [0, -0.28, 0.23]], [0.24, 0.3, 0.27, 0.12], 10, 6), white, { s: [1.06, 1, 1] });
      for (const s of [1, -1]) {
        g.add(ball(0.095, 8, 6), white, { p: [s * 0.255, 0.16, 0.05], s: [0.85, 1.5, 1.05], r: [0, 0, s * 0.12] });
        g.add(strand([[0, 0.145, at(0, 0.13) + 0.05], [s * 0.1, 0.12, 0.34], [s * 0.2, 0.09, 0.3], [s * 0.28, 0.15, 0.25]], [0.045, 0.06, 0.045, 0.004], 6, 5), 0xffffff);
      }
      for (const [x, y, z, c] of [[0.17, -0.06, 0.38, 0xff9ec4], [-0.17, -0.06, 0.38, MINT], [0, -0.17, 0.455, 0xffdb3d]] as const) { g.add(cyl(0.062, 0.062, 0.16, 9), c, { p: [x, y, z], r: [0, x * -1.6, PI / 2] }); g.add(cyl(0.034, 0.034, 0.166, 6), 0x7a3f58, { p: [x, y, z], r: [0, x * -1.6, PI / 2] }); } // curlers
      g.add(ball(0.283, 11, 6), white, { p: [0, 0.23, -0.05], s: [1.02, 0.9, 0.92] });
      glasses(g, 0xffdb3d, 0.066, at(0.1, 0.23) + 0.045, 0.012, 0.222, 0.092);
      g.add(lathe([[0.27, -0.05], [0.315, -0.04], [0.33, 0], [0.315, 0.04], [0.27, 0.055]], 14), CREAM, { p: [0, 0.425, -0.025], r: [-0.14, 0, 0] });
      g.bone = B.flap; // nightcap, asleep already
      g.add(strand([[0, -0.03, 0.01], [0, 0.13, -0.02], [0.03, 0.27, -0.07], [0.13, 0.37, -0.15], [0.28, 0.36, -0.23], [0.39, 0.2, -0.27], [0.42, 0.0, -0.27]], [0.295, 0.265, 0.21, 0.16, 0.12, 0.085, 0.045], 10, 9), red);
      g.add(box(0.15, 0.13, 0.03), 0x59a8d8, { p: [0.12, 0.13, 0.215], r: [-0.25, 0.5, 0.15] }); for (const s of [1, -1]) g.add(box(0.016, 0.05, 0.02), CREAM, { p: [0.12 + s * 0.06, 0.13 + s * 0.02, 0.24 - s * 0.03], r: [-0.25, 0.5, PI / 2] }); // mended
      g.add(ball(0.09, 9, 7), white, { p: [0.42, -0.04, -0.27] });
    },
    gear(g) { // batteries not included, so he came back for them
      g.bone = B.cart; shopBag(g, -0.36, 1.02);
      for (const [x, y, a] of [[-0.48, 1.24, 0.2], [-0.37, 1.28, -0.08], [-0.25, 1.24, -0.25]]) { const on = (b: THREE.BufferGeometry, c: number, h: number) => g.add(b.translate(0, h, 0), c, { p: [x, y, -1.17], r: [0, 0, a] }); on(cyl(0.05, 0.05, 0.17, 8), PLUM, 0); on(cyl(0.052, 0.052, 0.07, 8), 0xf08a2a, 0.06); }
    },
  },
};

/** A phone in the left hand, screen towards the driver once the arm is held out. */
function drawPhone(g: Geo, len: number) {
  const y = -len - 0.06, z = 0.13;
  g.add(rbox(0.17, 0.028, 0.33, 0.012), 0xb9e030, { p: [0.0, y - 0.004, z] }); g.add(box(0.145, 0.012, 0.29), 0xdff6ff, { p: [0.0, y + 0.014, z] });
  for (const [x, c, d] of [[-0.02, TOMATO, 0.08], [0.02, 0x3f8ee8, 0.02], [-0.02, VIOLET, -0.04]]) g.add(box(0.085, 0.006, 0.036), c, { p: [x, y + 0.021, z + d] });
  g.add(ball(0.03, 7, 5), TOMATO, { p: [0.04, y - 0.018, z + 0.1], s: [1, 0.3, 1] });
}

/** A striped shopping bag from Stora Lagom. */
function shopBag(g: Geo, x: number, y: number) {
  g.add(cyl(0.21, 0.16, 0.32, 4).rotateY(PI / 4), CORAL, { p: [x, y, -1.17], s: [1.15, 1, 0.55] }); g.add(box(0.33, 0.035, 0.17), CORAL, { p: [x, y + 0.16, -1.17] });
  for (const s of [1, -1]) { g.tube([x + s * 0.09, y - 0.1, -1.265], [x + s * 0.09, y + 0.16, -1.262], 0.013, CREAM, 4); g.tube([x + s * 0.09, y + 0.16, -1.258], [x + s * 0.05, 1.36, -1.1], 0.013, CREAM, 4); }
}

/** The shop sign, painted on a surface. `map` turns 0..1 across (as read) and 0..1 up into a point; `out` is the way it faces. */
function shopSign(g: Geo, map: (u: number, v: number) => V3, out: V3) {
  const n = new THREE.Vector3(...out).normalize(), P = (u: number, v: number, k: number) => new THREE.Vector3(...map(u, v)).addScaledVector(n, k);
  const fill = (poly: [number, number][], k: number, c: number) => { // convex, fanned from the first corner
    const q = poly.map(([u, v]) => P(u, v, k)), t: THREE.Vector3[] = [];
    for (let i = 1; i < q.length - 1; i++) { const up = q[i].clone().sub(q[0]).cross(q[i + 1].clone().sub(q[0])).dot(n) > 0; t.push(q[0], up ? q[i] : q[i + 1], up ? q[i + 1] : q[i]); }
    const b = new THREE.BufferGeometry().setFromPoints(t); b.setAttribute('normal', new THREE.Float32BufferAttribute(t.flatMap(() => [n.x, n.y, n.z]), 3)); g.add(b, c);
  };
  const bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { // stroke, evened out for a sign that is wider than high
    const dx = (x1 - x0) * 2.2, dy = y1 - y0, l = Math.hypot(dx, dy), a = -dy / l * w / 2 / 2.2, b = dx / l * w / 2; fill([[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]], 0.016, SIGN);
  };
  fill([[0, 0], [1, 0], [1, 1], [0, 1]], 0, SIGN);
  fill([[0.05, 0.5], [0.2, 0.08], [0.95, 0.08], [0.95, 0.92], [0.2, 0.92]], 0.008, SIGN_IN);   // a price tag lying down
  bar(0.5, 0.29, 0.66, 0.71, 0.13); for (const [x, y] of [[0.46, 0.64], [0.7, 0.36]]) bar(x - 0.03, y, x + 0.03, y, 0.15);
}

/** A bent sleeve and a hand that grips the rim: palm, thumb on the inside, three fingers over the edge. */
function buildArms(g: Geo, r: Rig) {
  if (r.y === undefined) { // legs down to the basket floor
    g.bone = B.torso; const h = 0.24 + (r.up ?? 0) / DRIVER;
    for (const s of [1, -1]) g.add(cyl(0.11, 0.1, h, 6, true), r.legs ?? PLUM, { p: [s * 0.14, 0.02 - h / 2, 0] });
  }
  const { len, r: w, sleeve, hand, cuff, short, mitt } = r.arm, hr = r.arm.hr ?? w * 1.12, end = short ? len * 0.5 : len - 0.045;
  for (const [b, s] of [[B.armL, 1], [B.armR, -1]] as const) {
    g.bone = b;
    g.add(ball(w * 1.08, 9, 5), sleeve, { p: [0, 0.02, 0] });
    if (short) g.add(strand([[-s * 0.01, -len * 0.3, -0.03], [-s * 0.03, -len * 0.55, -0.045], [0, -len - 0.01, 0]], [w * 0.7, w * 0.74, w * 0.66], 6, 3), hand);
    if (short) g.add(strand([[0, 0.02, 0], [-s * 0.015, -end * 0.5, -0.02], [-s * 0.03, -end, -0.045]], [w * 1.08, w * 1.1, w * 1.2], 7, 4), cuff === undefined ? sleeve : (_x, y) => (y < -end * 0.76 ? cuff : sleeve));
    else g.add(strand([[0, 0.02, 0], [-s * 0.035, -len * 0.45, -0.055], [0, -len, 0]], [w * 1.08, w * 1.04, w * 0.98], 7, 4), sleeve);
    if (cuff !== undefined && !short) g.add(cyl(w * 1.12, w * 1.2, 0.055, 8, true), cuff, { p: [0, -end, 0] });
    g.add(ball(hr, 8, 6), hand, { p: [0, -len - 0.03, 0], s: [0.86, 1.05, 1] });
    g.add(ball(hr * 0.42, 6, 4), hand, { p: [-s * hr * 0.68, -len - 0.03, hr * 0.5], s: [0.9, 1.35, 0.9], r: [0.3, 0, -s * 0.5] });
    if (!mitt) for (const k of [-1, 0, 1]) g.add(ball(hr * 0.37, 6, 4), hand, { p: [s * hr * 0.26, -len - 0.03 - hr * (0.84 - 0.1 * k * k), k * hr * 0.54], s: [1.5, 1.1, 0.85] });
  }
}
/** A wire cup holder on the handle; returns where the cup stands. */
function holder(g: Geo, x: number, r: number): V3 {
  g.bone = B.cart; g.add(ring(r + 0.012, 0.014, 3, 10), STEEL, { p: [x, 1.25, -1.115 - r], r: [PI / 2, 0, 0] });
  return [x, 1.2, -1.115 - r];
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

const slosh = new THREE.Quaternion(), sloshE = new THREE.Euler();
/** Keeps a drink upright in the hand of a turning arm, give or take the sloshing. */
const level = (arm: THREE.Object3D, o: THREE.Object3D, x: number, z: number) => o.quaternion.copy(arm.quaternion).invert().multiply(slosh.setFromEuler(sloshE.set(x, 0, z)));

interface Skeleton { mesh: THREE.SkinnedMesh; bones: THREE.Bone[]; mat: THREE.MeshLambertMaterial }
/** Builds mesh and bones. Geometry is authored in bone space, so the inverse bind matrices are identity. */
function assemble(char: CharId, withCart: boolean): Skeleton {
  const r = RIG[char], g = new Geo();
  if (withCart) buildCart(g, PAINT[char], PAINT[char] === PLUM);
  buildArms(g, r); r.draw(g); if (withCart) r.gear?.(g);
  const bones = Array.from({ length: B.count }, () => new THREE.Bone());
  const cart = bones[B.cart], torso = bones[B.torso], head = bones[B.head];
  CASTOR.forEach(([x, z], i) => {
    const s = bones[B.swivel + i], w = bones[B.wheel + i];
    cart.add(s); s.add(w); s.position.set(x, PIVOT_Y, z); w.position.set(0, WHEEL_R - PIVOT_Y, -TRAIL);
  });
  cart.add(torso); torso.position.set(0, r.y ?? STAND_Y + (r.up ?? 0), r.z); torso.rotation.x = r.stoop ?? 0; head.rotation.x = -(r.stoop ?? 0); torso.scale.setScalar(DRIVER);
  torso.add(head, bones[B.armL], bones[B.armR]); head.position.set(...r.head);
  bones[B.armL].position.set(...r.shoulder); bones[B.armR].position.set(-r.shoulder[0], r.shoulder[1], r.shoulder[2]);
  (r.flap?.on === 'head' ? head : r.flap?.on === 'armL' ? bones[B.armL] : torso).add(bones[B.flap]); if (r.flap) bones[B.flap].position.set(...r.flap.p);
  head.add(bones[B.earL], bones[B.earR]);
  if (r.ears) { const [x, y, z] = r.ears.p; bones[B.earL].position.set(x, y, z); bones[B.earR].position.set(-x, y, z); }
  const mat = lambert(); if (r.open) mat.side = THREE.DoubleSide;
  const mesh = new THREE.SkinnedMesh(g.build(true), mat);
  mesh.add(cart);
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.6); // fixed: never recomputed from the pose
  return { mesh, bones, mat };
}

const GLOW = new THREE.Color('#FFD98A'), PALE = new THREE.Color('#2A3F66');

// ------------------------------------------------------------------ super tricks, as seen on the cart. Everything is shared by all carts.

let chargeG: THREE.BufferGeometry | null = null, chargeM: THREE.MeshBasicMaterial | null = null, spellM: THREE.MeshLambertMaterial | null = null, ghostM: THREE.MeshLambertMaterial | null = null;
const chargeMat = () => (chargeM ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
const spellMat = () => (spellM ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const ghostMat = () => (ghostM ??= new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42 }));
/** Ten stars at different heights over a thin ring on the floor. */
function chargeGeo() {
  if (chargeG) return chargeG;
  const g = new Geo();
  g.add(new THREE.RingGeometry(1.2, 1.32, 36).rotateX(-PI / 2), 0xffd65a, { p: [0, 0.06, 0] });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 0.17 : 0.11; for (const q of [0, PI / 2]) g.add(star(r, 0.34, 4), i % 3 ? 0xffd65a : 0xffffff, { p: [Math.sin(a) * 1.24, [0.35, 0.95, 0.6, 1.3, 0.8][i % 5], Math.cos(a) * 1.24], r: [0, a + q, 0] }); }
  return (chargeG = g.build());
}
const spellGeos = new Map<Spell, THREE.BufferGeometry>();
function spellGeo(kind: Spell): THREE.BufferGeometry | null {
  if (kind === 'ghost') return null; // that one is only the material
  let b = spellGeos.get(kind); if (b) return b;
  const g = new Geo();
  if (kind === 'notice') drawPhone(g, 0.35);
  if (kind === 'tangle') { // yarn round everything, and the ball it came from
    const yarn = [0xe8447a, 0xff7aa5, 0xe8447a, 0xb82a5c, 0xff7aa5, 0xe8447a];
    yarn.forEach((c, i) => g.add(new THREE.TorusGeometry(1, 0.036, 4, 22), c, { p: [0, 0.62 + i * 0.17, -0.02 - i * 0.03], r: [PI / 2 + Math.sin(i * 2.3) * 0.17, Math.cos(i * 1.7) * 0.2, 0], s: [0.86 - i * 0.045, 1.22 - i * 0.11, 1.4] }));
    g.add(ball(0.24, 12, 10), 0xe8447a, { p: [0.72, 0.28, -1.0] }); for (const [x, y] of [[0.4, 0.3], [1.3, -0.4], [0.2, 1.2]]) g.add(ring(0.235, 0.022, 3, 11), 0xff7aa5, { p: [0.72, 0.28, -1.0], r: [x, y, 0] });
    g.add(strand([[0.72, 0.5, -1.0], [0.85, 0.7, -0.8], [0.8, 0.62, -0.4]], [0.034, 0.034], 4, 6), 0xe8447a);
  }
  if (kind === 'wobble') for (let i = 0; i < 5; i++) { // notes round the head, everybody knows this one
    const a = (i / 5) * TAU, x = Math.sin(a) * 0.86, y = [0, 0.3, 0.1, 0.38, 0.2][i], z = Math.cos(a) * 0.5, c = [TOMATO, VIOLET, MINT, 0xffdb3d, CORAL][i];
    g.add(ball(0.1, 8, 6), c, { p: [x, y, z], s: [1.25, 0.9, 0.7], r: [0, 0, 0.3] }); g.add(box(0.032, 0.34, 0.04), PLUM, { p: [x - 0.1, y + 0.18, z] });
    if (i % 2) { g.add(ball(0.1, 8, 6), c, { p: [x - 0.24, y - 0.04, z], s: [1.25, 0.9, 0.7], r: [0, 0, 0.3] }); g.add(box(0.032, 0.34, 0.04), PLUM, { p: [x - 0.34, y + 0.14, z] }); g.add(box(0.27, 0.075, 0.045), PLUM, { p: [x - 0.22, y + 0.33, z], r: [0, 0, 0.16] }); }
    else g.add(box(0.14, 0.06, 0.04), PLUM, { p: [x - 0.16, y + 0.29, z], r: [0, 0, 0.7] });
  }
  if (kind === 'receipt') { // one and a quarter turns of paper, printed on the outside
    const N = 44, H = 0.17, p: number[] = [], idx: number[] = [], at = (t: number, h: number): V3 => { const a = t * TAU * 1.25, r = 1.22 + 0.05 * Math.sin(t * 40); return [Math.sin(a) * r, 0.75 + t * 0.55 + Math.sin(t * 25) * 0.05 + h, Math.cos(a) * r]; };
    for (let i = 0; i <= N; i++) { p.push(...at(i / N, H), ...at(i / N, -H)); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(idx); s.computeVertexNormals(); g.add(s, 0xffffff);
    for (let i = 1; i < 34; i++) { const t = i / 34, a = t * TAU * 1.25, big = i % 6 === 0, [x, y, z] = at(t, 0); g.add(box(big ? 0.05 : 0.026, big ? 0.26 : i % 2 ? 0.2 : 0.13, 0.03), big ? TOMATO : PLUM, { p: [x, y + (big || i % 2 ? 0 : 0.035), z], r: [0, a, 0] }); }
  }
  b = g.build(); spellGeos.set(kind, b); return b;
}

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
  let glowRing: THREE.Mesh | null = null, spellMesh: THREE.Mesh | null = null, spellNow: Spell | null = null, spellT = 0, stare = rig.phone ? 1 : 0, wobble = 0, chargeT = 0, ghostly = false;
  let label: THREE.Sprite | null = null, pileKey = '', pileN = 0, held: ItemId | null = null;

  const [cart, torso, head, armL, armR, flap, earL, earR] = [B.cart, B.torso, B.head, B.armL, B.armR, B.flap, B.earL, B.earR].map(i => bones[i]);
  const headTop = rig.label - 0.36, torsoY = torso.position.y;
  let yaw = 0, roll = 0, lean = 0, look = 0, pitch = 0, steer = 0, boost = 0, rush = 0, item = 0, itemPop = 0, spd = 0;
  let spinTotal = 0, lastSpin = 0, wasAir = false, lastY = NaN, vy = 0, floorY = 0, flatY = 0, flatAge = 9, wheelA = 0, shieldS = 0, trickT = 1, trickN = 0, wasTrick = false, shieldOn = false;
  let airLift = 0, glance = 0, glanceTo = 1, had: ItemId | null = null, twist = 0;
  const swivel = [0, 0, 0, 0];
  const squash = new Spring(0, 320, 15), pop = new Spring(0, 300, 13), swayX = new Spring(0, 120, 7), swayZ = new Spring(0, 110, 7), handP = new THREE.Vector3();

  let lurch = 0;
  function update(v: KartVisual, dtIn: number, time: number) {
    const dt = clamp(dtIn, 0, 0.1); lurch = damp(lurch, v.trip ? 1 : 0, v.trip ? 16 : 5, dt); const first = Number.isNaN(lastY);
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
    // The face is only seen when the head turns: well into a drift, over the shoulder after using a thing and after a hit.
    if (had && !v.item && !spinning) { glance = 0.9; glanceTo = Math.abs(steer) > 0.15 ? -Math.sign(steer) : -glanceTo; } if (spinning) { glance = 1.1; } had = v.item; glance = Math.max(0, glance - dt);
    look = damp(look, v.drift ? -(v.drift * 0.72 + steer * 0.14) : glance > 0 && !spinning ? glanceTo * 0.85 : -steer * 0.38, v.drift || glance > 0 ? 8 : 6, dt); twist = damp(twist, (v.drift || glance > 0) && !spinning ? look * 0.3 : 0, 7, dt);
    swayX.step(clamp(-acc * 0.02, -0.4, 0.4), dt); swayZ.step(lean * 0.9, dt);
    const bob = Math.sin(time * 9 + rig.z * 20), idle = Math.sin(time * 2.4);
    const wob = spinning ? 1 : 0, sit = rig.y === undefined ? 1 : 0.6;
    wobble = damp(wobble, v.spell === 'wobble' ? 1 : 0, 5, dt); stare = damp(stare, (v.spell === 'notice' || rig.phone) && !spinning ? 1 : 0, 9, dt);
    const sway = (rig.tipsy ? Math.sin(time * 1.9) * 0.07 + Math.sin(time * 3.1 + 1) * 0.04 + Math.sin(time * 9) * 0.45 * lurch : 0) + Math.sin(time * 5.2) * 0.3 * wobble, stoop = rig.stoop ?? 0;
    torso.rotation.set(0.05 + stoop + fast * 0.09 - boost * 0.2 + swayX.x * 0.3 - tr * 0.2, twist, (lean + wob * Math.sin(time * 13) * 0.25) * sit + sway);
    torso.position.y = torsoY + (0.012 * bob * fast + idle * 0.006) + Math.max(0, sq) * 0.25 + tr * 0.22;
    head.rotation.set(-0.06 - stoop * 0.8 - fast * 0.05 + boost * 0.12 + swayX.x * 0.4 + wob * Math.cos(time * 13) * 0.25 + stare * 0.36, mix(look, 0.3 + look * 0.15, stare), (-lean * 0.45 + wob * Math.sin(time * 13 + 1) * 0.35 + bob * 0.02 * fast) * (rig.loose ?? 1) - sway * 1.5);

    // --- arms: on the rim, right one lifts the item, both up for tricks, flailing in a spin
    item = damp(item, v.item ? 1 : 0, 11, dt);
    const up = Math.max(tr, wob * 0.8), fl = wob * Math.sin(time * 21) * 0.5;
    const rest = 0.82 + idle * 0.03, fwd = -0.5 - turn * 0.15;
    const pose = (b: THREE.Object3D, s: number, raise: number, rest: number) => b.rotation.set(mix(fwd * (1 + 0.25 * s * steer), -0.2, raise) + boost * 0.35 * (1 - raise), 0, s * mix(rest, 2.62 + fl * s, raise));
    pose(armL, 1, up, rig.rest ? rig.rest + idle * 0.06 : rest); pose(armR, -1, Math.max(up, item), rest);

    const st = stare * (1 - up); armL.rotation.x = mix(armL.rotation.x, -1.68, st); armL.rotation.z = mix(armL.rotation.z, 0.46, st);

    // --- loose bits
    const wind = clamp(spd / 26, 0, 1.5);
    if (rig.flap) {
      const k = rig.flap.kind;
      if (k === 'level') level(armL, flap, swayX.x * 0.8, -swayZ.x * 0.6 - sway * 2);
      else if (k === 'cloth') flap.rotation.set(0.12 + wind * (rig.flap.on === 'head' ? 0.4 : 0.95) + Math.sin(time * 17) * 0.13 * wind + swayX.x, 0, -swayZ.x * 0.5 + Math.sin(time * 11) * 0.1 * wind);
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

    // --- the super trick is ready: stars stroll round the cart, and a ring of light lies on the floor
    chargeT = damp(chargeT, v.charged ? 1 : 0, 6, dt);
    if (v.charged && !glowRing) { glowRing = new THREE.Mesh(chargeGeo(), chargeMat()); glowRing.renderOrder = 4; glowRing.frustumCulled = false; root.add(glowRing); }
    if (glowRing) { glowRing.visible = chargeT > 0.03; const k = chargeT * (1 + 0.035 * Math.sin(time * 3)); glowRing.scale.set(k, chargeT, k); glowRing.rotation.y = time * 0.9; glowRing.position.y = -height; }

    // --- what somebody's super trick is doing to this cart
    const spell = v.spell ?? null;
    if (spell !== spellNow) {
      spellNow = spell; spellT = 0; if (spellMesh) { spellMesh.removeFromParent(); spellMesh = null; }
      const geo = spell && !(spell === 'notice' && rig.phone) ? spellGeo(spell) : null; // the teenager has a phone already
      if (geo) { spellMesh = new THREE.Mesh(geo, spellMat()); spellMesh.frustumCulled = false; if (spell === 'notice') { armL.add(spellMesh); spellMesh.position.y = 0.35 - rig.arm.len; } else body.add(spellMesh); }
    }
    spellT = Math.min(1, spellT + dt * 3.5);
    if (spellMesh && spell !== 'notice') {
      const k = 1 - (1 - spellT) ** 3;
      if (spell === 'receipt') { spellMesh.rotation.y = -time * 1.7; spellMesh.position.y = Math.sin(time * 2.6) * 0.05; spellMesh.scale.setScalar(k); }
      else if (spell === 'wobble') { spellMesh.position.set(0, headTop - 0.42 + Math.sin(time * 5.2) * 0.07, rig.z); spellMesh.rotation.set(0, Math.sin(time * 1.6) * 0.5 - body.rotation.y, Math.sin(time * 5.2) * 0.16); spellMesh.scale.setScalar(k); }
      else { spellMesh.rotation.z = Math.sin(time * 9) * 0.025; spellMesh.scale.set(1.5 - 0.5 * k, k, 1.5 - 0.5 * k); }
    }
    const see = spell === 'ghost';
    if (see !== ghostly) { ghostly = see; mat.transparent = see; mat.opacity = see ? 0.42 : 1; mat.needsUpdate = true; pile.material = hand.material = see ? ghostMat() : flatMat(); }
    if (see) mat.emissive.add(PALE);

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

/** Many small copies in few draw calls: every live ball, parcel or shadow is one slot in a shared instanced mesh that sits in the scene while any slot is in use. */
class Pool {
  private mesh: THREE.InstancedMesh | null = null; private used: boolean[] = [];
  private m = new THREE.Matrix4(); private n = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  constructor(private make: () => THREE.BufferGeometry, private mat: () => THREE.Material, private order = 0) {}
  take(color?: number): number {
    const mesh = (this.mesh ??= this.create());
    let i = 0; while (i < 63 && this.used[i]) i++;
    this.used[i] = true; mesh.count = Math.max(mesh.count, i + 1); this.hide(i);
    if (color !== undefined) { mesh.setColorAt(i, new THREE.Color(color)); mesh.instanceColor!.needsUpdate = true; }
    return i;
  }
  private create() {
    const mesh = new THREE.InstancedMesh(this.make(), this.mat(), 64); mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = this.order; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  }
  private hide(i: number) { this.mesh!.setMatrixAt(i, this.m.makeScale(0, 0, 0)); this.mesh!.instanceMatrix.needsUpdate = true; }
  set(i: number, scene: THREE.Object3D | null, p: V3, r: V3 | THREE.Quaternion, s: V3) {
    const mesh = this.mesh; if (!mesh) return;
    if (scene && mesh.parent !== scene) scene.add(mesh);
    this.p.set(...p); this.s.set(...s);
    // a quaternion is a rolling thing: turned first, then squashed against the floor
    if (r instanceof THREE.Quaternion) this.m.makeRotationFromQuaternion(r).premultiply(this.n.makeScale(...s)).setPosition(this.p);
    else this.m.compose(this.p, this.q.setFromEuler(this.e.set(r[0], r[1], r[2])), this.s);
    mesh.setMatrixAt(i, this.m); mesh.instanceMatrix.needsUpdate = true;
  }
  give(i: number) {
    const mesh = this.mesh; if (!mesh) return;
    this.used[i] = false; this.hide(i);
    while (mesh.count > 0 && !this.used[mesh.count - 1]) mesh.count--;
    if (!mesh.count) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); this.mesh = null; }
  }
}
/** Our own copy of the soft shadow, so that emptying a pool never frees the one the carts use. */
const blobs = new Pool(() => shadow(1, 1).geometry.clone(), () => (shadow(1, 1).material as THREE.Material).clone(), 3);

const BALL_R = 0.42, BALLS = [VIOLET, MUSTARD, TOMATO, MUSTARD, VIOLET, CREAM];
const balls = new Pool(() => new Geo().add(new THREE.SphereGeometry(BALL_R, 15, 10), 0xffffff).add(new THREE.TorusGeometry(BALL_R * 0.995, 0.014, 3, 14), 0xb9b9c4).build(), lambert);
let ballNo = 0;
/** One ball from the ball pit. Never quite stops bouncing, and never in step with the next one. */
function ballView(): EntityView {
  const n = ballNo++, slot = balls.take(BALLS[n % BALLS.length]), blob = blobs.take(), root = new THREE.Group(), T = 0.62 + (n * 0.37 % 1) * 0.2, lag = n * 0.61 % 1;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(n, n * 2, 0)), dq = new THREE.Quaternion(), axis = new THREE.Vector3(Math.cos(n), 0, Math.sin(n)).normalize();
  return {
    root,
    update(e, dt) {
      const scene = root.parent, a = Math.max(0, e.age), grow = Math.max(0.05, outBack(a * 5)), u = (a / T + lag) % 1, top = 0.35 + 1.15 * Math.exp(-a * 0.7);
      const y = 4 * u * (1 - u) * top, flat = Math.max(0, 1 - Math.min(u, 1 - u) * 14) * Math.min(1, top) * 0.28;
      q.premultiply(dq.setFromAxisAngle(axis, clamp(dt, 0, 0.1) * (1.4 + 3 * Math.exp(-a))));
      balls.set(slot, scene, [e.x, e.y + BALL_R * grow * (1 - flat) + y, e.z], q, [grow * (1 + flat * 0.5), grow * (1 - flat * 0.6), grow * (1 + flat * 0.5)]);
      const w = 1.25 * grow * (1 - 0.3 * Math.min(1, y / 1.5)); blobs.set(blob, scene, [e.x, e.y + 0.035, e.z], [0, 0, 0], [w, 1, w]);
    },
    dispose() { root.removeFromParent(); balls.give(slot); blobs.give(blob); },
  };
}

function drawGift(paper: number, ribbon: number, tag: number) {
  const g = new Geo(), W = 1.15, H = 0.85, D = 0.95;
  g.add(rbox(W, H, D, 0.05), paper, { p: [0, H / 2, 0] }).add(rbox(W + 0.05, 0.2, D + 0.05, 0.04), paper, { p: [0, H - 0.1, 0] });
  g.add(box(0.2, H + 0.03, D + 0.08), ribbon, { p: [0, H / 2, 0] }).add(box(W + 0.08, H + 0.03, 0.2), ribbon, { p: [0, H / 2, 0] });
  for (const s of [1, -1]) {
    g.add(ring(0.2, 0.06, 5, 10), ribbon, { p: [s * 0.2, H + 0.16, 0], r: [0, 0, s * 0.5], s: [1.15, 0.8, 1.4] });
    g.add(box(0.13, 0.03, 0.42), ribbon, { p: [s * 0.17, H + 0.05, 0.22], r: [0.15, s * 0.6, 0] });
  }
  g.add(ball(0.11, 8, 6), ribbon, { p: [0, H + 0.12, 0] });
  g.add(box(0.3, 0.2, 0.02), tag, { p: [0.36, H * 0.6, D / 2 + 0.05], r: [0, 0, -0.25] }); // price tag, forgotten as usual
  return g.build();
}
const gifts = [new Pool(() => drawGift(VIOLET, MUSTARD, CREAM), lambert), new Pool(() => drawGift(0xd62839, CREAM, MUSTARD), lambert)];
/** Where a parcel is about to land: a broken circle on the floor. */
const marks = new Pool(() => {
  const g = new Geo(); for (let i = 0; i < 6; i++) g.add(new THREE.RingGeometry(0.84, 1, 5, 1, i / 6 * TAU, TAU / 9).rotateX(-PI / 2), 0xffffff);
  return g.build();
}, () => new THREE.MeshBasicMaterial({ color: TOMATO, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 4);
const GIFT_FALL = 0.9, GIFT_FROM = 9;
let giftNo = 0;
function giftView(): EntityView {
  const n = giftNo++, pool = gifts[n % 2], slot = pool.take(), blob = blobs.take(), root = new THREE.Group(), turn = (n * 0.77 % 1 - 0.5) * 1.6; let mark = marks.take();
  return {
    root,
    update(e) {
      const scene = root.parent, t = clamp(e.age / GIFT_FALL, 0, 1), air = 1 - t, l = Math.max(0, e.age - GIFT_FALL), ring = Math.exp(-l * 6);
      const y = air > 0 ? GIFT_FROM * (1 - t * t) : Math.abs(Math.sin(l * 13)) * 0.45 * Math.exp(-l * 7), sq = air > 0 ? -0.1 * t : 0.38 * ring * Math.cos(l * 17);
      pool.set(slot, scene, [e.x, e.y + y, e.z], [air * Math.sin(e.age * 9 + n) * 0.35, e.h + turn + air * 2.4, air * Math.cos(e.age * 8) * 0.3 + (air > 0 ? 0 : Math.sin(l * 22) * 0.1 * ring)], [1 + sq * 0.5, 1 - sq, 1 + sq * 0.5]);
      const w = 0.9 + 1.2 * t; blobs.set(blob, scene, [e.x, e.y + 0.035, e.z], [0, e.h, 0], [w, 1, w]);
      if (mark < 0) return;
      if (l > 0.12) { marks.give(mark); mark = -1; } else { const r = 1.15 + 0.9 * air; marks.set(mark, scene, [e.x, e.y + 0.05, e.z], [0, e.age * 3, 0], [r, 1, r]); }
    },
    dispose() { root.removeFromParent(); pool.give(slot); blobs.give(blob); if (mark >= 0) marks.give(mark); mark = -1; },
  };
}

/** The home-made ramp in metres. Its origin is on the floor in the middle; it rises from z = -len / 2 to z = +len / 2 along the heading. */
export const RAMP = { width: 4, len: 5, h: 1.6 } as const;
let rampGeo: THREE.BufferGeometry | null = null;
function drawRamp() {
  const { width: W, len: L, h: H } = RAMP, g = new Geo(), tilt = -Math.atan2(H, L), at = (z: number) => (z / L + 0.5) * H, T = 0.09;
  const wood = [KRAFT, SAND, 0xd9a978, KRAFT, VIOLET, SAND, CREAM, 0xd9a978, SAND, MUSTARD, KRAFT, SAND], n = wood.length, step = Math.hypot(L, H) / n;
  const dz = Math.cos(tilt), dy = -Math.sin(tilt);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * step, z = -L / 2 + u * dz, y = u * dy, skew = Math.sin(i * 7.3) * 0.022, over = 0.12 * Math.sin(i * 4.1);
    g.add(box(W + over, T, step * 0.9), wood[i], { p: [over * 0.4, y - T / 2, z], r: [tilt, skew, 0] });
    for (const s of [1, -1]) for (let k = 0; k < (i % 4 === 1 ? 5 : 3); k++) // far too many screws, none of them quite flush
      g.add(cyl(0.055, 0.045, 0.05, 6), i % 3 ? STEEL : 0x8d8796, { p: [s * (W / 2 - 0.16 - k * 0.17), y + 0.02, z + Math.sin(i * 3 + k * 5) * 0.09], r: [tilt + Math.sin(k * 9 + i) * 0.35, 0, Math.cos(k * 5 + i) * 0.35] });
  }
  for (const x of [W / 2 - 0.12, 0, 0.12 - W / 2]) {
    g.tube([x, 0.09, -L / 2 + 0.95], [x, H - T - 0.11, L / 2 - 0.06], 0.075, KRAFT, 4);
    for (const z of [-0.6, 0.9, 2.3]) g.tube([x, 0, z], [x + Math.sin(z * 9 + x) * 0.07, at(z) - T, z], 0.07, z > 2 ? CORAL : SAND, 4); // the red one is a table leg
  }
  g.tube([W / 2 - 0.15, 0.12, L / 2 - 0.16], [0.15 - W / 2, H - 0.3, L / 2 - 0.16], 0.055, SAND, 4).tube([W / 2 - 0.15, H - 0.45, L / 2 - 0.1], [0.15 - W / 2, 0.35, L / 2 - 0.1], 0.055, MUSTARD, 4);
  // an arrow of tape, for whoever is in doubt
  const tape = (x: number, u: number, a: number, l: number) => g.add(box(0.2, 0.02, l), TOMATO, { p: [x, u * dy + 0.03, -L / 2 + u * dz], r: [tilt, a, 0] });
  tape(0, 2.35, 0, 2.2); tape(0.36, 3.2, -0.75, 1.1); tape(-0.36, 3.2, 0.75, 1.1);
  // left over: screws on the floor and the hex key still in the last one
  for (let i = 0; i < 7; i++) g.add(cyl(0.05, 0.02, 0.16, 5), STEEL, { p: [W / 2 + 0.3 + Math.sin(i * 5) * 0.16, 0.04, -1.9 + i * 0.27], r: [PI / 2, 0, i * 1.9] });
  g.tube([W / 2 - 0.3, H + 0.02, L / 2 - 0.2], [W / 2 - 0.3, H + 0.5, L / 2 - 0.2], 0.04, PLUM, 6).tube([W / 2 - 0.3, H + 0.5, L / 2 - 0.2], [W / 2 - 0.68, H + 0.5, L / 2 - 0.2], 0.04, PLUM, 6);
  return g.build();
}
function rampView(): EntityView {
  const root = new THREE.Group(), m = new THREE.Mesh(rampGeo ??= drawRamp(), flatMat()), blob = shadow(RAMP.width + 0.9, RAMP.len); blob.position.z = 0.7; root.add(m, blob);
  return {
    root,
    update(e) {
      const a = Math.max(0.03, outBack(e.age * 4)), shake = Math.exp(-Math.max(0, e.age) * 5);
      root.position.set(e.x, e.y, e.z); root.rotation.y = e.h;
      m.scale.set(0.7 + 0.3 * Math.min(1, a), a, 0.7 + 0.3 * Math.min(1, a)); m.rotation.z = Math.sin(e.age * 34) * 0.03 * shake;
    },
    dispose() { root.removeFromParent(); },
  };
}

export function createEntityView(type: EntityVisual['type']): EntityView {
  switch (type) {
    case 'meatball': return meatballView();
    case 'pillow': return pillowView();
    case 'vacuum': return vacuumView();
    case 'rug': return rugView(Math.random());
    case 'flatpack': return flatpackView();
    case 'ball': return ballView();
    case 'gift': return giftView();
    case 'ramp': return rampView();
  }
}

// ------------------------------------------------------------------ portraits

/** Driver from the front at an angle, transparent background, framed to fill the square. Leaves the renderer as it was. */
export function charPortrait(renderer: THREE.WebGLRenderer, char: CharId, size: number): string {
  const { mesh, bones, mat } = assemble(char, false), rig = RIG[char];
  bones[B.armL].rotation.set(-0.4, 0, rig.pose?.l ?? 0.6); bones[B.armR].rotation.set(-0.3, 0, -0.6); if (rig.phone) bones[B.armL].rotation.set(-1.75, 0, -0.1);
  bones[B.head].rotation.set(rig.phone ? 0.24 : 0.02, 0.17, 0.05); if (rig.ears?.kind === 'ear') { bones[B.earL].rotation.z = 0.15; bones[B.earR].rotation.z = -0.15; }
  const scene = new THREE.Scene(); scene.add(mesh, new THREE.HemisphereLight(0xfff6ea, 0xb79ad0, 2.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2, 3, 4); const rim = new THREE.DirectionalLight(0xffd2b8, 1.1); rim.position.set(-3, 2, -2); scene.add(key, rim);
  if (rig.pose?.flap) bones[B.flap].rotation.set(...rig.pose.flap);
  if (rig.flap?.kind === 'level') level(bones[B.armL], bones[B.flap], 0.12, -0.16);
  mesh.updateMatrixWorld(true);
  // frame the head and the shoulders: everything above the middle of the torso, but only an arm that is raised. The lists crop the square to 1.22:1.
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), yaw = 0.42, P = mesh.geometry.getAttribute('position'), I = mesh.geometry.getAttribute('skinIndex'), v = new THREE.Vector3();
  const cut = torsoCut(rig), dirX = Math.sin(yaw), dirZ = Math.cos(yaw);
  let l = 9, r = -9, b = 9, t = -9;
  for (let i = 0; i < P.count; i++) {
    const o = I.getX(i); if ((o === B.armL && (rig.pose?.l ?? 0) < 1) || o === B.armR || (o === B.flap && rig.pose?.flap)) continue;
    v.fromBufferAttribute(P, i).applyMatrix4(bones[o].matrixWorld); if (v.y < cut) continue;
    const x = v.x * dirZ - v.z * dirX; l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, v.y); t = Math.max(t, v.y);
  }
  const half = Math.max((r - l) * 1.04 * (rig.pose?.crop ?? 1), (t - b) * (rig.pose?.room ?? 1.12)) / 2, cx = rig.pose?.crop ? l + half * 0.98 : (l + r) / 2, cy = t - half * 0.8, dist = half / Math.tan(cam.fov * PI / 360) + 0.25;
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
