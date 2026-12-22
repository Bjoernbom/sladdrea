/** Visningsrundan: warm furnished rooms. */
import { C, mix, type Spot } from './kit';
import { along, board, lineRoad, outerWalls, speckle, type Module } from './common';
import { floorLamp, potPlant } from './props';
import type { Kit, Theme } from './road';

const WALLS = [0xf3c7a6, 0x8fc9b4, 0xe98f77, 0xb9a3e6, 0xf0d9a8, 0x6d5a94, 0xf6b9b0, 0x4f8f83];
const FAB = [C.tomato, C.violet, C.mint, C.mustard, C.coral, 0x5b3d7a, 0x2f7f72, 0xf3dcc0];
const NAMES = ['LÅNGSITT', 'SOVSNARK', 'TREBENTE', 'KUDDKRIG', 'HÖRNMYS', 'SKRUVLÖS', 'FIKABORD', 'DAMMSUG', 'STAPLA', 'TUPPLUR'];
const PRICES = ['1 295:-', '499:-', '2 995:-', '79:-', '895:-', '5 kr/st', '3 495:-', '149:-'];
const CATS: [string, number, number][] = [['SOFFOR', C.tomato, C.cream], ['SÄNGAR', C.violet, C.cream], ['KÖK', C.mint, C.plum], ['BELYSNING', C.mustard, C.plum], ['MATPLATS', C.coral, C.plum], ['ÅNGRA DIG HÄR', C.plum, C.cream], ['BARN', C.mint, C.plum], ['UTGÅNG? NEJ.', C.tomato, C.cream]];

