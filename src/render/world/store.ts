/** Hela varuhuset: one building, two floors. Doors, showroom, restaurant, balcony, market hall, racks, tills. */
import { nearStore, storeMark } from './near-store';
import * as THREE from 'three';
import { C, type Rect, type Spot } from './kit';
import { board, inJump, lineRoad } from './common';
import { potPlant } from './props';
import { BUMPER, CARPET, CHECK, CONCRETE, DOORMAT, FAB, HAZARD, LOWCEIL, PATH, PLANKS, STEELRAIL, TERRAZZO, WALLS, edges, squares, storeKit } from './storekit';
import type { Kit, Tex, Theme, Zone } from './road';
import { floor, room } from './floors';
import { rooms } from './rooms';
import { aisleAt, aisleBeside } from '../../sim/aisles';

/** Metres. The upper floor covers the back of the building; the front is one tall hall. */
const H = 8, ROOF = 19, UP = 17.4, X0 = -36, X1 = 180, Z0 = -88, ZS = 56, Z1 = 168;
const GLASS = -66;   // the way out: a glass front behind the tills
const HOLES = [[-20, 20, 56, 104], [36, 108, 56, 84]];       // stairwell and the ramp down
const cell = (x: number, z: number) => x > X0 && x < X1 && z > ZS && z < Z1 && !HOLES.some(h => x > h[0] && x < h[1] && z > h[2] && z < h[3]);
/** Along the lap: where each part of the store begins. */
const U = { ramp: 0.045, show: 0.108, food: 0.345, balcony: 0.418, market: 0.522, racks: 0.708, tills: 0.9, entry: 0.962 };

