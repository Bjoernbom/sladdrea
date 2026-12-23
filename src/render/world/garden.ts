/** Växthuset: the garden department under a glass roof, summer morning. */
import * as THREE from 'three';
import { C, Geo, col, mix, texture, type Spot } from './kit';
import { along, board, fill, inJump, lineRoad, openAbove, speckle, type Module } from './common';
import type { Theme } from './road';
import { first, marks, near } from './near-play';

const G = { terra: 0xd9713f, terra2: 0xe88f5c, soil: 0x6b432e, iron: 0xf8fbf4, leaf: 0x3f9f4f, leaf2: 0x6cbf4a, leaf3: 0x2c7d4c, lime: 0xa5d65a, sun: 0xffc928, pink: 0xff8fb8, water: 0x63c6e8, plank: 0xe2bd88 };
const BLOOM = [C.tomato, G.sun, G.pink, C.violet, C.cream, C.coral], GREEN = [G.leaf, G.leaf2, G.leaf3, G.leaf2];
const SC = 1.5; // everything in the first row is a size too big
/** Big holed leaf, stalk at the origin, tip upwards. */
const HALF = [[0.34, -0.2], [0.78, 0], [0.98, 0.42], [0.42, 0.52], [1, 0.8], [0.9, 1.08], [0.38, 0.94], [0.68, 1.46]];
const MONSTERA = [[0, 0], ...HALF, [0, 1.95], ...HALF.map(p => [-p[0], p[1]]).reverse()];
const petals = (n: number, r0: number, r1: number) => Array.from({ length: n * 2 }, (_, i) => { const q = i / n * Math.PI, r = i % 2 ? r1 : r0; return [Math.sin(q) * r, Math.cos(q) * r]; });
const SUN = petals(12, 0.6, 1.15), DAISY = petals(5, 0.2, 0.5);

