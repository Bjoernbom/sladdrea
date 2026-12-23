/**
 * The near layer of the ball pit, the greenhouse and the night store: tall things just outside the wall, scenes inside the
 * bends, landmarks, things over the road and small life. Everything here is three draw calls: one for what stands still (leaves
 * bend in the vertex shader), one for what moves (every moving part is a bone) and one for signs, plus one for beams of light where there are any.
 */
import * as THREE from 'three';
import { Atlas, Builder, C, Geo, col, css, fitText, type Rect, type Spot } from './kit';
import { board } from './common';
import type { Kit } from './road';
import { toys } from './near-play-toys';
import { greens } from './near-play-greens';
import { lamps } from './near-play-lamps';

/** Where a moving part is, relative to where it was put. */
export interface Pose { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number }
/** t = seconds, hit = seconds since the player last came close (99 = long ago), near = 0..1. */
export interface Beat { t: number; hit: number; near: number }
type Move = (o: Pose, q: Beat) => void;
/** A place for a bend marker. dir +1 = points to the right for the one who reads it. */
export interface Mark { x: number; y: number; z: number; ry: number; dir: number; s: number }

const waiting = new WeakMap<object, Mark[]>();
/** Themes hand this to the road, which then leaves the bend markers to the near layer. */
export const marks = (k: Kit, m: Mark) => { const l = waiting.get(k.group); if (l) l.push(m); else waiting.set(k.group, [m]); };

const begun = new WeakMap<object, { n: Near; rest: () => void }>();
/** Before the people and the gags get their floor: landmarks, scenes and gates, so that nobody stands in front of their signs. */
export function first(k: Kit) {
  const id = k.track.def.theme, n = new Near(k, id === 'night' ? 1.2 : 0.95, id === 'playland' ? 15000 : 17000), m = waiting.get(k.group) ?? [];
  begun.set(k.group, { n, rest: (id === 'playland' ? toys : id === 'garden' ? greens : lamps)(n, m) });
}
/** Called first of all in decorate: the rows beside the road, then everything goes into the world. */
export function near(k: Kit) { if (!begun.has(k.group)) first(k); const q = begun.get(k.group)!; q.rest(); q.n.done(); }

interface Range { from: number; to: number }
interface Piece { c: THREE.Vector3; r: number; far: number; sense: number; hit: number; near: boolean; still: Range; live: Range; beam: Range; parts: Part[] }
interface Part { bone: number; base: THREE.Matrix4; move: Move; reach: number }
class Buf extends Geo { bend: number[] = []; bone: number[] = []; }

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);

export class Near {
  readonly b: Builder; readonly k: Kit; readonly L: number;
  /** Signs of our own, so that the texture everybody shares does not get full. */
  readonly a: Atlas; private size = { w: 0, d: 0, side: 1, s: 0 };
  readonly missed: string[] = []; readonly found: Record<string, number[]> = {};
  private still = new Buf(); private live = new Buf(); private beams = new Buf();
  private pieces: Piece[] = []; private parts: Part[] = []; private now!: Piece; private frame = new THREE.Matrix4(); private bends: [Geo, number, number, number][] = [];
  constructor(k: Kit, private glow: number, private most: number) {
    this.a = new Atlas(1024); this.b = new Builder(this.a, 0, true); this.b.shadows = k.b.shadows; this.b.lights = k.b.lights;
    this.k = { ...k, a: this.a, b: this.b }; this.L = k.track.length;
  }