const entry: Omit<Zone, 'u'> = { road: TERRAZZO, shoulder: DOORMAT, edge: C.tomato, arrow: C.tomato, curb: [C.tomato, C.cream], wall: BUMPER };
const SPLITS: Theme['wall'] = { profile: [[0, 0], [-0.02, 0.6], [-0.06, 0.78], [0.3, 0.78], [0.26, 0]], colors: [0x2f7f72, 0x2f7f72, C.cream], seg: 2 };
const MARKET: Omit<Zone, 'u'> = { road: TERRAZZO, shoulder: { size: 2.4, draw: (c, w, h) => { c.fillStyle = '#2f7f72'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a8f81'; for (let i = 0; i < 8; i += 2) c.fillRect(i * w / 8, 0, w / 8, h); } }, edge: 0x2f7f72, arrow: 0x2f7f72, curb: [C.coral, C.cream], wall: SPLITS };

export const store: Theme = {
  sky: 0xb692a4, near: 55, far: 135, cell: 44,
  hemi: [0xfff6ec, 0xb08f98, 1.95], sun: [0xfff0dc, 1.35, 0.35, 1, -0.4],
  floor: CONCRETE, road: PATH, shoulder: CARPET, edge: C.cream, arrow: 0xffffff, curb: [C.tomato, C.cream], wall: BUMPER,
  slab: C.cream, pillar: 0x6d5a94, slip: 'gravy', slow: 'rug', shadow: 0.55, storeys: true,
  ceiling: { y: ROOF, tex: { size: 14, draw: (c, w, h) => { c.fillStyle = '#55516f'; c.fillRect(0, 0, w, h); c.fillStyle = '#4c4865'; for (let i = 0; i < 16; i += 2) c.fillRect(0, i * h / 16, w, h / 16); c.fillStyle = '#6a6686'; c.fillRect(0, 0, 26, h); c.fillRect(0, 0, w, 20); c.fillStyle = '#fbf7ff'; c.fillRect(w * .47, h * .18, w * .1, h * .64); } } },
  zones: [
    { u: U.ramp, ...entry, shoulder: HAZARD, arrow: C.plum, wall: { ...BUMPER, colors: [C.mint, C.cream] } },
    { u: U.show, ...entry, shoulder: CARPET, edge: C.cream, arrow: C.plum },
    room(0.149, 'oak', C.tomato), room(0.205, 'soft', C.violet), room(0.252, 'kitchen', 0x2f7f72), room(0.281, 'play', C.mustard),
    { u: U.food, road: CHECK, shoulder: { size: 2.4, draw: (c, w, h) => { c.fillStyle = '#7e2f3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#92404c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc((i + .5) * w / 4, (j + .5) * h / 4, w / 14, 0, 7); c.fill(); } } }, edge: C.plum, arrow: C.plum, curb: [C.plum, C.cream], wall: { ...BUMPER, colors: [0x1f6d66, C.cream] } },
    room(U.balcony, 'bath', 0x2f7f72), room(0.463, 'oak', C.tomato),
    { ...MARKET, u: U.market },
    room(0.604, 'dusk', C.mustard, { wall: SPLITS }), { ...MARKET, u: 0.641 },
    { u: U.racks, road: floor('bays'), shoulder: HAZARD, edge: C.white, arrow: 0xffffff, curb: [C.tomato, C.white], wall: STEELRAIL },
    { u: U.tills, ...entry, arrow: C.plum },
    { u: U.entry, ...entry },
  ],
  stickers: [[0.018, 'VÄLKOMMEN IN'], [0.442, 'LUTA DIG INTE'], [0.982, 'KVITTO, TACK']],
  deck: (x, z, y) => y > H - 0.6 && cell(x, z),
  part: (x, y, z) => (y > 4 ? (z > 112 ? 'u2' : 'u') : z > ZS ? (z > 92 ? 'm2' : 'm') : x > 62 ? (z < -2 ? 'r2' : 'r') : 'h'),
  hide: (u, part) => {
    if (part === 'u2') return u > 0.425 && u < 0.72 || u > 0.95 || u < 0.03;
    if (part === 'u') return u > U.market + 0.025 && u < 0.69;
    if (part === 'm2') return u < 0.465 || u > 0.75;
    if (part === 'm') return u > U.show && u < 0.425 || u > 0.75 && u < 0.975;
    if (part === 'r2') return u > 0.955 || u < 0.69;
    if (part === 'r') return u > 0.955 || u < 0.34 || u > 0.43 && u < 0.6;
    return u > U.show && u < 0.6;
  },
  lod: 40, mark: storeMark,
  decorate(k) { build(k); },
};

function build(k: Kit) {
  const { b, a, rnd, track, place } = k, L = track.length, kit = storeKit(k);
  kit.rackFace();   // the biggest picture first, while there is room for it
  place.allow = (x, z, y) => x > X0 + 0.6 && x < X1 - 0.6 && z > (x < 60 ? GLASS : Z0) + 0.6 && z < Z1 - 0.6 && (y > 4 ? cell(x, z) : track.clearance(x, z, 2.9) > 0.2);   // nothing under the ramps

  // ---- the rooms one drives through; they take their floor before everything else does ----
  rooms(k, kit, {
    zones: store.zones!,
    doors: [
      { u: 0.149, name: 'VARDAGSRUM', tag: 'HELA RUMMET', price: '9 995:-', bg: C.tomato, fg: C.cream, paper: 0x1f8f80, behind: 0xf0d9a8 },
      { u: 0.205, name: 'SOVRUM', tag: 'SÖMN INGÅR EJ', price: '4 995:-', bg: C.violet, fg: C.cream, paper: 0xf6b9b0, behind: 0x1f8f80 },
      { u: 0.252, name: 'KÖK', tag: 'DISK INGÅR', price: '7 995:-', bg: 0x2f7f72, fg: C.cream, paper: 0xf0d9a8, behind: 0xf6b9b0 },
      { u: 0.281, name: 'BARNRUM', tag: 'BARN INGÅR EJ', price: '2 995:-', bg: C.mustard, fg: C.plum, paper: 0xb9a3e6, behind: 0xf0d9a8, bunk: true },
      { u: U.balcony, name: 'BADRUM', tag: 'BARA ANKAN', price: '49:-', bg: 0x2f7f72, fg: C.cream, paper: 0x8fc9b4, behind: 0x503a8e },
    ],
    prints: [[0.164, 'bows'], [0.185, 'zigzag'], [0.226, 'bedside'], [0.262, 'towel'], [0.316, 'town'], [0.339, 'crayon'], [0.372, 'table'], [0.4325, 'duck'], [0.725, 'aisle'], [0.808, 'aisle'], [0.83, 'aisle'], [0.921, 'stand'], [0.931, 'stand2']],
    beds: [0.2195], sofas: [[0.162, 0.198, 1]], claims: [[0.176, 'LJUS'], [0.27, 'UTGÅNG'], [0.36, 'MER MAT'], [0.448, 'TOALETT']], belt: [0.916, 0.955], stickers: [...store.stickers.map(q => q[0]), U.tills + 0.0115, 0.943],
  });

  // ---- floors and ceilings ----
  const area = { x0: X0, x1: X1, z0: Z0, z1: Z1 }, sheet = (tex: Tex, y: number, up: boolean, glow: boolean, inside: (x: number, z: number) => boolean) => squares(k, area, tex, y, up, glow, inside);
  const food = (x: number, z: number) => x > 128 && z > 84 && z < 124;
  sheet(PLANKS, H - 0.05, true, false, (x, z) => cell(x, z) && !food(x, z));
  sheet({ size: 6, draw: (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#2d8279' : '#246d65'; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } } }, H - 0.05, true, false, (x, z) => cell(x, z) && food(x, z));
  sheet({ size: 6, draw: (c, w, h) => { c.fillStyle = '#cdbdb0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#bbaa9d'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.strokeRect(0, 0, w / 2, h / 2); c.strokeRect(w / 2, h / 2, w / 2, h / 2); } }, -0.035, true, false, (x, z) => z > ZS || (x < 24 && z > -28) || (x < 60 && z < -8));
  sheet(LOWCEIL, H - 0.6, false, true, cell);
  sheet({ size: 9, draw: (c, w, h) => { c.fillStyle = '#6a4560'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a5270'; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#5a3852'; for (let i = 1; i < 4; i++) { c.fillRect(i * w / 4 - 5, 0, 10, h); c.fillRect(0, i * h / 4 - 5, w, 10); } c.fillStyle = '#ffe9c4'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.beginPath(); c.arc(x * w + w / 8, y * h + h / 8, 30, 0, 7); c.fill(); } } }, UP, false, true, (_x, z) => z > ZS);

  edges(k, { ...area, z0: ZS - 4 }, H, cell);
  // columns that carry it
  for (let x = X0 + 12; x < X1; x += 16) for (let z = ZS + 2; z < Z1; z += 16) if (cell(x, z) && place.take(x, z, 0, 1.3, 1.3, 0.2, 0)) b.at(x, 0, z, 0, () => { b.cyl(0, 0, 0, 0.55, 0.55, H - 0.6, C.cream, 12); b.cyl(0, 0, 0, 0.6, 0.6, 1.1, C.tomato, 12); b.shadow(0, 0, 2, 2); });

  // ---- outer walls, with the glass front beside the doors ----
  const wall = (x: number, z: number, ry: number, len: number) => { const n = Math.ceil(len / 20), w = len / n; for (let i = 0; i < n; i++) { const p = (i + 0.5) * w - len / 2; b.at(x + Math.cos(ry) * p, 0, z - Math.sin(ry) * p, ry, () => { b.box(0, 0, 0, w, 7, 1, 0xc98f8c, { b: 0 }); b.box(0, 7, 0.1, w, 1, 1.2, C.tomato, { b: 0 }); b.box(0, 8, 0, w, ROOF - 8, 1, 0xf0dccb, { b: 0 }); b.box(-w / 2, 0, 0.3, 0.8, ROOF, 1, 0x8a5f80, { b: 0 }); }); } };
  const W = X1 - X0, cx = (X0 + X1) / 2; wall(120, Z0, 0, 120); wall(60, (Z0 + GLASS) / 2, Math.PI / 2, GLASS - Z0); wall(cx, Z1, Math.PI, W); wall(X1, (Z0 + Z1) / 2, -Math.PI / 2, Z1 - Z0); wall(X0, (Z1 + ZS) / 2, Math.PI / 2, Z1 - ZS);
  const pane = (x: number, z: number, ry: number, i: number) => b.at(x, 0, z, ry, () => { // evening outside, and the car park everybody has to find again
    b.box(0, 0, 0, 8, 0.5, 0.6, C.plum, { b: 0 }); b.box(0, 0.5, -0.1, 8, 6.2, 0.1, 0xffcfa0, { b: 0, glow: true }); b.box(0, 6.7, -0.1, 8, 6, 0.1, 0xc9a6d8, { b: 0, glow: true }); b.box(0, 0.5, 0, 8, 1.4 + (i * 5 % 3), 0.06, 0xb98aa6, { b: 0, glow: true }); b.box(-4, 0, 0.1, 0.4, 13, 0.5, C.plum, { b: 0 }); b.box(0, 6.5, 0.1, 8, 0.35, 0.4, C.plum, { b: 0 }); b.box(0, 12.7, 0, 8, ROOF - 12.7, 0.8, C.tomato, { b: 0 });
  });
  for (let z = GLASS + 4, i = 0; z < ZS; z += 8) pane(X0, z, Math.PI / 2, i++); for (let x = X0 + 4, i = 0; x < 60; x += 8) pane(x, GLASS, 0, i++);
  for (const [x, z, ry] of [[4, GLASS + 0.5, 0], [X0 + 0.5, -34, Math.PI / 2]]) b.at(x, 0, z, ry, () => { // the way out, at last
    b.box(0, 0, 0, 11, 6, 0.3, C.plum, { b: 0 }); for (const q of [-3.6, -1.25, 1.25, 3.6]) b.box(q, 0.2, 0.16, 2, 5, 0.1, 0xfff2d2, { glow: true, b: 0 }); b.box(0, 5.5, 0.2, 11.4, 0.5, 0.5, C.mint, { b: 0 }); b.pool(0, 4, 6, 0xffe0b0, 0.5, 0.06);
    board(k, 0, 6.6, 0.3, 13, 2.9, a.board('UTGÅNG', 0x1d9c74, C.cream, 512, 114), { frame: C.cream });
  });
  b.at(X0 + 2.6, 0, 6, Math.PI / 2, () => { // revolving door
    if (!place.take(X0 + 2.6, 6, Math.PI / 2, 8, 4, 0.2, 0)) return;
    b.cyl(0, 0, 0, 2.6, 2.6, 0.08, C.plum, 20); b.cyl(0, 4, 0, 2.8, 2.8, 0.9, C.tomato, 20); b.cyl(0, 0, 0, 0.1, 0.1, 4, C.steel, 6); for (let i = 0; i < 4; i++) b.box(0, 0.1, 0, 0.1, 3.8, 5, i % 2 ? C.steel : 0xcfe8e4, { ry: i * Math.PI / 4 + 0.3, b: 0 }); board(k, 0, 4.95, 1.6, 7, 1.6, a.board('ENTRÉ', C.tomato, C.cream, 384, 88), { frame: C.cream });
  });

  // ---- things with a place of their own ----
  const { put, gate, dept, mat } = kit;
  if (place.take(-23.5, -52, Math.PI / 2, 11, 6.2, 0.4, 0)) b.at(-23.5, 0, -52, Math.PI / 2, () => kit.kiosk.draw({} as Spot), 1.35);
  // entrance: the big sign, carts, pencils, bags, a map that does not help
  gate(0.0245, 'ENTRÉ', 'IN GÅR LÄTT. UT GÅR VIA KASSAN.', C.tomato, 5.7, 2.6);
  for (const [u, s] of [[0.012, 1], [0.034, 1], [0.034, -1]]) put(u, s, kit.carts(8, 3), 0.5, 1.25);
  put(0.0155, -1, kit.mapBoard, 0.3, 1.5); put(0.02, 1, kit.bags, 0.3, 1.4); put(0.026, -1, kit.pencils, 0.3, 1.5); put(0.041, 1, kit.bags, 0.3, 1.3); put(0.045, -1, kit.pencils, 0.3, 1.5); put(0.995, -1, kit.infoDesk, 0.4, 1.35);
  // the stairwell
  for (const x of [12.4, 15.8]) b.at(x, 0, 86, 0, () => kit.escalator(2.2, 18, H)); b.at(-14.8, 0, 86, 0, () => kit.stairs(6, 18, H));
  place.take(14, 88, 0, 8, 30, -99, 0); place.take(-14.8, 88, 0, 7, 30, -99, 0);
  dept(0.062, 'UTSTÄLLNING', C.plum, C.cream, { top: 18 });
  gate(U.show + 0.012, 'UTSTÄLLNINGEN', 'VÅNING 2 · FÖLJ PILARNA, ALLIHOP', C.plum);
  // showroom
  dept(0.161, 'GENVÄG (LÄNGRE)', C.mint, C.plum, { x: -5.2, w: 5, arrow: -1 });
  // restaurant
  gate(U.food + 0.004, 'RESTAURANG', 'KÖTTBULLAR SÅ LÅNGT ÖGAT NÅR', 0x1f6d66);
  dept(0.385, 'KÖTTBULLAR 49:-', C.tomato, C.cream);
  for (const u of [0.366, 0.384, 0.402]) put(u, 1, kit.counter, 0.5, 1.2, 3); put(0.354, 1, kit.giantPlate, 0.4, 1.3); put(0.412, 1, kit.giantPlate, 0.4, 1.3); put(0.395, -1, kit.giantPlate, 0.4, 1.1);
  // balcony
  dept(0.456, 'VARUHALL & KASSOR', C.plum, C.cream, { w: 7.6 }); dept(0.485, 'NED TILL VARUHALLEN', C.plum, C.cream, { w: 7.6, top: 10.5 });
  // two floors at once: rooms and people at the railing straight ahead, the name of each floor on its edge, escalators beside the ramp
  for (const z of [62, 73.6]) if (place.take(31.6, z, Math.PI / 2, 11.2, 7, 0.3, H)) b.at(31.6, H, z, Math.PI / 2, () => kit.room().draw({} as Spot), 1.4);
  for (const x of [48, 60, 86, 98]) if (place.take(x, 88.4, Math.PI, 11.2, 7, 0.3, H)) b.at(x, H, 88.4, Math.PI, () => kit.room().draw({} as Spot), 1.4);
  for (const [i, [x, z, ry]] of ([[35.3, 59, 1.5], [35.3, 67.6, 1.9], [35.3, 79, 1.2], [54, 84.7, 3.3], [70, 84.7, 2.9], [73, 84.7, 3.4]] as const).entries()) kit.visitor(x, H, z, ry, i);
  for (const [t, bg, fg, y] of [['PLAN 2', C.plum, C.cream, H - 1.25], ['PLAN 1', 0x2f7f72, C.cream, H - 4.1]] as const) { const r = a.board(t, bg, fg, 320, 96); b.at(36.3, 0, 70, Math.PI / 2, () => board(k, 0, y, 0, 7.4, 2.2, r, { frame: C.cream })); b.at(66, 0, 83.6, Math.PI, () => board(k, 0, y, 0, 6.6, 2, r, { frame: C.cream })); }
  for (const x of [40, 52, 84, 96, 106]) if (place.take(x, 85.4, 0, 1.4, 1.4, 0.1, 0)) b.at(x, 0, 85.4, 0, () => { b.cyl(0, 0, 0, 0.6, 0.6, H - 0.6, C.cream, 10); b.cyl(0, 0, 0, 0.66, 0.66, 1.3, C.tomato, 10); });
  for (const z of [58, 82.5]) if (place.take(35, z, 0, 1.4, 1.4, 0.1, 0)) b.at(35, 0, z, 0, () => { b.cyl(0, 0, 0, 0.6, 0.6, H - 0.6, C.cream, 10); b.cyl(0, 0, 0, 0.66, 0.66, 1.3, C.tomato, 10); });
  b.at(58, 0, 82.2, Math.PI / 2, () => { kit.escalator(2.2, 18, H); b.box(0, H - 0.3, 19.6, 2.6, 0.3, 3.4, 0x6d5a94, { b: 0 }); kit.visitor(0, 3.2, 7.6, 0.2, 2); kit.visitor(0, 5.9, 13.6, Math.PI, 4); }); place.take(68, 82.2, Math.PI / 2, 3, 22, -99, 0);
  const eye = new THREE.Vector3(), scout = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial()); scout.position.set(60, 0.5, 70); scout.frustumCulled = false; scout.onBeforeRender = (_r, _s, c) => { eye.setFromMatrixPosition(c.matrixWorld); }; k.group.add(scout);
  let clear = 0; k.tick.push((_t, dt) => { // both floors stay in view on the way down: the haze moves back
    const f = (k.group.parent as THREE.Scene | null)?.fog as THREE.Fog | undefined; if (!f) return; const on = eye.x > 40 && eye.x < 146 && eye.z > 54 && eye.z < 88 && eye.y > 4.8 + 0.001 * eye.x;
    clear += ((on ? 1 : 0) - clear) * Math.min(1, dt * 1.6); f.near = store.near + 45 * clear; f.far = store.far + 90 * clear;
  });
  // market hall, right under the showroom
  gate(U.market + 0.022, 'VARUHALLEN', 'DU SKULLE BARA HA LJUS', 0x2f7f72, 5.1, 2.1);
  dept(0.578, 'TEXTIL', C.violet, C.cream, { y: 5.05, top: 7.4, w: 6.6 }); dept(0.61, 'BELYSNING', C.mustard, C.plum, { y: 5.05, top: 7.4, w: 6.6 }); dept(0.645, 'VÄXTER', C.leaf, C.cream, { y: 5.05, top: 7.4, w: 6.6 }); dept(0.675, 'SMÅTT OCH GOTT', C.coral, C.plum, { y: 5.05, top: 7.4, w: 6.6 });
  // self-serve warehouse
  gate(U.racks + 0.014, 'SJÄLVPLOCK', 'BÄR INTE ENSAM. BE NÅGON ANNAN BÄRA.', C.plum);
  put(0.728, -1, kit.trolleys, 0.4, 1.3); put(0.733, 1, kit.pallet, 0.3, 1.5); put(0.8, 1, kit.forklift, 0.4, 1.1); put(0.87, -1, kit.forklift, 0.4, 1.1);
  // tills
  gate(U.tills + 0.006, 'KASSOR', 'KORTKÖ: 40 MIN · LÅNGKÖ: 40 MIN', C.tomato, 6.6, 2.4);
  let no = 1; const lane = (i: number, shut: boolean) => a.board(String(i + 1), shut ? 0x6a5a78 : C.mustard, C.plum, 96, 96);
  for (const s of [1, -1]) for (let u = 0.9; u < 0.966; u += 0.0025) if (put(u, s, kit.till(no, no % 4 !== 3), 0.1, 1.6, 2)) { no++; u += 0.0105; }
  for (const u of [U.tills + 0.003, 0.938]) kit.over(u, hw => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * hw * 0.46, shut = i === 2; b.box(x, 4.95, 0, 1.6, 1.6, 0.5, shut ? 0x6a5a78 : C.mustard, { glow: !shut, b: 0 }); b.sign(x, 5.75, 0.26, 1.5, 1.5, lane(i, shut)); b.box(x, 6.5, 0, 0.08, u > 0.92 ? 6 : 0.5, 0.08, C.plum, { b: 0 }); } });
  for (const u of [U.tills + 0.0115, 0.943]) { const s = u * L, w = track.at(s).w; for (let i = 0; i < 4; i++) { const m = (i - 1.5) * w * 0.5; kit.floorSign(s, 2.6, m - 1.3, m + 1.3, lane(i, i === 2)); if (i) for (let q = -1; q < 3; q++) kit.floorSign(s + q * 5, 3, m - w * 0.25 - 0.13, m - w * 0.25 + 0.13, a.rect('stripe', 24, 24, (c, W, h) => { c.fillStyle = '#ff5a36'; c.fillRect(-2, -2, W + 4, h + 4); })); } }
  put(0.978, 1, kit.carts(8, 3), 0.4, 1.25); put(0.979, -1, kit.queue(7), 0.3, 1.2);
  // the lift stands between the hall and the balcony
  if (place.take(27, 47, 0, 4.4, 4.4, 0.5, 0)) {
    b.at(27, 0, 47, 0, () => kit.shaft(13.5)); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3, 2.7), new THREE.MeshLambertMaterial({ color: C.mint, emissive: 0x1c5a48 })); cab.position.set(27, 1.9, 47); k.group.add(cab);
    k.tick.push(t => { const q = (Math.sin(t * 0.35) * 1.6 + 1) / 2; cab.position.y = 1.9 + H * Math.max(0, Math.min(1, q)); });
  }

  // the same names on the floor, where a phone always shows them
  for (const [u, t, bg, fg] of [[0.595, 'TEXTIL', C.violet, C.cream], [0.628, 'LAMPOR', C.mustard, C.plum], [0.69, 'SMÅTT & GOTT', C.coral, C.plum]] as const) mat(u, t, bg, fg);

  // ---- both sides of the road, by department ----
  let n = 0;
  nearStore(k, kit); k.crew();
  lineRoad(k, 0.35, [0.2, 0.6], (s, side, y) => {
    const u = s / L; n++;
    if (y > 0.05 && y < H - 0.3) return null;
    if (u >= U.show && u < U.food) return n % 7 === 0 ? { w: 2.4, d: 2.4, draw: p => (n % 2 ? kit.pencils : kit.bags).draw(p) } : kit.room();
    if (u >= U.food && u < U.balcony) return kit.cafe;
    if (u >= U.balcony && u < U.market) return y > 4 ? (side > 0 ? { w: 3.4, d: 1.6, draw: () => { b.shadow(0, 0, 3.2, 1.4); b.box(0, 0.3, 0, 2, 0.16, 0.7, C.oak, { b: 0 }); for (const q of [-0.8, 0.8]) b.box(q, 0, 0, 0.12, 0.3, 0.6, C.plum, { b: 0 }); potPlant(b, 1.4, 0, 0.8, FAB[n % 5]); } } : kit.room()) : null;
    if (u >= U.racks && u < U.tills) { const f = track.at(s), low = f.z > 24; return n % 9 === 0 ? kit.pallet : { w: 6, d: 2.5, draw: p => { if (p.z > ZS - 2) { kit.rack(6, 2.5, 3, 2.2); return; } kit.rack(6, 2.5, low && p.x < 112 ? 3 : 6, 2.35); if (n % 3 === 0) sign(s); } }; }
    if (u < U.ramp || u > U.entry) return n % 2 ? { w: 2.4, d: 2.4, draw: () => { b.shadow(0, 0, 2.2, 2.2); potPlant(b, 0, 0, 1.9, FAB[n % 5]); } } : null;
    return null;
  }, 3, 1.4);
  // the market hall has a low ceiling, so its shelves are a size smaller
  lineRoad(k, 0.35, [0.2, 0.5], s => { const u = s / L; n++; return u < U.market || u >= U.racks || track.at(s).y > 0.05 ? null : [kit.bin(n), kit.wares(n), kit.bin(n + 4), kit.lampWall, kit.plants, kit.bin(n + 1), kit.rugs, kit.wares(n + 1)][n % 8]; }, 3, 1.22);
  function sign(s: number) { const r: Rect = kit.aisle(aisleAt(track, s)); b.box(-2.95, 3.3, 1.5, 0.12, 1.25, 1.1, C.plum, { b: 0 }); b.sign(-2.89, 3.92, 1.5, 1, 1.15, r, { ry: Math.PI / 2 }); b.sign(-3.01, 3.92, 1.5, 1, 1.15, r, { ry: -Math.PI / 2 }); }

  // ---- further in ----
  for (let z = Z0 + 8; z < ZS - 2; z += 8.5) for (let x = X0 + 8; x < X1 - 4; x += 8.2) if ((x > 62 || x > 24 && z > -8) && place.take(x, z, 0, 7.8, 2.7, 1.2, 0)) b.at(x, 0, z, 0, () => kit.farRack(7.8, z > 26 && x < 104 ? 5.2 + (Math.round(x) % 3) * 0.8 : 11.8, 2.6, aisleBeside(track, x, z)));
  for (const [y, ceil] of [[0, 5], [H, 5]]) for (let z = ZS + 6; z < Z1 - 4; z += 9) for (let x = X0 + 6; x < X1 - 4; x += 9.5) { // walls of rooms you never find your way to
    const ry = rnd.chance(0.5) ? 0 : Math.PI / 2; if (!place.take(x, z, ry, 7, 1.6, 1.6, y)) continue;
    b.at(x, y, z, ry, () => { const c = WALLS[Math.floor(rnd() * 8)]; b.box(0, 0, 0, 7, ceil * rnd.r(0.8, 1), 0.4, c, { b: 0 }); if (y) for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => { kit.picture(-1.2, 1.7, 0.24, Math.floor(rnd() * 6)); kit.picture(0.4, 1.7, 0.24, Math.floor(rnd() * 6)); }); else for (const s of [-1, 1]) for (let l = 0; l < 4; l++) b.box(0, 0.5 + l * 0.9, s * 0.45, 6.4, 0.5, 0.5, FAB[Math.floor(rnd() * 8)], { b: 0 }); });
  }

  // ---- lamps and beams overhead ----
  for (let s = 7; s < L; s += 14) {
    const f = track.at(s), u = s / L, i = Math.round(s / 14), hw = f.w + f.sl; if (inJump(k, s)) continue;
    if (u > U.show && u < U.market - 0.05 && f.y > 7.9) b.at(f.x, f.y, f.z, f.h + Math.PI, () => { for (const q of [-1, 1]) kit.pendant(q * (hw + 0.4), 6.2 + ((i + (q > 0 ? 1 : 0)) % 3) * 0.5, 0, u > U.food && u < U.balcony ? C.tomato : FAB[(i + q + 5) % 5], 1.05, 2.4); });
    if (u > U.racks + 0.01 && f.z < ZS - 6 || u < U.ramp) b.at(f.x, 0, f.z, f.h + Math.PI, () => { b.lathe(0, 13, 0, [[1.3, 0], [0.8, 0.8], [0.3, 1.2], [0, 1.2]], 12, C.plum); b.lathe(0, 13, 0, [[0, 0], [1.25, 0]], 12, 0xfff6de, { glow: true }); b.box(0, 14, 0, 0.08, 5, 0.08, C.plum, { b: 0 }); b.pool(0, 0, hw * 0.95, 0xfff0d0, 0.17, 0.035); if (i % 2) for (const y of [17.2, 18.4]) b.box(0, y, 0, hw * 2 + 30, 0.35, 0.5, 0x7a78a0, { b: 0 }); });
  }
  for (const [i, u] of [0.765, 0.79, 0.835, 0.872].entries()) if (!inJump(k, u * L)) kit.over(u, hw => board(k, i % 2 ? hw * 0.45 : -hw * 0.45, 6.8, 0, 2.8, 2.8, kit.aisle(aisleAt(track, u * L), true), { frame: C.cream, two: true, hang: 6 }));
}
