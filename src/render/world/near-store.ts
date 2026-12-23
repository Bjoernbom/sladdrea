/** The near layer of the store: what stands just outside the wall, inside the bends and over the road. Used by Hela varuhuset and Visningsrundan.
 *  Still things go into the shared builder. Moving things are a handful of instanced meshes, each one draw call for the whole track. */
import * as THREE from 'three';
import { Builder, C, css, fitText, mix, type Rect, type Spot } from './kit';
import { board } from './common';
import { mover, potPlant } from './props';
import type { Kit } from './road';
import { FAB, type storeKit } from './storekit';

type StoreKit = ReturnType<typeof storeKit>;
type Mover = (m: THREE.Matrix4, t: number, dt: number) => void;
type PoolName = 'leaf' | 'plain' | 'chair' | 'lamp' | 'sofa' | 'pan' | 'toy' | 'glass';
interface Feel { x: number; y: number; z: number; r: number; on: number; v: number; q: number; pull: number }

const SKIN = [0xf0b98e, 0x9a6a48, 0xe0a878, 0x7a4a30], HAIR = [0x5a3a2a, 0x2a1a20, 0xd8a040, 0x8b8b93], TEAL = 0x2f7f72, DEEP = 0x5b3d7a, SAGE = 0x86b59c, PINK = 0xe56a8c;
/** Books and cartons keep away from the orange of the parcels and the mint of the shopping list. */
const CALM = [C.violet, TEAL, C.cream, C.mustard, DEEP, PINK, 0xf3dcc0, 0x8b8b93];
const EU = new THREE.Euler(), QU = new THREE.Quaternion(), PO = new THREE.Vector3(), SC = new THREE.Vector3();
/** Fat arrow in the xy plane pointing along +x (dir 1) or -x, centred on the origin. */
const arrowShape = (w: number, h: number, dir: number) => [[-0.5, -0.17], [0.05, -0.17], [0.05, -0.5], [0.5, 0], [0.05, 0.5], [0.05, 0.17], [-0.5, 0.17]].map(([x, y]) => [x * w * dir, y * h]);

/** Bend markers: always the same dark plate with a bright cream arrow, so that it reads at once. What it is mounted on belongs to the department. */
export function storeMark(k: Kit, s: number, dir: number): boolean {
  const { b, a } = k, u = s / k.track.length % 1, whole = k.track.def.id === 'varuhuset', n = Math.round(s / 6.5), Y = 1.72;
  const plate = (z: number) => { b.box(0, Y - 0.88, z - 0.05, 1.76, 1.76, 0.1, C.plum, { b: 0 }); b.sign(0, Y, z + 0.06, 1.66, 1.66, a.rect(`nearArrow${dir}`, 128, 128, (c, w, h) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.translate(w / 2, h / 2); c.scale(dir, 1); c.strokeStyle = css(C.cream); c.lineWidth = 25; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -40); c.lineTo(36, 0); c.lineTo(-4, 40); c.moveTo(-40, 0); c.lineTo(26, 0); c.stroke(); })); };
  const pole = (c: number) => { b.box(0, 0, -0.1, 0.9, 0.16, 0.6, C.plum, { b: 0 }); b.box(0, 0.1, -0.1, 0.16, 1, 0.16, c, { b: 0 }); };
  const cushion = () => { pole(C.plum); b.box(0, Y - 1.08, -0.08, 2.24, 2.16, 0.3, n % 2 ? C.tomato : C.mustard, { b: 0.13 }); plate(0.14); };
  const lit = () => { pole(C.plum); b.box(0, Y - 1.02, -0.06, 2.1, 2.04, 0.2, C.mustard, { b: 0 }); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; b.ball(Math.sign(Math.round(Math.sin(q) * 2)) * 0.96, Y + Math.sign(Math.round(Math.cos(q) * 2)) * 0.96, 0.08, 0.13, 0xffedb8, { glow: true, seg: 5 }); } plate(0.1); };
  const hedge = () => { b.cyl(0, 0, 0, 0.42, 0.56, 0.7, C.coral, 8); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; b.ball(Math.sin(q) * 0.92, Y + Math.cos(q) * 0.9, -0.1, 0.42, i % 2 ? C.leaf : C.leaf2, { seg: 5 }); } plate(0.24); };
  const parcel = () => { b.box(0, 0, 0, 1.5, 0.75, 1, C.kraft, { b: 0, ry: 0.1 }); b.box(0, 0.7, -0.05, 2.2, 2.06, 0.36, 0xb98655, { b: 0 }); plate(0.2); };
  const dish = () => { pole(C.steel); b.cyl(0, Y, -0.12, 1.3, 1.36, 0.16, C.white, 16, { rx: Math.PI / 2 }); plate(0.12); };
  const belt = () => { b.box(0, 0, 0, 1.6, 0.7, 0.7, C.cream, { b: 0 }); b.box(0, 0.7, 0, 2.1, 2.05, 0.3, n % 2 ? C.tomato : C.cream, { b: 0 }); plate(0.22); };
  if (whole) (u < 0.24 ? cushion : u < 0.345 ? lit : u < 0.418 ? dish : u < 0.605 ? cushion : u < 0.64 ? lit : u < 0.708 ? hedge : u < 0.9 ? parcel : belt)();
  else (u < 0.24 ? cushion : u < 0.36 ? lit : u < 0.46 ? cushion : u < 0.53 ? dish : u < 0.68 ? parcel : u < 0.76 ? lit : u < 0.86 ? hedge : belt)();
  return true;
}