  // ---- places
  /** Free floor beside the road near u, or null. */
  spot(u: number, side: number, w: number, d: number, gap = 0.9, slack = 5, name = ''): Spot | null {
    for (const o of [0, 2, -2, 4, -4, 7, -7]) { const p = this.k.place.beside(((u * this.L + o) % this.L + this.L) % this.L, side, w, d, gap, slack); if (p) return p; }
    if (name) this.missed.push(name); return null;
  }
  /** One thing beside the road. `far` = how far away it is drawn, `sense` = how close the player must come to be noticed. */
  put(u: number, side: number, w: number, d: number, draw: (p: Spot) => void, o: { far?: number; sense?: number; gap?: number; slack?: number; name?: string } = {}) {
    const p = this.spot(u, side, w, d, o.gap, o.slack, o.name); if (!p) return p;
    if (w > 6) { // nothing else may come between a scene and the road
      const sn = Math.sin(p.ry), cs = Math.cos(p.ry), room = this.k.track.clearance(p.x + sn * d / 2, p.z + cs * d / 2), deep = room - 0.2; if (deep > 1) for (const q of [-1, 0, 1]) this.k.place.take(p.x + sn * (d / 2 + deep / 2) + cs * q * w / 3.2, p.z + cs * (d / 2 + deep / 2) - sn * q * w / 3.2, p.ry, w / 3.4, deep - 0.1, -99);
    }
    this.size = { w, d, side, s: p.s }; this.piece(p, () => draw(p), o); return p;
  }
  /** Something tall further out, seen above what stands by the wall. Always stands on the ground floor. */
  yard(u: number, side: number, out: number, w: number, d: number, draw: (p: Spot) => void, o: { far?: number; sense?: number } = {}) {
    for (const j of [0, 4, -4, 8, -8]) for (let e = 0; e < 9; e += 1.5) {
      const s = u * this.L + j, f = this.k.track.at(s), q = side * (f.w + (side > 0 ? f.sr : f.sl) + out + e + d / 2), p: Spot = { x: f.x + f.rx * q, z: f.z + f.rz * q, y: 0, ry: Math.atan2(-side * f.rx - f.tx * 0.7, -side * f.rz - f.tz * 0.7), s, side };
      if (this.k.place.take(p.x, p.z, p.ry, w, d, 5)) { this.piece(p, () => draw(p), { far: 130, ...o }); return; }
    }
    this.missed.push('yard ' + u);
  }
  /** A row of things between two places on the lap. */
  row(u0: number, u1: number, side: number, w: number, d: number, air: number, draw: (i: number, p: Spot) => void, o: { far?: number; gap?: number; slack?: number; k?: number } = {}) {
    let i = 0; for (let s = u0 * this.L; s < u1 * this.L;) { const p = this.k.place.beside(s + w / 2, side, w, d, o.gap ?? 0.7, o.slack ?? 1.5); if (!p) { s += 1.5; continue; } const n = i++; this.piece(p, () => draw(n, o.k ? { ...p, y: p.y / o.k } : p), o); s += w + air; }
  }
  /** Something across the road. Frame: x to the right for the driver, z towards the driver, y = 0 on the road. `foot` reserves floor for its posts; false when there is no room. */
  over(u: number, foot: number, draw: (half: number, y: number) => void, o: { sense?: number; far?: number } = {}) {
    const t = this.k.track; let s = -1;
    for (const o of [0, 3, -3, 6, -6, 9, -9, 12]) { const q = t.at(u * this.L + o), e = q.w + Math.max(q.sl, q.sr) + 0.9 + foot / 2; if (Math.abs(q.k) < 1 / 26 && this.k.place.take(q.x + q.rx * e, q.z + q.rz * e, q.h, foot, foot, 0.5)) { if (this.k.place.take(q.x - q.rx * e, q.z - q.rz * e, q.h, foot, foot, 0.5)) { s = u * this.L + o; break; } } }
    if (s < 0) { this.missed.push('over ' + u); return; }
    const f = t.at(s), half = f.w + Math.max(f.sl, f.sr) + 0.9 + foot / 2;
    this.piece({ x: f.x, y: f.y, z: f.z, ry: f.h + Math.PI, s, side: 0 }, () => draw(half, f.y), { far: 120, ...o });
  }

