/** Köttbullekröken: checkerboard, trays, gravy. */
import { C, css, fitText, mix } from './kit';
import { along, board, fill, lineRoad, outerWalls, speckle, type Module } from './common';
import { potPlant } from './props';
import type { Theme } from './road';

const TEAL = 0x1f6d66, BROWN = 0x8a4a26, GRAVY = 0xa9602f;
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
  wall: { profile: [[0.1, 0], [0.1, 0.45], [-0.06, 0.5], [-0.12, 0.62], [-0.02, 0.76], [0.4, 0.76], [0.5, 0.62], [0.42, 0.5], [0.42, 0]], colors: [0xd9dde6, 0xd9dde6, C.tomato, C.tomato], seg: 2 },
  slab: C.cream, pillar: C.cream, slip: 'gravy', slow: 'rug', shadow: 0.5,
  ceiling: { y: 11.5, tex: { size: 8, draw: (c, w, h) => { c.fillStyle = '#2a7a70'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#328579' : '#256d65'; c.fillRect(i * w / 6, 0, w / 6 - 8, h); } c.fillStyle = '#1c564f'; c.fillRect(0, 0, w, 18); } } },
  stickers: [[0.02, 'TA EN BRICKA'], [0.655, 'SÅS PÅ GOLVET'], [0.905, 'FRI PÅFYLLNING']],
  decorate(k) {
    const { b, a, rnd } = k;
    const plate = (x: number, y: number, z: number, r: number, balls: number, c = C.white) => {
      b.lathe(x, y, z, [[0, 0], [r * 0.6, 0], [r, r * 0.16], [r * 0.93, r * 0.17], [r * 0.6, r * 0.06], [0, r * 0.06]], r > 0.8 ? 16 : 9, c);
      b.lathe(x, y + r * 0.07, z, [[r * 0.62, 0], [r * 0.5, r * 0.05], [0, r * 0.07]], r > 0.8 ? 12 : 7, GRAVY, { smooth: true });
      for (let i = 0; i < balls; i++) { const q = i * 2.4, l = i ? r * (0.2 + 0.09 * (i % 3)) : 0; b.ball(x + Math.sin(q) * l, y + r * (0.24 + (i % 5 === 0 ? 0.2 : 0)), z + Math.cos(q) * l, r * 0.19, i % 2 ? BROWN : 0x9a5630, { seg: r > 0.8 ? 9 : 4 }); }
      if (r > 0.8) { b.ball(x + r * 0.42, y + r * 0.2, z + r * 0.36, r * 0.2, 0xd6203f, { seg: 8, sy: 0.6 }); b.ball(x - r * 0.45, y + r * 0.2, z + r * 0.2, r * 0.26, 0xffe6a0, { seg: 8, sy: 0.7 }); }
    };
    const mug = (x: number, y: number, z: number, s: number, c: number) => { b.cyl(x, y, z, 0.1 * s, 0.12 * s, 0.24 * s, c, 8); b.tube([[x + 0.1 * s, y + 0.05 * s, z], [x + 0.2 * s, y + 0.08 * s, z], [x + 0.2 * s, y + 0.18 * s, z], [x + 0.1 * s, y + 0.2 * s, z]], 0.025 * s, c, 4); };
    const tray = (x: number, y: number, z: number, ry: number) => b.at(x, y, z, ry, () => { b.box(0, 0, 0, 0.95, 0.05, 0.65, rnd.pick([C.tomato, C.mint, C.mustard]), { b: 0 }); plate(-0.15, 0.05, 0, 0.27, 4); mug(0.32, 0.05, -0.12, 1, C.cream); });
    const chair = (x: number, z: number, ry: number, c: number) => b.at(x, 0, z, ry, () => { b.cyl(0, 0.46, 0, 0.32, 0.34, 0.1, c, 10); b.box(0, 0.6, -0.28, 0.6, 0.55, 0.08, c, { b: 0.03, rx: -0.12 }); for (const q of [-0.2, 0.2]) { b.box(q, 0, 0.2, 0.06, 0.46, 0.06, C.wood, { b: 0 }); b.box(q, 0, -0.22, 0.06, 0.7, 0.06, C.wood, { b: 0 }); } });
    const round = (): Module => ({ w: 4, d: 4, draw: () => {
      const c = rnd.pick([C.tomato, C.mustard, C.mint, C.coral]); b.shadow(0, 0, 3.6, 3.6);
      b.cyl(0, 0, 0, 0.55, 0.4, 0.08, C.plum, 12); b.cyl(0, 0, 0, 0.1, 0.1, 0.9, C.plum, 6); b.cyl(0, 0.88, 0, 1.15, 1.15, 0.1, C.cream, 18);
      for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.5; chair(Math.sin(q) * 1.5, Math.cos(q) * 1.5, q + Math.PI, c); } tray(-0.45, 0.98, 0.2, 0.4); tray(0.45, 0.98, -0.2, 2.6);
      b.lathe(0, 0.98, -0.1, [[0.09, 0], [0.09, 0.2], [0.03, 0.34], [0, 0.34]], 8, C.tomato);
    } });
    const booth = (): Module => ({ w: 5.6, d: 3.4, draw: () => {
      const c = rnd.pick([C.tomato, TEAL, C.violet, C.coral]); b.shadow(0, 0, 5.4, 3.2);
      for (const s of [-1, 1]) { b.box(s * 1.8, 0, 0, 1.1, 0.55, 2.9, mix(c, C.plum, 0.25), { b: 0.08 }); b.box(s * 1.75, 0.5, 0, 1.05, 0.22, 2.8, c, { b: 0.08 }); b.box(s * 2.4, 0.3, 0, 0.36, 1.6, 3, c, { b: 0.13 }); b.box(s * 2.4, 1.86, 0, 0.42, 0.12, 3.05, C.oak, { b: 0.04 }); }
      b.box(0, 0.82, 0, 1.8, 0.1, 2.7, C.cream, { b: 0.04 }); b.cyl(0, 0, 0, 0.12, 0.12, 0.82, C.plum, 6); tray(0, 0.92, 0.7, 1.57); tray(0, 0.92, -0.6, -1.57); potPlant(b, 0, -1.1, 0.35, C.mint, 0.92);
    } });
    const counter = (): Module => ({ w: 7.6, d: 3.2, draw: () => {
      const m = rnd.pick(MENU), z = 0.5; b.shadow(0, 0, 7.4, 3);
      b.box(0, 0, z, 7.2, 1.05, 1.2, TEAL, { b: 0.08 }); for (let i = 0; i < 9; i++) b.box(-3.2 + i * 0.8, 0.12, z + 0.62, 0.55, 0.75, 0.04, i % 2 ? C.cream : C.coral, { b: 0 }); b.box(0, 1.05, z, 7.4, 0.12, 1.4, C.steel, { b: 0.04 }); b.box(0, 0.86, z + 0.95, 7.2, 0.06, 0.5, C.steel, { b: 0 });
      for (let i = 0; i < 4; i++) { const x = -2.6 + i * 1.75; b.box(x, 1.17, z, 1.4, 0.1, 0.9, C.steel, { b: 0 }); if (i % 2) for (let j = 0; j < 7; j++) b.ball(x - 0.45 + (j % 4) * 0.3, 1.36 + (j > 3 ? 0.16 : 0), z + (j % 2 - 0.5) * 0.35, 0.18, j % 2 ? BROWN : 0x9a5630, { seg: 5 }); else b.ball(x, 1.25, z, 0.55, i ? 0xffe6a0 : GRAVY, { seg: 10, sy: 0.45 }); b.box(x, 2.05, z, 1.4, 0.14, 0.7, C.plum, { b: 0 }); b.box(x, 2.02, z, 1.2, 0.03, 0.4, 0xffb45e, { glow: true, b: 0 }); }
      for (const s of [-3.5, 3.5]) b.box(s, 1.1, z - 0.4, 0.12, 2, 0.12, C.plum, { b: 0 });
      b.box(0, 0, -1.4, 7.4, 4.6, 0.25, C.cream, { b: 0.05 }); b.box(0, 0.9, -1.24, 7.4, 0.12, 0.1, C.tomato, { b: 0 });
      const r = a.rect('menu' + m[0], 512, 200, (c, w, h) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.mustard); fitText(c, m[0], w / 2, 40, w - 40, 50); c.fillStyle = css(C.cream); c.textAlign = 'left'; m.slice(1).forEach((t, i) => fitText(c, t, 26, 92 + i * 42, w - 50, 32, 700)); });
      b.sign(0, 3.5, -1.24, 5.2, 2.03, r); b.pool(0, 1.4, 4, 0xffb060, 0.4, 0.1);
    } });
    const MENU = [['VARMT', 'Köttbullar 8 st ........ 49:-', 'Köttbullar 80 st ...... 399:-', 'Gravitationssås ........ 12:-'], ['KALLT', 'Räkmacka, hög ........ 89:-', 'Sallad (dekor) .......... 25:-', 'Lingon, oändligt ......... 5:-'], ['SÖTT', 'Kladdkaka, kladdig ... 35:-', 'Bulle, dagens ............ 15:-', 'Bulle, gårdagens ........ 3:-']];
    const giants: Module[] = [
      { w: 5.4, d: 5.4, draw: () => { b.shadow(0, 0, 5.2, 5.2); b.cyl(0, 0, 0, 2.1, 1.7, 0.8, TEAL, 18); b.cyl(0, 0.8, 0, 1.85, 1.85, 0.16, C.cream, 18); plate(0, 0.96, 0, 2.5, 13); b.box(1.2, 2, -0.6, 0.12, 2.6, 0.12, C.plum, { rz: -0.2, b: 0 }); b.prism(1.85, 4.2, -0.6, [[0, 0.9], [1.7, 0.45], [0, 0]], 0.1, C.tomato, { rz: -0.2 }); } },
      { w: 2.6, d: 2.6, draw: () => { b.shadow(0, 0, 2.4, 2.4); b.lathe(0, 0, 0, [[0, 0], [1, 0.05], [1.05, 0.4], [1.05, 2.4], [0.45, 3.4], [0.42, 3.9], [0, 3.95]], 16, C.tomato, { smooth: true }); b.cyl(0, 3.75, 0, 0.5, 0.45, 0.6, C.cream, 12); b.cyl(0, 0.9, 0, 1.08, 1.08, 1.1, C.cream, 16); b.sign(0, 1.45, 1.1, 1.3, 0.65, a.board('SÅS', C.cream, C.tomato, 192, 96)); } },
      { w: 3, d: 2.4, draw: () => { b.shadow(0, 0, 2.8, 2.2); const s = 6; mug(-0.1, 0, 0, s, C.violet); b.cyl(-0.1, 1.38, 0, 0.66, 0.66, 0.04, 0x5a2d18, 14); for (let i = 0; i < 3; i++) b.tube([[-0.4 + i * 0.3, 1.6, 0], [-0.3 + i * 0.3, 2, 0], [-0.45 + i * 0.3, 2.4, 0], [-0.32 + i * 0.3, 2.8, 0]], 0.07, C.cream, 5, { glow: true }); } },
      { w: 2.6, d: 2.6, draw: () => { b.shadow(0, 0, 2.2, 2.2); potPlant(b, 0, 0, 2, rnd.pick([C.tomato, C.mustard, C.violet])); } },
      { w: 3.4, d: 1.8, draw: () => { b.shadow(0, 0, 3.2, 1.6); for (const q of [-1.4, 1.4]) b.box(q, 0, 0, 0.12, 2.3, 1.2, C.steel, { b: 0 }); for (let i = 0; i < 5; i++) { b.box(0, 0.3 + i * 0.42, 0, 2.8, 0.06, 1.1, [C.tomato, C.mint, C.mustard][i % 3], { b: 0 }); for (const q of [-0.8, 0, 0.8]) if (rnd.chance(0.7)) b.lathe(q, 0.36 + i * 0.42, 0, [[0, 0], [0.22, 0], [0.34, 0.08], [0, 0.05]], 8, C.white); } } },
    ];
    let turn = 0;
    lineRoad(k, 0.4, [0.4, 1.2], () => { turn++; return turn % 4 === 0 ? counter() : turn % 4 === 2 ? giants[(turn >> 2) % giants.length] : rnd.chance(0.5) ? booth() : round(); }, 2.5, 1.4);
    fill(k, 10, 9, 20, 5.4, 5.4, () => { const c = rnd.pick([C.tomato, C.mustard, C.mint, C.coral]); b.cyl(0, 0, 0, 0.5, 0.12, 1.2, C.plum, 6); b.cyl(0, 1.2, 0, 1.6, 1.6, 0.14, C.cream, 10); for (const [x, z] of [[0, 2], [0, -2], [2, 0], [-2, 0]]) { b.box(x, 0, z, 0.8, 0.7, 0.8, c, { b: 0 }); b.box(x * 1.2, 0.7, z * 1.2, x ? 0.14 : 0.8, 0.8, z ? 0.14 : 0.8, c, { b: 0 }); } });

    along(k, 13, 4, (i, _s, hw) => { for (const q of [-1, 1]) { const x = q * (hw + 0.8), y = 6.6 + (i % 2) * 0.5, c = [C.mint, C.tomato, C.mustard][i % 3]; b.box(x, y + 0.8, 0, 0.05, 11 - y - 0.4, 0.05, C.plum, { b: 0 }); b.lathe(x, y, 0, [[1, 0], [0.95, 0.35], [0.6, 0.75], [0, 0.9]], 12, c, { smooth: true }); b.lathe(x, y + 0.04, 0, [[0, 0], [0.94, 0]], 12, 0xfff0c8, { glow: true }); b.pool(x, 0, 3.4, 0xffc080, 0.35, 0.08); } });
    const H: [string, number, number][] = [['KÖTTBULLAR', C.tomato, C.cream], ['MER KÖTTBULLAR', C.plum, C.cream], ['SÅS TILL ALLT', C.mustard, C.plum], ['BRICKRETUR', C.mint, C.plum], ['HÄR ÄR KÖN', C.violet, C.cream], ['EFTERRÄTT FÖRST', C.coral, C.plum]];
    along(k, 56, 24, (i, _s, hw) => { const [t, bg, fg] = H[i % H.length]; board(k, i % 2 ? hw * 0.4 : -hw * 0.4, 7.1, 0, 8.6, 1.95, a.board(t, bg, fg, 512, 116, fg), { frame: C.cream, two: true, hang: 2.4 }); });
    along(k, 14, 11, (_i, _s, hw) => b.box(0, 10.9, 0, hw * 2 + 16, 0.4, 0.5, 0x17463f, { b: 0 }));
    void speckle;
    outerWalls(k, 30, 11.6, 0xf2795c, 0xf7e9d0, C.plum);
  },
};
