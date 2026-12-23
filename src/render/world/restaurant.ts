/** Köttbullekröken: the meatball is the star. Serving lines, a portion the size of a car, a gravy fountain and meatballs rolling overhead. */
import * as THREE from 'three';
import { Builder, C, css, fitText, mix, type Ctx2D, type Spot } from './kit';
import { along, board, fill, inJump, lineRoad, outerWalls, type Module } from './common';
import { potPlant } from './props';
import type { Kit, Theme } from './road';

const TEAL = 0x1f6d66, GRAVY = 0xcfa06a, MASH = 0xffe7a3, LINGON = 0xd3173a, PEA = 0x66b83a, CUKE = 0xb9d98a, MEAT = [0x8a4a26, 0x9a5630, 0x7a3d1e, 0xa35f36];
type Put = (lx: number, ly: number, lz: number) => [number, number, number];
const meatball = (b: Builder, p: [number, number, number], r: number, i: number, seg = 6) => b.ball(p[0], p[1], p[2], r, MEAT[i % 4], { seg, sy: 0.94, ry: i * 1.3 });
/** Our own little flag: mint with a cream cross. Pole foot at x, y, z. */
function flag(b: Builder, x: number, y: number, z: number, h: number, s = h * 0.62) {
  b.box(x, y, z, h * 0.04, h, h * 0.04, C.cream, { b: 0 }); if (h > 1) b.ball(x, y + h, z, h * 0.045, C.mustard, { seg: 5 });
  const w = s, d = s * 0.62, t = s * 0.05, top = y + h * 0.97; b.box(x + w / 2, top - d, z, w, d, t, C.mint, { b: 0 }); b.box(x + w * 0.36, top - d - 0.001, z, d * 0.2, d + 0.002, t * 1.5, C.cream, { b: 0 }); b.box(x + w / 2, top - d * 0.6, z, w * 1.002, d * 0.2, t * 1.5, C.cream, { b: 0 });
}
/** One whole portion on a plate of radius r, tipped t towards the reader: meatballs, mash, cream sauce, lingonberries, peas, cucumber, flag. */
function portion(b: Builder, x: number, y: number, z: number, r: number, t: number, big: boolean) {
  const s = Math.sin(t), c = Math.cos(t), at: Put = (lx, ly, lz) => [x + lx * r, y + (ly * c - lz * s) * r, z + (ly * s + lz * c) * r], o = { rx: t }, L = (p: [number, number, number], pr: [number, number][], seg: number, col: number, smooth = false) => b.lathe(p[0], p[1], p[2], pr.map(q => [q[0] * r, q[1] * r]), seg, col, { ...o, smooth });
  L(at(0, 0, 0), big ? [[0, 0], [0.6, 0], [1, 0.15], [0.97, 0.18], [0.66, 0.07], [0, 0.07]] : [[0.6, 0], [1, 0.15], [0, 0.07]], big ? 28 : 8, C.white); if (big) L(at(0, 0, 0), [[0.955, 0.176], [0.9, 0.157]], 28, C.tomato);
  L(at(0.08, 0.075, 0.06), big ? [[0.62, 0], [0.55, 0.045], [0, 0.055]] : [[0.62, 0], [0, 0.055]], big ? 18 : 6, GRAVY, true);
  if (!big) { for (let i = 0; i < 4; i++) meatball(b, at(0.22 + (i % 2) * 0.32 - 0.1, 0.24, -0.3 + i * 0.2), 0.2 * r, i, 4); let p = at(-0.38, 0.14, -0.12); b.ball(p[0], p[1], p[2], 0.32 * r, MASH, { seg: 5, sy: 0.7 }); p = at(-0.25, 0.14, 0.42); b.ball(p[0], p[1], p[2], 0.17 * r, LINGON, { seg: 4, sy: 0.7 }); return; }
  // mash: a hill with a crater full of sauce
  for (const [u, v, q] of [[-0.42, -0.26, 0.33], [-0.6, -0.02, 0.22], [-0.2, -0.44, 0.24], [-0.33, -0.05, 0.22]]) { const p = at(u, 0.1, v); b.ball(p[0], p[1], p[2], q * r, q > 0.3 ? MASH : 0xffdf90, { seg: 10, sy: 0.85, rx: t }); }
  L(at(-0.42, 0.35, -0.26), [[0.2, 0], [0.16, 0.05], [0, 0.05]], 10, GRAVY, true);
  // the pyramid of meatballs
  const q = 0.155; let n = 0; for (const [ly, m, off] of [[0.22, 4, 0], [0.44, 3, 0.15], [0.65, 2, 0.3]]) for (let i = 0; i < m; i++) for (let j = 0; j < (m > 3 ? 3 : m); j++) meatball(b, at(0.0 + off + i * 0.29 - (j % 2) * 0.04, ly, -0.3 + off * 0.8 + j * 0.28), q * r, n++, 9);
  { const p = at(0.42, 0.8, 0.02); flag(b, p[0], p[1], p[2], r * 0.85); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, l = 0.045 * Math.sqrt(i), p = at(-0.42 + Math.sin(a) * l, 0.27 - l * 0.7, 0.42 + Math.cos(a) * l); b.ball(p[0], p[1], p[2], 0.062 * r, i % 3 ? LINGON : 0xf04a62, { seg: 5 }); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, l = 0.05 * Math.sqrt(i), p = at(0.12 + Math.sin(a) * l * 1.6, 0.2 - l * 0.35, 0.68 + Math.cos(a) * l * 0.6); b.ball(p[0], p[1], p[2], 0.05 * r, i % 2 ? PEA : 0x7fcf4d, { seg: 5 }); }
  for (let i = 0; i < 4; i++) L(at(-0.72 + i * 0.07, 0.17 + i * 0.025, 0.16 + i * 0.1), [[0, 0], [0.13, 0], [0.13, 0.03], [0, 0.03]], 10, i % 2 ? CUKE : 0x8cbf5e);
}
/** The same portion as a picture, seen from above. */
const portionArt = (c: Ctx2D, x: number, y: number, r: number) => {
  const dot = (px: number, py: number, q: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x + px * r, y + py * r, q * r, 0, 7); c.fill(); };
  dot(0, 0, 1, '#ffffff'); dot(0, 0, 0.9, '#e9e2d6'); dot(0, 0, 0.86, '#ffffff'); dot(0.12, 0.05, 0.62, css(GRAVY)); dot(-0.38, -0.24, 0.36, css(MASH)); dot(-0.38, -0.24, 0.16, css(GRAVY));
  for (const [i, [u, v]] of [[0.02, -0.38], [0.36, -0.42], [0.2, -0.12], [0.52, -0.1], [0, 0.18], [0.34, 0.2], [0.62, 0.22]].entries()) { dot(u, v + 0.02, 0.19, '#5f2f14'); dot(u, v, 0.175, css(MEAT[i % 4])); dot(u - 0.05, v - 0.06, 0.05, 'rgba(255,230,200,.45)'); }
  for (let i = 0; i < 12; i++) dot(-0.45 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.4 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.06, css(LINGON)); for (let i = 0; i < 12; i++) dot(0.12 + Math.sin(i * 2.4) * 0.08 * Math.sqrt(i), 0.62 + Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), 0.05, css(PEA));
};
/** Everything that rolls: one instanced mesh, each ball follows its own path. */
interface Roller { x: number; y: number; z: number; ry: number; r: number; phase: number; speed: number; path: (u: number, out: THREE.Vector3) => void }
function rollers(k: Kit, list: Roller[], seen: THREE.Vector3) {
  const g = new THREE.SphereGeometry(1, 8, 5), im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ emissive: 0x1a0a04 }), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const f = 1 + 0.07 * Math.sin(p.getX(i) * 9 + p.getY(i) * 7) * Math.cos(p.getZ(i) * 8); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } // hand rolled
  list.forEach((_, i) => im.setColorAt(i, c.set(MEAT[i % 4]))); im.frustumCulled = false; im.onBeforeRender = (_r, _s, cam) => { seen.setFromMatrixPosition(cam.matrixWorld); }; g.addEventListener('dispose', () => im.dispose()); k.group.add(im);
  const near = new THREE.Vector3(), tick = (t: number) => { let n = 0; list.forEach((o, i) => { if (seen.y < 1e5 && near.set(o.x, o.y, o.z).distanceTo(seen) > 75) return; im.setColorAt(n, c.set(MEAT[i % 4])); const u = (t * o.speed + o.phase) % 1; o.path(u, v); const a = Math.cos(o.ry), b = Math.sin(o.ry), x = o.x + v.x * a + v.z * b, z = o.z - v.x * b + v.z * a; im.setMatrixAt(n++, m.compose(v.set(x, o.y + v.y, z), q.setFromEuler(e.set(u * 31 + i, i, u * 23)), s.setScalar(o.r * Math.min(1, u * 14, (1 - u) * 14) + 1e-4))); }); im.count = n; im.visible = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  tick(0); k.tick.push(tick);
}
const check = (a: string, b: string, n: number, line?: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * w / n, j * h / n, w / n, h / n); if (line) { c.strokeStyle = line; c.lineWidth = 2; c.strokeRect(i * w / n, j * h / n, w / n, h / n); } }
};

