/** The near layer of the two outdoor tracks: big things just outside the wall, one scene inside each bend, landmarks and things over the road.
 *  This file holds the tools; near-outdoor-parking.ts and near-outdoor-market.ts hold the places. Call nearParking(k) or nearMarket(k) FIRST in decorate():
 *  they claim their ground, and the ordinary rows of cars and stalls then fill what is left.
 *  Static things go into the shared builder (no draw calls of their own, cheaper versions far away). What moves is one instanced mesh per kind. */
import * as THREE from 'three';
import { Builder, C, col, css, fitText, type Rect, type Spot } from './kit';
import { board, inJump } from './common';
import type { Kit, Theme } from './road';

export type Look = Pick<Theme, 'sky' | 'hemi' | 'sun'>;
/** Draws the marker round a bend; goes into Theme.bend (see road.ts). dir +1 = points right for the reader; big = the one before the bend. */
export type Bend = (k: Kit, dir: number, big: boolean, i: number) => void;
/** Where an instance is, relative to its own root. */
export interface Pose { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; sy: number }
export interface Root { x: number; y: number; z: number; ry: number; s?: number; c?: number }
export interface Scene { p: Spot; scale: number }
export interface Near {
  /** Claims w x d beside the road and draws there, front towards the road. `side` tells which way the traffic comes from: a sign turned by ry = side * 0.9 looks at it. */
  put(s: number, side: number, w: number, d: number, gap: number, draw: (p: Spot) => void, scale?: number, slack?: number): Spot | null;
  /** A composed scene, turned by `turn` towards those who come, in the biggest of the sizes that has room. The frame of the spot returned is turned too. */
  scene(s: number, side: number, w: number, d: number, gap: number, sizes: number[], turn: number, draw: (p: Spot, scale: number) => void): Scene | null;
  /** The scene's words: at its back, above everybody's heads, on the side where neither a post nor the scene itself comes between them and the player. '|' = new line. */
  sign(p: Spot, scale: number, w: number, d: number, text: string, bg: number, fg: number, o?: { w?: number; y?: number; leg?: number; z?: number }): void;
  /** Tells where a post stands (or will stand), so that no board hides behind it. */
  post(s: number, o: number): void;
  /** Something that moves: one draw call for all of them, culled one by one. near = 0..1, how close the camera is. */
  live(draw: (o: Builder) => void, at: Root[], to: number, move: (p: Pose, i: number, t: number, near: number) => void): void;
  /** World position of a point in the frame of a spot; used as root for something live. */
  root(p: Spot, x: number, y: number, z: number, scale?: number, ry?: number): Root;
  /** Across the road at s: x runs to the right for the driver, the front looks at the oncoming carts. hw = distance to where a post may stand. Skipped where the posts have no room. */
  over(s: number, draw: (hw: number) => void): { hw: number; root(x: number, y: number, z: number): Root } | null;
  /** A post just outside the wall with an arm that reaches in over the edge; whatever hangs there keeps six metres of air under it. Returns the root of the hook. */
  arm(s: number, side: number, reach: number, y: number, draw: (x: number) => void): Root | null;
  missed: string[];
}

const LIT = 1.35;
/** Where the bend markers stand, per track. */
const marked = new WeakMap<object, number[][]>();
const from = (x: number, z: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const push = (b: Builder) => (b as unknown as { stack: THREE.Matrix4[] }).stack;
/** Like Builder.at, but leaning any way. Use inside at(). */
export function tilt(b: Builder, x: number, y: number, z: number, rx: number, ry: number, rz: number, fn: () => void) {
  const st = push(b), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)).premultiply(st[st.length - 1]);
  st.push(m); fn(); st.pop();
}

