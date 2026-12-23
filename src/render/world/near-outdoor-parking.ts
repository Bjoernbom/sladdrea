/** Around Parkeringskaos: everybody has bought too much and nobody can find the car. */
import { type Builder, C, css, mix, type Spot } from './kit';
import { board } from './common';
import { fir } from './props';
import type { Kit } from './road';
import { armchair, arrow, fireBasket, flames, flicker, heap, label, near, person, SNOW, sofa, tilt, type Bend, type Look, type Root, type Scene, type Who } from './near-outdoor';

const COATS = [C.tomato, 0x2f8f86, C.violet, C.mustard, 0xb8476b, 0x5a7bd0], HATS = [C.mustard, C.tomato, C.mint, C.violet, C.cream], K2 = 0xd8ab7a, K3 = 0xb98655, GLASS = 0x232a4e;
const who = (i: number, o: Partial<Who> = {}): Who => ({ coat: COATS[i % 6], hat: HATS[(i * 3 + 1) % 5], ...o });

/** Estate car, front = +z, 4.3 long. boot = how far the tailgate is open. */
function estate(b: Builder, c: number, o: { boot?: number; snow?: boolean; lit?: boolean; cheap?: boolean } = {}) {
  b.box(0, 0.34, 0, 1.86, 0.72, 4.3, c, { b: 0.16 }); b.box(0, 1.02, -0.4, 1.62, 0.7, 2.9, GLASS, { b: o.cheap ? 0 : 0.12 }); b.box(0, 1.66, -0.4, 1.66, 0.14, 2.7, mix(c, C.plum, 0.25), { b: 0 });
  for (const e of [-1, 1]) { for (const z of [-1.3, 1.35]) b.cyl(e * 0.93 - 0.12, 0.36, z, 0.36, 0.36, 0.24, C.dark, 7, { rz: -Math.PI / 2 }); for (const z of [-1.75, -0.35, 0.95]) b.box(e * 0.8, 1.02, z, 0.08, 0.68, 0.12, mix(c, C.plum, 0.25), { b: 0 });
    b.box(e * 0.62, 0.68, 2.15, 0.38, 0.2, 0.06, o.lit ? 0xfff2c8 : 0xcdd4f0, { glow: true, b: 0 }); b.box(e * 0.7, 0.66, -2.15, 0.26, 0.24, 0.06, 0xe0304a, { glow: true, b: 0 }); }
  b.box(0, 0.36, 2.16, 1.9, 0.16, 0.08, C.steel, { b: 0 }); b.box(0, 0.5, -2.17, 0.62, 0.17, 0.03, C.cream, { b: 0 });
  if (o.snow) { b.box(0, 1.8, -0.4, 1.6, 0.2, 2.6, SNOW, { b: 0.08 }); b.box(0, 1.04, 1.5, 1.5, 0.12, 1, SNOW, { b: 0 }); }
  if (o.boot) tilt(b, 0, 1.74, -1.8, o.boot, 0, 0, () => { b.box(0, -0.75, -0.06, 1.62, 0.8, 0.1, mix(c, C.plum, 0.25), { b: 0 }); b.box(0, -0.6, -0.12, 1.3, 0.45, 0.04, GLASS, { b: 0 }); });
  b.shadow(0, 0, 2.2, 4.6);
}
const strap = (b: Builder, y0: number, y1: number, z: number) => { for (const e of [-1, 1]) b.box(e * 0.84, y0, z, 0.05, y1 - y0, 0.12, C.tomato, { b: 0, rz: -e * 0.04 }); b.box(0, y1, z, 1.7, 0.05, 0.12, C.tomato, { b: 0 }); };
/** What people think fits on a roof. Starts at y = 1.8. */
const LOADS: ((b: Builder) => void)[] = [
  b => { sofa(b, 0, 1.8, -0.4, Math.PI / 2, C.violet, C.coral); tilt(b, 0, 2.6, -0.5, 0.12, 0, 0.06, () => { b.box(0, 0, 0, 1.3, 2.5, 0.75, C.oak, { b: 0.04 }); for (const e of [-1, 1]) { b.box(e * 0.32, 0.12, 0.39, 0.58, 2.26, 0.05, C.cream, { b: 0 }); b.box(e * 0.08, 1.2, 0.44, 0.06, 0.3, 0.06, C.plum, { b: 0 }); } armchair(b, 0, 2.5, 0, 0.5, C.mustard, C.cream); }); b.cyl(0.2, 6.2, -0.4, 0.04, 0.04, 0.9, C.plum, 4); b.lathe(0.2, 6.9, -0.4, [[0.42, 0], [0.24, 0.5], [0, 0.5]], 8, C.tomato, { glow: true }); },
  b => { let y = 1.8; for (let i = 0; i < 7; i++) { const w = 1.6 - (i % 3) * 0.18, h = 0.45 + (i % 2) * 0.28; b.box(Math.sin(i * 1.9) * 0.14, y, -0.4, w, h, 2.5 - (i % 3) * 0.35, [C.kraft, K2, K3][i % 3], { b: 0, ry: Math.sin(i * 2.3) * 0.12, rz: Math.sin(i * 1.3) * 0.03 }); y += h; } strap(b, 1.8, 3.4, 0.2); b.lathe(0, y, -0.4, [[0.3, 0], [0.42, 0.5], [0, 0.5]], 8, C.coral); for (let i = 0; i < 5; i++) b.lathe(0, y + 0.45, -0.4, [[0.16, 0], [0.1, 0.9], [0, 1.15]], 4, i % 2 ? C.leaf : C.leaf2, { rz: Math.sin(i * 1.3) * 0.7, rx: Math.cos(i * 1.3) * 0.7 }); },
  b => { for (let i = 0; i < 5; i++) b.cyl((i % 3 - 1) * 0.5 + (i > 2 ? 0.25 : 0), 2.05 + (i > 2 ? 0.42 : 0), -2.4 - (i % 2) * 0.3, 0.25, 0.25, 4.6 + (i % 2) * 0.6, [C.violet, C.coral, C.mint, C.mustard, C.tomato][i], 7, { rx: Math.PI / 2 }); strap(b, 1.8, 2.85, 0.4); tilt(b, 0, 2.9, -0.6, -0.1, 0, -0.05, () => { b.box(0, 0, 0, 1.7, 3, 0.35, C.cream, { b: 0.1 }); b.box(0, 0.1, 0.2, 1.6, 1.9, 0.14, C.mint, { b: 0.05 }); b.box(0, 2.25, 0.22, 1.2, 0.55, 0.2, SNOW, { b: 0.07 }); b.ball(0, 2.45, 0.38, 0.22, 0xf0bd98, { seg: 7 }); b.lathe(0, 2.6, 0.36, [[0.24, 0], [0, 0.55]], 6, C.tomato, { rz: 0.4 }); }); }, // the bed is occupied
  b => { tilt(b, 0, 2.3, 1.9, -Math.PI / 2, 0, 0, () => fir(b, 0, 0, 1.25, false, 7)); for (const z of [-1, 0.4]) strap(b, 1.8, 2.9, z); armchair(b, 0, 2.95, -0.9, 0, C.tomato, C.cream); person(b, 0, 3.55, -0.8, 0, who(2, { sit: true, l: [-0.4, 1.9, 0.2], r: [0.4, 1.9, 0.2] })); },
];
function trolley(b: Builder, s = 1) { // seen from the side: basket along x
  for (const e of [-1, 1]) b.box(0, 0.55 * s, e * 0.44 * s, 1.1 * s, 0.55 * s, 0.05, C.steel, { b: 0, rz: 0.08 }); b.box(0.5 * s, 0.62 * s, 0, 0.05, 0.5 * s, 0.86 * s, C.steel, { b: 0 }); b.box(0, 0.5 * s, 0, 1 * s, 0.05, 0.86 * s, 0x8f96a8, { b: 0 }); b.box(-0.62 * s, 1.12 * s, 0, 0.1 * s, 0.1 * s, 1.02 * s, C.tomato, { b: 0 });
}
const wheels = (b: Builder, s = 1) => { for (const x of [-0.42, 0.42]) for (const e of [-1, 1]) { b.box(x * s, 0.12 * s, e * 0.36 * s, 0.07 * s, 0.4 * s, 0.07 * s, C.plum, { b: 0 }); b.cyl(x * s, 0.13 * s, (e * 0.36 - 0.05) * s, 0.13 * s, 0.13 * s, 0.1 * s, C.dark, 5, { rx: Math.PI / 2 }); } };
/** Mitten, wrist at y = 0, thumb to +x, 2 high. */
function mitten(o: Builder, c: number, trim: number, detail = true) {
  const h = [[-0.5, 0], [0.5, 0], [0.56, 0.5], [0.82, 0.62], [1.08, 0.95], [1.02, 1.2], [0.8, 1.2], [0.56, 0.98], [0.54, 1.4], [0.34, 1.78], [0, 1.9], [-0.34, 1.78], [-0.56, 1.4], [-0.6, 0.6]];
  o.prism(0, 0.36, 0, h, 0.44, c); o.prism(0, 0.4, 0, h.map(p => [p[0] * 0.8, p[1] * 0.92 + 0.04]), 0.62, c);
  for (let i = 0; i < 3; i++) o.box(0, i * 0.13, 0, 1.12 - (i % 2) * 0.08, 0.13, 0.62, i % 2 ? c : trim, { b: 0 });
  if (detail) for (const f of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [0.85, 1.35]) o.prism((i - 1) * 0.32, y + (i % 2) * 0.12, f * 0.32, [[0, -0.15], [0.13, 0], [0, 0.15], [-0.13, 0]], 0.03, trim);
}