export function nearStore(k: Kit, kit: StoreKit, ceil = 17.4) {
  const { b, a, place, track, group } = k, L = track.length;
  const pools: Record<PoolName, { c: number; f: Mover }[]> = { leaf: [], plain: [], chair: [], lamp: [], sofa: [], pan: [], toy: [], glass: [] }, feels: Feel[] = [], ticks: ((t: number, dt: number) => void)[] = [];

  // ---------------------------------------------------------------- placing and moving
  const frame = (x: number, y: number, z: number, ry: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
  const set = (m: THREE.Matrix4, F: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx = 1, sy = 1, sz = 1) => m.compose(PO.set(x, y, z), QU.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), SC.set(sx, sy, sz)).premultiply(F);
  /** Something that notices carts within r metres. v goes smoothly to 1 while they pass, q is the spring's own jump. */
  const feel = (x: number, y: number, z: number, r: number, pull = 40): Feel => { const f = { x, y, z, r, on: 0, v: 0, q: 0, pull }; feels.push(f); return f; };
  /** Beside the road near u, shifted a little if somebody already stands there. The callback gets the frame of the spot and the distance to the middle of the road. */
  const near = (u: number, side: number, w: number, d: number, gap: number, draw: (F: THREE.Matrix4, p: Spot, mid: number) => void, slack = 1.5) => {
    for (const o of [0, 1.5, -1.5, 3, -3, 5, -5, 7]) {
      const p = place.beside(u * L + o, side, w, d, gap, slack); if (!p) continue;
      const c = track.at(p.s); b.at(p.x, p.y, p.z, p.ry, () => draw(frame(p.x, p.y, p.z, p.ry), p, Math.hypot(p.x - c.x, p.z - c.z))); return true;
    }
    return false;
  };
  /** On a chosen piece of floor, or as near to it as there is room. */
  const free = (x0: number, z0: number, y: number, ry: number, w: number, d: number, draw: (F: THREE.Matrix4) => void) => {
    for (let r = 0; r <= 9; r += 1.5) for (let i = 0; i < (r ? 12 : 1); i++) { const x = x0 + Math.sin(i * Math.PI / 6) * r, z = z0 + Math.cos(i * Math.PI / 6) * r; if (!place.take(x, z, ry, w, d, 0.8, y)) continue; b.at(x, y, z, ry, () => draw(frame(x, y, z, ry))); return true; }
    return false;
  };
  const text = (s: string, bg: number, fg: number, w = 256, h = 44): Rect => a.rect(`near|${s}`, w, h, c => { c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(fg); fitText(c, s, w / 2, h * 0.54, w - 22, h * 0.72); });
  const sign = (x: number, y: number, z: number, w: number, s: string, bg: number, fg: number) => board(k, x, y, z, w, w / 4, text(s, bg, fg, 256, 64), { frame: C.cream }); // three words at most: it is read in passing

  // ---------------------------------------------------------------- people who have settled in
  const face = (x: number, y: number, z: number, i: number, s = 1) => { b.ball(x, y, z, 0.3 * s, SKIN[i % 4], { seg: 7 }); b.ball(x, y + 0.1 * s, z - 0.07 * s, 0.31 * s, HAIR[(i + 1) % 4], { seg: 6, sy: 0.75 }); };
  const sitting = (x: number, y: number, z: number, ry: number, i: number) => b.at(x, y, z, ry, () => { // y = the seat
    b.cyl(0, 0, -0.05, 0.3, 0.22, 0.85, FAB[i % 7], 7); face(0, 1.12, -0.03, i); for (const q of [-0.16, 0.16]) { b.box(q, 0, 0.35, 0.22, 0.2, 0.8, 0x3d4a63, { b: 0 }); b.box(q, -0.5, 0.68, 0.18, 0.55, 0.18, 0x3d4a63, { b: 0 }); b.box(q, -0.55, 0.8, 0.2, 0.12, 0.4, SKIN[i % 4], { b: 0 }); }
    for (const q of [-1, 1]) b.box(q * 0.32, 0.3, 0.2, 0.13, 0.13, 0.55, FAB[i % 7], { b: 0, ry: -q * 0.3 });
  });

  /** Two rooms on top of each other, cut open at the edge of the road, with somebody who never went home. */
  let homes = 0;
  const HOME = ['HÄR SEDAN MARS', 'VI TITTAR BARA', 'SNART UPPTAGET', 'DAG 214', 'TA MED STOL'];
  const scenes: ((sd: number, f: number) => void)[] = [
    (sd, f) => { // bath with foam and a foot
      b.box(sd * 0.6, 0.1, 0.2, 3.6, 1, 1.5, C.white, { b: 0.2 }); b.box(sd * 0.6, 0.98, 0.2, 3.3, 0.16, 1.2, 0xe6f7f4, { b: 0 }); for (let i = 0; i < 6; i++) b.ball(sd * 0.6 - 1.1 + i * 0.44, 1.2 + (i % 2) * 0.1, 0.25 + (i % 3 - 1) * 0.25, 0.32, C.white, { seg: 5 });
      face(sd * 1.8, 1.65, 0.1, homes); b.cyl(sd * 1.8, 1.92, 0.1, 0.33, 0.26, 0.24, f, 7); b.box(-sd * 0.6, 1.1, 0.35, 0.17, 0.75, 0.17, SKIN[homes % 4], { b: 0, rz: sd * 0.4 }); b.box(-sd * 0.78, 1.8, 0.42, 0.18, 0.36, 0.2, SKIN[homes % 4], { b: 0, rz: sd * 0.2 });
      b.cyl(-sd * 2.6, 0.1, 0.4, 0.4, 0.4, 0.8, C.oak, 8); b.ball(-sd * 2.6, 1.1, 0.4, 0.24, C.mustard, { seg: 6 }); b.ball(-sd * 2.45, 1.38, 0.4, 0.14, C.mustard, { seg: 5 });
    },
    (sd, f) => { // breakfast television in somebody else's sofa
      b.box(sd * 0.4, 0.1, -0.5, 3.8, 0.7, 1.4, mix(f, C.plum, 0.2), { b: 0 }); b.box(sd * 0.4, 0.6, -1.1, 3.8, 1.1, 0.4, f, { b: 0.12 }); for (const q of [-1, 1]) b.box(sd * 0.4 + q * 1.85, 0.2, -0.45, 0.45, 1, 1.4, f, { b: 0.12 });
      sitting(sd * 0.9, 0.8, -0.4, 0, homes); sitting(-sd * 0.4, 0.8, -0.4, 0, homes + 1); b.box(sd * 0.25, 1.2, 0.1, 0.8, 0.12, 0.6, C.mustard, { b: 0 }); b.box(0, 0.12, 1, 5, 0.05, 1.6, mix(f, C.cream, 0.6), { b: 0 });
      b.box(-sd * 3, 0.1, -0.2, 0.7, 0.7, 1.4, C.oak, { b: 0 }); b.box(-sd * 2.85, 0.85, -0.2, 0.12, 0.95, 1.5, C.plum, { b: 0 }); b.box(-sd * 2.77, 0.93, -0.2, 0.05, 0.8, 1.32, 0x9ff5da, { glow: true, b: 0 });
    },
    (sd, f) => { // asleep, slippers on the floor
      b.box(0, 0.1, -0.35, 4.4, 0.6, 2, C.wood, { b: 0 }); b.box(0, 0.6, -0.35, 4.3, 0.35, 1.9, C.cream, { b: 0.1 }); b.box(-sd * 0.5, 0.75, -0.35, 3.1, 0.5, 2, f, { b: 0.18 }); b.box(sd * 2.2, 0.2, -0.35, 0.24, 1.7, 2.1, mix(f, C.plum, 0.4), { b: 0 });
      b.box(sd * 1.6, 0.92, -0.35, 0.8, 0.3, 1.2, C.white, { b: 0.1 }); face(sd * 1.45, 1.35, -0.2, homes + 2); b.lathe(sd * 1.72, 1.4, -0.2, [[0.3, 0], [0.12, 0.6], [0, 0.95]], 7, C.tomato, { rz: -sd * 1.1 }); for (const q of [0, 0.35]) b.box(sd * 0.8 + q, 0.1, 1.05, 0.24, 0.16, 0.5, C.coral, { b: 0 });
      b.cyl(-sd * 3, 0.1, -0.6, 0.35, 0.35, 0.8, C.oak, 8); b.lathe(-sd * 3, 1.3, -0.6, [[0.45, 0], [0.25, 0.5], [0, 0.5]], 8, 0xffdf9e, { glow: true }); b.cyl(-sd * 3, 0.9, -0.6, 0.07, 0.07, 0.45, C.plum, 5);
    },
    (sd, f) => { // dinner for two, one of them a plant
      b.box(0, 0.95, 0, 2.6, 0.14, 1.3, C.oak, { b: 0 }); for (const q of [-1, 1]) b.box(q * 1.05, 0.1, 0, 0.16, 0.9, 1, C.wood, { b: 0 }); for (const q of [-1, 1]) { b.box(q * 1.95, 0.1, 0, 0.8, 0.6, 0.8, f, { b: 0 }); b.box(q * 2.3, 0.6, 0, 0.14, 1.1, 0.8, f, { b: 0 }); }
      sitting(sd * 1.95, 0.7, 0, -sd * Math.PI / 2, homes); potPlant(b, -sd * 1.95, 0, 0.85, C.coral, 0.7); for (const q of [-0.7, 0.7]) b.cyl(q, 1.09, 0.1, 0.2, 0.28, 0.07, C.white, 8); b.cyl(0, 1.09, 0, 0.1, 0.07, 0.6, C.cream, 6); b.ball(0, 1.78, 0, 0.1, 0xffdf9e, { glow: true, seg: 5, sy: 1.5 });
    },
  ];
  const home = (u: number, side: number, first: number, tall = true) => near(u, side, 8.6, 4, 1, () => {
    const i = homes, sd = i % 2 ? 1 : -1, wall = [TEAL, 0xe5533a, 0x8557dc, 0xf0a030, 0xe56a8c], n = tall ? Math.min(3, Math.floor((ceil - 0.6) / 4)) : 1, H = 4;
    b.shadow(0, 0, 8.6, 4);
    for (let l = 0; l < n; l++) {
      const y = 0.35 + l * H, wc = wall[(i + l * 2) % 5];
      b.box(0, y - 0.35, 0, 8.6, 0.42, 4, C.cream, { b: 0, k: 1 }); b.box(0, y, -1.85, 8.6, H - 0.3, 0.28, wc, { b: 0, k: 1.1 }); b.box(sd * 4.16, y, -0.5, 0.26, H - 0.3, 3, mix(wc, C.cream, 0.35), { b: 0 }); b.box(-sd * 4.16, y, -1.1, 0.26, H - 0.3, 1.8, mix(wc, C.plum, 0.25), { b: 0 });
      kit.picture(-sd * 2.6, y + 1.5, -1.66, (i + l) % 6); b.pool(0, 0.4, 2.6, 0xffc98a, 0.45, y + 0.12); b.at(0, y - 0.03, 0, 0, () => scenes[(first + l) % 4](sd, FAB[(i * 3 + l) % 5]));
    }
    b.box(0, n * H, -0.2, 8.8, 0.3, 3.7, C.plum, { b: 0 });
    b.box(0, n > 1 ? H - 0.45 : 0, 1.98, 6.4, 1.1, 0.1, C.plum, { b: 0 }); b.sign(0, n > 1 ? H + 0.1 : 0.55, 2.05, 6.2, 1, text(HOME[i % 5], C.plum, C.cream, 272, 44));
    if (n > 1) { b.box(-sd * 3.2, 1.2, 2.06, 0.7, H - 0.75, 0.07, C.tomato, { b: 0 }); for (let q = 0; q < 4; q++) b.box(-sd * 3.2, 1.5 + q * 0.75, 2.08, 0.72, 0.3, 0.07, q % 2 ? C.cream : SAGE, { b: 0 }); } // the scarf is getting long
    homes++;
  });

  /** Wardrobes as high as houses. The doors fly open when a cart passes. */
  let robes = 0;
  const wardrobe = (u: number, side: number) => near(u, side, 3.8, 1.7, 2.1, (F, p) => {
    const i = robes++, h = Math.min(ceil - 0.7, 7.4 + (i % 3) * 0.8), c = [C.cream, 0x8557dc, 0xf6b9b0, TEAL][i % 4], inner = mix(c, C.plum, 0.45), f = feel(p.x, p.y, p.z, 36 - (i % 3) * 5, 34 + (i % 3) * 8);
    b.shadow(0, 0, 3.8, 1.7); b.box(0, 0, -0.78, 3.6, h, 0.14, inner, { b: 0 }); for (const q of [-1, 1]) b.box(q * 1.74, 0, 0, 0.14, h, 1.6, c, { b: 0, k: 1 }); for (const y of [0, h * 0.42, h * 0.84, h - 0.12]) b.box(0, y, 0, 3.6, 0.2, 1.6, c, { b: 0, k: 1 }); b.box(0, h, 0, 4, 0.3, 1.9, C.plum, { b: 0 });
    b.box(0, h * 0.8, 0, 3.4, 0.1, 0.1, C.steel, { b: 0 }); for (let j = 0; j < 6; j++) { const q = h * (0.25 + (j * 0.37 % 0.1)); b.box(-1.35 + j * 0.54, h * 0.8 - q, 0, 0.4, q, 0.95, FAB[(i + j * 3) % 8], { b: 0 }); }
    if (i % 3 === 1) kit.visitor(0.3, 0.2, 0.1, 0, i); else for (let j = 0; j < 4; j++) b.box(-1.2 + j * 0.8, 0.2, 0, 0.68, 0.7 + (j * 0.61 % 0.9), 1, FAB[(i + j) % 8], { b: 0 });
    for (const q of [-1, 1]) pools.leaf.push({ c: mix(c, C.white, 0.2), f: (m, t) => { const o = 0.16 + 0.07 * Math.sin(t * 1.3 + i * 2 + q) + f.v * 1.75, w = 1.82, r = q * o; set(m, F, q * 1.82 - q * Math.cos(o) * w / 2, h / 2 + 0.02, 0.86 + Math.sin(o) * w / 2, 0, r, 0, -q * w, h - 0.1, 1); } });
  });
  /** Kitchen drawers in a tower: a staircase that comes and goes. */
  const drawers = (u: number, side: number) => near(u, side, 3.4, 1.9, 1.9, (F, p) => {
    const n = Math.floor((ceil - 1.6) / 0.95), i = robes++, c = [SAGE, PINK, C.mustard][i % 3], f = feel(p.x, p.y, p.z, 38, 26);
    b.shadow(0, 0, 3.2, 1.9); for (const q of [-1, 1]) b.box(q * 1.56, 0, 0, 0.16, n * 0.95 + 0.2, 1.8, C.cream, { b: 0, k: 1 }); b.box(0, 0, -0.85, 3.1, n * 0.95 + 0.2, 0.12, C.plum, { b: 0 }); b.box(0, n * 0.95 + 0.15, 0, 3.5, 0.2, 2.1, C.oak, { b: 0 });
    b.cyl(-0.7, n * 0.95 + 0.35, 0, 0.5, 0.5, 0.65, C.tomato, 10); b.box(0.75, n * 0.95 + 0.35, 0, 0.9, 0.5, 0.7, C.steel, { b: 0.1 });
    for (let j = 0; j < n; j++) pools.leaf.push({ c: mix(c, C.plum, j % 2 ? 0.12 : 0), f: (m, t) => { const o = 0.14 + 0.1 * Math.sin(t * 1.1 + j * 0.8) + f.v * (0.55 + 0.55 * Math.sin(t * 5 + j * 0.9 + 1)); set(m, F, 0, 0.6 + j * 0.95, 0.12 + o, 0, 0, 0, 2.9, 0.88, 15); } });
  });
  /** A stack of chairs that nobody dares to take from. */
  const chairs = (u: number, side: number) => near(u, side, 2.6, 2.6, 1.6, (F, p) => {
    const n = Math.floor((Math.min(ceil, 12.5) - 2) / 0.82), f = feel(p.x, p.y, p.z, 34, 14), i0 = feels.length;
    b.shadow(0, 0, 2.6, 2.6); b.cyl(0, 0, 0, 1.25, 1.15, 0.5, C.plum, 12); b.cyl(0, 0.16, 0, 1.28, 1.24, 0.16, C.tomato, 12); b.box(0, 0, 1.25, 2.3, 0.5, 0.12, C.cream, { b: 0 }); b.sign(0, 0.26, 1.32, 2.1, 0.35, text('STAPLAS HÖGST 4', C.cream, C.tomato));
    for (let i = 0; i < n; i++) pools.chair.push({ c: [C.tomato, C.mustard, SAGE, C.violet, PINK][(i + i0) % 5], f: (m, t) => {
      const q = i / n, w = q * q * (0.55 + f.v * 1.3) * Math.sin(t * (1.5 + f.v * 1.2) + i0 - q * 0.9); set(m, F, w + Math.sin(i * 2.1) * 0.1, 0.5 + i * 0.82, Math.cos(i * 1.7) * 0.1 + w * 0.25, 0, (i % 2) * Math.PI + (i * 0.7 % 0.5) - 0.2, -w * 0.12); } });
  });
  /** Lamp on a long neck that leans in over the road. */
  const lampColors = [C.tomato, C.violet, C.mustard, SAGE, C.coral];
  const hang = (F: THREE.Matrix4, x: number, y: number, z: number, r: number, i: number) => pools.lamp.push({ c: mix(lampColors[i % 5], C.white, 0.2), f: (m, t) => { set(m, F, x + Math.sin(t * 1.1 + i * 1.7) * 0.12, y, z, Math.sin(t * 0.9 + i) * 0.07, 0, Math.sin(t * 1.1 + i * 1.7) * 0.12, r, r, r); } });
  let lamps = 0;
  const bow = (u: number, side: number, lean = 3) => near(u, side, 1.6, 1.6, 0.6, (F, _p, mid) => {
    const e = track.at(u * L), reach = mid - (e.w - lean), top = Math.min(ceil - 0.5, 9.6), i = lamps++; b.shadow(0, 0, 2, 2); b.cyl(0, 0, 0, 0.8, 0.7, 0.3, C.plum, 10); b.cyl(0, 0.3, 0, 0.3, 0.12, 0.5, lampColors[i % 5], 8);
    const pts = [[0, 0.3, 0], [0, top * 0.55, 0]]; for (let j = 1; j <= 6; j++) { const q = j / 6 * Math.PI / 2; pts.push([0, top * 0.55 + Math.sin(q) * top * 0.45, (1 - Math.cos(q)) * reach]); } b.tube(pts, 0.11, i % 2 ? C.cream : C.plum, 5); hang(F, 0, Math.max(6.5, top - 1.5), reach, 1.15, i); b.pool(0, reach, 3, 0xffd08a, 0.35, 0.05);
  }, 0.5);
  /** Lamps hanging over a stretch of road, never lower than 6.3 m. */
  const canopy = (u0: number, u1: number, step: number, low = 6.4, size = 1, roof = 0) => { for (let s = u0 * L, i = 0; s < u1 * L; s += step, i++) { const f = track.at(s), F = frame(f.x, f.y, f.z, f.h + Math.PI), up = roof ? roof - f.y : ceil; b.at(f.x, f.y, f.z, f.h + Math.PI, () => { for (const q of [-1, 0, 1]) if ((i + q) % 2 === 0) { const x = q * (f.w * 0.62) + ((i * 0.7) % 1.4) - 0.7, y = Math.min(up - 1.2 * size, low + (i * 1.3 + q + 3) % 1.9), r = (0.8 + (i + q + 9) % 3 * 0.22) * size; b.box(x, y + r * 0.8, 0, 0.06, up - y - r * 0.8, 0.06, C.plum, { b: 0 }); hang(F, x, y, 0, r, i + q + 5); } }); } };

  /** Two pencils and a paper measuring tape across the road. */
  const tape = (u: number) => {
    const f = track.at(u * L), hw = f.w + Math.max(f.sl, f.sr) + 1.7, h = Math.min(ceil - 0.6, 10.5), y = Math.min(h - 1, 8.4), pencil = (x: number, c: number) => { b.shadow(x, 0, 2, 2); b.cyl(x, 0, 0, 0.72, 0.72, 0.8, C.coral, 6); b.cyl(x, 0.8, 0, 0.75, 0.75, 0.4, C.steel, 6); b.cyl(x, 1.2, 0, 0.72, 0.72, h - 3, c, 6); b.cyl(x, h - 1.8, 0, 0.72, 0.24, 1.3, C.oak, 6); b.cyl(x, h - 0.5, 0, 0.24, 0.02, 0.45, C.dark, 6); };
    for (const s of [-1, 1]) place.take(f.x + f.rx * s * hw, f.z + f.rz * s * hw, f.h, 1.5, 1.5, 0, f.y);
    const r = a.rect('tape', 1000, 54, (c, w, h2) => { c.fillStyle = css(C.cream); c.fillRect(-2, -2, w + 4, h2 + 4); c.fillStyle = css(C.plum); for (let i = 0; i < 50; i++) c.fillRect(i * 20, 0, 3, i % 5 ? 12 : 22); for (let i = 0; i < 10; i++) { c.font = '900 28px system-ui, sans-serif'; c.fillText(String(i + 1), i * 100 + 100 - 10, 38); } c.fillStyle = css(C.tomato); c.fillRect(0, h2 - 7, w, 8); });
    b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      pencil(-hw, C.tomato); pencil(hw, C.violet); const n = 12, at = (i: number) => [-hw + 2 * hw * i / n, y - Math.sin(i / n * Math.PI) * 1.05];
      for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1), rz = Math.atan2(q[1] - p[1], q[0] - p[0]), cut = (m: number): Rect => { const w = (r.u1 - r.u0) / n; return { ...r, u0: r.u0 + w * m, u1: r.u0 + w * (m + 1) }; }, w = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.02; for (const back of [0, 1]) b.at((p[0] + q[0]) / 2, 0, 0, back * Math.PI, () => b.sign(0, (p[1] + q[1]) / 2, 0, w, 1, cut(back ? n - 1 - i : i), { rz: back ? -rz : rz })); }
      for (const s of [-1, 1]) b.cyl(s * hw, y - 0.6, 0, 0.8, 0.8, 1.2, C.cream, 6);
    });
  };
  /** Cloth samples on lines across the road. */
  const cloth = (u: number, low: number, i0: number) => { const f = track.at(u * L), F = frame(f.x, f.y, f.z, f.h + Math.PI), hw = f.w + 2; b.at(f.x, f.y, f.z, f.h + Math.PI, () => { b.box(0, low + 1.1, 0, hw * 2 + 3, 0.07, 0.07, C.plum, { b: 0 }); for (let j = 0; j < 5; j++) { const x = (j - 2) * hw * 0.42, w = 2 + (j * 0.7 + i0) % 1; pools.plain.push({ c: FAB[(j * 3 + i0) % 5], f: (m, t) => { const q = Math.sin(t * 1.6 + j + i0 * 2) * 0.22; set(m, F, x, low + 1.1 - Math.cos(q) * 0.52, Math.sin(q) * 0.52, -q, 0, 0, w, 1.04, 0.05); } }); } }); };

  // ---------------------------------------------------------------- landmarks and scenes
  /** Mattresses to the ceiling with somebody testing the top one. */
  const mattresses = (F: THREE.Matrix4, h: number) => {
    const n = Math.floor((h - 1.4) / 0.62); b.shadow(0, 0, 5, 3.6); b.box(0, 0, 0, 5, 0.4, 3.4, C.plum, { b: 0 });
    for (let i = 0; i < n; i++) { const c = [C.cream, C.tomato, 0xf6b9b0, C.violet, C.cream, SAGE][i % 6]; b.box(Math.sin(i * 2.3) * 0.22, 0.4 + i * 0.62, Math.cos(i * 1.9) * 0.14, 4.7, 0.6, 3.1, c, { b: 0.13, ry: Math.sin(i * 1.3) * 0.06 }); }
    const y = 0.4 + n * 0.62; b.box(1.6, y, 0, 0.9, 0.35, 1.5, C.white, { b: 0.12 }); face(1.5, y + 0.55, 0.1, 3, 1.4); pools.plain.push({ c: C.mustard, f: (m, t) => { const q = 0.62 + 0.13 * Math.sin(t * 1.7); set(m, F, -0.55, y + q / 2, 0, 0, 0, 0, 3.1, q, 2.3); } });
    b.box(-1.9, y + 0.1, 0.3, 0.3, 0.75, 0.24, SKIN[3], { b: 0 }); b.box(-1.9, y + 0.1, -0.2, 0.3, 0.75, 0.24, SKIN[3], { b: 0 });
    for (const q of [-0.4, 0.4]) b.box(-1.5 + q, 0, 1.95, 0.1, y + 0.8, 0.1, C.oak, { b: 0 }); for (let i = 0; i < y; i++) b.box(-1.5, 0.5 + i, 1.95, 0.8, 0.09, 0.09, C.oak, { b: 0 }); sign(0.75, h * 0.36, 1.78, 3.8, 'PROVLIGGS', C.plum, C.cream);
  };
  const own = (draw: (q: Builder) => void) => { const q = new Builder(a, 0, false); draw(q); const m = new THREE.Mesh([...q.solid.values()][0].build(), new THREE.MeshLambertMaterial({ vertexColors: true })); group.add(m); return m; };
  /** The sofa wheel: try eight sofas without getting up. */
  const wheel = (x: number, z: number, ry: number, R: number) => free(x, z, 0, ry, R * 2 + 3, 6, F => {
    const y = R + 2.1, spin = (t: number) => t * 0.28; b.shadow(0, 0, R * 1.6, 6);
    for (const q of [-1, 1]) { for (const s of [-1, 1]) b.tube([[s * R * 0.55, 0, q * 1.9], [0, y, q * 1.5]], 0.24, C.plum, 5); b.box(0, 0, q * 1.9, R * 1.4, 0.4, 0.8, C.tomato, { b: 0 }); b.cyl(0, y, q * 1.7 - 0.2, 0.8, 0.8, 0.4, C.mustard, 12, { rx: Math.PI / 2 }); }
    const m = own(q => { for (const s of [-1, 1]) { const ring: number[][] = []; for (let i = 0; i <= 24; i++) ring.push([Math.sin(i / 12 * Math.PI) * R, Math.cos(i / 12 * Math.PI) * R, s * 1.15]); q.tube(ring, 0.17, s > 0 ? C.tomato : C.violet, 4); for (let i = 0; i < 8; i++) q.box(0, 0, s * 1.15, 0.16, R, 0.12, C.cream, { b: 0, rz: i * Math.PI / 4 }); } for (let i = 0; i < 8; i++) q.box(Math.sin(i * Math.PI / 4) * R, Math.cos(i * Math.PI / 4) * R - 0.09, 0, 0.18, 0.18, 2.4, C.plum, { b: 0 }); });
    // boxes above are rotated round their own middle, so half of each spoke crosses the hub
    m.position.set(0, y, 0).applyMatrix4(F); const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), turn = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1); ticks.push(t => m.quaternion.copy(base).multiply(turn.setFromAxisAngle(Z, spin(t))));
    for (let i = 0; i < 8; i++) pools.sofa.push({ c: C.white, f: (mm, t) => { const q = i * Math.PI / 4 - spin(t); set(mm, F, Math.sin(q) * R, y + Math.cos(q) * R - 1.35, 0, 0, 0, Math.sin(t * 1.4 + i) * 0.07); } });
    sign(0, 0.4, 2.6, 8, 'PROVSITT ALLA', C.tomato, C.cream);
  });
  /** Signpost where every arm says the way out, in a different direction. */
  const signpost = (u: number, side: number, h: number) => near(u, side, 3, 3, 3.4, F => {
    b.shadow(0, 0, 3, 3); b.cyl(0, 0, 0, 1.3, 1, 0.6, C.plum, 12); for (let i = 0; i * 1.1 < h - 1; i++) b.cyl(0, 0.5 + i * 1.1, 0, 0.34, 0.34, 1.1, i % 2 ? C.cream : C.tomato, 10);
    ['UTGÅNG', 'OCKSÅ UTGÅNG', 'HEM (KANSKE)', 'KORV', 'MER SOFFOR', 'UTGÅNG', 'BAKLÄNGES'].forEach((t, i) => { const q = i * 2.3 + 0.4, w = 4.6 - (i % 3) * 0.5, yy = 2.6 + i * (h - 4) / 7, c = [SAGE, C.tomato, C.violet, C.mustard, C.coral, SAGE, DEEP][i]; b.at(0, yy, 0, q, () => { b.prism(w / 2 - 0.2, 0, 0.45, [[-w / 2, -0.55], [w / 2 - 0.5, -0.55], [w / 2 + 0.25, 0], [w / 2 - 0.5, 0.55], [-w / 2, 0.55]], 0.16, c); const r = text(t, c, i === 1 || i === 2 || i === 6 ? C.cream : C.plum, 224, 46); b.sign(w / 2 - 0.45, 0, 0.55, w - 0.8, 0.85, r); b.sign(w / 2 - 0.45, 0, 0.35, w - 0.8, 0.85, r, { ry: Math.PI }); }); });
    const m = own(q => { q.prism(0, 0, 0, arrowShape(4.4, 2.6, 1), 0.4, C.mustard); q.prism(0, 0, 0, arrowShape(3.5, 1.7, 1), 0.46, C.plum); }); m.position.set(0, h + 0.9, 0).applyMatrix4(F); ticks.push(t => { m.rotation.y = t * 1.1 + Math.sin(t * 0.7) * 1.4; });
  });
  /** Fountain of brown gravy in three storeys. */
  const fountain = (x: number, z: number, y: number) => free(x, z, y, 0, 7, 7, F => {
    const G = 0x9a5126, G2 = 0xb06a36; b.shadow(0, 0, 7, 7); b.cyl(0, 0, 0, 3.4, 3.2, 0.9, TEAL, 20); b.lathe(0, 0.9, 0, [[3.3, 0], [3.3, 0.35], [2.9, 0.35], [2.8, 0.1], [0, 0.1]], 20, C.cream); b.lathe(0, 1.05, 0, [[2.85, 0], [0, 0.06]], 18, G, { smooth: true });
    b.cyl(0, 1, 0, 0.5, 0.3, 5.6, C.cream, 10); [[2.5, 2.7], [1.75, 4.5], [1.05, 6.1]].forEach(([r, h], i) => { b.lathe(0, h, 0, [[0.3, -0.3], [r, 0], [r * 1.02, 0.16], [r * 0.9, 0.1], [0, 0.05]], 16, i % 2 ? C.white : C.coral); b.lathe(0, h + 0.12, 0, [[r * 0.93, 0], [0, 0.1]], 14, G2, { smooth: true }); const lower = i ? [2.5, 1.75][i - 1] : 2.85, drop = i ? [2.7, 4.5][i - 1] : 1; for (let j = 0; j < 5; j++) { const q = j * 1.257 + i * 0.6, s = Math.sin(q), c = Math.cos(q), o = Math.min(lower * 0.9, r + 0.35); b.tube([[s * r * 0.9, h + 0.18, c * r * 0.9], [s * o, h - 0.1, c * o], [s * o, drop + 0.1, c * o]], 0.17, j % 2 ? G : G2, 5); } });
    const m = own(q => { for (const [r, h, n] of [[2.5, 0, 9], [1.75, 1.8, 7], [1.05, 3.4, 4]]) for (let j = 0; j < n; j++) { const v = j / n * Math.PI * 2 + h; q.ball(Math.sin(v) * r * 0.62, h + 0.36, Math.cos(v) * r * 0.62, 0.42 - h * 0.03, j % 2 ? 0x8a4a26 : 0x7a3f20, { seg: 6 }); } q.ball(0, 4, 0, 0.75, 0x8a4a26, { seg: 9 }); q.box(0, 4.4, 0, 0.1, 1.1, 0.1, C.oak, { b: 0 }); q.prism(0.55, 5.15, 0, [[-0.5, -0.35], [0.55, 0], [-0.5, 0.35]], 0.06, C.tomato); }); m.position.set(0, 2.7, 0).applyMatrix4(F); ticks.push(t => { m.rotation.y = t * 0.55; });
    for (const q of [0.9, -2]) b.at(0, 0, 0, q, () => b.sign(0, 0.45, 3.42, 3.6, 0.6, text('DOPPA EJ BARN', TEAL, C.cream)));
  });
  /** A pen for grown-ups whose family went on without them. */
  const pen = (u: number, side: number) => near(u, side, 8, 5, 0.9, (F, p) => {
    b.shadow(0, 0, 8, 5); b.box(0, 0, 0, 8, 0.16, 5, SAGE, { b: 0 }); for (let i = 0; i <= 10; i++) for (const z of [-2.4, 2.4]) if (z < 0 || i % 2 === 0) b.box(-3.9 + i * 0.78, 0.1, z, 0.22, 1.1, 0.16, lampColors[i % 5], { b: 0 }); for (const z of [-2.4, 2.4]) b.box(0, 1.05, z, 8, 0.12, 0.12, C.cream, { b: 0 }); for (const x of [-3.95, 3.95]) for (const y of [0.45, 1.05]) b.box(x, y, 0, 0.12, 0.12, 4.8, C.cream, { b: 0 });
    for (let i = 0; i < 4; i++) { const x = -2.7 + i * 1.8, z = (i % 2) * 1.3 - 0.8, c = lampColors[(i + 2) % 5]; b.box(x, 0.16, z, 0.7, 0.42, 0.6, c, { b: 0 }); b.box(x, 0.5, z - 0.3, 0.7, 0.55, 0.1, c, { b: 0 }); sitting(x, 0.62, z, 0.3 - i * 0.2, i + 4); }
    const f = feel(p.x, p.y, p.z, 18, 30); for (const [x, z, i] of [[-2.35, -0.8, 0], [1.25, -0.8, 2]]) pools.plain.push({ c: SKIN[i % 4], f: (m, t) => { const q = 0.5 * Math.sin(t * (3 + f.on * 6) + i) * (0.35 + f.v); set(m, F, x + Math.sin(-q) * 0.45, 1.4 + Math.cos(q) * 0.45, z, 0, 0, q, 0.15, 0.95, 0.15); } });
    b.ball(3, 0.62, 1.3, 0.5, C.violet, { seg: 8 }); b.box(-3.2, 0.16, 1.5, 0.7, 0.7, 0.7, C.mustard, { ry: 0.4, b: 0 }); for (const q of [-3, 3]) b.box(q, 0, -2.5, 0.2, 4.2, 0.2, C.plum, { b: 0 }); sign(0, 3.1, -2.45, 7.6, 'HÄMTA DIN VUXNA', C.mustard, C.plum);
  });
  /** A hill of cushions. Somebody is in there. */
  const cushions = (F: THREE.Matrix4, h: number) => {
    b.shadow(0, 0, 9, 7); let n = 0; for (let l = 0; l < 4; l++) { const m = [9, 6, 3, 1][l], r = [3.2, 2.1, 1.1, 0][l]; for (let i = 0; i < m; i++) { const q = i / m * Math.PI * 2 + l; b.box(Math.sin(q) * r * 1.2, l * h * 0.22, Math.cos(q) * r, 2.3, h * 0.27, 1.9, FAB[(n++ * 3 + l) % 8], { ry: q, rz: Math.sin(n * 2.1) * 0.2, b: 0.2 }); } }
    for (const q of [-0.35, 0.3]) { b.box(1.3 + q, h * 0.75, 0.9, 0.24, 1.25, 0.24, 0x3d4a63, { b: 0, rz: q * 0.5, rx: 0.15 }); b.box(1.3 + q, h * 0.75 + 1.2, 1.15, 0.26, 0.2, 0.62, C.tomato, { b: 0 }); }
    pools.plain.push({ c: SKIN[0], f: (m, t) => { const q = 0.55 * Math.sin(t * 4.2); set(m, F, -1.5 - Math.sin(q) * 0.7, h * 0.72 + Math.cos(q) * 0.7, 1.1, 0, 0, q, 0.24, 1.5, 0.24); } }); for (const q of [-2, 2]) b.box(q, 0, 3.6, 0.12, 1.1, 0.12, C.plum, { b: 0 }); sign(0, 0.6, 3.6, 6, 'DIN ÄR UNDERST', C.plum, C.cream);
  };
  /** Forklifts lifting forklifts. */
  const trucks = (x: number, z: number, ry: number) => free(x, z, 0, ry, 10, 8, () => {
    b.shadow(0, 0, 5, 7); b.box(0, 0, -3.6, 9.6, 15.6, 0.3, TEAL, { b: 0, k: 1 }); for (const q of [-4.7, 4.7]) b.box(q, 0, -3.4, 0.4, 16, 0.5, C.cream, { b: 0, k: 1 }); for (let i = 0; i < 15; i++) b.box(-4.2, 0.8 + i, -3.4, i % 5 ? 0.5 : 1, 0.12, 0.1, C.cream, { b: 0, k: 1 }); b.box(0, 15.6, -3.5, 9.9, 0.4, 0.7, C.plum, { b: 0 }); for (let i = 0; i < 3; i++) { const y = i * 4.5; b.at((i - 1) * 0.25, y, 0, i % 2 ? Math.PI : 0, () => { mover(b, a, 'forklift', 1.5); if (i < 2) for (const q of [-0.72, 0.72]) b.box(q, 0.3, 0.75, 0.16, 2.75, 0.16, C.steel, { b: 0 }); }, 1.5); if (i < 2) { b.box(0, y + 4.22, 0, 3.4, 0.14, 4.6, C.oak, { b: 0 }); for (const q of [-1.3, 0, 1.3]) b.box(q, y + 4.02, 0, 0.3, 0.2, 4.6, C.wood, { b: 0 }); } }
    kit.visitor(0.25, 13.1, -0.6, 0, 1); sign(0, 14.6, -3.2, 9.2, 'SAMARBETE', C.mustard, C.plum);
  });
  /** Room for a leg on each side of the road at u or close by; the frame there and the distance out to the legs. */
  const legs = (u: number, out: number, w: number, d: number) => {
    for (const o of [0, 2, -2, 4, -4, 6, -6]) {
      const f = track.at(u * L + o), hw = f.w + Math.max(f.sl, f.sr) + out, ok = (s: number) => track.clearance(f.x + f.rx * s * hw, f.z + f.rz * s * hw, f.y) >= w / 2 + 0.1;
      if (ok(-1) && ok(1) && place.take(f.x + f.rx * hw, f.z + f.rz * hw, f.h, w, d, 0.1, f.y) && place.take(f.x - f.rx * hw, f.z - f.rz * hw, f.h, w, d, 0.1, f.y)) return { f, hw };
    }
    return null;
  };
  /** Conveyor across the road, high up. The cartons know where they are going. */
  const overBelt = (u: number, y: number, dir: number) => {
    const at = legs(u, 2, 2.6, 3); if (!at) return; const { f, hw } = at;
    const F = frame(f.x, f.y, f.z, f.h + Math.PI); b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      for (const s of [-1, 1]) { b.shadow(s * hw, 0, 2.6, 3); b.box(s * hw, 0, 0, 2.2, y + 2, 2.6, s > 0 ? TEAL : C.tomato, { b: 0 }); for (let i = 0; i < 4; i++) b.box(s * hw, 1 + i * 2.1, 0, 2.3, 0.4, 2.7, C.cream, { b: 0 }); b.box(s * hw, y + 2, 0, 2.6, 0.4, 3, C.plum, { b: 0 }); b.box(s * (hw - 1.12), y + 0.25, 0, 0.1, 1.5, 1.9, C.dark, { b: 0 }); b.ball(s * hw, y + 2.7, 0, 0.35, C.mustard, { glow: true, seg: 7 }); }
      b.box(0, y - 0.25, 0, hw * 2 - 2, 0.35, 1.8, C.plum, { b: 0 }); for (const q of [-0.95, 0.95]) b.box(0, y - 0.3, q, hw * 2 - 2, 0.55, 0.12, C.mustard, { b: 0 });
    });
    for (let i = 0; i < 6; i++) { const w = 1.1 + (i * 0.7 % 0.8), h = 0.7 + (i * 0.47 % 0.6), len = hw * 2; pools.plain.push({ c: [C.kraft, 0xd8ab7a, 0x8b8b93, 0xe3bd8e, C.violet, 0xb98655][i], f: (m, t) => { const q = ((t * 1.5 + i * len / 6) % len) - hw; set(m, F, q * dir, y + 0.1 + h / 2 + Math.abs(Math.sin(t * 7 + i)) * 0.03, 0, 0, i * 0.2, 0, w, h, 1.1); } }); }
  };
  /** Tall mirrors, each with its own idea of what you look like. A gleam follows whoever drives by. */
  let glass = 0;
  const mirror = (u: number, side: number) => near(u, side, 3.6, 1.2, 0.9, (F, p) => {
    const i = glass++, h = Math.min(ceil - 1, 7.6 + (i % 2) * 1.3), shape = (g: number) => { const o: number[][] = [], n = 8, w = (y: number) => 1.35 - g + [0.28 * Math.sin(y * 6), 0.3 * Math.cos(y * 7), 0.25 * Math.sin(y * 3 + 2)][i % 3]; for (let j = 0; j <= n; j++) o.push([w(j / n), g + j / n * (h - 2 * g)]); for (let j = n; j >= 0; j--) o.push([-w(j / n), g + j / n * (h - 2 * g)]); return o; };
    b.shadow(0, 0, 3.4, 1.4); b.prism(0, 0.3, 0, shape(0), 0.34, [C.mustard, C.tomato, C.violet][i % 3]); b.prism(0, 0.3, 0.18, shape(0.26), 0.06, i % 2 ? 0xa9dff2 : 0xbfe4fb, { glow: true }); for (const q of [-1, 1]) b.box(q * 0.9, 0, -0.1, 0.3, 0.6, 1.1, C.plum, { b: 0 });
    const f = feel(p.x, p.y, p.z, 26, 60); for (const [o, w] of [[0, 0.42], [0.62, 0.16]]) pools.plain.push({ c: C.white, f: (m, t) => { const q = f.on ? f.q : Math.sin(t * 0.5 + i) * 3; set(m, F, 0, Math.max(1.6, Math.min(h - 1.3, h / 2 + q * 0.32 + o)), 0.23, 0, 0, 0.42, 1.55, w, 0.03); } });
    if (i % 3 === 1) b.at(0, 0, 0, 0, () => sign(0, h + 0.2, 0, 3.4, 'DYRARE ÄN DET SER UT', C.plum, C.cream));
  });
  /** Mirrors on strings, slowly turning over the road. */
  const mobile = (u: number, i0: number) => { const f = track.at(u * L), F = frame(f.x, f.y, f.z, f.h + Math.PI), w = f.w * 0.75; b.at(f.x, f.y, f.z, f.h + Math.PI, () => { b.box(0, ceil - 0.5, 0, w * 2 + 3, 0.16, 0.16, C.plum, { b: 0 }); for (let j = 0; j < 4; j++) { const x = (j - 1.5) * w * 0.62, h = 1.9 + ((j + i0) % 3) * 0.3, y = ceil - 1.1 - h / 2 - (j % 2) * 0.2, q = (t: number) => Math.sin(t * (0.7 + j * 0.13) + j * 1.7 + i0) * 0.45; b.box(x, y + h / 2, 0, 0.05, ceil - 0.5 - y - h / 2, 0.05, C.plum, { b: 0 }); pools.plain.push({ c: [C.mustard, C.tomato, C.violet][(j + i0) % 3], f: (m, t) => { set(m, F, x, y, 0, 0, q(t), 0, 1.75, h, 0.12); } }); pools.glass.push({ c: C.white, f: (m, t) => { const o = q(t); set(m, F, x + Math.sin(o) * 0.075, y, Math.cos(o) * 0.075, 0, o, 0, 1.45, h - 0.3, 1); } }); } }); };
  /** The endless receipt: a till as high as a house, and paper across the road, twice. */
  const receipt = (x: number, z: number, runs: number[][][]) => free(x, z, 0, 0, 5, 5, F => {
    const h = 11; b.shadow(0, 0, 5.4, 5.4); b.box(0, 0, 0, 4.8, 1, 4.8, C.plum, { b: 0 }); b.box(0, 1, 0, 4.2, h - 2, 4.2, C.cream, { b: 0.3 }); b.box(0, h - 1, 0, 4.6, 1.6, 4.6, C.tomato, { b: 0.3 }); b.box(0, 3.4, 0, 4.26, 0.5, 4.26, C.tomato, { b: 0 });
    for (let s = 0; s < 4; s++) b.at(0, 0, 0, s * Math.PI / 2, () => { b.box(0, 7.4, 2.1, 3.4, 1.7, 0.14, C.plum, { b: 0 }); b.sign(0, 8.25, 2.2, 3.1, 1.3, a.rect('nearTotal', 260, 110, (c, w, q) => { c.fillStyle = '#17392f'; c.fillRect(-2, -2, w + 4, q + 4); c.fillStyle = css(C.mint); fitText(c, 'TOTALT', w / 2, 30, w - 20, 36); fitText(c, 'LITE TILL', w / 2, 76, w - 20, 54); })); for (let i = 0; i < 9; i++) b.box((i % 3 - 1) * 0.95, 4.4 + Math.floor(i / 3) * 0.9, 2.1, 0.68, 0.62, 0.26, i === 8 ? C.tomato : i === 6 ? C.mustard : C.violet, { b: 0 }); });
    for (let i = 0; i < 4; i++) b.ball(i % 2 ? 2 : -2, h + 0.75, i > 1 ? 2 : -2, 0.32, C.mustard, { glow: true, seg: 6 });
    // two rows that run along the paper: it is read from below, from the road it crosses, letters as high as a cart
    const map = new THREE.CanvasTexture((() => { const el = document.createElement('canvas'); el.width = 1024; el.height = 256; const c = el.getContext('2d')!; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 1024, 256); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = css(C.plum); c.font = '900 118px ui-monospace, Menlo, monospace'; c.fillText('LJUS 49:-', 512, 74); c.fillStyle = css(C.tomato); c.fillText('+ LJUS 49:-', 512, 186); c.fillStyle = css(C.plum); for (let i = 0; i < 32; i++) for (const y of [0, 246]) c.fillRect(i * 32, y, 16, 10); return el; })());
    map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4; const pos: number[] = [], uv: number[] = [], idx: number[] = [], W = 1.7;
    const at = new THREE.Vector3().setFromMatrixPosition(F);
    for (const way of runs) { // [x, y, z] along the middle of the paper, out of the slot in the roof
      const to = way[1], q = Math.hypot(to[0] - at.x, to[2] - at.z), run = [[at.x, 11.4, at.z], [at.x + (to[0] - at.x) / q * 2.6, 13.6, at.z + (to[2] - at.z) / q * 2.6], ...way.slice(1)];
      const curve = new THREE.CatmullRomCurve3(run.map(p => new THREE.Vector3(...(p as [number, number, number]))), false, 'catmullrom', 0.35), n = 40, len = curve.getLength(), a0 = run[0], a1 = run[run.length - 1], l = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]), dx = (a1[0] - a0[0]) / l, dz = (a1[2] - a0[2]) / l, wx = -dz, wz = dx, n0 = pos.length / 3;
      const mid = way[2], road = track.samples.reduce((o, c) => (c.y < 4 && Math.hypot(c.x - mid[0], c.z - mid[2]) < Math.hypot(o.x - mid[0], o.z - mid[2]) ? c : o), track.at(0)), sx = Math.sin(road.h), sz = Math.cos(road.h), right = Math.sign(-dx * sz + dz * sx) || 1, close = Math.sign(-(wx * sx + wz * sz)) || 1;
      for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n); for (const s of [-1, 1]) { pos.push(p.x + wx * W * s, p.y, p.z + wz * W * s); uv.push(right * i / n * Math.round(len / 13.6 * 2) / 2, s === close ? 1 : 0); } if (i < n) { const q = n0 + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }); mat.addEventListener('dispose', () => map.dispose()); group.add(new THREE.Mesh(g, mat)); shine.push(mat); ticks.push(t => { map.offset.x = t * 0.09 % 1; });
  });
  const shine: THREE.MeshBasicMaterial[] = [];
  /** Garland of leaves across the road, with a pot at each end. */
  const vines = (u: number, i0: number) => { const f = track.at(u * L), hw = f.w + Math.max(f.sl, f.sr) + 1.4; b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
    const at = (q: number) => [q * hw, 6.5 + q * q * 0.75, 0]; b.tube([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(at), 0.07, 0x1f6d4e, 4);
    for (let j = -8; j <= 8; j++) { const p = at(j / 8.5); b.ball(p[0], p[1] - 0.05, (j % 2) * 0.12, 0.3, j % 2 ? C.leaf : C.leaf2, { seg: 5, sy: 1.25, rz: j % 2 ? 0.7 : -0.7 }); if (j % 4 === i0 % 4) b.ball(p[0], p[1] - 0.12, 0.22, 0.17, [C.coral, C.mustard, C.violet][(j + 9) % 3], { seg: 5 }); }
    for (const q of [-1, 1]) { b.box(q * hw, 3.4, 0, 0.06, ceil - 3.4, 0.06, C.plum, { b: 0 }); b.cyl(q * hw, 2.9, 0, 0.35, 0.62, 0.65, FAB[(i0 + q + 5) % 5], 8); for (let j = 0; j < 4; j++) b.ball(q * hw + Math.sin(j * 1.57) * 0.5, 3.5 - (j % 2) * 0.5, Math.cos(j * 1.57) * 0.5, 0.38, j % 2 ? C.leaf : C.leaf2, { seg: 5, sy: 1.4 }); }
  }); };
  /** A bookshelf that grew across the road, with a reader on it. */
  const shelf = (u: number, y: number, i0: number) => {
    const at = legs(u, 1.5, 1.8, 1.8); if (!at) return; const { f, hw } = at;
    b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      for (const s of [-1, 1]) { b.shadow(s * hw, 0, 1.8, 1.8); for (const q of [-0.75, 0.75]) b.box(s * hw + q, 0, 0, 0.16, y + 2, 1.5, C.oak, { b: 0, k: 1 }); for (let l = 0; l < 5; l++) { b.box(s * hw, 0.2 + l * (y + 0.6) / 5, 0, 1.4, 0.14, 1.5, C.oak, { b: 0 }); for (let j = 0; j < 3; j++) b.box(s * hw - 0.46 + j * 0.45, 0.34 + l * (y + 0.6) / 5, 0, 0.36, 0.75 + (j * 0.37 + l * 0.2) % 0.4, 1, CALM[(j * 3 + l + i0) % 8], { b: 0 }); } }
      b.box(0, y, 0, hw * 2 - 1.4, 0.2, 1.4, C.oak, { b: 0 }); b.box(0, y - 0.12, 0.6, hw * 2 - 1.4, 0.3, 0.1, C.plum, { b: 0 });
      for (let j = 0, x = -hw + 1; x < hw - 1; j++) { const w = 0.45 + (j * 0.37 % 0.4); if (Math.abs(x + 2) > 1.6 && j % 9 !== 5) b.box(x + w / 2, y + 0.2, 0, w - 0.05, 0.9 + (j * 0.53 % 0.6), 0.9, CALM[(j * 5 + i0) % 8], { b: 0, rz: j % 9 === 4 ? -0.25 : 0 }); x += w; }
      sitting(-2, y + 0.25, 0.35, 0, i0); b.box(-2, y + 0.75, 1.05, 0.75, 0.5, 0.08, C.cream, { b: 0, rx: -0.4 });
    });
  };
  /** Pots stacked by somebody with too much time, a watering can on top. */
  const pots = (u: number, side: number) => near(u, side, 2.2, 2.2, 0.7, () => { const n = Math.floor((ceil - 1.6) / 0.85); b.shadow(0, 0, 2.2, 2.2); for (let i = 0; i < n; i++) b.lathe(Math.sin(i * 1.9) * 0.12, 0.05 + i * 0.85, 0, i % 2 ? [[0.95 - i * 0.05, 0], [0.7 - i * 0.04, 0.85]] : [[0.62 - i * 0.03, 0], [0.95 - i * 0.05, 0.7], [1 - i * 0.05, 0.85], [0, 0.85]], 10, [C.coral, PINK, C.cream, SAGE][i % 4]); potPlant(b, 0.1, 0, 0.8, C.violet, n * 0.85); });

  // ---------------------------------------------------------------- the edge of the road, one kind of post for each department
  /** Side of the road that the driver faces in the bend at u. */
  const outer = (u: number) => { let q = 0; for (let i = -6; i <= 6; i += 2) q += track.at(u * L + i).k; return q > 0 ? -1 : 1; };
  type Post = 'leg' | 'spoon' | 'blocks' | 'china' | 'rolls';
  let posts = 0;
  const post = (u: number, side: number, kind: Post, top = Math.min(ceil - 0.5, 9.4)) => near(u, side, 1.9, 1.9, 0.45, () => {
    const i = posts++, h = top * (1 - (i % 3) * 0.07); b.shadow(0, 0, 2.4, 2.4);
    if (kind === 'leg') { // sofa legs, but for a very large sofa
      const c = [C.oak, C.cream, 0xb87945][i % 3], t = lampColors[i % 5]; b.lathe(0, 0, 0, [[0.45, 0], [0.62, 0.35], [0.4, 0.9], [0.72, h * 0.3], [0.78, h * 0.42], [0.42, h * 0.6]], 9, c); b.cyl(0, h * 0.6, 0, 0.72, 0.72, 0.5, t, 9); b.lathe(0, h * 0.6 + 0.5, 0, [[0.42, 0], [0.62, h * 0.12], [0.46, h * 0.22]], 9, c); b.ball(0, h - 0.62, 0, 0.75, t, { seg: 9 });
    } else if (kind === 'spoon') { // cooking for the whole ground floor
      const c = [C.mustard, PINK, C.violet][i % 3]; b.cyl(0, 0, 0, 0.8, 0.95, 1.5, i % 2 ? TEAL : C.cream, 10); b.cyl(0, 1.5, 0, 0.3, 0.22, h * 0.6 - 1.2, i % 2 ? C.oak : c, 7);
      if (i % 2) { b.ball(0, h * 0.78, 0, 1.05, C.oak, { seg: 9, sy: 1.5 }); b.ball(0, h * 0.8, 0.45, 0.78, 0xb87945, { seg: 8, sy: 1.45 }); }
      else { b.cyl(0, h * 0.55, 0, 0.34, 0.34, 0.5, c, 8); for (let j = 0; j < 4; j++) { const q = j * Math.PI / 4, sx = Math.sin(q), cz = Math.cos(q), o = (e: number, y: number) => [sx * e, h * 0.58 + y * h * 0.42, cz * e]; b.tube([o(0.1, 0), o(0.95, 0.45), o(0.8, 0.82), o(0, 1), o(-0.8, 0.82), o(-0.95, 0.45), o(-0.1, 0)], 0.085, C.steel, 4); } }
    } else if (kind === 'blocks') { const n = Math.floor(h / 1.5); for (let j = 0; j < n; j++) { b.box(Math.sin(i + j * 2.1) * 0.16, j * 1.5, 0, 1.5, 1.48, 1.5, [C.violet, C.mustard, SAGE, PINK, C.cream][(i + j) % 5], { ry: Math.sin(j * 1.9 + i) * 0.4, b: 0.1 }); } b.cyl(0, n * 1.5, 0, 0.95, 0.02, 1.2, [TEAL, C.violet][i % 2], 4);
    } else if (kind === 'china') { let y = 0; for (let j = 0; y < h - 0.9; j++) { const c = [C.white, 0x9fc4d8, C.cream, PINK][(i + j) % 4]; if (j % 3 < 2) { b.lathe(Math.sin(j * 1.7) * 0.14, y, 0, [[0.6, 0], [1.05, 0.32], [0, 0.32]], 11, c); y += 0.32; } else { b.lathe(Math.sin(j * 1.7) * 0.14, y, 0, [[0.5, 0], [0.8, 1], [0, 1]], 10, c); b.tube([[0.7, y + 0.8, 0], [1.2, y + 0.72, 0], [1.1, y + 0.25, 0], [0.55, y + 0.2, 0]], 0.1, c, 4); y += 1; } }
    } else for (const [x, z, q, j] of [[-0.42, -0.2, 1, 0], [0.45, -0.25, 0.86, 1], [0.05, 0.48, 0.7, 2]]) { const c = [[C.violet, C.cream], [C.tomato, C.white], [TEAL, C.mustard]][(i + j) % 3]; for (let l = 0; l < 6; l++) b.cyl(x, l * h * q / 6, z, 0.44, 0.44, h * q / 6, c[l % 2], 8); } // wrapping paper, by the metre
  }, 2);
  const row = (u0: number, u1: number, step: number, kind: Post, side = 0) => { for (let s = u0 * L, i = 0; s < u1 * L; s += step, i++) post(s / L, side || (i % 2 ? 1 : -1), kind); };
  /** A fork as high as the room, with the last meatball out over the road. */
  let forks = 0;
  const fork = (u: number, side: number) => near(u, side, 1.7, 1.7, 0.4, (_F, _p, mid) => {
    const i = forks++, reach = mid - 5.2 - (i % 2) * 0.9, y = 7.75, c = i % 2 ? 0xe4e7f0 : C.cream; b.shadow(0, 0, 2.2, 2.2); b.cyl(0, 0, 0, 0.95, 0.8, 0.7, i % 2 ? C.tomato : TEAL, 10); b.cyl(0, 0.7, 0, 0.36, 0.3, 2, [C.cream, C.tomato][i % 2], 8); b.tube([[0, 2.6, 0], [0, 4.8, 0], [0, 6.6, 0.25], [0, y - 0.1, 1.1], [0, y, reach - 2.2]], 0.27, c, 6, { k: 1.15 });
    b.box(0, y - 0.14, reach - 1.9, 1.5, 0.28, 0.6, c, { b: 0 }); for (const q of [-0.6, -0.2, 0.2, 0.6]) b.box(q, y - 0.09, reach - 0.9, 0.16, 0.18, 1.7, c, { b: 0 }); b.ball(0, y, reach, 1.05, 0xc67c46, { seg: 10, k: 1.25 }); b.ball(0.25, y + 0.95, reach - 0.1, 0.24, C.tomato, { seg: 5 });
  }, 0.5);
  /** Pots and pans on a rail over the road. They ring a little when it is windy. */
  const pans = (u: number, i0: number) => { const f = track.at(u * L), F = frame(f.x, f.y, f.z, f.h + Math.PI), hw = f.w + 1.6, top = Math.min(ceil - 0.25, 10); b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
    b.box(0, top - 0.12, 0, hw * 2, 0.16, 0.16, C.steel, { b: 0 }); if (ceil > top + 1) for (const q of [-0.6, 0.6]) b.box(q * hw, top, 0, 0.07, ceil - top, 0.07, C.plum, { b: 0 });
    for (let j = 0; j < 5; j++) { const x = (j - 2) * hw * 0.42, r = [1, 0.76, 0.9][(j + i0) % 3] * (top - 6.3) / 3.4; pools.pan.push({ c: [C.tomato, 0x4fa899, C.mustard, 0xb79bff, C.cream][(j + i0) % 5], f: (m, t) => { const q = Math.sin(t * 1.9 + j * 1.3 + i0) * 0.13; set(m, F, x, top - 0.1, 0, 0, Math.sin(t * 0.8 + j) * 0.35, q, r, r, r); } }); }
  }); };
  /** Flat-pack moose on strings, over the children's department. */
  const mooses = (u: number, i0: number) => { const f = track.at(u * L), F = frame(f.x, f.y, f.z, f.h + Math.PI), w = f.w * 0.78, top = Math.min(ceil, 10.4), z = Math.min(1.15, (top - 6.75) / 2.75); b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
    b.box(0, top - 0.35, 0, w * 2 + 1.5, 0.18, 0.18, C.mustard, { b: 0 }); for (const q of [-0.5, 0.5]) b.box(q * w, top - 0.2, 0, 0.07, ceil - top + 0.2, 0.07, C.plum, { b: 0 });
    for (let j = 0; j < 3; j++) { const x = (j - 1) * w * 0.95, y = top - 0.5 - 1.7 * z; b.box(x, y + 0.6, 0, 0.05, top - 0.35 - y - 0.6, 0.05, C.plum, { b: 0 }); pools.toy.push({ c: [C.mustard, PINK, C.violet, SAGE][(j + i0) % 4], f: (m, t) => { set(m, F, x, y + Math.sin(t * 1.4 + j) * 0.08, 0, 0, Math.sin(t * 0.6 + j * 2 + i0) * 0.6 + (j % 2) * Math.PI, 0, z, z, z); } }); }
  }); };
  /** A castle of building blocks, higher than the rooms, built by a parent who took over. */
  const castle = (u: number, side: number) => near(u, side, 9, 4.6, 0.9, () => {
    const col = [C.violet, C.mustard, PINK, SAGE, C.cream], h = Math.min(ceil - 2.2, 9); b.shadow(0, 0, 9, 4.6); let n = 0; const wall = (x: number, w: number, hh: number, z = 0, d = 2) => { for (let l = 0; l * 1.4 < hh; l++) for (let q = 0; q < w; q++) b.box(x + (q - (w - 1) / 2) * 1.5 + (l % 2) * 0.12, l * 1.4, z, 1.46, 1.38, d, col[(n++ * 2 + l) % 5], { b: 0 }); };
    wall(-3.3, 1, h * 0.8, 0, 2.2); wall(3.3, 1, h * 0.8, 0, 2.2); wall(-1.55, 1, h * 0.45); wall(1.55, 1, h * 0.45); b.box(0, h * 0.45 + 0.2, 0, 4.8, 1, 2.1, C.violet, { b: 0 }); wall(0, 2, h - 3.2 > 3 ? 1.4 : 0, -1.2, 1.2);
    b.at(0, h * 0.45 + 1.2, -0.3, 0, () => { wall(0, 2, h * 0.4, 0, 2); b.cyl(0, Math.ceil(h * 0.4 / 1.4) * 1.4, 0, 2.2, 0.05, 2, TEAL, 4, { ry: Math.PI / 4 }); });
    for (const s of [-1, 1]) { const y = Math.ceil(h * 0.8 / 1.4) * 1.4; b.cyl(s * 3.3, y, 0, 1.45, 0.05, 2, s > 0 ? C.mustard : PINK, 4, { ry: Math.PI / 4 }); } sitting(0, 0.9, 1, 0, 3); b.box(0, 0, 0.9, 2.2, 0.85, 1.4, C.mustard, { b: 0 }); sign(0, h * 0.45 - 0.1, 1.15, 4.4, 'PAPPAS TUR', C.plum, C.cream);
  }, 5);
  /** The table laid for forty. The road goes under it. */
  const banquet = (u: number) => {
    const at = legs(u, 1.4, 1.6, 1.6); if (!at) return; const { f, hw } = at, y = 6.95, D = 5; b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      for (const s of [-1, 1]) { b.shadow(s * hw, 0, 2, 2); b.lathe(s * hw, 0, 0, [[0.5, 0], [0.75, 0.4], [0.42, 1], [0.8, 3], [0.85, 4.2], [0.5, 5.6], [0.7, y]], 10, C.oak); }
      b.box(0, y, 0, hw * 2 + 2.4, 0.3, D, C.cream, { b: 0 }); for (const z of [-1, 1]) { b.box(0, y - 0.35, z * D / 2, hw * 2 + 2.4, 0.6, 0.08, C.cream, { b: 0 }); const n = 13, w = (hw * 2 + 2.4) / n; for (let i = 0; i < n; i++) b.prism((i - (n - 1) / 2) * w, y - 0.35, z * D / 2, [[-w / 2, 0], [0, -0.42], [w / 2, 0]], 0.08, i % 2 ? C.tomato : C.cream); b.box(0, y - 0.2, z * (D / 2 + 0.05), hw * 2 + 2.42, 0.16, 0.06, C.tomato, { b: 0 }); }
      for (let i = 0; i < 9; i++) { const x = (i - 4) * hw * 0.235; for (const z of [-1.7, 1.7]) { b.cyl(x, y + 0.3, z, 0.4, 0.68, 0.14, C.white, 10); b.ball(x, y + 0.5, z, 0.24, 0x9c5a30, { seg: 5 }); } if (i % 2) { b.cyl(x + 0.6, y + 0.3, 1.9, 0.2, 0.3, 1, [C.violet, C.mustard, PINK, TEAL][i >> 1], 7); } else { b.cyl(x, y + 0.3, 0, 0.3, 0.14, 1.1, C.steel, 7); b.cyl(x, y + 1.4, 0, 0.14, 0.14, 0.6, C.cream, 6); b.ball(x, y + 2.18, 0, 0.17, 0xffdf9e, { glow: true, seg: 5, sy: 1.6 }); } }
    });
  };
  /** Carrier bags on a line: this is what "just candles" looks like. */
  const bagLine = (u: number, i0: number) => { const f = track.at(u * L), hw = f.w + 1.5, y = Math.min(ceil - 0.4, 10); b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
    b.box(0, y, 0, hw * 2, 0.09, 0.09, C.plum, { b: 0 }); if (ceil > y + 1) for (const q of [-1, 1]) b.box(q * hw * 0.9, y, 0, 0.07, ceil - y, 0.07, C.plum, { b: 0 });
    for (let j = 0; j < 5; j++) { const x = (j - 2) * hw * 0.42, w = 1.7 + ((j + i0) % 3) * 0.25, h = Math.min(2 + ((j * 2 + i0) % 3) * 0.2, y - 7.15), c = [C.violet, C.cream, TEAL, PINK, C.mustard][(j + i0) % 5], e = mix(c, C.plum, 0.35), ry = Math.sin(j * 2.3 + i0) * 0.35; b.at(x, y - 0.95 - h, 0, ry, () => { b.box(0, 0, 0, w, h, 0.75, c, { b: 0 }); b.box(0, h - 0.14, 0, w + 0.03, 0.15, 0.78, e, { b: 0 }); for (const z of [-0.3, 0.3]) b.tube([[-w * 0.28, h, z], [-w * 0.2, h + 0.85, 0], [w * 0.2, h + 0.85, 0], [w * 0.28, h, z]], 0.06, e, 4); b.box(0, h * 0.35, 0.36, w * 0.5, w * 0.5, 0.06, e, { b: 0, rz: Math.PI / 4 }); }); }
  }); };

  // ---------------------------------------------------------------- the two laps
  if (track.def.id === 'varuhuset') {
    const up = 9.2, all = ceil;
    ceil = 12; tape(0.0385); canopy(0.068, 0.1, 7, 7.4, 1.2, 17.4);
    ceil = up; // showroom, second floor
    for (const [u, s, i] of [[0.128, 1, 0], [0.142, -1, 2]] as const) home(u, s, i);
    if (!free(-3, 143, 8, 2.6, 5.4, 4.4, F => mattresses(F, 8.9))) free(-6, 146, 8, 2.6, 5.4, 4.4, F => mattresses(F, 8.9));
    near(0.2, -1, 10, 7.6, 0.9, F => cushions(F, 3.4), 3);
    for (const u of [0.222, 0.2285, 0.235, 0.2415]) { wardrobe(u, 1); wardrobe(u, -1); }
    row(0.15, 0.214, 11, 'leg'); row(0.247, 0.292, 10, 'spoon'); pans(0.2565, 0); pans(0.274, 2); row(0.296, 0.342, 9, 'blocks'); mooses(0.302, 0); mooses(0.326, 1);
    for (const [u, s] of [[0.353, 1], [0.3605, -1], [0.368, 1], [0.3755, -1], [0.383, 1], [0.3905, -1], [0.398, 1], [0.4055, -1]] as const) fork(u, s); row(0.424, 0.446, 9, 'china'); bagLine(0.4185, 0); bow(0.149, 1); bow(0.166, -1);
    shelf(0.178, 7, 1); drawers(0.262, 1); drawers(0.267, -1); drawers(0.272, 1); drawers(0.278, -1); bow(0.291, 1); bow(0.291, -1); pen(0.304, -1); bow(0.32, 1, 3.4); home(0.332, 1, 3); chairs(0.341, -1);
    fountain(169, 124, 8); bow(0.356, 1); bow(0.4, 1); chairs(0.4155, 1); chairs(0.424, 1);
    canopy(0.447, 0.462, 6.5);
    // market hall: low ceiling, everything a size smaller
    ceil = 7.35; near(0.557, -1, 9, 7.4, 0.7, F => cushions(F, 2.9), 2); cloth(0.584, 6.15, 0); cloth(0.592, 6.15, 1); cloth(0.6, 6.15, 2); canopy(0.617, 0.638, 4.6, 6.2, 0.7); vines(0.652, 0); vines(0.661, 1); vines(0.67, 2); pots(0.655, 1); pots(0.664, -1); pots(0.674, 1);
    // racks and tills: as high as it gets
    ceil = all; overBelt(0.7505, 9, 1); trucks(117, -25.5, 0.1); overBelt(0.851, 9.4, -1); chairs(0.815, -1); 
    receipt(11, -30, [[[0], [12, 11.4, -38], [12.6, 9.6, -48], [13, 9.8, -56], [13.2, 6, -60.4], [13.2, 0.3, -61.2]], [[0], [2, 11.2, -29], [-6, 9.4, -30], [-15, 9.6, -30], [-18.6, 5, -30], [-19.2, 0.3, -30]]]);
  } else {
    const low = 14.6, high = 9.9; ceil = low; tape(0.052);
    for (const [u, s, i] of [[0.066, 1, 1], [0.073, -1, 0], [0.086, 1, 2], [0.097, -1, 3], [0.107, 1, 0]] as const) home(u, s, i);
    row(0.112, 0.135, 10, 'leg'); row(0.15, 0.19, 11, 'leg'); pans(0.2095, 1); pans(0.2265, 3);
    wheel(3.5, 119.5, Math.PI + 0.12, 5.6);
    near(0.176, -1, 10, 7.6, 0.9, F => cushions(F, 3.4), 3); near(0.196, 1, 5.4, 4.4, 1, F => mattresses(F, 11));
    drawers(0.214, 1); drawers(0.22, -1); drawers(0.226, 1); drawers(0.232, -1);
    canopy(0.262, 0.318, 5.4, 6.8); for (const [u, s] of [[0.256, 1], [0.27, 1], [0.285, -1], [0.3, 1], [0.314, -1]] as const) bow(u, s);
    shelf(0.243, 8, 0); ceil = high; castle(0.437, outer(0.437)); banquet(0.4885); mooses(0.4075, 0); mooses(0.4185, 2); mooses(0.4295, 1); row(0.37, 0.46, 10, 'blocks'); row(0.465, 0.53, 9, 'china'); fork(0.4745, 1); fork(0.503, -1); fork(0.514, 1); bow(0.352, -1); pen(0.396, 1); home(0.415, -1, 1); home(0.427, 1, 2); chairs(0.468, 1); chairs(0.479, 1); chairs(0.49, 1); bow(0.505, -1); home(0.522, -1, 0); bow(0.548, 1); home(0.566, -1, 2); shelf(0.583, 7.2, 4);
    for (let u = 0.607; u < 0.655; u += 0.0083) { wardrobe(u, 1); wardrobe(u, -1); }
    bow(0.67, 1); chairs(0.7, -1); for (let u = 0.722, i = 0; u < 0.772; u += 0.0082, i++) mirror(u, i % 2 ? 1 : -1); mobile(0.724, 0); mobile(0.74, 1); mobile(0.756, 2);
    ceil = low; home(0.828, 1, 1); home(0.839, -1, 3); drawers(0.85, 1); drawers(0.857, -1); overBelt(0.869, 9, 1); chairs(0.881, 1); near(0.945, -1, 10, 7.6, 0.9, F => cushions(F, 3), 3);
    signpost(0.922, outer(0.922), 12.5); bagLine(0.912, 1); bagLine(0.934, 3); bagLine(0.956, 0); row(0.89, 0.975, 11, 'rolls');
    bow(0.955, 1); home(0.968, 1, 3); chairs(0.966, -1);
  }

  // ---------------------------------------------------------------- the moving parts, one draw call each
  const shapes: Record<PoolName, (q: Builder) => void> = {
    leaf: q => { q.box(0, -0.5, 0, 1, 1, 0.1, C.white, { b: 0 }); q.box(0, -0.38, 0.055, 0.76, 0.76, 0.02, 0xd9cfe0, { b: 0 }); q.box(0.38, -0.05, 0.06, 0.06, 0.14, 0.05, C.plum, { b: 0 }); },
    plain: q => q.box(0, -0.5, 0, 1, 1, 1, C.white, { b: 0 }),
    chair: q => { q.box(0, 0.72, 0, 1.15, 0.16, 1.1, C.white, { b: 0 }); q.box(0, 0.86, -0.5, 1.15, 0.95, 0.14, C.white, { b: 0, rx: -0.1 }); for (const x of [-0.48, 0.48]) for (const z of [-0.45, 0.45]) q.box(x, 0, z, 0.12, 0.74, 0.12, 0xd9cfe0, { b: 0 }); },
    // hangs from its handle, bottom towards the driver
    pan: q => { q.box(0, -1.25, 0, 0.26, 1.25, 0.12, 0x4a3a58, { b: 0 }); q.cyl(0, -2.2, -0.2, 1.2, 1.08, 0.42, 0xffffff, 14, { rx: Math.PI / 2 }); q.cyl(0, -2.2, 0.2, 0.85, 0.85, 0.06, 0xd8d2de, 12, { rx: Math.PI / 2 }); },
    toy: q => {
      q.prism(0, 0, 0, [[-1.15, 0.35], [-0.95, -0.35], [-1, -1.05], [-0.65, -1.05], [-0.55, -0.4], [0.35, -0.4], [0.4, -1.05], [0.75, -1.05], [0.75, -0.15], [1, 0.25], [1.5, 0.2], [1.6, 0.5], [1.15, 0.8], [0.75, 0.75], [0.35, 0.4]], 0.2, 0xffffff);
      for (const s of [-1, 1]) { q.prism(0.75, 0.75, s * 0.24, [[0, 0], [-0.5, 0.35], [-0.65, 0.85], [-0.35, 0.6], [-0.2, 0.95], [0, 0.6], [0.25, 0.9], [0.25, 0.4]], 0.12, 0xf6e6c8); q.cyl(-0.6, 0.02, s * 0.14 - 0.03, 0.14, 0.14, 0.06, 0x8b8b93, 6, { rx: Math.PI / 2 }); q.cyl(0.55, 0.02, s * 0.14 - 0.03, 0.14, 0.14, 0.06, 0x8b8b93, 6, { rx: Math.PI / 2 }); }
    },
    glass: q => { const v = (x: number, y: number, c: THREE.Color) => { const g = q.solid.get('0') ?? (q.box(0, 0, 0, 0.001, 0.001, 0.001, C.white, { b: 0 }), q.solid.get('0')!); return g.v(x, y, 0, 0, 0, 1, c); }, face4 = (p: number[][], lo: number, hi: number) => { const n = p.map(([x, y]) => v(x, y, new THREE.Color(mix(lo, hi, y + 0.5)))), g = q.solid.get('0')!; g.tri(n[0], n[1], n[2]); g.tri(n[0], n[2], n[3]); }; face4([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0x7cc4ee, 0xd6f1ff); for (const [o, w] of [[-0.12, 0.26], [0.26, 0.1]]) for (const g of [q.solid.get('0')!]) { const n = [[-0.42 + o + 0.2, -0.42], [-0.42 + o + 0.2 + w, -0.42], [Math.min(0.5, 0.02 + o + 0.2 + w), 0.42], [0.02 + o + 0.2, 0.42]].map(([x, y]) => g.v(x, y, 0.02, 0, 0, 1, new THREE.Color(0xffffff))); g.tri(n[0], n[1], n[2]); g.tri(n[0], n[2], n[3]); } },
    lamp: q => { q.lathe(0, 0, 0, [[1, 0], [0.92, 0.4]], 14, 0xe6dede); q.lathe(0, 0.4, 0, [[0.92, 0], [0.36, 0.55], [0, 0.6]], 14, 0xc8bcc6); q.lathe(0, 0.04, 0, [[0, 0], [0.7, 0], [0.95, 0]], 14, 0xfffbe8); q.lathe(0, 0.02, 0, [[0, 0], [0.55, 0]], 12, 0xffffff, { k: 1.7 }); },
    sofa: q => {
      q.box(0, 0, 0, 3, 0.45, 1.3, 0xb8412a, { b: 0 }); q.box(0, 0.3, -0.5, 3, 1.05, 0.35, C.tomato, { b: 0.1 }); for (const s of [-1, 1]) { q.box(s * 1.35, 0.1, 0, 0.36, 0.8, 1.35, C.tomato, { b: 0.1 }); q.box(s * 1.45, 0.5, 0, 0.07, 0.95, 0.07, C.plum, { b: 0, rz: s * 0.35 }); } q.box(0, 0.45, 0.1, 2.3, 0.2, 1, 0xffd9b8, { b: 0 });
      q.cyl(0.45, 0.6, -0.05, 0.3, 0.22, 0.8, C.mint, 7); q.ball(0.45, 1.68, -0.02, 0.3, SKIN[0], { seg: 7 }); q.ball(0.45, 1.8, -0.09, 0.31, HAIR[3], { seg: 6, sy: 0.75 }); for (const s of [0.3, 0.6]) { q.box(s, 0.6, 0.42, 0.2, 0.2, 0.75, 0x3d4a63, { b: 0 }); q.box(s, 0.05, 0.75, 0.18, 0.6, 0.18, 0x3d4a63, { b: 0 }); }
    },
  };
  const M = new THREE.Matrix4(), live: { im: THREE.InstancedMesh; list: { c: number; f: Mover }[] }[] = [];
  for (const name of Object.keys(pools) as PoolName[]) {
    const list = pools[name]; if (!list.length) continue; const q = new Builder(a, 0, false); shapes[name](q);
    const mat = name === 'lamp' || name === 'glass' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true }); if (mat instanceof THREE.MeshBasicMaterial) shine.push(mat);
    const im = new THREE.InstancedMesh([...q.solid.values()][0].build(), mat, list.length), tint = new THREE.Color(); list.forEach((o, i) => { o.f(M, 0, 0); im.setMatrixAt(i, M); im.setColorAt(i, tint.setHex(o.c)); });
    group.add(im); k.sift(im, name === 'leaf' ? 5 : 3, 95); live.push({ im, list });
  }
  let carts: THREE.Object3D[] = [], look = 0, sky: THREE.HemisphereLight | undefined, full = 1;
  k.tick.push((t, dt) => {
    if ((look -= dt) <= 0) { look = 1; carts = group.parent?.children.filter(o => o.name.startsWith('kart-')) ?? []; if (!sky) { sky = group.children.find(o => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight | undefined; full = sky?.intensity || 1; } }
    const step = Math.min(dt, 0.05);
    for (const f of feels) {
      let best = f.r * f.r, on = 0; for (const c of carts) { const p = c.position; if (Math.abs(p.y - f.y) > 4) continue; const d = (p.x - f.x) ** 2 + (p.z - f.z) ** 2; if (d < best) { best = d; on = 1; f.q = p.x - f.x + p.z - f.z; } }
      f.on = on; f.v += (on - f.v) * Math.min(1, step * (on ? 7 : 1.6) * f.pull / 30);
    }
    for (const f of ticks) f(t, dt);
    for (const { im, list } of live) list.forEach((o, i) => { o.f(M, t, dt); im.setMatrixAt(i, M); });
    if (sky) { const lightness = 0.1 + 0.9 * Math.max(0, Math.min(1, (sky.intensity / full - 0.32) / 0.68)); for (const m of shine) m.color.setScalar(lightness); } // the power cut reaches the lamps too
  });
}