export const showroom: Theme = {
  sky: 0xf0c9a0, near: 45, far: 190,
  hemi: [0xfff0dc, 0xc98d6a, 1.95], sun: [0xffe2b8, 1.5, 0.4, 1, -0.5],
  floor: { size: 8, draw: (c, w, h) => { // herringbone-ish planks
    c.fillStyle = '#b9804e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = ['#c48b57', '#b67b49', '#cb9561', '#ad7443'][(i * 3 + j * 5) % 4]; c.fillRect(i * w / 8 + 1.5, (j * h / 2 + (i % 2) * h / 4) % h, w / 8 - 3, h / 2 - 3); if ((i % 2) && j) c.fillRect(i * w / 8 + 1.5, -h / 4, w / 8 - 3, h / 2 - 3); }
  } },
  road: { size: 6, draw: (c, w, h) => { c.fillStyle = '#f2e4d0'; c.fillRect(0, 0, w, h); speckle(c, w, h, 420, ['#ecdcc6', '#f8efe0', '#ecd2bd'], 11); c.strokeStyle = '#e0cdb3'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.strokeRect(0, 0, w / 2, h / 2); c.strokeRect(w / 2, h / 2, w / 2, h / 2); } },
  shoulder: { size: 3, draw: (c, w, h) => { c.fillStyle = '#7d5a9c'; c.fillRect(0, 0, w, h); speckle(c, w, h, 5000, ['#8d69ad', '#6d4b8b', '#9776b6'], 6); } },
  edge: C.tomato, arrow: C.coral, curb: [C.tomato, C.cream],
  wall: { profile: [[0, 0], [-0.03, 0.42], [0.08, 0.66], [0.3, 0.74], [0.52, 0.66], [0.6, 0.42], [0.58, 0]], colors: [C.tomato, C.cream], seg: 3 },
  slab: C.cream, pillar: C.cream, slip: 'gravy', slow: 'rug', shadow: 0.55,
  ceiling: { y: 11.5, tex: { size: 9, draw: (c, w, h) => { c.fillStyle = '#6a4560'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a5270'; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#5a3852'; for (let i = 1; i < 4; i++) { c.fillRect(i * w / 4 - 5, 0, 10, h); c.fillRect(0, i * h / 4 - 5, w, 10); } c.fillStyle = '#ffe9c4'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.beginPath(); c.arc(x * w + w / 8, y * h + h / 8, 26, 0, 7); c.fill(); } } } },
  stickers: [[0.02, 'FÖLJ PILARNA'], [0.485, 'GENVÄG SAKNAS'], [0.885, 'SNART FRAMME*']],
  decorate(k) {
    const { b, a, rnd } = k;
    const priceTag = (x: number, y: number, z: number, ry = 0, s = 1) => board(k, x, y, z, 1.15 * s, 0.86 * s, a.price(rnd.pick(NAMES), rnd.pick(PRICES)), { ry, frame: C.plum });
    const pillow = (x: number, y: number, z: number, c: number, rz = 0) => b.box(x, y, z, 0.62, 0.55, 0.22, c, { rx: -0.25, rz, b: 0.09 });
    const sofa = (x: number, z: number, w: number, c: number, ry = 0) => b.at(x, 0.08, z, ry, () => {
      const d = mix(c, C.plum, 0.22);
      b.box(0, 0.16, 0, w, 0.42, 1.25, d); b.box(0, 0.4, -0.5, w, 0.95, 0.36, c, { b: 0.13, rx: -0.08 });
      for (const s of [-1, 1]) b.box(s * (w / 2 - 0.16), 0.16, 0.04, 0.38, 0.78, 1.3, c, { b: 0.13 });
      const n = Math.max(1, Math.round((w - 0.7) / 1)), q = (w - 0.72) / n;
      for (let i = 0; i < n; i++) b.box(-w / 2 + 0.36 + q * (i + 0.5), 0.55, 0.1, q - 0.04, 0.26, 1, mix(c, C.cream, 0.16), { b: 0.08 });
      pillow(-w / 2 + 0.75, 0.8, -0.12, rnd.pick(FAB), 0.15); pillow(w / 2 - 0.75, 0.8, -0.12, rnd.pick(FAB), -0.2);
    });
    const table = (x: number, z: number, w: number, h: number, d: number, c: number) => { b.box(x, 0.08 + h - 0.1, z, w, 0.1, d, c, { b: 0.03 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(x + sx * (w / 2 - 0.12), 0.08, z + sz * (d / 2 - 0.12), 0.09, h - 0.1, 0.09, mix(c, C.plum, 0.4), { b: 0 }); };
    const chair = (x: number, z: number, c: number, ry: number) => b.at(x, 0.08, z, ry, () => { b.box(0, 0.45, 0, 0.55, 0.12, 0.55, c, { b: 0.04 }); b.box(0, 0.55, -0.24, 0.55, 0.62, 0.1, c, { b: 0.04, rx: -0.1 }); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) b.box(sx, 0, sz, 0.06, 0.45, 0.06, C.wood, { b: 0 }); });
    const shelf = (x: number, z: number, w: number, h: number, c: number) => {
      b.box(x, 0.08, z - 0.16, w, h, 0.05, mix(c, C.plum, 0.35), { b: 0 });
      for (const s of [-1, 1]) b.box(x + s * w / 2, 0.08, z, 0.07, h, 0.4, c, { b: 0 });
      const n = Math.round(h / 0.62);
      for (let i = 0; i <= n; i++) b.box(x, 0.08 + i * (h - 0.06) / n, z, w, 0.07, 0.4, c, { b: 0 });
      for (let i = 0; i < n; i++) { let p = -w / 2 + 0.14; while (p < w / 2 - 0.3) { const t = rnd.r(0.12, 0.38), q = rnd.r(0.22, 0.45); if (rnd.chance(0.75)) b.box(x + p + t / 2, 0.14 + i * (h - 0.06) / n, z + 0.02, t - 0.03, q, 0.26, rnd.pick(FAB), { b: 0 }); p += t; } }
    };
    const picture = (x: number, y: number, z: number, i: number) => {
      const r = a.rect('pic' + i, 160, 200, (c, w, h) => {
        const p = ['#ff5a36', '#3ed6a8', '#9b6bff', '#f2b632', '#ff8a6b', '#3b1b4a'];
        c.fillStyle = '#fff4e0'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = p[i % 6]; c.beginPath(); c.arc(w * .5, h * .38, 48, 0, 7); c.fill();
        c.fillStyle = p[(i + 2) % 6]; c.beginPath(); c.moveTo(14, h - 14); c.lineTo(w * (.35 + i * .06), h * .45); c.lineTo(w - 14, h - 14); c.fill(); c.fillStyle = p[(i + 5) % 6]; c.fillRect(14, h - 40, w - 28, 26);
      });
      b.box(x, y, z, 1.04, 1.28, 0.08, C.plum, { b: 0 }); b.sign(x, y + 0.64, z + 0.05, 0.92, 1.16, r);
    };
    const pendant = (x: number, y: number, z: number, c: number, r = 0.55) => { b.box(x, y + r * 0.9, z, 0.05, 11.4 - y - r, 0.05, C.plum, { b: 0 }); b.lathe(x, y, z, [[r, 0], [r * 0.9, r * 0.45], [r * 0.25, r], [0, r]], 12, c); b.lathe(x, y + 0.02, z, [[0, 0], [r * 0.94, 0]], 12, 0xfff0c8, { glow: true }); };

    const kinds = ['living', 'bed', 'kitchen', 'dining', 'office', 'living', 'cosy'] as const;
    let turn = 0;
    const room = (w: number, d: number): Module => ({ w, d, draw: () => {
      const kind = kinds[turn++ % kinds.length], wc = WALLS[(turn * 3) % WALLS.length], fl = rnd.pick([0xe9c79c, 0x9c6a48, 0xd8d2e8, 0xf1e0c8, 0xb4d8c8]), z0 = -d / 2;
      b.box(0, 0, 0, w, 0.08, d, fl, { b: 0 });
      b.box(0, 0, z0 + 0.13, w, 3.5, 0.26, wc, { b: 0.05 }); b.box(0, 0.08, z0 + 0.29, w, 0.24, 0.06, C.cream, { b: 0 });
      const sd = turn % 2 ? 1 : -1; b.box(sd * (w / 2 - 0.13), 0, -0.7, 0.26, 2.5, d - 1.6, mix(wc, C.cream, 0.25), { b: 0.05 });
      b.pool(0, 0.6, 3.6, 0xffc98a, 0.45, 0.11);
      const f = rnd.pick(FAB), x = -sd * 0.3;
      if (kind === 'living') {
        b.box(x, 0.08, 0.6, w * 0.6, 0.05, d * 0.5, rnd.pick(FAB), { b: 0 }); sofa(x, z0 + 1.35, 3.4, f); table(x, 0.9, 1.5, 0.5, 0.8, C.oak); b.cyl(x + 0.2, 0.56, 0.9, 0.12, 0.15, 0.24, C.tomato, 8);
        floorLamp(b, x + 2.4 * -sd, z0 + 1, 2.3, C.coral); picture(x - 0.7, 1.75, z0 + 0.3, turn % 6); picture(x + 0.7, 1.75, z0 + 0.3, (turn + 3) % 6); potPlant(b, sd * (w / 2 - 0.9), 1.6, 0.9, C.tomato, 0.08);
      } else if (kind === 'bed') {
        b.box(x, 0.08, 0.3, 2.9, 0.42, 3.4, C.wood, { b: 0.08 }); b.box(x, 0.4, 0.35, 2.7, 0.4, 3.2, C.cream, { b: 0.14 }); b.box(x, 0.5, 0.85, 2.84, 0.4, 2.3, f, { b: 0.15 }); b.box(x, 0.1, z0 + 0.55, 3.1, 1.65, 0.22, mix(f, C.plum, 0.35), { b: 0.1 });
        for (const s of [-0.68, 0.68]) b.box(x + s, 0.74, -0.85, 1.1, 0.32, 0.7, C.white, { b: 0.13, rx: 0.2 });
        for (const s of [-1, 1]) { b.box(x + s * 2.05, 0.08, z0 + 0.8, 0.7, 0.6, 0.6, C.oak, { b: 0.05 }); b.cyl(x + s * 2.05, 0.68, z0 + 0.8, 0.12, 0.05, 0.3, C.plum, 8); b.lathe(x + s * 2.05, 0.95, z0 + 0.8, [[0.32, 0], [0.18, 0.36], [0, 0.36]], 10, 0xffdf9e, { glow: true }); }
        picture(x, 2, z0 + 0.3, turn % 6);
      } else if (kind === 'kitchen') {
        for (let i = 0; i < 4; i++) { const q = -w / 2 + 1.1 + i * 1.35; b.box(q, 0.08, z0 + 0.7, 1.3, 1, 0.85, f, { b: 0.05 }); b.box(q, 0.72, z0 + 1.15, 0.6, 0.06, 0.06, C.cream, { b: 0 }); if (i !== 1) { b.box(q, 2.05, z0 + 0.5, 1.3, 1, 0.5, mix(f, C.cream, 0.3), { b: 0.05 }); } }
        b.box(-w / 2 + 3.1, 1.08, z0 + 0.72, 5.5, 0.09, 0.95, C.cream, { b: 0 }); b.box(-w / 2 + 2.45, 2.0, z0 + 0.6, 1, 0.3, 0.7, C.steel); b.box(-w / 2 + 2.45, 2.3, z0 + 0.5, 0.45, 1.1, 0.4, C.steel);
        b.box(-w / 2 + 2.45, 0.3, z0 + 1.14, 0.9, 0.55, 0.05, C.dark, { b: 0 }); b.cyl(-w / 2 + 2.6, 1.17, z0 + 0.7, 0.24, 0.24, 0.3, C.tomato, 10);
        b.box(0.2, 0.08, 1.1, 2.6, 0.92, 1, C.cream, { b: 0.08 }); b.box(0.2, 1, 1.1, 2.9, 0.1, 1.2, C.wood, { b: 0.03 }); for (const s of [-0.7, 0.7]) { b.cyl(0.2 + s, 0.08, 2.2, 0.06, 0.06, 0.65, C.plum, 6); b.cyl(0.2 + s, 0.7, 2.2, 0.28, 0.28, 0.12, C.mustard, 10); }
        for (let i = 0; i < 3; i++) b.ball(-0.1 + i * 0.25, 1.2, 1.1, 0.14, [C.tomato, C.mustard, C.leaf2][i], { seg: 6 });
      } else if (kind === 'dining') {
        b.cyl(x, 0.08, 0.2, 2.2, 2.2, 0.04, mix(f, C.cream, 0.4), 18); table(x, 0.2, 2.8, 0.85, 1.3, C.oak);
        for (const s of [-0.8, 0.8]) { chair(x + s, 1.3, f, Math.PI); chair(x + s, -0.85, f, 0); } for (const s of [-0.8, 0, 0.8]) b.cyl(x + s, 0.94, 0.25, 0.2, 0.24, 0.05, C.white, 10);
        shelf(x - 1.6, z0 + 0.5, 2, 2.4, C.wood); picture(x + 1.1, 1.7, z0 + 0.3, turn % 6);
      } else if (kind === 'office') {
        table(x, z0 + 1.1, 2.4, 0.85, 0.9, C.cream); b.box(x, 0.94, z0 + 0.95, 1.1, 0.72, 0.1, C.plum, { b: 0.03 }); b.box(x, 1.02, z0 + 1.02, 0.96, 0.56, 0.04, 0x9ff5da, { glow: true, b: 0 }); chair(x, 0.35, f, Math.PI - 0.4);
        shelf(-sd * (w / 2 - 1.2), z0 + 0.5, 1.7, 2.9, C.oak); potPlant(b, sd * (w / 2 - 1), 0.9, 1, C.mint, 0.08); b.cyl(x, 0.08, 1.3, 1.5, 1.5, 0.04, f, 16);
      } else {
        sofa(x - 1.5, z0 + 1.5, 1.7, f, 0.35); sofa(x + 1.4, z0 + 1.5, 1.7, rnd.pick(FAB), -0.35); b.cyl(x, 0.08, 0.7, 0.55, 0.55, 0.42, C.wood, 12); shelf(x, z0 + 0.5, 1.6, 3, C.cream);
        for (let i = 0; i < 4; i++) b.box(sd * (w / 2 - 1.2), 0.08 + i * 0.28, 1.7, 0.95, 0.28, 0.95, FAB[(turn + i) % 8], { ry: i * 0.4, b: 0.1 });
      }
      priceTag(-sd * (w / 2 - 0.9), 0.08, d / 2 - 0.35, 0.25 * sd);
    } });
    const extras: ((p: Spot) => void)[] = [
      () => { b.shadow(0, 0, 2, 2); b.cyl(0, 0, 0, 0.95, 0.95, 0.5, C.plum, 14); for (let i = 0; i < 9; i++) b.box(Math.sin(i * 2.2) * 0.35, 0.5 + i * 0.26, Math.cos(i * 2.2) * 0.35, 0.95, 0.32, 0.95, FAB[i % 8], { ry: i * 0.7, b: 0.12 }); },
      () => { b.shadow(0, 0, 1.8, 1.8); potPlant(b, 0, 0, 1.8, rnd.pick([C.tomato, C.violet, C.mint])); },
      () => { b.shadow(0, 0, 2, 1.4); for (const s of [-0.65, 0, 0.65]) floorLamp(b, s, s * 0.4, 2.4 + s, rnd.pick(FAB)); b.pool(0, 0.5, 3, 0xffb870, 0.6); },
      () => { b.shadow(0, 0, 1.6, 0.6); for (const q of [-0.6, 0.6]) b.cyl(q, 0, 0, 0.07, 0.07, 1.6, C.plum, 6); priceTag(0, 1.4, 0, 0, 1.6); },
    ];
    lineRoad(k, 0.35, [0.3, 0.8], () => { if (rnd.chance(0.2)) { const e = rnd.pick(extras); return { w: 2.2, d: 2.2, draw: e }; } return room(8, 6); }, 2.5, 1.55);

    // hanging category signs and clusters of lamps, all above 7 m
    let ci = 0;
    along(k, 52, 22, (i, _s, hw) => {
      const [t, bg, fg] = CATS[ci++ % CATS.length], r = a.board(t, bg, fg, 448, 112, fg);
      board(k, i % 2 ? hw * 0.45 : -hw * 0.45, 7.1, 0, 8, 2, r, { frame: C.cream, two: true, hang: 2.2 });
    });
    along(k, 26, 9, (i, _s, hw) => { for (const q of [-1, 1]) pendant(q * (hw + 0.4), 6.8 + ((i + (q > 0 ? 1 : 0)) % 3) * 0.5, 0, [C.tomato, C.mint, C.mustard, C.violet][(i + (q > 0 ? 2 : 0)) % 4], 1.05); });
    along(k, 13, 3, (_i, _s, hw) => b.box(0, 10.7, 0, hw * 2 + 14, 0.45, 0.4, 0x8a5f80, { b: 0 }));
    outerWalls(k, 34, 11.6, 0xf0c39a, 0xf7dcbc, C.tomato);
  },
};
export type { Kit };