export const restaurant: Theme = {
  sky: 0xb9e2cf, near: 45, far: 180,
  hemi: [0xfffaf0, 0x9fb8a4, 2.0], sun: [0xfff0d8, 1.5, 0.5, 1, 0.3],
  floor: { size: 6, draw: check('#2d8279', '#246d65', 4, '#1e5c55') },
  road: { size: 7.2, draw: check('#fbeedb', '#f3cfb4', 4, '#ecc4a8') },
  shoulder: { size: 2.4, draw: (c, w, h) => { c.fillStyle = '#7e2f3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#92404c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc((i + .5) * w / 4, (j + .5) * h / 4, w / 14, 0, 7); c.fill(); } } },
  edge: C.plum, arrow: C.plum, curb: [C.plum, C.cream],
  wall: { profile: [[0.06, 0], [0.06, 0.44], [-0.1, 0.6], [0.02, 0.76], [0.42, 0.74], [0.44, 0]], colors: [0xd9dde6, 0xd9dde6, C.tomato, C.tomato], seg: 2 },
  slab: C.cream, pillar: C.cream, slip: 'gravy', slow: 'rug', shadow: 0.5,
  ceiling: { y: 11.5, tex: { size: 8, draw: (c, w, h) => { c.fillStyle = '#2a7a70'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#328579' : '#256d65'; c.fillRect(i * w / 6, 0, w / 6 - 8, h); } c.fillStyle = '#1c564f'; c.fillRect(0, 0, w, 18); } } },
  stickers: [[0.02, 'TA EN BRICKA'], [0.655, 'SÅS PÅ GOLVET'], [0.905, 'FRI PÅFYLLNING']],
  lod: 40,
  decorate(k) {
    const { a, rnd, track } = k, roll: Roller[] = [], SC = 1.3; let b = k.b;
    /** Small things (food, trays, chair legs) go in meshes of their own that are only shown near the camera. */
    const small = new Builder(a, 48), detail = (p: Spot, fn: () => void) => { b = small; small.at(p.x, p.y, p.z, p.ry, fn, SC); b = k.b; };
    const mug = (x: number, y: number, z: number, s: number, c: number) => { b.cyl(x, y, z, 0.1 * s, 0.12 * s, 0.24 * s, c, 8); b.tube([[x + 0.1 * s, y + 0.05 * s, z], [x + 0.2 * s, y + 0.08 * s, z], [x + 0.2 * s, y + 0.18 * s, z], [x + 0.1 * s, y + 0.2 * s, z]], 0.025 * s, c, 4); };
    const tray = (x: number, y: number, z: number, ry: number) => b.at(x, y, z, ry, () => { b.box(0, 0, 0, 1.05, 0.05, 0.72, rnd.pick([C.tomato, C.mint, C.mustard]), { b: 0 }); portion(b, -0.15, 0.05, 0, 0.33, 0, false); b.cyl(0.38, 0.05, -0.16, 0.07, 0.09, 0.2, rnd.pick([LINGON, C.cream, C.mustard]), 5); });
    const chair = (x: number, z: number, ry: number, c: number) => b.at(x, 0, z, ry, () => { b.box(0, 0.46, 0, 0.62, 0.1, 0.6, c, { b: 0 }); b.box(0, 0.62, -0.28, 0.62, 0.5, 0.08, c, { b: 0, rx: -0.12 }); });
    const legs = (x: number, z: number, ry: number) => b.at(x, 0, z, ry, () => { for (const q of [-0.2, 0.2]) { b.box(q, 0, 0.2, 0.06, 0.46, 0.06, C.wood, { b: 0 }); b.box(q, 0, -0.22, 0.06, 0.7, 0.06, C.wood, { b: 0 }); } });
    const round = (): Module => ({ w: 4, d: 4, draw: p => {
      const c = rnd.pick([C.tomato, C.mustard, C.mint, C.coral]); b.shadow(0, 0, 3.6, 3.6);
      b.cyl(0, 0, 0, 0.55, 0.1, 0.12, C.plum, 8); b.box(0, 0, 0, 0.16, 0.9, 0.16, C.plum, { b: 0 }); b.lathe(0, 0.88, 0, [[1.12, 0], [1.15, 0.1], [0, 0.1]], 16, C.cream);
      for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.5; chair(Math.sin(q) * 1.5, Math.cos(q) * 1.5, q + Math.PI, c); }
      detail(p, () => { for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.5; legs(Math.sin(q) * 1.5, Math.cos(q) * 1.5, q + Math.PI); } tray(-0.42, 0.98, 0.25, 0.4); if (rnd.chance(0.35)) tray(0.5, 0.98, -0.25, 2.6); flag(b, 0.02, 0.98, 0, 0.9); });
    } });
    const booth = (): Module => ({ w: 5.6, d: 3.4, draw: p => {
      const c = rnd.pick([C.tomato, TEAL, C.violet, C.coral]); b.shadow(0, 0, 5.4, 3.2);
      for (const s of [-1, 1]) { b.box(s * 1.8, 0, 0, 1.1, 0.55, 2.9, mix(c, C.plum, 0.25), { b: 0 }); b.box(s * 1.75, 0.5, 0, 1.05, 0.22, 2.8, c, { b: 0.08 }); b.box(s * 2.4, 0.3, 0, 0.36, 1.6, 3, c, { b: 0.13 }); b.box(s * 2.4, 1.86, 0, 0.42, 0.12, 3.05, C.oak, { b: 0 }); }
      b.box(0, 0.82, 0, 1.8, 0.1, 2.7, C.cream, { b: 0 }); b.box(0, 0, 0, 0.2, 0.82, 0.2, C.plum, { b: 0 }); detail(p, () => { tray(0, 0.92, 0.7, 1.57); if (rnd.chance(0.35)) tray(0, 0.92, -0.6, -1.57); flag(b, 0, 0.92, 0.05, 0.9); });
    } });
    /** Cook behind the counter, ladle raised. */
    const cook = (x: number, z: number) => { const skin = rnd.pick([0xf3c7a4, 0xa9714c, 0xe0a57c]);
      b.lathe(x, 0.5, z, [[0.44, 0], [0.38, 1.1], [0, 1.25]], 7, C.white, { smooth: true }); b.box(x, 1.55, z + 0.33, 0.3, 0.12, 0.1, C.tomato, { b: 0 }); b.ball(x, 2, z, 0.34, skin, { seg: 7 }); b.ball(x, 1.96, z + 0.33, 0.07, C.coral, { seg: 4 }); for (const q of [-0.12, 0.12]) b.box(x + q, 2.02, z + 0.3, 0.06, 0.1, 0.04, C.dark, { b: 0 }); b.box(x, 1.86, z + 0.31, 0.3, 0.06, 0.05, 0x5a3420, { b: 0 });
      b.cyl(x, 2.2, z, 0.3, 0.3, 0.3, C.white, 7); b.ball(x, 2.62, z, 0.42, C.white, { seg: 7, sy: 0.6 }); b.tube([[x + 0.36, 1.45, z], [x + 0.62, 1.6, z + 0.25], [x + 0.66, 2, z + 0.4]], 0.1, C.white, 4); b.ball(x + 0.66, 2.06, z + 0.42, 0.11, skin, { seg: 4 }); b.box(x + 0.67, 1.7, z + 0.45, 0.05, 1.1, 0.05, C.steel, { b: 0 }); meatball(b, [x + 0.67, 2.95, z + 0.45], 0.24, 1, 6); };
    const MENU = [['VARMT', 'Köttbullar 8 st ........ 49:-', 'Köttbullar 80 st ...... 399:-', 'Gravitationssås ........ 12:-'], ['OCKSÅ VARMT', 'Köttbullar utan mos .. 45:-', 'Mos utan köttbullar .. 19:-', 'Bara flaggan ............. 5:-'], ['TILLBEHÖR', 'Lingon, oändligt ........ 5:-', 'Ärter, räknade ........... 9:-', 'Köttbulle på sidan .... 8:-'], ['SÖTT', 'Kladdkaka, kladdig ... 35:-', 'Bulle, gårdagens ........ 3:-', 'Köttbulle med glasyr .. 9:-']];
    const art = a.rect('portion', 256, 256, (c, w, h) => { c.fillStyle = css(C.tomato); c.fillRect(-2, -2, w + 4, h + 4); portionArt(c, w / 2, h / 2, w * 0.43); });
    const gutters: number[] = [], gutter = (s: number) => { const f = track.at(s), hw = f.w + Math.max(f.sl, f.sr) + 2.2, ry = f.h + Math.PI, tilt = 0.075, y = 8.1; // rolls towards +x, which leans down
      b.at(f.x, f.y, f.z, ry, () => { b.box(0, y - 0.1, 0, hw * 2, 0.1, 1, C.steel, { b: 0, rz: -tilt }); for (const z of [-0.5, 0.5]) b.box(0, y - 0.1, z, hw * 2, 0.36, 0.08, C.tomato, { b: 0, rz: -tilt }); for (const q of [-0.7, 0, 0.7]) b.box(q * hw, y - q * hw * tilt, 0.5, 0.06, 3.2 + q, 0.06, C.plum, { b: 0 }); });
      for (let i = 0; i < 9; i++) roll.push({ x: f.x, y: f.y, z: f.z, ry, r: 0.42, phase: i / 9 + (i % 2) * 0.03, speed: 0.12, path: (u, v) => { const x = (u * 2 - 1) * hw; v.set(x, y + 0.42 - x * tilt, 0); } }); };
    let line = 0;
    const counter = (): Module => ({ w: 9, d: 3.4, draw: p => {
      const m = MENU[line++ % MENU.length], z = 0.4; b.shadow(0, 0, 8.8, 3.2);
      b.box(0, 0, z, 8.6, 1.02, 1.3, TEAL, { b: 0 }); for (let i = 0; i < 6; i++) b.box(-3.6 + i * 1.44, 0.12, z + 0.66, 0.72, 0.74, 0.04, i % 2 ? C.cream : C.tomato, { b: 0 }); b.box(0, 1.02, z, 8.8, 0.1, 1.45, C.steel, { b: 0 });
      detail(p, () => {
      for (let i = 0; i < 3; i++) b.box(0, 0.88, z + 0.85 + i * 0.2, 8.6, 0.05, 0.07, C.steel, { b: 0 }); for (const x of [-2.7, 1.9]) tray(x + rnd.r(-0.3, 0.3), 0.94, z + 1.05, 0); // tray rail
      const pan = (x: number, w: number) => { b.box(x, 1.12, z, w, 0.12, 1, 0x8d939f, { b: 0 }); b.box(x, 1.2, z, w - 0.14, 0.06, 0.86, C.dark, { b: 0 }); };
      pan(-2.75, 2.6); let n = 0; for (const [y, cx, cz] of [[1.4, 5, 2], [1.72, 4, 1], [1.98, 2, 1]]) for (let i = 0; i < cx; i++) for (let j = 0; j < cz; j++) meatball(b, [-2.75 + (i - (cx - 1) / 2) * 0.47, y, z + (j - (cz - 1) / 2) * 0.44], 0.25, n++, 6);
      pan(-0.55, 1.5); b.ball(-0.55, 1.2, z, 0.62, MASH, { seg: 8, sy: 0.85 }); b.ball(-0.55, 1.68, z, 0.2, 0xffd95a, { seg: 4, sy: 0.6 });
      b.cyl(0.95, 1.12, z, 0.5, 0.52, 0.55, C.tomato, 9); b.lathe(0.95, 1.67, z, [[0.45, 0], [0, 0.04]], 9, GRAVY); b.box(1.12, 1.55, z, 0.06, 0.95, 0.06, C.steel, { b: 0, rz: -0.35 });
      pan(2.3, 1); b.ball(2.3, 1.2, z, 0.44, LINGON, { seg: 7, sy: 0.7 }); for (let i = 0; i < 4; i++) b.ball(2.3 + Math.sin(i * 2.4) * 0.27, 1.4, z + Math.cos(i * 2.4) * 0.27, 0.11, i % 2 ? 0xf04a62 : LINGON, { seg: 4 });
      pan(3.5, 1); b.ball(3.5, 1.2, z, 0.44, PEA, { seg: 7, sy: 0.6 }); for (let i = 0; i < 4; i++) b.ball(3.5 + Math.sin(i * 2.4) * 0.27, 1.36, z + Math.cos(i * 2.4) * 0.27, 0.1, 0x7fcf4d, { seg: 4 });
      cook(1.7, -0.75);
      });
      for (const s of [-4.2, 4.2]) b.box(s, 1.1, z - 0.4, 0.12, 2.1, 0.12, C.plum, { b: 0 }); b.box(0, 3.1, z - 0.4, 8.6, 0.12, 0.12, C.plum, { b: 0 });
      for (const x of [-3.4, -1.9, -0.4, 2.9]) { b.box(x, 2.75, z - 0.2, 0.04, 0.4, 0.04, C.plum, { b: 0 }); b.lathe(x, 2.42, z - 0.1, [[0.42, 0], [0.12, 0.38]], 8, C.tomato); b.lathe(x, 2.44, z - 0.1, [[0, 0], [0.4, 0]], 8, 0xffc46a, { glow: true }); } // heat lamps
      b.box(-2.75, 1.12, z, 2.2, 0.5, 0.6, MEAT[2], { b: 0 }); b.box(-0.55, 1.12, z, 0.8, 0.4, 0.6, MASH, { b: 0 }); // what is left of the food far away
      b.box(0, 0, -1.5, 8.8, 5.4, 0.25, C.cream, { b: 0 }); b.box(0, 5.4, -1.45, 9, 0.2, 0.5, C.tomato, { b: 0 });
      const r = a.rect('menu' + m[0], 512, 200, (c, w, h) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.mustard); fitText(c, m[0], w / 2, 40, w - 40, 50); c.fillStyle = css(C.cream); c.textAlign = 'left'; m.slice(1).forEach((t, i) => fitText(c, t, 26, 92 + i * 42, w - 50, 32, 700)); });
      b.sign(1.2, 4.25, -1.36, 5.3, 2.07, r); b.sign(-2.95, 4.25, -1.36, 2.07, 2.07, art); b.sign(0, 3.1, -1.64, 7, 1.59, a.board('KÖTTBULLAR, BAKIFRÅN', C.tomato, C.cream, 512, 116, C.cream), { ry: Math.PI }); b.pool(0, 1.4, 4, 0xffb060, 0.4, 0.1);
    } });
    const returns = (): Module => ({ w: 6.4, d: 2.6, draw: p => { // where trays go to be forgotten
      b.shadow(0, 0, 6.2, 2.4); b.box(0, 0, -0.9, 6.2, 4.3, 0.25, TEAL, { b: 0.05 }); b.sign(0, 3.55, -0.76, 5.4, 1.22, a.board('MÄTT? ↑ NEJ', C.cream, C.plum, 512, 116, C.tomato)); b.sign(0, 2.66, -0.76, 4.2, 0.48, a.board('Tack. Vi såg att du tänkte gå.', C.mustard, C.plum, 512, 58));
      b.box(0, 0.75, 0, 6, 0.16, 1.1, C.dark, { b: 0 }); for (const s of [-0.6, 0.6]) b.box(0, 0.7, s, 6.1, 0.3, 0.1, C.steel, { b: 0 }); for (const x of [-2.6, 0, 2.6]) b.box(x, 0, 0, 0.16, 0.75, 1, C.plum, { b: 0 });
      detail(p, () => { for (let i = 0; i < 4; i++) b.at(-2.2 + i * 1.35, 0.91, 0, rnd.r(-0.2, 0.2), () => { b.box(0, 0, 0, 1.05, 0.05, 0.75, [C.tomato, C.mint, C.mustard][i % 3], { b: 0 }); for (let j = 0; j <= i; j++) b.lathe(-0.15, 0.05 + j * 0.05, 0, [[0, 0], [0.2, 0], [0.33, 0.06], [0, 0.04]], 9, C.white); if (i < 2) meatball(b, [0.3, 0.17, 0.1], 0.13, i, 5); else mug(0.36, 0.05, 0, 1, C.coral); }); });
      b.box(2.75, 0.9, -0.1, 0.7, 1.5, 1.4, C.steel, { b: 0 }); b.box(2.38, 0.98, -0.1, 0.05, 0.6, 1, C.dark, { b: 0 });
    } });
    const giants: Module[] = [
      { w: 3, d: 3, draw: () => { b.shadow(0, 0, 2.6, 2.6); b.cyl(0, 0, 0, 1.2, 1, 0.5, TEAL, 14); const f = C.steel; b.box(0, 0.4, 0, 0.36, 3.2, 0.16, f, { b: 0 }); b.box(0, 3.5, 0, 1.3, 0.35, 0.16, f, { b: 0 }); for (let i = 0; i < 4; i++) b.box(-0.55 + i * 0.367, 3.8, 0, 0.16, 1.7, 0.14, f, { b: 0 }); meatball(b, [0, 4.9, 0], 1.1, 0, 14); b.lathe(0, 5.2, 0, [[1.02, 0], [0.75, 0.5], [0, 0.8]], 14, GRAVY, { smooth: true }); for (const [q, h] of [[0.4, 1], [2.3, 0.6], [4.4, 1.3]]) b.ball(Math.sin(q) * 0.98, 5.1 - h * 0.35, Math.cos(q) * 0.98, 0.2, GRAVY, { seg: 6, sy: 1.6 + h }); } }, // fork
      { w: 2.6, d: 2.6, draw: () => { b.shadow(0, 0, 2.4, 2.4); b.lathe(0, 0, 0, [[0, 0], [1, 0.05], [1.05, 0.4], [1.05, 2.4], [0.45, 3.4], [0.42, 3.9], [0, 3.95]], 16, C.tomato, { smooth: true }); b.cyl(0, 3.75, 0, 0.5, 0.45, 0.6, C.cream, 12); b.cyl(0, 0.9, 0, 1.08, 1.08, 1.1, C.cream, 16); b.sign(0, 1.45, 1.1, 1.3, 0.65, a.board('SÅS', C.cream, C.tomato, 192, 96)); } },
      { w: 2.9, d: 2.9, draw: () => { b.shadow(0, 0, 2.7, 2.7); b.lathe(0, 0, 0, [[0, 0], [1.15, 0], [1.25, 0.25], [1.25, 2.1], [1, 2.5], [0, 2.5]], 14, 0xb0122f, { smooth: true }); b.cyl(0, 2.45, 0, 1.08, 1.08, 0.5, C.cream, 14); for (let i = 0; i < 14; i++) b.ball(Math.sin(i * 2.4) * 1.12, 0.35 + (i % 5) * 0.4, Math.cos(i * 2.4) * 1.12, 0.24, i % 2 ? 0xf04a62 : LINGON, { seg: 5 }); b.box(0, 0.85, 1.16, 1.7, 0.95, 0.24, C.cream, { b: 0 }); b.sign(0, 1.33, 1.3, 1.6, 0.8, a.board('LINGON', C.cream, LINGON, 192, 96)); for (let i = 0; i < 5; i++) b.ball(Math.sin(i * 1.26) * 0.5, 3.1 + (i % 2) * 0.1, Math.cos(i * 1.26) * 0.5, 0.36, i % 2 ? 0xf04a62 : LINGON, { seg: 7 }); } },
      { w: 3.4, d: 1.8, draw: () => { b.shadow(0, 0, 3.2, 1.6); for (const q of [-1.4, 1.4]) b.box(q, 0, 0, 0.12, 2.3, 1.2, C.steel, { b: 0 }); for (let i = 0; i < 5; i++) { b.box(0, 0.3 + i * 0.42, 0, 2.8, 0.06, 1.1, [C.tomato, C.mint, C.mustard][i % 3], { b: 0 }); for (const q of [-0.8, 0, 0.8]) if (rnd.chance(0.7)) b.lathe(q, 0.36 + i * 0.42, 0, [[0, 0], [0.22, 0], [0.34, 0.08], [0, 0.05]], 8, C.white); } } },
      { w: 3, d: 2.4, draw: () => { b.shadow(0, 0, 2.8, 2.2); mug(-0.1, 0, 0, 6, C.violet); b.cyl(-0.1, 1.38, 0, 0.66, 0.66, 0.04, 0x5a2d18, 14); for (let i = 0; i < 3; i++) b.tube([[-0.4 + i * 0.3, 1.6, 0], [-0.3 + i * 0.3, 2, 0], [-0.45 + i * 0.3, 2.4, 0], [-0.32 + i * 0.3, 2.8, 0]], 0.07, C.cream, 5, { glow: true }); } },
    ];

    // ---- landmarks stand on the outside of bends and face the carts that come towards them ----
    const plate = () => { b.shadow(0, 0, 9.4, 7.4);
      b.box(0, 0, -0.2, 7, 1.15, 3.6, TEAL, { b: 0.12 }); b.box(0, 1.1, -0.2, 7.3, 0.18, 3.9, C.steel, { b: 0 }); b.box(0, 1, -1.9, 1, 4, 0.6, TEAL, { b: 0.08 });
      portion(b, 0, 3.6, -0.5, 4.1, 0.62, true); b.sign(0, 0.62, 1.63, 6.4, 0.95, a.board('DAGENS: KÖTTBULLAR', C.tomato, C.cream, 640, 96, C.cream)); b.pool(0, 1, 7, 0xffc98a, 0.6, 0.06);
      for (const s of [-1, 1]) b.at(s * 4.75, 0, 0.6, 0, () => { b.cyl(0, 0, 0, 0.5, 0.4, 0.3, C.plum, 10); b.box(0, 0.2, 0, 0.3, 3, 0.16, C.steel, { b: 0 }); if (s < 0) { b.box(0, 3.1, 0, 1, 0.3, 0.16, C.steel, { b: 0 }); for (let i = 0; i < 4; i++) b.box(-0.42 + i * 0.28, 3.3, 0, 0.13, 1.4, 0.13, C.steel, { b: 0 }); } else b.prism(0, 3.1, 0, [[-0.2, 0], [0.32, 0], [0.42, 1.2], [0.1, 2], [-0.2, 2.1]], 0.14, C.steel); });
    };
    const TIERS: [number, number][] = [[1.05, 5.3], [1.75, 3.8], [2.45, 2.2], [3.2, 0.62]]; // radius and height of each bowl's rim
    const fountain = (x: number, y: number, z: number, ry: number) => { b.shadow(0, 0, 7.4, 7.4);
      b.lathe(0, 0, 0, [[3.3, 0], [3.5, 0.75], [3.25, 0.75], [3.05, 0.4]], 22, TEAL); b.lathe(0, 0.55, 0, [[3.15, 0], [0, 0.06]], 20, GRAVY); b.cyl(0, 0.4, 0, 0.5, 0.35, 5, C.cream, 10);
      TIERS.slice(0, 3).forEach(([r, h], i) => { b.lathe(0, h - 0.5, 0, [[0.35, 0], [r * 0.7, 0.1], [r, 0.5], [r - 0.08, 0.5], [0, 0.38]], 18, i % 2 ? C.tomato : C.cream); b.lathe(0, h - 0.04, 0, [[r * 0.98, 0], [0, 0.04]], 18, GRAVY); const n = TIERS[i + 1]; // sauce falls in a wavy skirt
        for (let j = 0; j < 7; j++) { const q = j / 7 * 6.283 + i; b.tube([[Math.sin(q) * (r - 0.1), h + 0.02, Math.cos(q) * (r - 0.1)], [Math.sin(q) * (r + 0.13), h - 0.1, Math.cos(q) * (r + 0.13)], [Math.sin(q) * (r + 0.2), n[1] - 0.02, Math.cos(q) * (r + 0.2)]], 0.15, j % 2 ? GRAVY : 0xdcb380, 5); } });
      meatball(b, [0, 5.95, 0], 0.72, 1, 12); flag(b, 0, 6.6, 0, 1.9); b.pool(0, 0, 6.5, 0xffc98a, 0.55, 0.06);
      b.box(0, 0, 3.7, 4, 1.5, 0.2, C.plum, { b: 0 }); b.sign(0, 1.05, 3.81, 3.8, 0.54, a.board('FRI PÅFYLLNING, SA VI JU', C.mustard, C.plum, 512, 72));
      for (let i = 0; i < 26; i++) { const turn = i * 2.4; roll.push({ x, y, z, ry, r: 0.29, phase: i / 26, speed: 0.085, path: (u, v) => { // out over each bowl, then down to the next
        const f = Math.min(2.999, u * 3), n = Math.floor(f), g = f - n, [r0, h0] = TIERS[n], [, h1] = TIERS[n + 1], roll = Math.min(1, g / 0.6), fall = Math.max(0, (g - 0.6) / 0.4), from = n ? TIERS[n - 1][0] + 0.25 : 0.3, r = from + (r0 + 0.3 - from) * roll + (n === 2 ? 0.3 * fall : 0), q = turn + n * 1.1 + roll * 1.4; v.set(Math.sin(q) * r, h0 + 0.2 - (h0 - h1) * fall * fall, Math.cos(q) * r); } }); }
    };
    const L = track.length, turns: { s: number; k: number }[] = []; for (let s = 24; s < L - 16; s += 4) { const q = track.at(s).k; if (Math.abs(q) > 1 / 60) turns.push({ s, k: q }); }
    /** Tries the outside of every bend from u on until the thing fits. */
    const landmark = (u: number, w: number, d: number, draw: (x: number, y: number, z: number, ry: number) => void) => {
      for (const t of [...turns].sort((p, q) => ((p.s / L - u + 1) % 1) - ((q.s / L - u + 1) % 1))) { const f = track.at(t.s), side = -Math.sign(t.k), from = track.at(t.s - 24);
        for (let e = 0; e < 5; e += 1) { const o = side * (f.w + (side > 0 ? f.sr : f.sl) + 1 + Math.max(w, d) / 2 + e), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(from.x - x, from.z - z); if (k.place.take(x, z, ry, w, d, 0.7)) { b.at(x, f.y, z, ry, () => draw(x, f.y, z, ry)); k.place.take(x + Math.sin(ry) * (d / 2 + 4), z + Math.cos(ry) * (d / 2 + 4), ry, w * 0.7, 7.6, -99); return; } } } // the second take keeps the view of it free
    };
    landmark(0.06, 11, 6.6, plate); landmark(0.3, 7.4, 7.4, fountain); landmark(0.55, 11, 6.6, plate); landmark(0.8, 7.4, 7.4, fountain);

    let turn = 0;
    lineRoad(k, 0.4, [0.6, 1.8], () => { turn++; return turn % 5 === 1 ? counter() : turn % 5 === 3 ? (turn % 20 === 8 ? returns() : giants[Math.floor(turn / 5) % giants.length]) : rnd.chance(0.5) ? booth() : round(); }, 2.5, SC);
    fill(k, 10, 9, 20, 5.4, 5.4, () => { const c = rnd.pick([C.tomato, C.mustard, C.mint, C.coral]); b.cyl(0, 0, 0, 0.5, 0.12, 1.2, C.plum, 6); b.cyl(0, 1.2, 0, 1.6, 1.6, 0.14, C.cream, 10); for (const [x, z] of [[0, 2], [0, -2], [2, 0], [-2, 0]]) { b.box(x, 0, z, 0.8, 0.7, 0.8, c, { b: 0 }); b.box(x * 1.2, 0.7, z * 1.2, x ? 0.14 : 0.8, 0.8, z ? 0.14 : 0.8, c, { b: 0 }); } });

    along(k, 13, 4, (i, _s, hw) => { for (const q of [-1, 1]) { const x = q * (hw + 0.8), y = 6.6 + (i % 2) * 0.5, c = [C.mint, C.tomato, C.mustard][i % 3]; b.box(x, y + 0.8, 0, 0.05, 11 - y - 0.4, 0.05, C.plum, { b: 0 }); b.lathe(x, y, 0, [[1, 0], [0.95, 0.35], [0.6, 0.75], [0, 0.9]], 12, c, { smooth: true }); b.lathe(x, y + 0.04, 0, [[0, 0], [0.94, 0]], 12, 0xfff0c8, { glow: true }); b.pool(x, 0, 3.4, 0xffc080, 0.35, 0.08); } });
    const H: [string, number, number][] = [['KÖTTBULLAR', C.tomato, C.cream], ['MER KÖTTBULLAR', C.plum, C.cream], ['SÅS TILL ALLT', C.mustard, C.plum], ['MÄTT? ↑ NEJ', C.mint, C.plum], ['HÄR ÄR KÖN', C.violet, C.cream], ['FLER KÖTTBULLAR', C.tomato, C.cream]];
    along(k, 56, 24, (i, s, hw) => { const [t, bg, fg] = H[i % H.length], x = 1.5; void hw; board(k, x, 5.2, 0, 5.6, 1.7, a.board(t, bg, fg, 400, 121, fg), { frame: C.cream, two: true, hang: 4.2 });
b.box(x - 3.95, 5.2, 0, 2, 2, 0.2, C.cream, { b: 0 }); b.sign(x - 3.95, 6.2, 0.11, 1.84, 1.84, art); b.sign(x - 3.95, 6.2, -0.11, 1.84, 1.84, art, { ry: Math.PI }); b.box(x - 3.95, 7.2, 0, 0.06, 4, 0.06, C.plum, { b: 0 });
      // the meatball line: an open gutter that crosses above the road a little further on
      const g = s + 20; if (i % 2 || inJump(k, g) || Math.abs(track.delta(0, g)) < 18) return; gutters.push(g);
    });
    outerWalls(k, 30, 11.6, 0xf2795c, 0xf7e9d0, C.plum); for (const g of gutters) gutter(g);
    // show the small things near the camera only; the camera is where the last picture was taken
    const eye = new THREE.Vector3(0, 1e6, 0), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), near = [...small.solid.values()].map(g => { const m = new THREE.Mesh(g.build(), mat); m.matrixAutoUpdate = false; k.group.add(m); return m; });
    rollers(k, roll, eye); k.tick.push(() => { for (const m of near) { const q = m.geometry.boundingSphere!; m.visible = eye.y > 1e5 || eye.distanceTo(q.center) - q.radius < 24; } });
  },
};