export const garden: Theme = {
  sky: 0xd3eefa, near: 60, far: 270,
  hemi: [0xffffff, 0xdfe8c4, 1.95], sun: [0xfff0cc, 1.75, 0.5, 1, 0.3],
  floor: { size: 14, draw: (c, w, h) => { // mown lawn with daisies
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#86c856' : '#76bb4c'; c.fillRect(i * w / 4, 0, w / 4, h); }
    speckle(c, w, h, 260, ['#8fd05e', '#6cb045', '#9ad868'], 12);
    for (let i = 0; i < 26; i++) { const x = (i * 193 + 40) % (w - 20) + 10, y = (i * 107 + 30) % (h - 20) + 10; c.fillStyle = '#fffbe8'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + Math.cos(q * 1.257) * 4, y + Math.sin(q * 1.257) * 4, 3, 0, 7); c.fill(); } c.fillStyle = '#ffc928'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
  } },
  road: { size: 8, draw: (c, w, h) => { // pale slabs with moss here and there in the joints
    c.fillStyle = '#cbc7b4'; c.fillRect(0, 0, w, h); const tone = ['#efebe0', '#e6e3d6', '#f6e6d6', '#f5f1e8'];
    for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const x = (i + (r % 2) * 0.5) * w / 3 + (r > 1 ? w / 9 : 0), k = ((i + 3) % 3 + r * 2) % 4; c.fillStyle = tone[k]; c.beginPath(); c.roundRect(x + 4, r * h / 4 + 4, w / 3 - 8, h / 4 - 8, 16); c.fill(); if (x + w / 3 > w) { c.beginPath(); c.roundRect(x - w + 4, r * h / 4 + 4, w / 3 - 8, h / 4 - 8, 16); c.fill(); } }
    speckle(c, w, h, 260, ['#e2d9c3', '#fbf6ea', '#ddd8c8'], 5);
    c.fillStyle = 'rgba(134,176,96,.6)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((i * 139 + 40) % w, (i * 3 % 4) * h / 4, 15 + i % 3 * 6, 4.5, 0, 0, 7); c.fill(); }
  } },
  shoulder: { size: 3, draw: (c, w, h) => { // raked soil with sprouts
    c.fillStyle = '#80533a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 260, ['#8f6146', '#6f4631', '#9c6d50'], 12); c.fillStyle = 'rgba(80,46,30,.35)'; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6, 0, 16, h);
    for (let i = 0; i < 12; i++) { const x = (i % 3 + 0.5) * w / 3, y = (Math.floor(i / 3) + 0.5) * h / 4; for (const s of [-1, 1]) { c.fillStyle = s > 0 ? '#8fce54' : '#6fb544'; c.beginPath(); c.ellipse(x + s * 13, y, 17, 9, s * -0.5, 0, 7); c.fill(); } }
  } },
  edge: G.leaf, arrow: 0x4aa35c, curb: [G.terra, C.cream],
  wall: { profile: [[-0.05, 0], [-0.12, 0.5], [-0.2, 0.52], [-0.2, 0.74], [0.1, 0.76], [0.32, 0.92], [0.6, 0.76], [0.8, 0.74], [0.8, 0.52], [0.72, 0.5], [0.66, 0]], colors: [G.terra, G.terra2, G.terra, C.cream], seg: 4 },
  slab: G.terra, pillar: G.iron, slip: 'ice', slow: 'rug', shadow: 0.42,
  stickers: [[0.025, 'GRÄSET ÄR TILL SALU'], [0.475, 'HÄR VÄXER KÖN'], [0.905, 'SOL INGÅR EJ']],
  lod: 36,
  marks, first,
  decorate(k) {
    near(k);
    const { b, a, rnd, track, balls, place } = k, q = track.bounds;
    /** A flower head in the shared instanced layer, given in the module's own frame. */
    const dot = (p: Spot, x: number, y: number, z: number, r: number, c: number) => { const s = Math.sin(p.ry), e = Math.cos(p.ry); balls.push({ x: p.x + (x * e + z * s) * SC, y: p.y + y * SC, z: p.z + (z * e - x * s) * SC, r: r * SC, c }); };
    const label = (x: number, y: number, z: number, t: string, bg = C.cream, fg = C.plum, w = 1.9, ry = 0) => { b.box(x, 0, z - 0.06, 0.1, y, 0.08, G.plank, { b: 0 }); board(k, x, y, z, w, w * 0.3, a.board(t, bg, fg, 320, 96), { ry, frame: G.leaf3 }); };
    const pot = (x: number, y: number, z: number, r: number, c = G.terra, seg = 8) => { b.cyl(x, y, z, r * 0.68, r * 0.92, r * 1.25, c, seg); b.cyl(x, y + r * 1.2, z, r * 1.05, r * 1.05, r * 0.36, mix(c, C.cream, 0.18), seg); };
    const tuft = (x: number, y: number, z: number, r: number, c = rnd.pick(GREEN), sy = 0.9, seg = 6) => b.ball(x, y, z, r, c, { seg, sy, ry: rnd() * 6 });
    const crate = (w: number, h: number, d: number, c = G.plank) => { b.box(0, 0, 0, w, h, d, c, { b: 0 }); for (const s of [-1, 1]) b.box(s * (w / 2 - 0.12), 0, d / 2, 0.2, h + 0.12, 0.12, mix(c, C.wood, 0.5), { b: 0 }); b.box(0, h * 0.48, d / 2 + 0.01, w, 0.05, 0.02, mix(c, C.wood, 0.6), { b: 0 }); b.box(0, h - 0.04, 0, w - 0.25, 0.1, d - 0.25, G.soil, { b: 0 }); };
    const sunflower = (x: number, z: number, h: number, s: number, ry: number) => {
      b.tube([[x, 0, z], [x + 0.1, h * 0.5, z], [x, h, z - 0.1]], 0.1, G.leaf, 5);
      for (let i = 0; i < 3; i++) b.prism(x, h * (0.25 + i * 0.2), z, [[0, 0], [0.32, 0.45], [0, 1.15], [-0.32, 0.45]], 0.05, i % 2 ? G.leaf2 : G.leaf, { ry: i * 2.3 + x, rx: 1.15 });
      b.at(x, h, z, ry, () => { b.prism(0, 0, 0.1, SUN.map(p => [p[0] * s, p[1] * s]), 0.1, G.sun, { rx: 0.16 }); b.lathe(0, 0, 0.1, [[0.62 * s, 0], [0.5 * s, 0.2], [0, 0.26]], 10, 0x7a4524, { rx: Math.PI / 2 + 0.16 }); });
    };
    const monstera = (s: number, n: number) => {
      for (let i = 0; i < n; i++) { const u = i / n, t = i * 2.4, l = s * (0.95 - u * 0.65), y = s * (1.1 + u * 1.9), x = Math.sin(t) * l, z = Math.cos(t) * l;
        b.tube([[0, s * 0.5, 0], [x * 0.45, y * 0.85, z * 0.45], [x, y, z]], 0.045 * s, G.leaf2, 3); b.prism(x, y, z, MONSTERA.map(p => [p[0] * s * 0.62, p[1] * s * 0.62]), 0.05, GREEN[i % 4], { ry: t, rx: 1.25 - u * 0.75 }); }
    };

    // ---- the glass house: arched bays on slim white columns ----
    const out = 32, x0 = q.minX - out, x1 = q.maxX + out, z0 = q.minZ - out, z1 = q.maxZ + out, bays = Math.round((x1 - x0) / 38), bw = (x1 - x0) / bays, nz = Math.round((z1 - z0) / 16), dz = (z1 - z0) / nz, eave = 10.5, rise = 9.5;
    const arc = (i: number, n: number): [number, number] => { const t = i / n * Math.PI; return [-Math.cos(t) * bw / 2, eave + Math.sin(t) ** 0.85 * rise]; };
    const glass = new Geo(), white = col(0xffffff);
    for (let i = 0; i < bays; i++) for (let j = 0; j <= nz; j++) {
      const cx = x0 + (i + 0.5) * bw, z = z0 + j * dz;
      b.at(cx, 0, z, 0, () => {
        const pts: number[][] = []; for (let n = 0; n <= 10; n++) { const p = arc(n, 10); pts.push([p[0], p[1], 0]); } b.tube(pts, 0.28, G.iron, 3, { k: 1.25 });
        b.box(0, eave - 0.1, 0, bw, 0.16, 0.16, G.iron, { b: 0, k: 1.2 });
        if (j < nz) for (const n of [2, 5, 8]) { const p = arc(n, 10); b.box(p[0], p[1], dz / 2, 0.16, 0.16, dz, G.iron, { b: 0, k: 1.25 }); }
      });
      if (j < nz) for (let n = 0; n < 5; n++) { if (!rnd.chance(0.4)) continue; const A = arc(n * 2, 10), B = arc(n * 2 + 2, 10), v = [[A, z], [B, z], [B, z + dz], [A, z + dz]].map(([p, zz]) => glass.v(cx + (p as number[])[0], (p as number[])[1] + 0.1, zz as number, 0, 1, 0, white)); glass.tri(v[0], v[1], v[2]); glass.tri(v[0], v[2], v[3]); }
    }
    for (let i = 0; i <= bays; i++) for (let j = 0; j <= nz; j++) {
      const x = x0 + i * bw, z = z0 + j * dz, rim = i === 0 || i === bays;
      b.at(x, 0, z, 0, () => {
        if (j < nz) b.box(0, eave - 0.2, dz / 2, 0.5, 0.4, dz, G.iron, { b: 0 });
        if (!rim && place.take(x, z, 0, 1.2, 1.2, 1.6)) { b.lathe(0, 0, 0, [[0.6, 0], [0.5, 0.8], [0, 0.8]], 7, G.terra); b.lathe(0, 0, 0, [[0.2, 0], [0.2, eave]], 6, G.iron); for (const s of [-1, 1]) b.tube([[0, eave - 2.2, 0], [s * 0.5, eave - 0.9, 0], [s * 1.9, eave - 0.1, 0]], 0.11, G.iron, 3); b.shadow(0, 0, 1.6, 1.6); for (let n = 0; n < 3; n++) tuft(Math.sin(n * 2.2) * 0.25, 1 + n * 1.0, Math.cos(n * 2.2) * 0.25, 0.7 - n * 0.1, undefined, 1.1, 5); }
      });
    }
    // glazed outer walls on a brick plinth, hedges and trees outside
    const side = (x: number, z: number, ry: number, len: number) => k.b.at(x, 0, z, ry, () => {
      const n = Math.round(len / 13), w = len / n;
      for (let i = 0; i < n; i++) b.at((i + 0.5) * w - len / 2, 0, 0, 0, () => { b.box(0, 0, 0, w, 1.5, 0.8, G.terra, { b: 0 }); b.box(0, 1.5, 0, w, 0.25, 1, C.cream, { b: 0 }); for (const s of [0, 0.33, 0.66]) b.box(-w / 2 + s * w, 1.7, 0, s ? 0.16 : 0.4, eave - 1.7, 0.3, G.iron, { b: 0 }); for (const y of [4.6, 7.5]) b.box(0, y, 0, w, 0.14, 0.2, G.iron, { b: 0 }); });
    });
    side((x0 + x1) / 2, z0, 0, x1 - x0); side((x0 + x1) / 2, z1, Math.PI, x1 - x0); side(x0, (z0 + z1) / 2, Math.PI / 2, z1 - z0); side(x1, (z0 + z1) / 2, -Math.PI / 2, z1 - z0);
    for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2, r = rnd.r(1.12, 1.3), x = (x0 + x1) / 2 + Math.max(-1, Math.min(1, Math.sin(t) * 1.4)) * (x1 - x0) / 2 * r, z = (z0 + z1) / 2 + Math.max(-1, Math.min(1, Math.cos(t) * 1.4)) * (z1 - z0) / 2 * r, s = rnd.r(3.4, 5.6); b.at(x, 0, z, t, () => { b.cyl(0, 0, 0, 0.5, 0.4, s, C.wood, 5); tuft(0, s * 1.5, 0, s, i % 3 ? G.leaf2 : G.leaf); tuft(s * 0.6, s * 1.15, 0.5, s * 0.65, G.lime); }); }

    // ---- along the road ----
    const flowerShelf: Module = { w: 5.2, d: 2.6, draw: p => { // three steps of potted flowers
      b.shadow(0, 0, 5, 2.4); for (let r = 0; r < 3; r++) { b.box(0, 0, 0.8 - r * 0.8, 5, 0.45 + r * 0.6, 0.78, r % 2 ? C.cream : G.plank, { b: 0 }); const c = BLOOM[(Math.floor(p.s / 7) + r * 2) % 6]; b.box(0, 0.78 + r * 0.6, 0.76 - r * 0.8, 4.6, 0.3, 0.42, GREEN[r], { b: 0 }); for (let i = 0; i < 5; i++) { const x = -1.96 + i * 0.98, y = 0.45 + r * 0.6, z = 0.8 - r * 0.8; b.lathe(x, y, z, [[0.24, 0], [0.36, 0.38]], 7, G.terra); dot(p, x, y + 0.52 + (i % 2) * 0.1, z, 0.42, c); } }
    } };
    const mods: Module[] = [
      { w: 6, d: 2.4, draw: p => { // tomatoes on canes
        b.shadow(0, 0, 6, 2.4); crate(5.8, 0.75, 1.9);
        for (let i = 0; i < 5; i++) { const x = -2.3 + i * 1.15, h = 3.3 + (i % 2) * 0.4; b.box(x, 0.6, 0, 0.08, h, 0.08, G.plank, { b: 0 }); for (let j = 0; j < 3; j++) tuft(x + (j % 2 ? 0.14 : -0.14), 1.2 + j * 0.92, (j % 2) * 0.2 - 0.1, 0.68 - j * 0.09, GREEN[(i + j) % 4], 1.05, 5); for (let j = 0; j < 3; j++) dot(p, x + Math.sin(j * 2.6 + i) * 0.36, 1.15 + j * 0.85, 0.46 - j * 0.05, 0.24, (i + j) % 7 === 4 ? G.sun : C.tomato); }
        b.box(0, 3.5, 0, 5, 0.07, 0.07, G.plank, { b: 0 }); label(2.2, 0.95, 1.35, 'TOMAT. ETT BÄR.', C.tomato, C.cream);
      } },
      { w: 3.6, d: 3.8, draw: () => { b.shadow(0, 0, 3, 3); pot(0, 0, 0, 0.9, C.cream, 10); monstera(1.2, 7); label(1.2, 0.5, 1.7, 'MONSTERA, VUXEN', G.leaf3, C.cream, 1.8, -0.2); } },
      { w: 4.6, d: 2.4, draw: () => { // potting table, pots in unsteady towers
        b.shadow(0, 0, 4.4, 2.2); for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) b.box(s * 2, 0, z, 0.16, 1.1, 0.16, C.wood, { b: 0 }); b.box(0, 1.1, 0, 4.5, 0.16, 1.9, G.plank); b.box(0, 0.35, 0, 4.1, 0.1, 1.5, G.plank, { b: 0 });
        for (let i = 0; i < 4; i++) { const n = [3, 2, 4, 1][i]; for (let j = 0; j < n; j++) b.cyl(-1.65 + i * 1.08 + Math.sin(j * 1.7 + i) * 0.05, 1.26 + j * 0.42, 0, 0.34, 0.48, 0.5, j % 3 === 1 ? G.terra2 : G.terra, 7); } for (let i = 0; i < 3; i++) pot(-1.3 + i * 1.2, 0.45, 0.2, 0.32, [C.mint, C.cream, C.violet][i]);
      } },
      flowerShelf,
      { w: 4.4, d: 2.4, draw: () => { b.shadow(0, 0, 4.2, 2); crate(4.2, 0.6, 1.5, C.cream); sunflower(-1.4, 0, 4.1, 0.9, 0.15); sunflower(0, -0.2, 5.1, 1.1, 0); sunflower(1.4, 0, 3.6, 0.85, -0.2); } },
      { w: 3.4, d: 3.4, draw: p => { // wheelbarrow
        b.shadow(0, 0, 2.4, 3.2); b.at(0, 0, 0, 0.6, () => {
          b.prism(0, 0.75, 0, [[-1.35, 0.9], [-0.8, 0], [0.75, 0], [1.2, 0.9]], 1.5, C.tomato); b.box(0, 1.5, 0, 2.3, 0.2, 1.3, G.soil, { b: 0.08 }); b.cyl(-1.2, 0.42, -0.14, 0.42, 0.42, 0.28, C.plum, 12, { rx: Math.PI / 2 });
          for (const s of [-0.55, 0.55]) { b.tube([[-1.2, 0.42, s * 0.5], [0.2, 0.72, s], [2, 1.15, s]], 0.07, C.wood, 5); b.box(0.6, 0, s, 0.1, 0.75, 0.1, C.plum, { b: 0 }); }
          for (let i = 0; i < 6; i++) tuft(-0.75 + (i % 3) * 0.7, 1.85, i < 3 ? -0.3 : 0.32, 0.4, GREEN[i % 4]);
        });
        for (let i = 0; i < 9; i++) dot(p, Math.sin(i * 2.4) * (0.3 + i * 0.07), 2.13 + (i % 3) * 0.08, Math.cos(i * 2.4) * 0.5, 0.25, BLOOM[i % 3 + 1]);
      } },
      { w: 5, d: 2.6, draw: p => { // cucumbers on a leaning trellis
        b.shadow(0, 0, 5, 2.2); crate(4.8, 0.55, 2); for (const s of [-2.1, 0, 2.1]) b.box(s, 0.4, 0, 0.12, 3.3, 0.12, G.iron, { b: 0, rx: -0.22 }); for (let i = 0; i < 4; i++) b.box(0, 1 + i * 0.8, 0.42 - i * 0.19, 4.5, 0.07, 0.07, G.iron, { b: 0 });
        for (let i = 0; i < 12; i++) tuft(-2 + (i % 6) * 0.8, 1.35 + Math.floor(i / 6) * 1.35 + (i % 2) * 0.35, 0.25 - Math.floor(i / 6) * 0.3, 0.62, GREEN[(i * 3) % 4], 0.8, 5);
        for (let i = 0; i < 6; i++) b.ball(-1.9 + i * 0.76, 1.35 + (i % 3) * 0.62, 0.78 - (i % 3) * 0.14, 0.17, i % 2 ? G.lime : 0x3c8a3a, { seg: 5, sy: 2.7 }); for (let i = 0; i < 6; i++) dot(p, -1.6 + i * 0.7, 2 + (i % 2) * 0.8, 0.62 - (i % 2) * 0.2, 0.15, G.sun); label(-1.7, 0.8, 1.45, 'GURKA. LUTAR.', G.lime, C.plum);
      } },
      { w: 4.2, d: 3, draw: () => { // sacks of soil on a pallet
        b.shadow(0, 0, 4, 2.8); for (const z of [-0.9, 0, 0.9]) b.box(0, 0, z, 3.7, 0.16, 0.3, C.wood, { b: 0 }); b.box(0, 0.16, 0, 3.9, 0.1, 2.5, G.plank, { b: 0 }); const r = a.board('JORD 40 L', C.cream, G.leaf3, 256, 96, G.leaf2);
        for (let y = 0; y < 4; y++) for (let i = 0; i < (y === 3 ? 1 : 2); i++) { const x = y === 3 ? 0.3 : (i - 0.5) * 1.85, c = [G.leaf3, C.violet, G.leaf3, C.tomato][y]; b.box(x, 0.26 + y * 0.52, 0, 1.75, 0.54, 2.1, c, { b: 0.2, ry: (y + i) % 2 * 0.08 - 0.04 }); b.sign(x, 0.53 + y * 0.52, 1.09, 1.15, 0.34, r); }
      } },
      { w: 4, d: 2.6, draw: () => { // enormous watering can
        b.shadow(0, 0, 3.6, 2.2); b.lathe(-0.3, 0, 0, [[0, 0], [1.1, 0], [1, 1.75], [0.72, 2.05], [0.72, 2.2], [0.62, 2.2], [0.6, 1.9], [0, 1.9]], 14, C.mint); b.cyl(-0.3, 0.35, 0, 1.12, 1.1, 0.16, C.cream, 14);
        b.tube([[0.6, 0.55, 0], [1.25, 1.2, 0], [1.75, 2.35, 0]], 0.17, C.mint, 7); b.lathe(1.72, 2.25, 0, [[0.16, 0], [0.5, 0.42], [0, 0.5]], 10, G.sun, { rz: -0.6 }); b.tube([[-1.2, 0.5, 0], [-1.95, 0.9, 0], [-1.95, 1.8, 0], [-1.1, 2.1, 0], [-0.3, 2.75, 0], [0.35, 2.15, 0]], 0.12, C.cream, 6);
        b.sign(-0.3, 1.15, 1.08, 1.35, 0.5, a.board('LAGOM', C.mint, C.cream, 224, 84), { rx: -0.06 });
      } },
      { w: 4.6, d: 2.6, draw: () => { // a hedge clipped into a sofa
        b.shadow(0, 0, 4.4, 2.4); const o = { b: 0.26 }; b.box(0, 0, 0, 4, 0.95, 2, G.leaf3, o); b.box(0, 0.6, -0.7, 4, 1.7, 0.75, G.leaf, o); for (const s of [-1, 1]) { b.box(s * 1.85, 0, 0.05, 0.75, 1.6, 2.1, G.leaf2, o); b.box(s * 0.75, 0.85, 0.2, 1.42, 0.42, 1.45, G.leaf2, { b: 0.16 }); }
        for (let i = 0; i < 7; i++) b.prism(-1.5 + i * 0.5, 0.45 + (i * 0.61 % 1.5), i * 0.61 % 1.5 > 0.7 ? -0.3 : 1.03, DAISY.map(p => [p[0] * 0.4, p[1] * 0.4]), 0.04, i % 2 ? C.white : G.pink); label(0, 0.4, 1.35, 'SOFFA, OKLIPPT', C.tomato, C.cream);
      } },
      { w: 6.4, d: 5, draw: p => { // pond
        b.shadow(0, 0, 6, 5); b.lathe(0, 0.1, 0, [[2.35, 0], [0, 0.01]], 18, G.water); b.lathe(0, 0.13, 0, [[2.3, 0], [2.05, 0.01]], 18, 0xc8f0fb); b.lathe(0.3, 0.13, 0.4, [[0.95, 0], [0.8, 0.01]], 14, 0xc8f0fb);
        for (let i = 0; i < 13; i++) { const t = i / 13 * 6.283; b.ball(Math.sin(t) * 2.45, 0.12, Math.cos(t) * 2.35, 0.42 + (i % 3) * 0.09, [0xd8d3c8, 0xb9b6b4, 0xeee6d6][i % 3], { seg: 5, sy: 0.75 }); }
        for (const [x, z, r] of [[-1.1, 0.6, 0.5], [-0.5, 1.4, 0.36], [1.3, -0.5, 0.48], [0.9, 1.2, 0.3]]) { b.cyl(x, 0.13, z, r, r, 0.06, G.leaf2, 9); dot(p, x, 0.2, z, r * 0.42, r > 0.4 ? G.pink : C.cream); }
        for (let i = 0; i < 5; i++) { const x = -1.9 + i * 0.42; b.tube([[x, 0, -1.9], [x + (i % 3 - 1) * 0.2, 1.8 + (i % 3) * 0.5, -1.9]], 0.05, G.leaf, 3); if (i % 2) b.cyl(x + (i % 3 - 1) * 0.18, 1.6 + (i % 3) * 0.5, -1.9, 0.13, 0.13, 0.6, 0x7a4524, 6); }
        b.ball(0.3, 0.5, -0.7, 0.42, G.sun, { seg: 8, sy: 0.75 }); b.ball(0.62, 0.95, -0.5, 0.27, G.sun, { seg: 8 }); b.box(0.82, 0.86, -0.36, 0.24, 0.08, 0.22, C.tomato, { ry: 0.6, b: 0 }); label(1.7, 0.7, 2.05, 'BAD PÅ EGEN RISK', C.cream, C.plum, 1.9);
      } },
      { w: 2.8, d: 2.8, draw: () => { b.shadow(0, 0, 2.4, 2.4); pot(0, 0, 0, 0.85, rnd.pick([C.violet, C.cream, C.tomato]), 10); b.cyl(0, 1, 0, 0.13, 0.1, 3, C.wood, 6); b.ball(0, 2.1, 0, 0.95, G.leaf3, { seg: 9 }); b.ball(0, 3.35, 0, 0.68, G.leaf, { seg: 8 }); b.ball(0, 4.25, 0, 0.42, G.leaf2, { seg: 8 }); } },
    ];
    const order = [0, 3, 4, 7, 1, 5, 6, 9, 3, 8, 11, 2, 0, 10, 4, 3, 1, 2, 6, 5, 11, 8]; let n = 0;
    lineRoad(k, 0.6, [1.2, 3], () => mods[order[n++ % order.length]], 2.5, SC);

    // ---- further in: striped flower fields, giant leaves, orchard ----
    let f = 0; fill(k, 17.5, 5, 30, 8, 8, (x, z) => {
      const kind = f++ % 5;
      if (kind === 3) { b.box(0, 0, 0, 7.4, 0.12, 7.4, G.soil, { b: 0 }); for (let i = 0; i < 4; i++) { b.box(-2.7 + i * 1.8, 0.1, 0, 1.1, 0.55, 7, G.leaf, { b: 0 }); b.box(-2.7 + i * 1.8, 0.55, 0, 1.2, 0.6, 7.1, [C.violet, 0xb794ff, G.pink, 0xb794ff][i], { b: 0.22 }); } }
      else if (kind === 0) { b.box(0, 0, 0, 7.6, 0.4, 7.6, G.plank, { b: 0.08 }); b.box(0, 0.36, 0, 7.1, 0.1, 7.1, G.leaf3, { b: 0 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) balls.push({ x: x - 2.55 + i * 1.7, y: 0.45, z: z - 2.55 + j * 1.7, r: 0.92, c: BLOOM[(i + f) % 6] }); }
      else if (kind === 1) { for (const s of [-2, 2]) { b.shadow(s, 0, 3, 3); b.cyl(s, 0, 0, 0.25, 0.2, 2.4, C.wood, 6); tuft(s, 3.4, 0, 1.8, G.leaf); tuft(s + 0.8, 2.9, 0.7, 1.1, G.leaf2); for (let i = 0; i < 5; i++) b.ball(s + Math.sin(i * 2.4) * 1.55, 2.7 + (i % 3) * 0.7, Math.cos(i * 2.4) * 1.55, 0.3, i % 2 ? C.tomato : G.sun, { seg: 5 }); } }
      else if (kind === 2) { b.shadow(0, 0, 5, 5); pot(0, 0, 0, 1.6, G.terra, 10); monstera(2.7, 5); }
      else for (let i = 0; i < 3; i++) sunflower(-2.4 + i * 2.4, (i % 2) * 1.5, 5.4 + (i % 2), 1.4, Math.floor(i * 1.3) * 0.4);
    });

    // ---- overhead: hanging baskets beside the road, rose arches, signs ----
    along(k, 25, 9, (i, s, hw) => { if (!openAbove(k, s)) return; for (const e of [-1, 1]) {
      const x = e * (hw + 0.9), y = 6.9 + ((i + (e > 0 ? 1 : 0)) % 3) * 0.5, c = BLOOM[(i * 2 + (e > 0 ? 3 : 0)) % 6]; b.box(x, y + 1.9, 0, 0.05, 5, 0.05, G.iron, { b: 0 }); for (let j = 0; j < 3; j++) b.tube([[x + Math.sin(j * 2.09) * 0.85, y + 0.5, Math.cos(j * 2.09) * 0.85], [x, y + 1.95, 0]], 0.03, C.plum, 3);
      b.lathe(x, y - 0.35, 0, [[0, 0], [0.55, 0.18], [0.9, 0.8]], 7, C.kraft); b.ball(x, y + 0.6, 0, 0.98, GREEN[i % 4], { seg: 6, sy: 0.55 });
      for (let j = 0; j < 6; j++) { const t = j * 1.047, r = 0.88; b.ball(x + Math.sin(t) * r, y + 0.6 - (j % 2) * 0.3, Math.cos(t) * r, 0.34, c, { seg: 5 }); }
    } });
    along(k, 120, 50, (_i, s, hw) => { if (!openAbove(k, s)) return; const R = hw + 1.7; // white arch with climbing roses
      for (const z of [-0.7, 0.7]) { const pts: number[][] = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; pts.push([Math.cos(t) * (R - 0.75), Math.sin(t) * (R - 0.75) * 0.92 - 0.2, z]); } b.tube(pts, 0.13, G.iron, 3); }
      for (let i = 0; i <= 30; i++) { const t = i / 30 * Math.PI; tuft(Math.cos(t) * (R + 0.2), Math.sin(t) * R * 0.92, Math.sin(i * 2.7) * 0.3, 0.98 + (i % 3) * 0.14, i % 3 ? G.leaf2 : G.leaf); }
      for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26 * Math.PI, e = i % 2 ? 1 : -1, r = R + ((i * 0.37) % 1 - 0.65) * 0.9; b.ball(Math.cos(t) * r, Math.sin(t) * r * 0.92, e * 0.85, 0.44, [G.pink, C.tomato, C.cream, G.pink][i % 4], { seg: 5 }); }
    });
    const T: [string, number, number][] = [['TRÄDGÅRD', G.leaf3, C.cream], ['VATTNA LAGOM', G.water, C.plum], ['OGRÄS 29:-', C.tomato, C.cream], ['HUMLOR FÖRST', G.sun, C.plum]];
    along(k, 92, 90, (i, s, hw) => { if (!openAbove(k, s) || inJump(k, s)) return; const [t, bg, fg] = T[i % 4]; board(k, (i % 2 ? 1 : -1) * hw * 0.35, 7.3, 0, 7.8, 1.9, a.board(t, bg, fg, 448, 110, fg), { frame: C.cream, two: true, hang: 5 }); });

    // ---- sky, glass and butterflies ----
    const SKY = new THREE.Color(garden.sky), dim = (m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>) => { m.onBeforeRender = (_r, scene) => { const g = scene.fog?.color; if (g) m.material.color.setRGB(g.r / SKY.r, g.g / SKY.g, g.b / SKY.b); }; k.group.add(m); return m; };
    const map = texture(2048, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, h * 0.35, 0, h * 0.97); g.addColorStop(0, '#5fb4ee'); g.addColorStop(0.6, '#9fd6f6'); g.addColorStop(1, '#d9f1fb'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 17; i++) { const x = (i * 127 + 50) % w, y = h * (0.69 + (i * 0.37 % 0.19)), s = 13 + i % 4 * 5; for (const o of [-w, 0, w]) for (const [col2, dy] of [['#d3ebf8', 4], ['#ffffff', 0]] as const) { c.fillStyle = col2; for (const [dx, r] of [[-1.7, 0.6], [-0.8, 0.95], [0.2, 1.25], [1.2, 0.85], [2, 0.5]]) { c.beginPath(); c.arc(x + o + dx * s, y + dy - r * s * 0.35, r * s, 0, 7); c.fill(); } } }
      for (const [col2, y, m] of [['#bfe3c0', 0.935, 3], ['#a3d596', 0.95, 5]] as const) { c.fillStyle = col2; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * (y - 0.016 * Math.sin(x / w * Math.PI * 2 * m + m) - 0.01 * Math.sin(x / w * Math.PI * 2 * (m * 2 + 1)))); c.lineTo(w, h); c.fill(); }
    });
    const skyMat = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }); skyMat.addEventListener('dispose', () => map.dispose());
    const dome = dim(new THREE.Mesh(new THREE.SphereGeometry(280, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), skyMat)); dome.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); dome.renderOrder = -10;
    dim(new THREE.Mesh(glass.build(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }))).renderOrder = 4;
    const N = 40, wing = new THREE.ShapeGeometry(new THREE.Shape([[0, -0.1], [0.35, -0.4], [0.55, -0.2], [0.42, 0.05], [0.75, 0.35], [0.6, 0.65], [0.25, 0.5], [0, 0.12]].map(p => new THREE.Vector2(p[0] * 1.5, p[1] * 1.5)))); wing.rotateX(-Math.PI / 2);
    const fly = new THREE.InstancedMesh(wing, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x333333 }), N * 2), M = new THREE.Matrix4(), R = new THREE.Matrix4(), home: number[][] = [];
    for (let i = 0; i < N; i++) { const s = i / N * track.length, e = track.at(s), o = (i % 2 ? 1 : -1) * (e.w + rnd.r(3, 6)); home.push([e.x + e.rx * o, rnd.r(2.6, 4.4), e.z + e.rz * o, rnd() * 6]); for (const j of [0, 1]) fly.setColorAt(i * 2 + j, col([C.violet, C.tomato, G.sun, C.white, G.pink][i % 5])); }
    fly.frustumCulled = false; k.group.add(fly);
    k.tick.push(t => {
      home.forEach(([x, y, z, o], i) => { const u = t * 0.55 + o, fl = 0.25 + 0.95 * Math.abs(Math.sin(t * 9 + o * 5));
        for (const j of [0, 1]) { M.makeRotationY(u + Math.PI / 2).setPosition(x + Math.sin(u) * 1.6, y + Math.sin(u * 2.3) * 0.5, z + Math.cos(u) * 1.6); M.multiply(R.makeRotationZ(j ? -fl : fl)); if (j) M.multiply(R.makeScale(-1, 1, 1)); fly.setMatrixAt(i * 2 + j, M); } });
      fly.instanceMatrix.needsUpdate = true;
    });
  },
};