/** Boards around the bends, in turn: planks on a snow heap, a stack of cones, a trolley that has been put to use. */
export const parkingBend: Bend = (k, dir, big, i) => {
  const b = k.b; if (big) { for (const q of [-0.9, 0.9]) b.box(q, 0, -0.1, 0.2, 2.6, 0.16, C.wood, { b: 0 }); arrow(k, 3.2, 1.35, dir, C.cream); b.box(0, 4.45, 0, 3.3, 0.2, 0.4, SNOW, { b: 0 }); b.shadow(0, 0, 2.6, 0.8); return; }
  if (i % 3 === 0) { heap(b, 0, 0, 0.8, 0.8, SNOW, 6); b.box(0, 0, -0.05, 0.16, 1.4, 0.12, C.wood, { b: 0 }); }
  else if (i % 3 === 1) for (const e of [-0.5, 0.5]) { b.cyl(e, 0, 0, 0.32, 0.08, 1.15, C.tomato, 6); b.cyl(e, 0.42, 0, 0.25, 0.17, 0.26, C.cream, 6); }
  else tilt(b, 0, 0, 0, 0, dir > 0 ? 0 : Math.PI, 0, () => { trolley(b, 0.9); wheels(b, 0.9); });
  arrow(k, 1.95, 0.9, dir, C.cream); b.box(0, 2.78, 0, 2.2, 0.14, 0.3, SNOW, { b: 0 });
};