  // ---- drawing
  piece(p: { x: number; y: number; z: number; ry: number; s: number; side: number }, draw: () => void, o: { far?: number; sense?: number; mid?: [number, number, number, number]; name?: string; k?: number } = {}) { // k = scale
    if (o.name) this.found[o.name] = [p.x, p.y, p.z, p.ry];
    const q: Piece = this.now = { c: new THREE.Vector3(), r: 0, far: o.far ?? 88, sense: o.sense ?? 17, hit: -99, near: false, still: { from: this.still.idx.length, to: 0 }, live: { from: this.live.idx.length, to: 0 }, beam: { from: this.beams.idx.length, to: 0 }, parts: [] };
    this.frame.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(UP, p.ry), new THREE.Vector3(1, 1, 1).multiplyScalar(o.k ?? 1));
    const v0 = this.still.n; this.fresh(); this.b.ao = true; this.bends = [];
    this.b.at(p.x, p.y, p.z, p.ry, draw, o.k); this.gather(this.still, 0);
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (let i = v0; i < this.still.n; i++) box.expandByPoint(v.fromArray(this.still.pos, i * 3));
    for (const w of q.parts) { v.setFromMatrixPosition(w.base); box.expandByPoint(new THREE.Vector3().copy(v).addScalar(w.reach)).expandByPoint(v.addScalar(-w.reach)); }
    const ball = box.getBoundingSphere(new THREE.Sphere()); q.c.copy(ball.center); q.r = ball.radius; if (o.mid) { q.c.set(o.mid[0], o.mid[1], o.mid[2]); q.r = o.mid[3]; }
    q.still.to = this.still.idx.length; q.live.to = this.live.idx.length; q.beam.to = this.beams.idx.length; this.pieces.push(q);
  }
  private fresh() { this.b.solid = new Map(); this.b.glow = new Geo(); }
  /** Moves what the builder has drawn to one of the big buffers. */
  private gather(to: Buf, bone: number) {
    const solid = this.b.solid.get('0');
    for (const g of [solid, this.b.glow]) if (g?.idx.length) {
      const n = to.n, lit = g === this.b.glow, bend = new Float32Array(g.n);
      for (const [src, a, b, w] of this.bends) if (src === g) for (let i = a; i < b; i++) bend[i] = w * Math.max(0, (g.pos[i * 3 + 1] - this.frame.elements[13]) / 6) ** 1.5;
      for (const v of g.pos) to.pos.push(v); for (let i = 0; i < g.n; i++) { if (lit) to.nor.push(0, 1, 0); else to.nor.push(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]); to.bend.push(bend[i]); to.bone.push(bone); }
      const f = lit ? this.glow : 1; for (const v of g.col) to.col.push(v * f); for (const i of g.idx) to.idx.push(n + i);
    }
  }
  /** What is drawn in here sways and gives way for the carts, w metres at 6 m height. */
  soft(w: number, draw: () => void) {
    const geo = () => [this.b.solid.get('0'), this.b.glow], n = geo().map(g => g?.n ?? 0); draw();
    geo().forEach((g, i) => { if (g && g.n > n[i]) this.bends.push([g, n[i], g.n, w]); });
  }
  /** A moving part, drawn around its own origin at (x, y, z) in the frame of the piece. `reach` = how far from there it gets. */
  part(x: number, y: number, z: number, ry: number, draw: () => void, move: Move, reach = 4) {
    const b = this.b, keep = [b.solid, b.glow, b.ao] as const, signs = b.signs, sh = b.shadows, li = b.lights, saved = this.bends, stack = (b as unknown as { stack: THREE.Matrix4[] }).stack, old = stack.splice(0, stack.length, new THREE.Matrix4());
    this.fresh(); b.ao = false; this.bends = []; const id = this.parts.length;
    b.signs = new Geo(); b.shadows = new Geo(); b.lights = new Geo();   // these layers cannot move
    draw(); this.gather(this.live, id);
    const g = b.lights; if (g.idx.length) { const n = this.beams.n; this.beams.pos.push(...g.pos); this.beams.nor.push(...g.nor); this.beams.col.push(...g.col); for (let i = 0; i < g.n; i++) { this.beams.bone.push(id); this.beams.bend.push(g.nor[i * 3] || g.nor[i * 3 + 1] ? 0 : 1); } for (const i of g.idx) this.beams.idx.push(n + i); }
    stack.splice(0, stack.length, ...old); [b.solid, b.glow, b.ao] = keep; b.signs = signs; b.shadows = sh; b.lights = li; this.bends = saved;
    const q: Part = { bone: id, base: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE).premultiply(this.frame), move, reach };
    this.parts.push(q); this.now.parts.push(q);
  }
  /** A beam of light along +z, only inside part(). */
  beam(r0: number, r1: number, len: number, c: number, k = 0.5) {
    const g = this.b.lights, a = col(c), n0 = g.n, M = 5, N = 20; for (let j = 0; j <= M; j++) { const t = j / M, r = r0 + (r1 - r0) * t; for (let i = 0; i <= N; i++) { const q = i / N * Math.PI * 2, s = Math.sin(q), e = Math.cos(q); g.v(s * r, e * r, len * t, s, e, 0, a, k * (1 - t) ** 1.5); } }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const v = n0 + j * (N + 1) + i, w = v + N + 1; g.tri(v, w, v + 1); g.tri(v + 1, w, w + 1); }
  }
  /** Round pool of light that can move, only inside part(). */
  spotlight(r: number, c: number, k: number) {
    const g = this.b.lights, a = col(c), n0 = g.n; g.v(0, 0, 0, 0, 0, 0, a, k); for (let j = 1; j <= 3; j++) for (let i = 0; i <= 18; i++) { const q = i / 18 * Math.PI * 2; g.v(Math.sin(q) * r * j / 3, 0, Math.cos(q) * r * j / 3, 0, 0, 0, a, [0, k * 0.8, k * 0.35, 0][j]); }
    for (let i = 0; i < 18; i++) { g.tri(n0, n0 + 1 + i, n0 + 2 + i); for (let j = 0; j < 2; j++) { const v = n0 + 1 + j * 19 + i; g.tri(v, v + 19, v + 1); g.tri(v + 1, v + 19, v + 20); } }
  }
  /** Long leaf that rises from (x, y, z) and droops towards ry. */
  leaf(x: number, y: number, z: number, h: number, ry: number, out: number, w: number, c: number, rib = c, seg = 4) {
    const b = this.b, g = (() => { let q = b.solid.get('0'); if (!q) b.solid.set('0', q = new Geo()); return q; })(), stack = (b as unknown as { stack: THREE.Matrix4[] }).stack, M = stack[stack.length - 1], sn = Math.sin(ry), cs = Math.cos(ry), A = col(c), B = col(rib);
    const pt = (i: number) => { const t = i / seg; return [out * t * t, h * Math.sin(t * 2.05) / 1, w * Math.sin(Math.min(1, t * 0.93 + 0.07) * Math.PI) ** 0.7]; }, P = new THREE.Vector3(), N = new THREE.Vector3();
    for (const f of [1, -1]) { const n0 = g.n; for (let i = 0; i <= seg; i++) {
      const [o, up, half] = pt(i), [o2, up2] = pt(Math.min(seg, i + 1)), [o1, up1] = pt(Math.max(0, i - 1)), dx = o2 - o1, dy = up2 - up1, l = Math.hypot(dx, dy) || 1;
      for (const e of [-1, 0, 1]) { const q = half / 2 * e, lift = e ? 0.12 * half : 0; P.set(x + sn * o + cs * q, y + up + lift, z + cs * o - sn * q).applyMatrix4(M); N.set((-dy / l * sn + cs * -e * 0.3) * f, dx / l * f, (-dy / l * cs + sn * e * 0.3) * f).transformDirection(M); g.v(P.x, P.y, P.z, N.x, N.y, N.z, e ? A : B, 0.72 + 0.28 * i / seg); }
    } for (let i = 0; i < seg; i++) for (const e of [0, 1]) { const v = n0 + i * 3 + e; f > 0 ? (g.tri(v, v + 1, v + 3), g.tri(v + 1, v + 4, v + 3)) : (g.tri(v, v + 3, v + 1), g.tri(v + 1, v + 3, v + 4)); } }
  }
  /** Board with text, bottom edge at y. */
  text(x: number, y: number, z: number, w: number, s: string, bg: number, fg: number, o: { ry?: number; two?: boolean; frame?: number; tall?: number } = {}) {
    const h = w * (o.tall ?? 0.25); board(this.k, x, y, z, w, h, this.k.a.board(s, bg, fg, Math.round(60 / (o.tall ?? 0.25)), 60), { ry: o.ry, two: o.two, frame: o.frame ?? C.plum });
  }
  /** Sign of a scene: at eye height, so that kerb, people and bend markers are below it, and turned towards those who come. At most three words, | = new line. `up` = at the near end (of tall things), otherwise at the far end. */
  say(s: string, bg: number, fg: number, o: { up?: boolean; w?: number; y?: number } = {}) {
    const { b } = this, two = s.split('|'), w = o.w ?? 5, h = w * (two.length > 1 ? 0.5 : 0.27), q = this.size, a = 0.72, e = q.side * (o.up ? 1 : -1), x = e * (q.w / 2 - w / 2 * Math.cos(a)), z = q.d / 2 - 0.15 - w / 2 * Math.sin(a), y = o.y ?? 3.3;
    const r = this.a.rect('say' + s + bg, 256, Math.round(256 * h / w), (c, W, H) => { c.fillStyle = css(bg); c.fillRect(-2, -2, W + 4, H + 4); c.fillStyle = css(fg); two.forEach((t, i) => fitText(c, t, W / 2, H * (i + 0.54) / two.length + (two.length > 1 ? (0.5 - i) * H * 0.06 : 0), W - 20, 62)); });
    if (y < 2.6) this.low.push({ p: new THREE.Vector3(x, 0, z).applyMatrix4(this.frame), s: q.s });
    b.at(x, 0, z, q.side * a, () => { for (const k of [-0.36, 0.36]) b.box(k * w, -this.frame.elements[13], -0.16, 0.2, y + this.frame.elements[13] + 0.3, 0.2, C.plum, { b: 0 }); board(this.k, 0, y, 0, w, h, r, { frame: C.plum }); });
  }
  private low: { p: THREE.Vector3; s: number }[] = [];
  /** False for a bend marker that would stand between a low sign and those who come to read it. */
  open(m: Mark) {
    const t = this.k.track; return !this.low.some(({ p, s }) => [9, 16, 24].some(o => { const c = t.at(s - o), dx = c.x - p.x, dz = c.z - p.z, u = Math.min(1, Math.max(0, ((m.x - p.x) * dx + (m.z - p.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x + dx * u - m.x, p.z + dz * u - m.z) < 2; }));
  }
  /** Keeps `len` metres before the last scene free from the wall and out, so that its sign is seen from afar. */
  view(p: Spot | null, len = 7) {
    if (!p) return; const t = this.k.track, { w, side } = this.size;
    for (let s = p.s - w / 2 - 1.4; s > p.s - w / 2 - len; s -= 2.4) { const f = t.at(s), q = side * (f.w + (side > 0 ? f.sr : f.sl) + 2.4); this.k.place.take(f.x + f.rx * q, f.z + f.rz * q, f.h, 3.6, 2.2, -99); }
  }
  pic(key: string, w: number, h: number, draw: Parameters<Kit['a']['rect']>[3]): Rect { return this.k.a.rect('near' + key, w, h, draw); }

  // ---- putting it into the world
  done() {
    const { k, pieces, parts } = this, own = k.group, time = { value: 0 }, cart = { value: new THREE.Vector3(1e6, 0, 0) };
    const still = new THREE.MeshLambertMaterial({ vertexColors: true });
    still.onBeforeCompile = s => {
      s.uniforms.uT = time; s.uniforms.uCart = cart;
      s.vertexShader = 'attribute float bend; uniform float uT; uniform vec3 uCart;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        if (bend > 0.0) { vec2 nd = position.xz - uCart.xz; float nq = length(nd), np = bend * (1.0 - smoothstep(5.0, 19.0, nq)) * uCart.y;
          transformed.xz += nd / max(nq, 0.1) * np * 1.5 + bend * 0.24 * vec2(sin(uT * 1.7 + position.x * 0.4), cos(uT * 1.3 + position.z * 0.4)); transformed.y -= np * 0.5; }`);
    };
    still.customProgramCacheKey = () => 'near-still';
    const bones = parts.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }), skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
    const flows: { index: THREE.BufferAttribute; all: number[]; geo: THREE.BufferGeometry; mesh: THREE.Mesh; at: (p: Piece) => Range }[] = [];
    const add = (g: Buf, mat: THREE.Material, at: (p: Piece) => Range, order = 0) => {
      if (!g.idx.length) return; const geo = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(new Uint32Array(g.idx.length), 1).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3)); geo.setIndex(index);
      let mesh: THREE.Mesh;
      if (g !== this.live) geo.setAttribute('bend', new THREE.Float32BufferAttribute(g.bend, 1));
      if (g === this.still) { mesh = new THREE.Mesh(geo, mat); }
      else {
        const si = new Uint16Array(g.n * 4), sw = new Uint8Array(g.n * 4); for (let i = 0; i < g.n; i++) { si[i * 4] = g.bone[i]; sw[i * 4] = 255; }
        geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
        const m = new THREE.SkinnedMesh(geo, mat); m.bind(skeleton, new THREE.Matrix4()); mesh = m;
      }
      mesh.frustumCulled = false; mesh.renderOrder = order; own.add(mesh); flows.push({ index, all: g.idx, geo, mesh, at });
    };
    add(this.still, still, p => p.still); add(this.live, new THREE.MeshLambertMaterial({ vertexColors: true }), p => p.live);
    const air = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    air.onBeforeCompile = s => { // light in dust: strongest through the middle, nothing at the rim; bend = 1 marks a pool on the floor, which is as it is
      s.vertexShader = 'attribute float bend; varying float vSoft; varying vec3 vN; varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSoft = bend; vN = bend > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(transformedNormal); vP = -mvPosition.xyz;');
      s.fragmentShader = 'varying float vSoft; varying vec3 vN; varying vec3 vP;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rim = abs(dot(normalize(vN), normalize(vP))); outgoingLight *= vSoft > 0.5 ? 1.0 : rim * rim;\n#include <opaque_fragment>');
    }; air.customProgramCacheKey = () => 'near-air';
    add(this.beams, air, p => p.beam, 6);
    if (this.b.signs.idx.length) {
      const map = new THREE.CanvasTexture(this.a.el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const paper = new THREE.MeshBasicMaterial({ map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); paper.color = k.light;
      const g = this.b.signs.build(true); g.addEventListener('dispose', () => map.dispose()); own.add(new THREE.Mesh(g, paper));
    }
    flows[0]?.geo.addEventListener('dispose', () => skeleton.dispose());   // the bones live in a texture
    own.userData.near = { pieces: pieces.length, parts: parts.length, missed: this.missed, found: this.found, shown: 0 };

    // The floor is drawn in every picture and tells where the camera is; what is shown follows one picture later, with some room to spare.
    const eye = new THREE.Vector3(0, NaN, 0), ahead = new THREE.Vector3(), seen = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere();
    const floor = own.children.find(o => (o as THREE.Mesh).isMesh && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender);
    if (floor) { const old = floor.onBeforeRender; floor.onBeforeRender = (r, s, cam, g, m, q) => { old.call(floor, r, s, cam, g, m, q); eye.setFromMatrixPosition(cam.matrixWorld); ahead.setFromMatrixColumn(cam.matrixWorld, 2).setY(0).normalize().multiplyScalar(-7.5).add(eye); seen.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }; }
    let shown = ' '; const pose: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }, beat: Beat = { t: 0, hit: 99, near: 0 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), last = new THREE.Vector3(); let speed = 0;
    k.tick.push((t, dt) => {
      const lost = Number.isNaN(eye.y); time.value = t; if (!lost) { if (dt > 0) speed += (Math.min(1, last.distanceTo(ahead) / dt / 12) - speed) * Math.min(1, dt * 5); last.copy(ahead); cart.value.set(ahead.x, speed, ahead.z); }
      const on: { p: Piece; d: number; i: number }[] = []; pieces.forEach((p, i) => {
        const d = lost ? 0 : eye.distanceTo(p.c), close = !lost && ahead.distanceTo(P.copy(p.c).setY(ahead.y)) < p.sense; if (close && !p.near) p.hit = t; p.near = close;
        if (lost) { if (i < 40) on.push({ p, d: i, i }); return; }
        ball.center.copy(p.c); ball.radius = p.r + 5; if (d - p.r < p.far && seen.intersectsSphere(ball)) on.push({ p, d: d - p.r - (p.far > 100 ? 60 : 0), i });
      });
      on.sort((a, c) => a.d - c.d); let left = this.most * 3; const use = on.filter(o => (left -= o.p.still.to - o.p.still.from + o.p.live.to - o.p.live.from) >= 0);
      const key = use.map(o => o.i).sort((a, c) => a - c).join(); 
      if (key !== shown) { shown = key; own.userData.near.shown = use.length; for (const f of flows) { let n = 0; const to = f.index.array as Uint32Array; for (const { p } of use) { const r = f.at(p); for (let i = r.from; i < r.to; i++) to[n++] = f.all[i]; } f.geo.setDrawRange(0, n); f.mesh.visible = n > 0; f.index.clearUpdateRanges(); f.index.addUpdateRange(0, n); f.index.needsUpdate = n > 0; } }
      beat.t = t; for (const { p } of use) { beat.hit = Math.min(99, t - p.hit); beat.near = p.near ? 1 : 0; for (const w of p.parts) {
        pose.x = pose.y = pose.z = pose.rx = pose.ry = pose.rz = 0; pose.s = 1; w.move(pose, beat);
        bones[w.bone].matrixWorld.multiplyMatrices(w.base, M.compose(P.set(pose.x, pose.y, pose.z), Q.setFromEuler(E.set(pose.rx, pose.ry, pose.rz, 'YXZ')), S.setScalar(Math.max(1e-3, pose.s))));
      } }
    });
  }
}

/** Swings and comes to rest: use with the seconds since something happened. */
export const ring = (hit: number, speed = 9, rest = 1.6) => (hit < 0 || hit > 6 ? 0 : Math.sin(hit * speed) * Math.exp(-hit * rest));
export const ease = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
/** Fat arrow head pointing towards +x * dir, its middle at the origin. */
export const chevron = (w: number, h: number, t: number, dir: number) => [[-w / 2, h / 2], [-w / 2 + t, h / 2], [w / 2, 0], [-w / 2 + t, -h / 2], [-w / 2, -h / 2], [w / 2 - t, 0]].map(p => [p[0] * dir, p[1]]);
export const arrowOutline = (w: number, h: number, dir: number) => [[-w / 2, h * 0.19], [w * 0.02, h * 0.19], [w * 0.02, h / 2], [w / 2, 0], [w * 0.02, -h / 2], [w * 0.02, -h * 0.19], [-w / 2, -h * 0.19]].map(p => [p[0] * dir, p[1]]);
export const circle = (r: number, n = 16) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 6.2832) * r, Math.cos(i / n * 6.2832) * r]);