export function near(k: Kit, th: Look): Near {
  const { b, track, place } = k, eye = new THREE.Vector3(1e6, 0, 0), missed: string[] = [], posts: number[][] = [...(marked.get(k.group) ?? [])], sights: [number[], number[]][] = [];
  const free = (x: number, z: number, r: number) => sights.every(q => from(x, z, q[0], q[1]) > r);
  // Light is baked into what moves, so that lit and shining parts share one mesh and one draw call.
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true }), up = new THREE.Color(th.hemi[0]), down = new THREE.Color(th.hemi[1]), sun = new THREE.Color(th.sun[0]), L = new THREE.Vector3(th.sun[2], th.sun[3], th.sun[4]).normalize(), day = new THREE.Color(th.sky).b;
  const bake = (o: Builder) => {
    const pos: number[] = [], c: number[] = [], idx: number[] = [];
    for (const [g, lit] of [...[...o.solid.values()].map(g => [g, true] as const), [o.glow, false] as const]) {
      const n0 = pos.length / 3; for (const v of g.pos) pos.push(v); for (const i of g.idx) idx.push(n0 + i);
      for (let i = 0; i < g.n; i++) {
        const y = g.nor[i * 3 + 1], h = 0.5 + y / 2, q = Math.max(0, g.nor[i * 3] * L.x + y * L.y + g.nor[i * 3 + 2] * L.z) * th.sun[1] / Math.PI, f = (a: number, d: number, e: number) => (lit ? (d + (a - d) * h) * th.hemi[2] / Math.PI * LIT + e * q * LIT : 1);
        c.push(g.col[i * 3] * f(up.r, down.r, sun.r), g.col[i * 3 + 1] * f(up.g, down.g, sun.g), g.col[i * 3 + 2] * f(up.b, down.b, sun.b));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); return g;
  };
  const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4();
  const live: Near['live'] = (draw, at, to, move) => {
    if (!at.length) return;
    const o = new Builder(k.a); draw(o); const g = bake(o), im = new THREE.InstancedMesh(g, mat, at.length); let r = 0;
    const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getY(i), p.getZ(i)));
    const roots = at.map((q, i) => { if (at[0].c !== undefined) im.setColorAt(i, col(q.c!)); const m = M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0, q.ry, 0)), S.setScalar(q.s ?? 1)).clone(); im.setMatrixAt(i, m); return m; });
    k.group.add(im); k.sift(im, r * Math.max(...at.map(q => q.s ?? 1)) + 3, to);
    im.onBeforeRender = (_r, scene, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); const f = scene.fog as THREE.Fog | null; mat.color.setScalar(0.15 + 0.85 * (f ? Math.min(1, f.color.b / day) : 1)); };
    const pose = {} as Pose;
    k.tick.push(t => { for (let i = 0; i < at.length; i++) {
      const d = Math.hypot(at[i].x - eye.x, at[i].z - eye.z); Object.assign(pose, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sy: 1 }); move(pose, i, t, Math.min(1, Math.max(0, (62 - d) / 22)));
      im.setMatrixAt(i, M.compose(P.set(pose.x, pose.y, pose.z), Q.setFromEuler(E.set(pose.rx, pose.ry, pose.rz)), S.set(pose.s, pose.s * pose.sy, pose.s)).premultiply(roots[i]));
    } im.instanceMatrix.needsUpdate = true; });
  };
  /** Things close to the road stand in its light: what fn draws gets k times brighter. */
  const lit = (k: number, fn: () => void) => {
    const sets = [b.solid, ...b.far], was = sets.map(m => new Map([...m].map(([q, g]) => [q, g.col.length]))); fn();
    sets.forEach((m, i) => { for (const [q, g] of m) for (let j = was[i].get(q) ?? 0; j < g.col.length; j++) g.col[j] *= k; });
  };
  const eyes = (s: number) => [40, 26, 15].map(o => { const f = track.at((((s - o) % track.length) + track.length) % track.length); return [f.x, f.z]; });
  const root: Near['root'] = (p, x, y, z, scale = 1, ry = 0) => { const c = Math.cos(p.ry), s = Math.sin(p.ry); return { x: p.x + (x * c + z * s) * scale, y: p.y + y * scale, z: p.z + (z * c - x * s) * scale, ry: p.ry + ry, s: scale }; };
  return {
    missed, live, root,
    post(s, o) { const f = track.at(s); posts.push([f.x + f.rx * o, f.z + f.rz * o]); },
    scene(s, side, w, d, gap, sizes, turn, draw) {
      const c = Math.cos(turn), q = Math.sin(turn);
      for (const scale of sizes) for (const o of [0, 4, -4, 8, -8, 12, -12]) {
        const p = place.beside((((s + o) % track.length) + track.length) % track.length, side, (w * c + d * q) * scale, (w * q + d * c) * scale, gap, 7); if (!p) continue;
        const f = { ...p, ry: p.ry + side * turn }; lit(LIT, () => b.at(f.x, f.y, f.z, f.ry, () => draw(f, scale), scale)); return { p: f, scale };
      }
      missed.push(`scene ${s}/${side}`); return null;
    },
    sign(p, scale, w, d, text, bg, fg, o = {}) {
      const lines = text.split('|'), W = o.w ?? 5, H = W * (lines.length > 1 ? 0.4 : 0.24), z = o.z ?? -d / 2 + 0.4, E = eyes(p.s), x0 = Math.max(0, w / 2 - W / 2) * p.side;
      let best = -99, x = x0, to = [0, 0]; for (const [i, q] of [x0, x0 / 2, 0, -x0 / 2, -x0].entries()) { const g = root(p, q, 0, z, scale), n = Math.min(3, ...posts.flatMap(h => E.map(e => from(h[0], h[1], e, [g.x, g.z])))) - i * 0.3; if (n > best) { best = n; x = q; to = [g.x, g.z]; } }
      for (const e of E) sights.push([e, to]);
      const a = Math.atan2(E[1][0] - to[0], E[1][1] - to[1]) - p.ry, ry = Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(a), Math.cos(a)))), y = o.y ?? 2.3, leg = o.leg ?? C.plum;
      const r = k.a.rect(`near|${text}|${bg}`, 416, lines.length > 1 ? 166 : 100, (c, u, h) => { c.fillStyle = css(bg); c.fillRect(-2, -2, u + 4, h + 4); c.fillStyle = css(fg); lines.forEach((q, i) => fitText(c, q, u / 2, h * (i + 0.5) / lines.length + (lines.length > 1 ? (i ? -5 : 7) : 4), u - 30, h / lines.length * 0.92)); });
      b.at(x, 0, z, ry, () => { for (const e of [-1, 1]) b.box(e * W * 0.36, 0, -0.08, 0.16, y + 0.1, 0.16, leg, { b: 0 }); board(k, 0, y, 0, W, H, r, { frame: fg }); });
    },
    put(s, side, w, d, gap, draw, scale = 1, slack = 6) {
      let p: Spot | null = null; for (const o of [0, 4, -4, 8, -8]) if ((p = place.beside((((s + o) % track.length) + track.length) % track.length, side, w * scale, d * scale, gap, slack)) && (w > 3.5 || free(p.x, p.z, w * scale / 2 + 0.6))) break; else p = null;   // a few steps along the road is near enough
      if (!p) { missed.push(`${s}/${side}`); return null; }
      lit(LIT, () => b.at(p.x, p.y, p.z, p.ry, () => draw(p), scale)); return p;
    },
    arm(s, side, reach, y, draw) {
      let p: Spot | null = null; for (const o of [0, 3, -3, 6, -6, 9, -9, 12]) if (!inJump(k, s + o) && Math.abs(track.delta(0, s + o)) > 14 && (p = place.beside(s + o, side, 0.9, 0.9, 1.9, 2.5)) && free(p.x, p.z, 1.2) && posts.every(q => Math.hypot(q[0] - p!.x, q[1] - p!.z) > 2.6)) break; else p = null; if (!p) { missed.push(`arm ${s}`); return null; } posts.push([p.x, p.z]);
      const f = track.at(p.s), wall = f.w + (side > 0 ? f.sr : f.sl), z = Math.abs((p.x - f.x) * f.rx + (p.z - f.z) * f.rz) - wall + reach;   // from the post to `reach` inside the wall
      lit(LIT, () => b.at(p.x, p.y, p.z, p.ry, () => draw(z))); return root(p, 0, y, z);
    },
    over(s, draw) {
      const f = track.at(s), hw = f.w + Math.max(f.sl, f.sr) + 2.4;
      for (const e of [-1, 1]) if (track.clearance(f.x + f.rx * e * hw, f.z + f.rz * e * hw) < 1.6 || !place.take(f.x + f.rx * e * hw, f.z + f.rz * e * hw, f.h, 0.9, 0.9, 1.5)) { missed.push('over ' + s); return null; }
      for (const e of [-1, 1]) posts.push([f.x + f.rx * e * hw, f.z + f.rz * e * hw]);
      const p: Spot = { x: f.x, y: f.y, z: f.z, ry: f.h + Math.PI, s, side: 1 };
      lit(LIT, () => b.at(f.x, f.y, f.z, p.ry, () => draw(hw))); return { hw, root: (x, y, z) => root(p, x, y, z) };
    },
  };
}