export function nearParking(k: Kit, th: Look) {
  const fires: Root[] = [], blinks: Root[] = [], { b, a } = k, N = near(k, th), { put, live, over, root, scene } = N, G = 2.4, L = k.track.length, OUT = [2.1, 1.8, 1.5], IN = [1.7, 1.45, 1.25];
  const at = (q: Scene, x: number, y: number, z: number, ry = 0) => root(q.p, x, y, z, q.scale, ry);
  const say = (p: Spot, scale: number, w: number, d: number, text: string, o = {}) => N.sign(p, scale, w, d, text, C.tomato, C.cream, o);
  // the lamp posts and the strings of bulbs come later, but no board may end up behind them
  for (const side of [-1, 1]) for (let s = side > 0 ? 8 : 24; s < L - 6; s += 32) { const c = k.track.at(s); N.post(s, side * (c.w + (side > 0 ? c.sr : c.sl) + 2.15)); }
  for (let i = 0, n = Math.round(L / 48); i < n; i++) for (const e of [-1, 1]) { const s = i / n * L + 20, c = k.track.at(s); N.post(s, e * (c.w + Math.max(c.sl, c.sr) + 2.6)); }

  // ================================================================ over the road, never lower than six metres
  const bar = (pts: number[][]) => b.tube(pts, 0.2, C.mustard, 5), strapped = (x: number, y: number, c: number, c2: number, q: number) => tilt(b, x, y, 0, 0, 0, 0, () => b.at(0, 0, 0, 0, () => {
    sofa(b, 0, 0, 0, 0, c, c2); for (const e of [-0.62, 0.62]) { for (const z of [-0.66, 0.6]) b.box(e, -0.32, z, 0.13, z < 0 ? 1.62 : 1.12, 0.04, C.tomato, { b: 0 }); b.box(e, -0.36, -0.03, 0.13, 0.05, 1.3, C.tomato, { b: 0 }); b.box(e, 0.78, 0.04, 0.13, 0.05, 1.14, C.tomato, { b: 0 }); } b.box(1.15, -0.42, 0.5, 0.12, 0.4, 0.12, C.wood, { b: 0, rz: 0.5 });
  }, q));
  const gate = (s: number, text: string, load: (hw: number) => void) => { const g = over(s, hw => {
    for (const e of [-1, 1]) { for (let i = 0; i < 7; i++) b.box(e * hw, i * 1.12, 0, 0.6, 1.12, 0.6, i % 2 ? C.cream : C.tomato, { b: 0 }); b.box(e * hw, 7.84, 0, 0.9, 0.3, 0.9, C.plum, { b: 0 }); }
    board(k, hw * -0.18, 6.3, 0.3, 7, 1.25, label(k, text, C.mustard, C.plum), { frame: C.plum, two: true }); load(hw); }); if (g) for (const e of [-1, 1]) blinks.push(g.root(e * g.hw, 8.2, 0)); };
  gate(91, 'MAX 2,1 M. SOFFAN RÄKNAS.', hw => { const x = -hw + 4; bar([[-hw, 7.7, 0], [x - 1.6, 7.15, 0], [x + 1.6, 7.15, 0], [x + 5, 7.7, 0], [hw, 7.7, 0]]); strapped(x, 7.35, C.violet, C.coral, 1.7); });
  gate(713, 'MAX 2,1 M. I ÅR IGEN.', hw => { bar([[-hw, 7.7, 0], [hw, 7.7, 0]]); strapped(hw * 0.45, 7.9, C.tomato, C.coral, 1.5); b.at(hw * 0.8, 7.9, 0, 0, () => fir(b, 0, 0, 0.6, true, 6)); });
  const hung: Root[] = [];
  for (const s of [246, 500, 616]) { const g = over(s, hw => { const pts: number[][] = []; for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push([t * hw, 9.1 - 0.9 * (1 - t * t), 0]); } b.tube(pts, 0.045, C.cream, 3); for (const e of [-1, 1]) { b.cyl(e * hw, 0, 0, 0.16, 0.12, 9.6, C.wood, 6); b.ball(e * hw, 9.7, 0, 0.26, SNOW, { seg: 6 }); } }); if (g) for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 4.5 - 1; hung.push({ ...g.root(t * g.hw, 9.05 - 0.9 * (1 - t * t), 0), s: 0.78, c: [C.tomato, C.mint, C.violet, C.mustard, C.coral, C.cream][(i * 5 + s) % 6] }); } }
  live(o => { tilt(o, 0, 0, 0, 0, 0, Math.PI, () => mitten(o, 0xffffff, 0xffffff, false)); o.box(0, -0.15, 0, 0.14, 0.4, 0.7, C.oak, { b: 0 }); }, hung, 120, (p, i, t, n) => { p.rx = Math.sin(t * 1.6 + i * 1.1) * 0.16 + Math.sin(t * 6 + i) * 0.22 * n; p.rz = Math.sin(t * 1.1 + i * 2) * 0.08; });
  const skis = over(437, hw => { for (const e of [-1, 1]) for (const f of [-0.32, 0.32]) { b.box(e * hw + f, 0, 0, 0.42, 10.4, 0.12, e > 0 ? C.coral : C.mint, { b: 0 }); tilt(b, e * hw + f, 10.4, 0, 0.55, 0, 0, () => b.prism(0, 0, 0, [[-0.21, 0], [0.21, 0], [0, 1.2]], 0.12, e > 0 ? C.coral : C.mint)); b.box(e * hw + f, 4.5, 0.1, 0.36, 0.9, 0.16, C.plum, { b: 0 }); } b.tube([[-hw, 9.6, 0], [0, 9.2, 0], [hw, 9.6, 0]], 0.05, C.plum, 3); board(k, 0, 7.1, 0, 7.4, 1.4, label(k, 'LÄNGDSPÅR TILL BILEN', C.cream, C.tomato), { frame: C.plum, two: true, hang: 0.7 }); }); void skis;

  // ================================================================ landmarks
  // 1. The crane that has been hanging the star since November. Straight ahead from the start.
  const crane = put(146, 1, 7, 7, 3.4, p => {
    b.shadow(0, 0, 7, 7); b.box(0, 0, 0, 5.6, 0.9, 5.6, C.mustard, { b: 0.15 }); for (const e of [-1, 1]) for (const f of [-1, 1]) { b.box(e * 0.85, 0.9, f * 0.85, 0.24, 17.1, 0.24, C.mustard, { b: 0 }); b.box(e * 2, 0.9, f * 2, 1.2, 1, 1.2, C.steel, { b: 0 }); }
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { b.box(0, 2 + i * 2.8, e * 0.85, 0.15, 3, 0.12, C.mustard, { b: 0, rz: (i % 2 ? 1 : -1) * 0.62 }); b.box(e * 0.85, 2 + i * 2.8, 0, 0.12, 3, 0.15, C.mustard, { b: 0, rx: (i % 2 ? 1 : -1) * 0.62 }); }
    b.box(0, 18, 0, 2.4, 0.4, 2.4, C.plum, { b: 0 }); say(p, 1.5, 7, 7, 'STJÄRNAN:|STRAX KLAR', { z: 3, w: 5.6 }); b.pool(0, 4, 7, 0xffd070, 0.8);
  }, 1.5);
  if (crane) live(o => {
    o.box(0, 0.4, 0, 1.7, 1.9, 1.7, C.tomato, { b: 0.1 }); o.box(0, 1, 0.88, 1.2, 0.8, 0.06, 0xffe2a8, { glow: true, b: 0 }); o.box(0, 2.3, 0, 0.3, 3, 0.3, C.mustard, { b: 0 });
    for (const y of [2.3, 3.1]) o.box(5, y, 0, 15.5, 0.2, 0.2, C.mustard, { b: 0 }); for (let i = 0; i < 12; i++) o.box(-1.8 + i * 1.22, 2.35, 0, 0.12, 1.15, 0.12, C.mustard, { b: 0, rz: i % 2 ? 0.8 : -0.8 });
    o.box(-3.4, 1.2, 0, 1.8, 1.5, 1.3, C.plum, { b: 0 }); o.tube([[0, 5.2, 0], [11, 3.2, 0]], 0.05, C.plum, 3); o.tube([[0, 5.2, 0], [-3, 3.2, 0]], 0.05, C.plum, 3); o.lathe(12.8, 3.3, 0, [[0.2, 0], [0.2, 0.3], [0, 0.4]], 5, 0xff5030, { glow: true });
    o.box(10.4, -0.4, 0, 0.07, 2.7, 0.07, C.plum, { b: 0 });
    const st = (r: number) => { const q: number[][] = []; for (let i = 0; i < 16; i++) { const w = i / 16 * Math.PI * 2, e = i % 2 ? r * 0.42 : i % 4 ? r * 0.72 : r; q.push([Math.sin(w) * e, Math.cos(w) * e]); } return q; };
    o.prism(10.4, -3.4, 0, st(3.3), 0.5, 0xffc84a, { glow: true }); o.prism(10.4, -3.4, 0, st(3.1), 0.5, 0xffb030, { glow: true, ry: Math.PI / 2 }); o.prism(10.4, -3.4, 0, st(1.9), 0.9, 0xfff3c8, { glow: true });
  }, [root(crane, 0, 18.4, 0, 1.5)], 210, (p, _i, t) => { p.ry = crane.side * -0.5 + Math.sin(t * 0.22) * 0.55; });

  // 2. The lost mitten, put on a stake so that its owner will see it.
  const hand = put(318, -1, 6.5, 5, 3.2, p => {
    b.shadow(0, 0, 6, 5); heap(b, 0, 0, 3.1, 2.1); heap(b, 1.9, 0.9, 1.5, 1.1); b.cyl(0, 0, 0, 0.42, 0.34, 6.6, C.wood, 7); b.pool(0, 3, 6, 0xffc060, 0.9);
    N.sign(p, 1.6, 6.5, 5, 'UPPHITTAD:|EN VANTE', C.cream, C.tomato, { z: 1.4 }); b.halo(0, 9, 0, 7, 0xffb070, 0.35);
  }, 1.6);
  if (hand) live(o => { tilt(o, 0, 0, 0, 0, 0, 0, () => mitten(o, C.tomato, C.cream)); }, [{ ...root(hand, 0, 5.9, 0, 1.6), s: 7 }], 210, (p, _i, t, n) => { p.rz = Math.sin(t * 1.1) * 0.06 + Math.sin(t * 7) * 0.13 * n; p.ry = Math.sin(t * 0.5) * 0.3; }); // it waves

  // 3. The multi-storey car park, budget version.
  const pile = put(400, 1, 8, 8, 3.2, p => {
    b.shadow(0, 0, 8, 8); b.box(0, 0, 0, 7.4, 0.35, 7.4, C.steel, { b: 0 }); const cs = [C.violet, C.mustard, C.tomato, 0x2f8f86, C.coral];
    cs.forEach((c, i) => tilt(b, Math.sin(i * 2.1) * 0.3, 0.35 + i * 2.72, 0, 0, i * 1.32 + 0.35, (i % 2 ? 1 : -1) * 0.035, () => b.at(0, 0, 0, 0, () => estate(b, c, { lit: i % 2 === 0, cheap: true, snow: i === 4 }), 1.5)));
    for (let i = 0; i < 9; i++) b.box(2.9, 0.35 + i * 1.45, -2.9, 0.9, 0.1, 0.1, C.mustard, { b: 0 }); for (const e of [-0.45, 0.45]) b.box(2.9 + e, 0.3, -2.9, 0.1, 13.4, 0.1, C.mustard, { b: 0 }); // the ladder home
    say(p, 1.5, 8, 8, 'P-HUS,|SPARMODELL', { z: 3.9 }); b.pool(0, 3, 8, 0xffc060, 0.9);
  }, 1.5);
  if (pile) live(o => { o.cyl(0, 0, 0, 0.16, 0.16, 1.4, C.plum, 6); o.box(0, 1.4, 0, 3, 3, 0.6, 0xff5a36, { glow: true, b: 0 }); for (const f of [-1, 1]) { o.box(-0.55, 1.85, f * 0.32, 0.5, 2.1, 0.06, C.cream, { glow: true, b: 0 }); o.box(0.2, 3.5, f * 0.32, 1.2, 0.45, 0.06, C.cream, { glow: true, b: 0 }); o.box(0.2, 2.65, f * 0.32, 1.2, 0.45, 0.06, C.cream, { glow: true, b: 0 }); o.box(0.65, 2.7, f * 0.32, 0.45, 1.1, 0.06, C.cream, { glow: true, b: 0 }); } },
    [root(pile, 0, 13.9, 0, 1.5)], 210, (p, _i, t) => { p.ry = pile.side * 1 + Math.sin(t * 0.7) * 0.6; });

  // 4. Left alone long enough, the trolleys form a snake.
  const LINK = (o: Builder, x: number, y: number, f: number, h: number) => tilt(o, x, y, 0, 0, f > 0 ? 0 : Math.PI, h, () => { for (const e of [-1, 1]) o.box(0, 0.85, e * 0.68, 1.7, 0.85, 0.08, 0xdfe4f2, { b: 0 }); o.box(0.1, 0.78, 0, 1.5, 0.08, 1.3, C.steel, { b: 0 }); o.box(-0.95, 1.7, 0, 0.2, 0.2, 1.7, C.tomato, { b: 0 }); });
  let sx = -5.6, sy = 0, sh = 0; const NECK = 15;
  const snake = put(606, -1, 13, 4.5, 3, p => {
    b.shadow(0, 0, 13, 4); const f = p.side;
    for (let i = 0; i < NECK; i++) { LINK(b, sx * f, sy, f, sh); if (i > 5) sh = Math.min(1.5, sh + 0.24); sx += Math.cos(sh) * 0.78; sy += Math.sin(sh) * 0.78; }
    for (let i = 0; i < 6; i++) for (const e of [-0.5, 0.5]) b.cyl((-5.4 + i * 0.9) * f, 0.14, e, 0.14, 0.14, 0.1, C.dark, 5, { rx: Math.PI / 2 });
    say(p, 1.6, 13, 4.5, 'VAGNARNA HAR|EGNA IDÉER', { z: 2, w: 5.4 }); b.pool(0, 3, 7, 0xffc060, 0.8);
  }, 1.6);
  if (snake) { const f = snake.side; live(o => { // the neck bends over and has a look at the traffic
    let x = 0, y = 0, h = sh; for (let i = 0; i < 11; i++) { LINK(o, x, y, f, h); h += 0.27; x += Math.cos(h) * 0.78 * f; y += Math.sin(h) * 0.78; }
    for (const e of [-1, 1]) { o.ball(x + f * 0.5, y - 0.5, e * 0.8, 0.55, C.cream, { glow: true, seg: 8 }); o.ball(x + f * 0.2, y - 0.75, e * 1.05, 0.26, C.dark, { seg: 6 }); }
  }, [root(snake, sx * f, sy, 0, 1.6)], 170, (p, _i, t, n) => { p.rz = Math.sin(t * 0.9) * 0.07 + Math.sin(t * 4) * 0.04 * n; p.ry = Math.sin(t * 0.6) * 0.3; }); }

  // ================================================================ inside the bends: one scene each, low
  scene(186, 1, 13, 6.4, G, OUT, 0.5, (p, sc) => { // showroom made of snow
    b.shadow(0, 0, 10, 6); b.box(0, 0, -0.4, 9.8, 0.75, 5.2, C.violet, { b: 0 }); b.box(0, 0.75, -2.7, 9.8, 2.6, 0.2, C.plum, { b: 0 }); b.at(0, 0.75, 0, 0, () => { sofa(b, -2, 0, -0.7, 0.15, SNOW, 0xc4d2f6); armchair(b, 1.4, 0, -0.6, -0.4, SNOW, 0xc4d2f6); b.cyl(-0.2, 0, 0.8, 0.7, 0.7, 0.45, SNOW, 9);
      b.cyl(3.4, 0, -1.2, 0.1, 0.1, 2.2, SNOW, 5); b.lathe(3.4, 2.1, -1.2, [[0.8, 0], [0.4, 0.9], [0, 0.9]], 8, 0xffe8b0, { glow: true }); person(b, -2.6, 0.1, -0.6, 0.15, who(0, { sit: true })); });
    b.pool(3.4, 1.6, 4, 0xffc060, 1); person(b, 2.6, 0, 2.7, -2.7, who(4, { r: [0.5, 1.3, 0.35] })); say(p, sc, 14.5, 5.4, 'SOFFA AV SNÖ.|TÅL EJ VÄRME.', { w: 5.4, z: 1.2 });
  });

  const ice = scene(228, 1, 9, 6.5, G, OUT, 0.45, (p, sc) => { // the key is down there somewhere
    b.lathe(0, 0.03, -0.3, [[3, 0], [2.8, 0.07], [0, 0.07]], 14, 0x8fd6ee); b.lathe(0, 0.12, -0.3, [[0.85, 0], [0, 0]], 10, 0x14204a); b.lathe(0, 0.08, -0.3, [[1.1, 0], [0.9, 0.14], [0.8, 0.02]], 10, SNOW);
    [[-2.1, 0, 1.4], [0.3, -2.5, 0], [2.1, 0, -1.5]].forEach(([x, z, r], i) => { b.box(x, 0.1, z - 0.3, 0.8, 0.42, 0.8, [C.kraft, C.mint, K3][i], { b: 0 }); person(b, x, 0.1, z - 0.3, r, who(i + 1, { sit: true, l: [-0.12, 1.05, 0.5], r: [0.12, 1.05, 0.5] })); });
    say(p, sc, 9, 6.5, 'BILNYCKELN|LIGGER HÄR'); b.box(-3.4, 0, 1.6, 0.7, 0.55, 0.5, C.tomato, { b: 0 }); b.pool(0, 0, 5, 0xbfe0ff, 0.8);
  });
  if (ice) live(o => { o.tube([[0, 0, 0], [0, 0.95, 1.35]], 0.05, C.wood, 4); o.tube([[0, 0.95, 1.35], [0, -1, 1.6]], 0.02, C.cream, 3); o.box(0, 0.84, 1.33, 0.22, 0.22, 0.22, 0xff6a42, { glow: true, b: 0 }); }, [[-1.55, -0.2, 1.4], [0.3, -2.25, 0], [1.55, -0.2, -1.5]].map(([x, z, r]) => at(ice, x, 0.85, z, r)), 90, (p, i, t) => { p.rx = -0.1 + Math.max(0, Math.sin(t * 1.7 + i * 2)) ** 6 * -0.5; });

  const camp = scene(279, 1, 11, 7, G, IN, 0.3, (p, sc) => { // they stopped looking and moved in
    b.at(-2.9, 0, -1.2, 1.15, () => estate(b, 0x2f8f86, { snow: true })); b.box(0.6, 2.5, -1.4, 4, 0.1, 3.4, C.coral, { b: 0, rz: -0.08 }); for (const e of [-1, 1]) b.box(2.4, 0, -1.4 + e * 1.55, 0.09, 2.5, 0.09, C.cream, { b: 0 });
    b.box(0.6, 0.02, -0.8, 4.4, 0.06, 3.8, C.violet, { b: 0 }); armchair(b, 0.1, 0.05, -1.1, 0.5, C.mustard, C.cream); person(b, 0.1, 0.2, -1, 0.5, who(3, { sit: true, l: [-0.15, 1.1, 0.45], r: [0.2, 1.1, 0.45] })); armchair(b, 1.9, 0.05, -1.2, -0.4, C.tomato, C.cream); person(b, 1.9, 0.2, -1.1, -0.4, who(5, { sit: true, r: [0.4, 1.8, 0.3] }));
    fireBasket(b, 1, 1.1, 0.5); fir(b, 4.1, -1.3, 0.75, true, 6); for (let i = 0; i < 7; i++) b.ball(4.1 + Math.sin(i * 2.2) * (1.05 - i * 0.1), 0.8 + i * 0.32, -1.3 + Math.cos(i * 2.2) * (1.05 - i * 0.1), 0.1, [0xffd27a, 0xff8a6b, 0x9ff5da][i % 3], { glow: true, seg: 4 });
    b.tube([[-1, 2.3, 0.4], [2.4, 2.3, 0.2]], 0.025, C.cream, 3); for (let i = 0; i < 4; i++) b.box(-0.6 + i * 0.75, 1.65, 0.35, 0.34, 0.62, 0.05, HATS[i], { b: 0 }); say(p, sc, 11, 7, 'DAG 3.|VI TRIVS.');
  }); if (camp) fires.push(at(camp, 1, 0.6, 1.1));

  scene(137, -1, 7.5, 6, G, IN, 0.3, (p, sc) => { // 214 parts, one left over
    b.shadow(0, 0, 6, 5); for (let r = 0; r < 4; r++) { const R = 2.3 * Math.cos(r * 0.38), n = 10 - r * 2; for (let i = 0; i < n; i++) { const w = (i + (r % 2) / 2) / n * Math.PI * 2; if (r < 2 && Math.cos(w - 0.25) > 0.93) continue; b.box(Math.sin(w) * R, r * 0.68, -0.6 + Math.cos(w) * R, 1.42 - r * 0.06, 0.66, 0.42, i % 3 ? SNOW : 0xd3defa, { b: 0, ry: w }); } } b.box(0, 2.62, -0.6, 1.7, 0.4, 1.7, SNOW, { b: 0 });
    b.box(0.5, 0.05, 1.3, 1, 1.1, 0.1, 0xffc060, { glow: true, b: 0 }); person(b, 2.7, 0, 1.6, 0.1, who(1, { l: [-0.3, 1.75, 0.2], r: [0.3, 1.75, 0.2] })); b.box(2.7, 1.85, 1.8, 1.1, 0.6, 0.42, SNOW, { b: 0 }); say(p, sc, 10, 6, 'IGLO.|EN DEL ÖVER.', { y: 2.8 }); b.pool(0.5, 2.6, 2.6, 0xffb050, 1);
  });

  const dig = scene(372, -1, 9, 6.5, G, IN, 0.3, (p, sc) => { // the right shovel, the wrong car
    b.shadow(0, 0, 8, 5.5); heap(b, 0, -0.4, 3.5, 2.1); heap(b, 2.6, 0.8, 1.5, 1.2); b.box(-0.2, 1.72, -0.5, 1.7, 0.42, 2.5, GLASS, { b: 0, ry: 1.3 }); b.box(-0.2, 2.1, -0.5, 1.7, 0.14, 2.4, C.tomato, { b: 0, ry: 1.3 }); b.box(0.9, 2.2, -0.8, 0.05, 2.1, 0.05, C.plum, { b: 0 }); b.box(1.25, 3.85, -0.8, 0.75, 0.45, 0.05, 0xffc23a, { glow: true, b: 0 });
    person(b, 3.6, 0, 1.6, -1.3, who(4, { l: [-0.2, 1.1, 0.4], r: [0.2, 1.1, 0.4] })); b.cyl(3.15, 1, 1.75, 0.09, 0.09, 0.34, C.mint, 6); say(p, sc, 9, 6.5, 'FEL BIL');
  });
  if (dig) live(o => { person(o, 0, 0, 0, 0, who(0, { l: [-0.1, 0.95, 0.5], r: [0.2, 1.15, 0.35] })); o.tube([[0.25, 1.35, 0.2], [-0.2, 0.4, 0.95]], 0.045, C.wood, 4); o.prism(-0.26, 0.25, 1.05, [[-0.2, 0.2], [0.2, 0.2], [0, -0.3]], 0.05, C.steel, { rx: 0.5 }); }, [at(dig, -2.1, 0.5, 1.9, 2.4)], 90, (p, _i, t) => { p.rx = Math.max(0, Math.sin(t * 3.2)) * 0.35; p.y = Math.abs(Math.sin(t * 1.6)) * 0.06; });

  const hill = scene(452, 1, 12, 6, G, OUT, 0.35, (p, sc) => { // it was too big for the car anyway
    b.shadow(0, 0, 11, 5.5); b.prism(0, 0, -0.4, [[-5, 0], [5, 0], [3.2, 0.35], [-2.4, 2.7], [-3.6, 2.85], [-4.4, 2.2]], 4.4, SNOW); b.prism(0, 0.03, -0.4, [[3.2, 0.35], [-2.4, 2.7], [-2.4, 2.5], [3.2, 0.2]], 2, 0xb9cdf6);
    person(b, 4.6, 0, 1.6, -0.9, who(3, { l: [-0.5, 1.85, 0.1], r: [0.5, 1.85, 0.1] })); for (const e of [-1, 1]) b.box(-3.6, 2.75, -0.4 + e * 2, 0.1, 1.3, 0.1, C.tomato, { b: 0 }); say(p, sc, 12, 6, 'PROVKÖR|SOFFAN');
  });
  if (hill) live(o => { sofa(o, 0, 0, 0, Math.PI / 2, C.tomato, C.coral); for (let i = 0; i < 2; i++) person(o, 0.1, 0.3, 0.55 - i * 1.1, Math.PI / 2, who(i * 2 + 1, { sit: true, l: [-0.5, 1.9, 0.1], r: [0.5, 1.9, 0.1] })); }, [at(hill, 0, 0, -0.4)], 110, (p, _i, t) => { const q = (t * 0.22) % 1, u = q < 0.35 ? (q / 0.35) ** 2 : 1 - (q - 0.35) / 0.65; p.x = -2.6 + u * 6; p.y = 2.75 - u * 2.45; p.rz = u > 0.02 && u < 0.98 ? -0.4 : 0; });

  const korv = scene(690, 1, 12, 5.5, 3, [2.1, 1.8], 0.3, (p, sc) => { // hot dogs, and the queue for them
    b.shadow(-1.4, -0.4, 6, 4); b.at(-1.7, 0, -0.7, 0, () => { b.box(0, 0.4, 0, 4.4, 2.3, 2.5, C.cream, { b: 0.12 }); b.box(0, 0.35, 0.02, 4.45, 0.6, 2.55, C.tomato, { b: 0 }); b.box(0, 1.35, 1.2, 3.2, 1.1, 0.16, 0xffcf80, { glow: true, b: 0 }); person(b, 0.5, 0.45, 0.75, 0, who(1, { coat: C.white, hat: C.white })); b.box(0, 1.2, 1.5, 3.5, 0.12, 0.6, C.oak, { b: 0 });
      for (let i = 0; i < 6; i++) b.box(-1.5 + i * 0.6, 2.55, 1.85, 0.6, 0.08, 1.4, i % 2 ? C.cream : C.tomato, { b: 0, rx: 0.3 }); for (const e of [-1, 1]) b.cyl(e * 1.5, 0.35, 1.1, 0.35, 0.35, 0.2, C.dark, 8, { rx: Math.PI / 2 }); b.box(0, 2.7, 0, 4.3, 0.2, 2.4, SNOW, { b: 0 }); });
    say(p, sc, 16, 5.5, 'KORV: 4 MIN.|KÖN: 40 MIN.', { z: 2, y: 2.5 }); b.pool(-1.4, 2, 5, 0xffb050, 1);
  });
  if (korv) {
    live(o => { o.cyl(0, 0, 0, 0.1, 0.1, 0.9, C.plum, 5); for (const e of [-1, 1]) o.tube([[-2, 1, e * 0.34], [0, 0.85, e * 0.42], [2, 1, e * 0.34]], 0.42, 0xe3a765, 6); o.tube([[-2.6, 1.5, 0], [-1.3, 1.22, 0], [1.3, 1.22, 0], [2.6, 1.5, 0]], 0.36, 0xc4482a, 7); const z: number[][] = []; for (let i = 0; i < 9; i++) z.push([-2 + i * 0.5, 1.6 + Math.abs(i - 4) * 0.03, (i % 2 ? 1 : -1) * 0.2]); o.tube(z, 0.09, 0xffc72a, 4, { glow: true }); }, [{ ...at(korv, -1.7, 2.9, -0.7), s: korv.scale * 1.7 }], 150, (p, _i, t) => { p.ry = t * 0.5; });
    live(o => person(o, 0, 0, 0, 0, { coat: 0xffffff, hat: 0xe8e8f4, legs: 0x7a7a96 }), [0, 1, 2, 3, 4].map(i => ({ ...at(korv, 1.3 + i * 0.85, 0, 1.4 + Math.sin(i * 1.7) * 0.25, -Math.PI / 2), c: COATS[(i + 1) % 6] })), 95, (p, i, t, n) => { const q = (t * 0.35 + i * 0.1) % 4; p.z = q < 0.4 ? Math.sin(q / 0.4 * Math.PI) * 0.25 : 0; p.rz = Math.sin(t * 1.3 + i * 2) * 0.06; p.y = Math.abs(Math.sin(t * 5 + i)) * 0.08 * n; p.ry = Math.sin(t * 0.7 + i * 1.4) * 0.5; });
  }

  const nursery = scene(571, 1, 10, 5.5, G, IN, 0.2, (p, sc) => { // small ones have to start somewhere
    b.shadow(0, 0, 9, 4.5); for (const x of [-3.9, 0.2]) b.box(x, 0, -1.8, 0.14, 2.3, 0.14, C.tomato, { b: 0 }); b.box(-1.85, 2.3, -1.2, 4.8, 0.14, 2.2, C.tomato, { b: 0 }); b.box(-1.85, 2.42, -1.2, 4.7, 0.2, 2.1, SNOW, { b: 0 });
    b.at(-2, 0, -0.9, 0, () => { trolley(b, 1.5); wheels(b, 1.5); }); b.box(-1.9, 0.9, -0.9, 1.2, 0.35, 1, C.violet, { b: 0 }); for (let i = 0; i < 8; i++) b.box(-4.4 + i * 1.25, 0, 2, 0.16, 0.75, 0.1, COATS[i % 6], { b: 0 }); b.box(0, 0.42, 2.02, 9.4, 0.13, 0.08, C.cream, { b: 0 });
    person(b, 4.1, 0, -0.6, -1, who(2, { l: [-0.45, 1, 0.25] })); say(p, sc, 10, 5.5, 'VAGNSDAGIS');
  });
  if (nursery) live(o => { trolley(o, 0.62); wheels(o, 0.62); }, [0, 1, 2, 3].map(i => at(nursery, 0.1 + i * 0.95, 0, 0.7 + (i % 2) * 0.3, Math.PI)), 85, (p, i, t, n) => { p.y = Math.abs(Math.sin(t * 4 + i * 1.3)) * (0.08 + 0.3 * n); p.rz = Math.sin(t * 4 + i * 1.3) * 0.12; });

  const warm = scene(676, -1, 9, 6, G, IN, 0.3, (p, sc) => { // the ones who are waiting for the ones who are looking
    b.shadow(0, 0, 6, 4); fireBasket(b, 0, -0.2, 0.62); for (let i = 0; i < 5; i++) { const w = i * 1.1 - 2.2 + Math.PI; person(b, Math.sin(w) * 1.9, 0, -0.2 + Math.cos(w) * 1.9, w + Math.PI, who(i, { l: [-0.2, 1.1, 0.5], r: [0.2, 1.1, 0.5] })); }
    b.box(3.2, 0, -0.6, 0.9, 2.5, 0.9, C.kraft, { b: 0 }); b.box(3.2, 2.5, -0.6, 1.2, 0.3, 0.8, K3, { b: 0, ry: 0.4 }); say(p, sc, 9, 6, 'PAPPA LETAR|FORTFARANDE');
  }); if (warm) fires.push({ ...at(warm, 0, 0.6, -0.2), s: 2 });

  scene(492, 1, 10.5, 6, G, OUT, 0.5, (p, sc) => { // assembled exactly as in the picture, held upside down
    b.shadow(0, -0.3, 4, 3.5); b.ball(0, 0.62, -0.4, 0.66, SNOW, { seg: 9 }); b.ball(0, 2.15, -0.4, 1.2, SNOW, { seg: 11 }); b.ball(0, 3.75, -0.4, 0.85, SNOW, { seg: 10 }); b.lathe(0, 0.68, 0.2, [[0.12, 0], [0, 0.75]], 6, 0xff8a1f, { rx: Math.PI / 2 }); for (const e of [-0.2, 0.2]) b.ball(e, 0.44, 0.2, 0.08, C.dark, { seg: 5 }); b.box(0, 0, -0.4, 1.1, 0.12, 1.1, C.plum, { b: 0 }); b.lathe(0, 1.1, -0.4, [[0.75, 0], [0.68, 0.22]], 9, C.tomato);
    for (const e of [-1, 1]) b.tube([[e * 0.9, 2.4, -0.4], [e * 2, 1.7, -0.2], [e * 2.4, 1.2, -0.1]], 0.07, C.wood, 4); person(b, 2.6, 0, 1.2, -2.2, who(2, { l: [-0.25, 1.3, 0.4], r: [0.25, 1.3, 0.4] })); b.box(2.25, 1.2, 0.85, 0.7, 0.55, 0.04, C.white, { b: 0, ry: -2.2, rx: 0.5 }); say(p, sc, 13, 6, 'ENLIGT|BILDEN', { y: 2.8 });
  });

  // ================================================================ close by, outside: dense, a breath, a surprise
  const loaded = (s: number, side: number, i: number, turn = 0) => put(s, side, 3.2, 5.6, G, () => { b.at(0, 0, 0, turn, () => { estate(b, [C.mustard, 0x2f8f86, C.coral, C.violet, 0xdfe3f2][i % 5], { lit: i % 2 === 0 }); LOADS[i % 4](b); }); }, 2);
  // every row of the car park has its own kind of thing close by. A: people who bought too much
  [[20, 1, 0], [28, -1, 1], [37, 1, 2], [46, -1, 3], [62, 1, 1], [76, -1, 0], [664, -1, 1], [716, -1, 2], [762, 1, 0], [778, -1, 3], [792, 1, 1], [806, 1, 2]].forEach(([s, side, i], j) => loaded(s, side, i, j % 3 === 2 ? 0.25 : 0));

  // B: barriers that opened once and never closed: tall stripes in a row
  const booms: Root[] = [];
  for (const [s0, n, side] of [[104, 4, 1], [162, 2, 1], [204, 2, 1], [234, 2, 1], [176, 4, -1], [212, 3, -1]]) for (let i = 0; i < n; i++) { const p = put(s0 + i * 6.5, side, 1.6, 1.4, G, q => { b.box(0, 0, 0, 1, 1.9, 0.9, C.mustard, { b: 0.1 }); b.box(0, 1.9, 0, 1.05, 0.18, 0.95, SNOW, { b: 0 }); b.box(0, 1.1, 0.47, 0.6, 0.45, 0.05, 0x9ff5da, { glow: true, b: 0 }); void q; }, 1.45, 1.5); if (p) booms.push(root(p, 0, 1.5, 0, 1.45, side > 0 ? 0 : Math.PI)); }
  live(o => { for (let i = 0; i < 8; i++) o.box(0, -0.6 + i * 1.02, 0, 0.5, 1.02, 0.4, i % 2 ? C.cream : C.tomato, { b: 0 }); o.lathe(0, 7.6, 0, [[0.2, 0], [0.24, 0.24], [0, 0.42]], 5, 0xff5030, { glow: true }); }, booms, 130, (p, i, t, n) => { p.rz = 0.14 + Math.sin(t * 0.8 + i * 0.6) * 0.05 + Math.sin(t * 9 - i * 0.9) * 0.07 * n; });

  // pay before you park
  for (const [s, side] of [[160, -1], [204, -1], [748, -1]]) put(s, side, 3, 2.6, G, p => { b.shadow(0, 0, 2.6, 2); b.box(0, 0, 0, 2, 5.6, 1.3, C.violet, { b: 0.18 }); b.box(0, 5.5, 0, 2.2, 0.35, 1.5, SNOW, { b: 0.1 }); b.box(0, 3.9, 0.66, 1.5, 1.05, 0.08, 0x9ff5da, { glow: true, b: 0 }); for (const e of [-0.35, 0.35]) b.box(e, 4.35, 0.72, 0.18, 0.26, 0.04, C.dark, { b: 0 }); b.box(0, 4.05, 0.72, 0.5, 0.09, 0.04, C.dark, { b: 0 }); for (let i = 0; i < 6; i++) b.box((i % 3 - 1) * 0.4, 3.2 - (i > 2 ? 0.4 : 0), 0.68, 0.26, 0.26, 0.08, C.cream, { b: 0 });
    b.box(0, 2.3, 0.68, 0.9, 0.14, 0.1, C.dark, { b: 0 }); b.tube([[0, 2.3, 0.7], [0.1, 1.9, 1], [-0.1, 0.6, 0.95], [0.2, 0.08, 1.3], [1.3, 0.08, 1.5]], 0.2, C.white, 3);  b.pool(0, 2, 3.4, 0x80f0d0, 0.8); }, 1.7);

  // D: parked on its nose
  for (const [s, side] of [[428, 1], [472, 1], [512, 1], [528, 1], [440, -1], [478, -1], [508, -1]]) { const p = put(s, side, 5, 4.4, G, q => { b.shadow(0, 0, 5, 4); tilt(b, 0.2, 2.35, -0.3, Math.PI / 2 - 0.22, q.side * 0.5, 0, () => estate(b, [C.tomato, 0x2f8f86, C.mustard][s % 3])); heap(b, 0, 0, 2.3, 1.5); heap(b, 1.6, 0.7, 1.2, 0.9); }, 1.9); if (p) blinks.push(root(p, 0, 5.9, 0, 1.9)); }

  // C: snow heaps where the lost things end up
  for (const [s, side] of [[264, -1], [288, -1], [300, 1], [312, 1], [336, -1], [348, -1], [340, 1], [364, 1], [380, 1], [416, 1], [394, -1]]) put(s, side, 5.4, 4.4, G, p => { b.shadow(0, 0, 5, 4); heap(b, 0, -0.3, 2.5, 3.4); heap(b, -1.5, 0.7, 1.3, 1.6); heap(b, 1.6, 0.5, 1.2, 1.1);
    const w = Math.floor(s) % 3; for (const [x, y, z, r, c] of [[0.5, 2.7, 0.6, 0.3, C.tomato], [-1.4, 1.35, 0.9, -0.4, C.mint], [1.5, 0.85, 0.9, 0.2, C.violet]]) tilt(b, x, y, z, 0, 0, r, () => b.at(0, 0, 0, 0, () => mitten(b, c, C.cream, false), 0.6));
    if (w === 0) { b.box(-0.4, 2.9, -0.3, 0.14, 2.6, 0.14, C.steel, { b: 0, rz: 0.12 }); board(k, -0.65, 5, -0.2, 1.5, 1.5, a.board('P', C.tomato, C.cream, 96, 96, C.cream), { frame: C.cream, ry: p.side * 0.5 }); } else if (w === 1) { for (const e of [-0.25, 0.25]) tilt(b, e, 2.6, -0.3, 0.1, 0, -e * 0.5, () => { b.box(0, 0, 0, 0.22, 3.2, 0.07, C.coral, { b: 0 }); }); } else { armchair(b, 0.1, 3.15, -0.4, p.side * 0.5, C.violet, C.coral); } }, 1.8);

  // it will close, it closed last year
  const boot = scene(738, 1, 10, 6.4, G, OUT, 0.35, (p, sc) => { b.at(0, 0, -0.2, p.side * -1.15, () => { estate(b, C.coral, { boot: -1.45, lit: true }); for (let i = 0; i < 3; i++) b.box((i - 1) * 0.5, 0.75 + i * 0.24, -2.5 - i * 0.2, 0.45, 0.34, 2.6, [C.kraft, K2, K3][i], { b: 0 }); b.box(0.1, 1.9, -0.6, 1.4, 0.6, 1.6, C.violet, { b: 0 }); }); person(b, 2.4, 0, 1.6, -0.7, who(4, { l: [-0.45, 1.5, 0.3], r: [0.45, 0.9, 0.3] })); say(p, sc, 17, 6.4, 'DET GICK|I FJOL', { y: 2.9 }); });
  if (boot) live(o => person(o, 0, 0, 0, 0, who(0, { l: [-0.55, 1.8, 0], r: [0.55, 1.8, 0] })), [at(boot, 1.9 * boot.p.side, 2.35, 0.6, 0.3)], 100, (p, _i, t) => { const q = Math.abs(Math.sin(t * 3.4)); p.y = q * 0.7; p.sy = 0.85 + q * 0.2; });

  // E: trolleys, stacked by somebody who was told to tidy up
  for (const [s, side] of [[566, -1], [580, -1], [592, 1], [624, -1], [636, -1], [612, 1], [630, 1], [646, 1], [652, -1]]) put(s, side, 2.6, 2.2, G, p => { b.shadow(0, 0, 2.6, 2.2); wheels(b, 1.3); let y = 0; for (let i = 0; i < 5; i++) { tilt(b, Math.sin(i * 1.9 + s) * 0.16, y, 0, 0, (i % 2 ? Math.PI : 0) + Math.sin(i + s) * 0.3, Math.sin(i * 1.3) * 0.06, () => trolley(b, 1.3)); y += 0.86; } b.box(0, y + 0.55, 0, 1.1, 0.8, 0.9, [C.violet, 0x2f8f86, C.coral][s % 3], { b: 0 }); b.cyl(0.1, y + 1.3, 0, 0.05, 0.05, 0.9, C.plum, 4); b.lathe(0.1, y + 2, 0, [[0.5, 0], [0.28, 0.55], [0, 0.55]], 8, C.cream, { glow: true }); void p; }, 1.9);

  // which row did we park in? A lit sign where the row begins and one halfway, never in front of the store or another sign
  const rows: [number, string, number, number][] = [[0, 'A', 0xf3ead8, C.plum], [118, 'B', 0x2f8f86, C.cream], [262, 'C', C.violet, C.cream], [420, 'D', 0xc98f1a, C.cream], [560, 'E', 0xb8476b, C.cream], [690, 'A', 0xf3ead8, C.plum]], rowAt = (s: number) => rows.filter(q => q[0] <= s).pop()!;
  for (const [s, side] of [[28, 1], [122, -1], [214, -1], [284, 1], [326, 1], [424, -1], [520, -1], [596, 1], [652, 1], [702, -1], [754, 1]]) {
    const [q, t, c, ink] = rowAt(s), again = q === 690;
    N.arm(s, side, 3, 10.6, x => { for (let i = 0; i < 4; i++) b.box(0, i * 2.8, 0, 0.5, 2.8, 0.5, i % 2 ? C.cream : c, { b: 0 }); b.box(0, 10.8, x / 2, 0.34, 0.34, x + 1.4, C.cream, { b: 0 }); b.box(0, 11.14, x / 2, 0.4, 0.16, x, SNOW, { b: 0 });
      b.box(0, 6.3, x, 0.34, 4.2, 3, ink, { b: 0 }); b.box(0, 6.45, x, 0.4, 3.9, 2.7, c, { glow: true, b: 0 }); for (const e of [-0.9, 0.9]) b.box(0, 10.4, x + e, 0.1, 0.5, 0.1, C.plum, { b: 0 }); b.halo(0, 8.4, x, 3.4, c, 0.3);
      const r = a.rect('row' + t + again, 128, 185, (g, w, h) => { g.fillStyle = css(c); g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = css(ink); g.font = '900 34px ui-rounded, system-ui, sans-serif'; g.fillText('RAD', w / 2, 27); if (again) g.fillText('IGEN', w / 2, h - 24, w - 16); g.font = `900 ${again ? 104 : 132}px ui-rounded, system-ui, sans-serif`; g.fillText(t, w / 2, again ? 96 : 112, w - 16); });
      for (const e of [-1, 1]) b.sign(e * 0.21, 8.4, x, 2.7, 3.9, r, { ry: e * Math.PI / 2 }); });
  }

  // the bank itself: snow stakes in the colour of the row, clods from the plough, and on the shoulder bays that nobody can park in. All flat or outside the edge.
  const flat = (c: number) => a.rect('flat' + c, 8, 8, (g, w, h) => { g.fillStyle = css(c); g.fillRect(-4, -4, w + 8, h + 8); }), LINE = flat(0xe9eeff), RUT = flat(0x8390c4), LOST: ((i: number) => void)[] = [
    () => { b.box(0, 0.7, 0, 1.5, 0.2, 0.2, C.tomato, { b: 0, rz: 0.16 }); for (const e of [-0.6, 0.6]) b.box(e, 0, 0, 0.12, 0.8, 0.12, C.steel, { b: 0 }); }, // there is a trolley under it
    i => { for (const e of [-1, 1]) b.box(e * 0.3, -0.2, 0, 0.26, 2.7, 0.09, i % 2 ? C.coral : 0x2f8f86, { b: 0, rz: e * 0.28 }); },
    i => { b.box(0, -0.2, 0, 0.12, 1.5, 0.12, C.wood, { b: 0 }); b.at(0, 1.2, 0, 0, () => mitten(b, i % 2 ? C.violet : C.tomato, C.cream, false), 0.72); },
    () => { b.cyl(0, 0, 0, 0.5, 0.12, 1.7, C.tomato, 7); b.cyl(0, 0.6, 0, 0.4, 0.28, 0.38, C.cream, 7); b.lathe(0, 1.4, 0, [[0.36, 0], [0.3, 0.34], [0, 0.48]], 7, C.violet); b.ball(0, 1.95, 0, 0.16, C.cream, { seg: 5 }); }, // a cone with a woolly hat
  ];
  const onBank = (s: number, side: number, out: number, y: number, fn: () => void) => { const c = k.track.at(s), o = side * (c.w + (side > 0 ? c.sr : c.sl) + out); b.at(c.x + c.rx * o, c.y + y, c.z + c.rz * o, Math.atan2(-side * c.rx, -side * c.rz), fn); };
  for (const side of [-1, 1]) for (let i = 0, n = Math.floor((L - 24) / 5.5); i < n; i++) {
    const s = 12 + i * 5.5, j = (i + (side > 0 ? 0 : 5)) % 10, g = Math.floor((i + (side > 0 ? 0 : 5)) / 10), c = rowAt(s)[2];
    if (j < 7) onBank(s, side, 0.62, 0.62, () => { b.box(0, 0, 0, 0.26, 2.1, 0.26, C.tomato, { b: 0 }); b.box(0, 1.35, 0, 0.32, 0.45, 0.32, c, { glow: true, b: 0 }); b.box(0, 2.1, 0, 0.38, 0.17, 0.38, SNOW, { b: 0 }); });
    if (j === 8) onBank(s, side, 0.75, 0.7, () => b.at(0, 0, 0, side * 0.35, () => LOST[(g + (side > 0 ? 0 : 2)) % 4](g), 1.35));
    if (j % 2 === 0) onBank(s + 2.6, side, 0.95, 0.42, () => { b.lathe(0, 0, 0, [[1, 0], [0.75, 0.62], [0, 0.92]], 5, SNOW, { ry: i }); b.lathe(0.95, -0.05, 0.05, [[0.5, 0], [0.34, 0.34], [0, 0.44]], 5, 0xdbe4fb, { ry: i * 2 }); });
    if (j < 5) for (const e of [0, 2.75]) onBank(s + e, side, 0, 0.03, () => b.sign(0, 0, 1.95, 0.34, 3, LINE, { rx: -Math.PI / 2 }));
    else for (const e of [0, 2.75]) onBank(s + e, side, 0, 0.03, () => { for (const q of [0, 0.95]) b.at(0, 0, 1.5 + q + Math.sin((i * 5.5 + e) * 0.33) * 0.5, side * Math.cos((i * 5.5 + e) * 0.33) * 0.16, () => b.sign(0, 0, 0, 2.9, 0.36, RUT, { rx: -Math.PI / 2, k: 0.75 })); });
  }

  live(o => { for (const e of [-1, 1]) o.lathe(e * 0.75, 0, 0, [[0, 0], [0.24, 0.2], [0, 0.42]], 6, 0xffa020, { glow: true }); }, blinks, 130, (p, i, t) => { p.s = (t + i * 0.3) % 1 < 0.5 ? 1.3 : 0.4; });
  live(flames, fires, 110, flicker);
  if (N.missed.length) console.debug('parking, no room:', N.missed.join(' '));
}