// ---------------------------------------------------------------- parts both places need
export const SNOW = 0xf1f5ff;
export const label = (k: Kit, text: string, bg: number, fg: number): Rect => k.a.board(text, bg, fg, 448, 94, fg);
export function heap(b: Builder, x: number, z: number, r: number, h: number, c = SNOW, seg = 9) { b.lathe(x, 0, z, [[r, -0.05], [r * 0.88, h * 0.42], [r * 0.52, h * 0.85], [0, h]], seg, c, { smooth: true }); }
export interface Who { coat: number; hat: number; legs?: number; tip?: boolean; beard?: boolean; sit?: boolean; l?: number[]; r?: number[]; skin?: number; s?: number }
/** Somebody 1.75 tall in winter clothes. l and r = where the hands are, seen from the person. */
export function person(o: Builder, x: number, y: number, z: number, ry: number, w: Who) {
  tilt(o, x, y, z, 0, ry, 0, () => {
    const s = w.sit ? -0.42 : 0, legs = w.legs ?? C.dark;
    for (const e of [-0.13, 0.13]) if (w.sit) { o.box(e, 0.38, 0.24, 0.2, 0.2, 0.62, legs, { b: 0 }); o.box(e, 0, 0.5, 0.18, 0.42, 0.2, legs, { b: 0 }); } else o.box(e, 0, 0, 0.2, 0.72, 0.24, legs, { b: 0 });
    o.lathe(0, 0.6 + s, 0, [[0.34, 0], [0.33, 0.36], [0.17, 0.72], [0, 0.74]], 6, w.coat);
    o.ball(0, 1.47 + s, 0.02, 0.2, w.skin ?? 0xf0bd98, { seg: 6 });
    if (w.beard) o.lathe(0, 1.02 + s, 0.14, [[0, 0], [0.2, 0.34], [0.12, 0.5]], 5, C.cream, { rx: -0.1 });
    if (w.tip) { o.lathe(0, 1.54 + s, 0, [[0.26, 0], [0.17, 0.3], [0, 0.72]], 6, w.hat, { rz: -0.12 }); o.lathe(0.09, 2.2 + s, 0, [[0, 0], [0.08, 0.08], [0, 0.16]], 4, C.cream); }
    else { o.lathe(0, 1.53 + s, 0, [[0.235, 0], [0.2, 0.18], [0, 0.27]], 6, w.hat); o.lathe(0, 1.76 + s, 0, [[0, 0], [0.09, 0.08], [0, 0.16]], 4, C.cream); }
    o.lathe(0, 1.2 + s, 0, [[0.23, 0], [0.2, 0.12]], 6, w.hat);
    for (const [e, h] of [[-1, w.l ?? [-0.42, 0.72, 0.06]], [1, w.r ?? [0.42, 0.72, 0.06]]] as const) { o.tube([[e * 0.22, 1.2 + s, 0], [h[0], h[1] + s, h[2]]], 0.08, w.coat, 4); o.lathe(h[0], h[1] + s - 0.1, h[2], [[0, 0], [0.11, 0.1], [0, 0.2]], 4, w.hat); }
  });
}
export function sofa(b: Builder, x: number, y: number, z: number, ry: number, c: number, c2: number) {
  tilt(b, x, y, z, 0, ry, 0, () => {
    b.box(0, 0.16, 0, 2.5, 0.42, 1.1, c); b.box(0, 0.5, -0.46, 2.5, 0.75, 0.3, c); for (const e of [-1, 1]) { b.box(e * 1.24, 0.16, 0, 0.32, 0.78, 1.14, c); b.box(e * 0.54, 0.58, 0.08, 1.02, 0.22, 0.84, c2, { b: 0.06 }); }
    for (const e of [-1, 1]) for (const f of [-0.4, 0.4]) b.box(e * 1.15, 0, f, 0.12, 0.18, 0.12, C.wood, { b: 0 });
  });
}
export function armchair(b: Builder, x: number, y: number, z: number, ry: number, c: number, c2: number) {
  tilt(b, x, y, z, 0, ry, 0, () => { b.box(0, 0.16, 0, 1.15, 0.4, 1, c, { b: 0 }); b.box(0, 0.5, -0.42, 1.15, 0.95, 0.26, c); b.box(0, 0.55, 0.06, 0.74, 0.18, 0.76, c2, { b: 0 }); for (const e of [-1, 1]) b.box(e * 0.52, 0.16, 0, 0.24, 0.72, 1.02, c, { b: 0 }); });
}
/** Fire in a basket or a barrel; the flames themselves come from flames(). */
export function fireBasket(b: Builder, x: number, z: number, r: number) {
  for (let i = 0; i < 8; i++) { const w = i * 0.785; b.box(x + Math.sin(w) * r, 0.25, z + Math.cos(w) * r, 0.08, 0.9, 0.08, C.dark, { b: 0 }); }
  for (const y of [0.35, 1.05]) b.lathe(x, y, z, [[r + 0.05, 0], [r + 0.05, 0.1]], 8, C.dark); for (let i = 0; i < 3; i++) b.box(x, 0.4 + i * 0.12, z, r * 1.7, 0.2, 0.2, 0x6e3d2a, { ry: i * 1.05, b: 0 });
  b.pool(x, z, r * 6.5, 0xffa040, 1); b.halo(x, 1.6, z, r * 3.4, 0xffa040, 0.55);
}
export function flames(o: Builder) { o.lathe(0, 0, 0, [[0.3, 0], [0.42, 0.28], [0.3, 0.6], [0, 1.05]], 6, 0xff7a2a, { glow: true }); for (const e of [-1, 1]) o.lathe(e * 0.26, 0.1, -e * 0.1, [[0.16, 0], [0.2, 0.2], [0, 0.7]], 5, 0xff9a3a, { glow: true, rz: -e * 0.2 }); o.lathe(0.05, 0.05, 0.12, [[0.22, 0], [0.26, 0.2], [0, 0.85]], 5, 0xffd45a, { glow: true }); }
export const flicker = (p: Pose, i: number, t: number) => { p.sy = 1 + Math.sin(t * 11 + i * 2) * 0.16 + Math.sin(t * 17.3 + i) * 0.12; p.ry = Math.sin(t * 3 + i) * 0.6; p.rz = Math.sin(t * 6.1 + i) * 0.07; };
/** Lemon, which nothing else beside these two roads may have: it means "the road goes there". */
const TURN = 0xfff23c;
/** Arrow on a dark plate, dir +1 = points right for the reader; the middle is at y. Also remembers where it stands. */
export function arrow(k: Kit, y: number, size: number, dir: number, rim: number, z = 0) {
  const b = k.b, m = push(b)[push(b).length - 1].elements, l = marked.get(k.group); if (l) l.push([m[12], m[14]]); else marked.set(k.group, [[m[12], m[14]]]);
  b.box(0, y - 0.95 * size, z, 2.5 * size, 1.9 * size, 0.12, rim, { b: 0 }); b.box(0, y - 0.86 * size, z + 0.04, 2.32 * size, 1.72 * size, 0.12, 0x2a1238, { b: 0 });
  b.prism(0, y, z + 0.09, [[-0.98, -0.25], [0.02, -0.25], [0.02, -0.72], [0.98, 0], [0.02, 0.72], [0.02, 0.25], [-0.98, 0.25]].map(q => [q[0] * dir * size, q[1] * size]), 0.1, TURN, { glow: true });
}
