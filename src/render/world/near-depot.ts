/** What stands close to the road in the warehouse (things that lean, go up and down, slide, swing and were left over) and in the restaurant (a coffee machine, the dishes, a railway for trays). */
import { C, css, fitText, mix, type Builder } from './kit';
import { board, inJump, openAbove } from './common';
import * as THREE from 'three';
import { Stage, body, pennant, pose } from './near-depot-stage';
import type { Kit } from './road';

const TONES = [C.kraft, 0xd8ab7a, 0xb98655, 0xe3bd8e, 0xa87848], RUGS = [C.tomato, C.violet, C.mint, C.mustard, C.coral, 0x2f7f72, 0xf3dcc0, 0x5b3d7a];
const SQUASH = new THREE.Vector3(), PI = Math.PI, H90 = PI / 2, blink = (n: number, of: number) => (t: number) => ((t * 1.6 + n / of) % 1 < 0.35 ? 1 : 0.12);
/** Goods nobody has on a list, about two metres wide, standing on y = 0. */
const WARES: ((b: Builder) => void)[] = [
  b => { b.lathe(0, 0.25, 0, [[0.5, 0], [0.95, 0.25], [1.1, 0.85], [1.2, 0.95], [1, 0.95], [0.95, 0.75], [0, 0.72]], 12, C.cream); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) b.box(x, 0, z, 0.16, 0.35, 0.16, C.mustard, { b: 0 }); for (let i = 0; i < 6; i++) b.ball(Math.sin(i * 2.4) * 0.6, 1.05, Math.cos(i * 2.4) * 0.6, 0.27, C.white, { seg: 5 }); },   // bath with foam
  b => { for (const s of [-1, 1]) { b.box(s * 0.45, 0, 0.35, 0.12, 2.2, 0.12, C.mint, { b: 0, rx: -0.16 }); b.box(s * 0.45, 0, -0.35, 0.12, 2.2, 0.12, C.mint, { b: 0, rx: 0.16 }); } for (let i = 0; i < 4; i++) b.box(0, 0.35 + i * 0.5, 0.28 - i * 0.08, 0.9, 0.1, 0.22, C.cream, { b: 0 }); },
  b => { b.box(0, 0.65, 0, 1.6, 0.8, 0.75, C.violet, { b: 0.24 }); for (const x of [-0.55, 0.55]) for (const z of [-0.22, 0.22]) b.box(x, 0, z, 0.22, 0.75, 0.22, 0x5b3d7a, { b: 0 }); b.box(0.95, 1.2, 0, 0.75, 0.6, 0.55, C.violet, { b: 0.18 }); b.box(1.35, 1.1, 0, 0.5, 0.42, 0.5, 0xb79bff, { b: 0.14 }); for (const z of [-1, 1]) { b.box(0.8, 1.75, z * 0.5, 0.16, 0.16, 0.8, C.cream, { b: 0 }); for (const q of [0.35, 0.8]) b.box(0.8, 1.8, z * q, 0.14, 0.42, 0.14, C.cream, { b: 0 }); b.ball(1.18, 1.62, z * 0.27, 0.07, C.dark, { seg: 4 }); } },   // a stuffed elk
  b => { b.box(0, 0, 0, 1.9, 0.18, 1.2, C.wood, { b: 0 }); b.box(0, 0.18, 0, 1.75, 1.4, 1.1, 0xd9d3ea, { b: 0.1 }); for (const y of [0.5, 1.1]) b.box(0, y, 0, 1.8, 0.12, 1.15, C.mint, { b: 0 }); },
  b => { for (const [x, y, c] of [[-0.42, 0.4, C.mustard], [0.42, 0.4, 0x2f7f72], [0, 1.08, C.violet]] as const) { b.cyl(x, y, -1, 0.4, 0.4, 2, c, 8, { rx: H90 }); b.lathe(x, y, 1.01, [[0.26, 0], [0, 0]], 7, C.cream, { rx: H90 }); } },
  b => { for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4, c = [C.mint, C.cream, C.violet, C.mustard][i]; b.cyl(x, 0.1, 0, 0.18, 0.18, 1.7, c, 6); b.cyl(x, 1.8, 0, 0.18, 0.02, 0.45, C.oak, 6); } b.box(0, 0.8, 0, 1.7, 0.25, 0.5, C.plum, { b: 0 }); },   // pencils, all fifteen of them
];
const flat = (b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, i: number, ry = 0, c = TONES[i % 5]) => { b.box(x, y, z, w, h, d, c, { b: 0, ry }); if (i % 2) b.box(x, y - 0.01, z, 0.3, h + 0.03, d + 0.03, [C.tomato, C.cream, C.mint][i % 3], { b: 0, ry }); };
/** A big screw standing on its point; the thread runs around it. */
const screw = (b: Builder, r: number, h: number, c: number) => {
  b.cyl(0, 0, 0, 0.05, r * 0.72, h * 0.16, c, 9); b.cyl(0, h * 0.15, 0, r * 0.72, r * 0.72, h * 0.75, c, 9); b.lathe(0, h * 0.86, 0, [[r * 0.72, 0], [r * 1.9, h * 0.1], [r * 1.9, h * 0.14], [0, h * 0.14]], 14, c);
  for (const q of [0, H90]) b.box(0, h - 0.02, 0, r * 2.6, 0.08, r * 0.5, C.plum, { b: 0, ry: q });
  const n = 7 * 8, p: number[][] = []; for (let i = 0; i <= n; i++) { const a = i / 8 * PI * 2, q = Math.min(1, i / 14); p.push([Math.sin(a) * r * 0.8 * q, h * (0.02 + 0.68 * i / n), Math.cos(a) * r * 0.8 * q]); } b.tube(p, r * 0.2, mix(c, C.white, 0.35), 4);
};
const nut = (b: Builder, x: number, y: number, z: number, r: number, c: number, o = {}) => b.lathe(x, y, z, [[r * 0.5, 0], [r, 0], [r, r * 0.7], [r * 0.5, r * 0.7], [r * 0.5, 0]], 6, c, o);

/** noGo = the floor under and through the mezzanine. */
export function nearWarehouse(k: Kit, noGo: (x: number, z: number) => boolean) {
  const st = new Stage(k), { track } = k, L = track.length; st.avoid = (x, z) => noGo(x, z) || noGo(x + 2, z) || noGo(x - 2, z);

  // ------------------------------------------------------------ landmarks, each on the outside of a bend, facing those who come
  /** The mountain of flat packs, all from the violet series: base camp, climbers on a rope and a very small flag. */
  st.build(st.clear(st.ahead(0.09, 16.5, 9.9), 19), b => {
    b.shadow(0, 0, 15, 10); let i = 0; const heap = (x0: number, z0: number, n: number, w: number, d: number) => { let y = 0; for (let j = 0; j < n; j++) { const q = 1 - j / n * 0.8, h = 0.55 + ((i * 7) % 4) * 0.13; for (const s of q > 0.45 ? [-1, 1] : [0]) flat(b, x0 + s * w * q * 0.25 + ((i * 5) % 5 - 2) * 0.12, y, z0 + ((i * 3) % 5 - 2) * 0.12, w * q * (s ? 0.52 : 1), h, d * q, i++, ((i * 11) % 7 - 3) * 0.035, y > 10.8 ? C.white : mix(i % 3 ? 0x5a35a8 : 0x7a4bd6, 0xcdbcff, Math.min(1, y / 16))); y += h; } return y; };
    const top = heap(-0.6, -0.6, 20, 11, 8), side = heap(4.6, 0.6, 11, 5.5, 6); heap(-5.3, 1.6, 6, 4, 5);
    b.box(-0.6, top, -0.6, 2.5, 0.14, 1.9, C.white, { b: 0 }); b.box(-0.8, top - 1.05, 0.55, 2.4, 1.1, 0.12, C.white, { b: 0, rx: -0.22 }); b.box(4.6, side, 0.6, 1.6, 0.12, 1.6, C.white, { b: 0 }); // the top is always wrapped in white
    b.prism(-5.2, 4.05, 1.8, [[-1.3, 0], [1.3, 0], [0, 1.9]], 2.2, C.tomato); b.prism(-5.2, 4.06, 2.93, [[-0.42, 0], [0.42, 0], [0, 1.1]], 0.04, C.plum); body(b, -3.6, 4.05, 2.6, 0.3, C.mint, 1); // tent
    const rope: number[][] = []; [[2.1, 4.6, 2.9], [1.2, 6.7, 2.2], [0.3, 8.8, 1.5]].forEach(([x, y, z], j) => { b.box(x, y - 0.12, z, 1.5, 0.14, 1.2, C.oak, { b: 0 }); body(b, x, y, z, PI, [C.violet, C.mustard, C.coral][j], j); rope.push([x, y + 1, z], [x - 0.45, y + 1.3, z - 0.2]); }); b.tube(rope, 0.06, C.cream, 4);
    st.note(3, 2.9, 5.05, 7, 'TOPPEN', '', C.tomato, C.cream); for (const x of [0.4, 5.6]) b.box(x, 0, 5, 0.18, 3, 0.18, C.plum, { b: 0 });
    st.move((m, t) => pose(m, -0.6, top + 0.1, -0.6, 0, Math.sin(t * 2.3) * 0.35, Math.sin(t * 1.7) * 0.05), q => pennant(q, 2.3), 16);
  }, 1.1);
  /** The parcel chute: a tower with a slide around it, seen across the whole hall. */
  st.build(st.clear(st.ahead(0.42, 10.1, 10.1), 17), b => {
    const R = 3.1, T = 13.2, turns = 3.4, n = 46, step = turns * PI * 2 / n, len = R * step * 1.1, A = (i: number) => 0.4 + i * step, Y = (i: number) => T - 0.6 - (T - 2.4) * i / n;
    b.shadow(0, 0, 8.6, 8.6); b.box(0, 0, 0, 5, 0.5, 5, C.plum, { b: 0 }); for (let i = 0; i < 9; i++) b.cyl(0, 0.4 + i * 1.5, 0, 1.15, 1.15, 1.5, i % 2 ? C.cream : C.tomato, 10);
    for (let i = 0; i < n; i++) { const a = A(i + 0.5), y = Y(i + 0.5), o = { ry: a, rz: -Math.atan2((T - 2.4) / n, len), b: 0 }; b.box(Math.sin(a) * R, y, Math.cos(a) * R, len, 0.14, 1.9, i % 4 < 2 ? C.mustard : 0xffcf5e, o); b.box(Math.sin(a) * (R + 0.95), y, Math.cos(a) * (R + 0.95), len * 1.28, 1, 0.16, i % 6 < 3 ? C.violet : C.cream, o); if (i % 5 === 2) b.box(Math.sin(a) * R / 2, y - 0.3, Math.cos(a) * R / 2, 0.16, 0.2, R, C.plum, { ry: a, b: 0 }); }
    b.cyl(0, T + 0.7, 0, 1.4, 3.3, 1.7, C.tomato, 14); b.lathe(0, T + 2.35, 0, [[3.3, 0], [3.45, 0.2], [0, 0.2]], 14, C.cream); b.cyl(0, T + 2.5, 0, 0.12, 0.12, 1.2, C.plum, 6); for (let i = 0; i < 10; i++) st.lamp(Math.sin(i * 0.628) * 3.4, T + 1.95, Math.cos(i * 0.628) * 3.4, 0.24, i % 2 ? C.mustard : C.cream, blink(i, 5));
    b.box(-3, 0, 3.4, 3, 0.9, 2, C.violet, { b: 0.05 }); for (let i = 0; i < 5; i++) flat(b, -3.9 + i * 0.5, 0.8, 3.3 + (i % 2) * 0.4, 0.9, 0.5 + (i % 3) * 0.25, 0.9, i, i);
    st.note(0.4, 2.8, 4.45, 7, 'RUTSCHEN', '', C.cream); for (const x of [-2.4, 3.2]) b.box(x, 0, 4.4, 0.18, 2.9, 0.18, C.plum, { b: 0 });
    for (let i = 0; i < 9; i++) st.move((m, t) => { const u = ((t * 0.075 + i / 9) % 1), q = u ** 1.25 * n, a = A(q), e = Math.min(1, u * 20, (1 - u) * 20); pose(m, Math.sin(a) * R, Y(q) + 0.16, Math.cos(a) * R, 0, a + Math.sin(t * 2 + i) * 0.15, -0.16, Math.max(0.001, e)); }, q => { if (i === 4) body(q, 0, 0, 0, H90, C.mint, 1, true); else { q.box(0, 0, 0, 1.3, 0.55 + (i % 3) * 0.2, 1, RUGS[(i * 3) % 8], { b: 0 }); q.box(0, 0, 0, 0.24, 0.57 + (i % 3) * 0.2, 1.02, C.cream, { b: 0 }); } }, 16);
  }, 1.12);
  /** The furniture lift that never stops. One customer has been along since Tuesday. */
  st.build(st.clear(st.ahead(0.59, 9.0, 5.6), 15), b => {
    const T = 14.6, X = 1.9, N = 8; b.shadow(0, 0, 8, 5); b.box(0, 0, 0, 7.6, 0.6, 4.4, C.plum, { b: 0 }); for (const s of [-1, 1]) { for (const z of [-1.5, 1.5]) b.box(s * 3.5, 0, z, 0.34, T + 1.6, 0.34, C.violet, { b: 0 }); for (let i = 0; i < 6; i++) b.box(s * 3.5, 1.6 + i * 2.5, 0, 0.2, 0.2, 3.1, C.cream, { b: 0, rx: i % 2 ? 0.6 : -0.6 }); }
    b.box(0, T + 1.5, -1.5, 7.4, 0.4, 0.4, C.violet, { b: 0 }); b.box(0, 7, -1.7, 0.4, 15, 0.3, C.violet, { b: 0 }); st.note(0, 2.7, 2.3, 7.4, 'MÖBELHISSEN', '', C.mint);
    for (const y of [2.8, T]) st.move((m, t) => pose(m, 0, y, -1.1, 0, 0, -t * 0.42), q => { q.lathe(0, 0, 0, [[1.5, -0.12], [1.95, -0.12], [1.95, 0.12], [1.5, 0.12], [1.5, -0.12]], 16, C.tomato, { rx: H90 }); for (let i = 0; i < 4; i++) q.box(0, -1.6, 0, 0.26, 3.2, 0.16, C.cream, { b: 0, rz: i * PI / 4 }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; q.box(Math.sin(a) * 2.05, Math.cos(a) * 2.05 - 0.15, 0, 0.36, 0.3, 0.3, C.tomato, { b: 0, rz: -a }); } }, 19);
    const S = T - 2.8, P = S * 2 + X * PI * 2; for (let i = 0; i < N; i++) st.move((m, t) => { let q = (t * 0.8 + i / N * P) % P, x = -X, y = 0; if (q < S) y = 2.8 + q; else if (q < S + X * PI) { const a = (q - S) / X; x = -Math.cos(a) * X; y = T + Math.sin(a) * X; } else if (q < S * 2 + X * PI) { x = X; y = T - (q - S - X * PI); } else { const a = (q - S * 2 - X * PI) / X; x = Math.cos(a) * X; y = 2.8 - Math.sin(a) * X; } pose(m, x, y - 1.1, 0.5, 0, 0, Math.sin(t * 1.4 + i) * 0.04); },
      q => { q.box(0, 0, 0, 2.7, 0.16, 1.7, C.plum, { b: 0 }); q.box(0, 0.05, 0.86, 2.7, 0.18, 0.06, C.mustard, { b: 0 }); for (const s of [-1.3, 1.3]) q.box(s, 0, -0.7, 0.08, 2.2, 0.08, C.steel, { b: 0 }); q.at(0, 0.16, 0, 0, () => (i === 6 ? (WARES[0](q), body(q, 0, 0.45, -0.1, 0, C.mint, 0, true)) : WARES[i % 6](q))); }, 19);
  }, 1.12);

  /** The tree of the year: trolleys nobody took back, with lights. */
  st.build(st.clear(st.ahead(0.84, 12.6, 12.6), 15), b => {
    b.shadow(0, 0, 9, 9); b.cyl(0, 0, 0, 1.6, 1.3, 1.1, C.tomato, 10); b.cyl(0, 1, 0, 0.35, 0.3, 10.6, C.plum, 7); let i = 0;
    for (const [y, r, n] of [[1.5, 3.3, 9], [3.5, 2.7, 8], [5.4, 2.1, 6], [7.2, 1.55, 5], [8.9, 1, 4]]) { for (let j = 0; j < n; j++) { const a = (j + (n % 2) / 2) / n * PI * 2, f = i++ % 3 ? 0x2f9e6e : C.mint; b.at(Math.sin(a) * r, y, Math.cos(a) * r, a, () => { for (const s of [-1, 1]) b.box(s * 0.62, 0.25, 0, 0.1, 0.95, 2, f, { b: 0, rx: 0.2 }); b.box(0, 0.05, 0, 1.2, 0.1, 1.9, f, { b: 0, rx: 0.2 }); b.box(0, 0, 0.98, 1.24, 0.95, 0.1, f, { b: 0, rx: 0.2 }); b.box(0, 1.35, -0.95, 1.5, 0.16, 0.16, C.tomato, { b: 0 }); for (const s of [-0.5, 0.5]) b.box(s, -0.5, 0.55, 0.14, 0.42, 0.42, C.plum, { b: 0 }); }); st.lamp(Math.sin(a) * (r + 1.15), y + 0.2, Math.cos(a) * (r + 1.15), 0.21, [C.mustard, C.tomato, C.cream, C.violet][i % 4], blink(i * 3, 8)); } }
    st.note(0, 2.1, 3.55, 5.8, 'ÅRETS GRAN', '', C.cream); for (const x of [-2.2, 2.2]) b.box(x, 0, 3.5, 0.16, 2.2, 0.16, C.plum, { b: 0 });
    st.move((m, t) => pose(m, 0, 11.7, 0, 0, t * 0.9), q => { const o: number[][] = []; for (let j = 0; j < 10; j++) { const a = j * PI / 5, r = j % 2 ? 0.5 : 1.15; o.push([Math.sin(a) * r, Math.cos(a) * r + 0.6]); } q.prism(0, 0, 0, o, 0.3, C.mustard); }, 14);
  }, 1.4);

  // ------------------------------------------------------------ inside the bends
  /** The break that never ended. */
  st.build(st.clear(st.spot(0.136, 'in', 11, 7, { gap: 1.2 }), 13), b => {
    b.shadow(0, 0, 10.5, 6.6); b.box(0, 0, 0, 10.6, 0.14, 6.6, C.violet, { b: 0 }); b.box(0, 0.05, 0, 9.6, 0.13, 5.6, 0xb79bff, { b: 0 });
    for (const s of [-1, 1]) b.at(s * 3, 0.15, 0.2, -s * 0.9, () => { for (let i = 0; i < 2; i++) b.box(0, i * 0.24, 0, 3, 0.16, 1.4, i ? C.oak : C.wood, { b: 0 }); b.box(0, 0.46, 0, 2.9, 0.28, 1.35, s < 0 ? C.tomato : C.mint, { b: 0.09 }); b.box(0, 0.6, -0.6, 2.9, 0.8, 0.26, s < 0 ? C.tomato : C.mint, { b: 0.09 }); for (const q of s < 0 ? [-0.7, 0.7] : [0.6]) body(b, q, 0.36, 0.1, 0, C.mustard, q > 0 ? 1 : 2, true); });
    b.cyl(0, 0.15, 0.3, 0.75, 0.75, 1, 0x2f7f72, 12); b.cyl(0, 1.15, 0.3, 1.05, 1.05, 0.12, C.oak, 14); b.lathe(0.3, 1.27, 0.3, [[0.2, 0], [0.26, 0.1], [0.16, 0.5], [0, 0.55]], 8, C.tomato); for (let i = 0; i < 4; i++) b.cyl(Math.sin(i * 1.6) * 0.65, 1.27, 0.3 + Math.cos(i * 1.6) * 0.65, 0.1, 0.13, 0.2, C.cream, 6); b.ball(-0.25, 1.33, 0.1, 0.2, 0xd08a45, { seg: 6, sy: 0.7 }); st.steam(0.45, 1.8, 0.3, 0.16, 1.3, 3);
    b.cyl(0, 0.15, -0.6, 0.08, 0.08, 4.5, C.plum, 6); st.move((m, t, near) => pose(m, 0, 4.4, -0.6, Math.sin(t) * 0.05, t * 0.25 + near * 0.6), q => { for (let i = 0; i < 8; i++) q.wedge(1, i * PI / 4, PI / 4, [[3, 0], [2.7, 0.45], [0, 1.25]], i % 2 ? C.cream : C.tomato); q.lathe(0, -0.02, 0, [[0, 0.9], [2.95, 0]], 12, 0xd9795c); }, 8);
    st.note(-3.9, 1.2, -2.4, 3.4, 'FIKARAST', '', C.mustard); for (const x of [-5, -2.8]) b.box(x, 0, -2.5, 0.14, 1.6, 0.14, C.plum, { b: 0 }); b.box(4, 0.15, -2, 1.2, 0.8, 0.8, C.plum, { b: 0 }); b.box(4, 0.95, -2, 1.1, 0.7, 0.4, C.coral, { b: 0.05 }); for (const q of [-0.3, 0.3]) b.cyl(4 + q, 1.3, -1.8, 0.2, 0.2, 0.05, C.plum, 8, { rx: H90 });
  });
  /** What was in the bag, in full size. */
  st.build(st.clear(st.spot(0.455, 'in', 11, 7, { gap: 1.2 }), 13), b => {
    b.shadow(0, 0, 10.6, 6.6); for (const [x, z, w, d] of [[0, 3.2, 10.6, 0.3], [0, -3.2, 10.6, 0.3], [-5.2, 0, 0.3, 6.6], [5.2, 0, 0.3, 6.6], [-1.2, 0, 0.25, 6.4], [2.4, 0, 0.25, 6.4]]) b.box(x, 0, z, w, 0.85, d, C.tomato, { b: 0 });
    b.box(0, 0, 0, 10.4, 0.12, 6.4, C.cream, { b: 0 }); for (let i = 0; i < 9; i++) { const x = -3.2 + ((i * 7) % 5 - 2) * 0.6, z = ((i * 3) % 7 - 3) * 0.75; b.cyl(x, 0.35 + (i % 3) * 0.32, z, 0.32, 0.32, 1.9, i % 2 ? C.oak : 0xf0cfa0, 7, { rx: H90, ry: i * 1.3 }); } // wooden plugs
    for (let i = 0; i < 9; i++) nut(b, 0.6 + ((i * 5) % 4 - 1.5) * 0.7, 0.15 + (i % 3) * 0.42, ((i * 3) % 7 - 3) * 0.75, 0.62, i % 3 ? C.steel : C.mustard, { rx: (i % 3) * 0.5, ry: i }); for (let i = 0; i < 4; i++) b.at(3.8, 0.45 + (i % 2) * 0.4, -2.2 + i * 1.3, i * 0.8, () => { b.cyl(0, 0, -1, 0.2, 0.2, 1.7, C.violet, 7, { rx: H90 }); b.cyl(0, 0, 0.7, 0.24, 0.55, 0.3, C.violet, 9, { rx: H90 }); });
    st.move((m, t, near) => pose(m, -4, 0.1, -2.3, 0, Math.sin(t * 0.8) * 0.3 * (0.3 + near)), q => { q.tube([[0, 0, 0], [0, 5.1, 0], [0.12, 5.45, 0], [0.45, 5.6, 0], [2.6, 5.6, 0]], 0.26, C.plum, 6); }, 8); st.note(1.6, 0.9, -3.1, 4.6, 'PÅSE 4 AV 9', '', C.mint);
  });
  /** Cones in a circle around a cake: the pun was unavoidable. */
  st.build(st.clear(st.spot(0.868, 'in', 8.4, 6, { gap: 1, slack: 5 }), 10), b => {
    b.shadow(0, 0, 8, 5.6); b.cyl(0, 0, 0, 1.2, 1.1, 0.8, C.violet, 12); b.cyl(0, 0.8, 0, 0.85, 0.85, 0.5, C.cream, 12); for (let i = 0; i < 6; i++) b.ball(Math.sin(i) * 0.6, 1.35, Math.cos(i) * 0.6, 0.12, C.tomato, { seg: 5 });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.5, h = [2.2, 1.3, 1.9, 0.9, 2.4, 1.6][i], r = h * 0.3; st.move((m, t, near) => pose(m, Math.sin(a) * 2.9, Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.22 * near, Math.cos(a) * 2.1, 0.08 * Math.sin(t * 1.6 + i), a + PI + Math.sin(t * 0.7 + i) * 0.4), q => { q.box(0, 0, 0, r * 3, 0.12, r * 3, C.plum, { b: 0 }); q.cyl(0, 0.1, 0, r, r * 0.68, h * 0.38, C.violet, 10); q.cyl(0, 0.1 + h * 0.38, 0, r * 0.68, r * 0.46, h * 0.25, C.cream, 10); q.cyl(0, 0.1 + h * 0.63, 0, r * 0.46, r * 0.12, h * 0.37, C.violet, 10); for (const s of [-1, 1]) q.ball(s * r * 0.26, h * 0.62, r * 0.56, r * 0.17, C.dark, { seg: 5 }); if (i === 4) { q.box(0, h * 0.47, r * 0.72, r * 0.9, h * 0.06, 0.08, C.plum, { b: 0 }); } }, 6); }
    st.note(0, 2.3, -2.7, 4, 'KON-FERENS', '', C.plum, C.cream); for (const x of [-1.6, 1.6]) b.box(x, 0, -2.8, 0.14, 2.4, 0.14, C.plum, { b: 0 });
  });

  // ------------------------------------------------------------ tall things that sweep past
  /** Rolled carpets in a wall, ends towards the road. */
  const carpets = (u: number, side: 1 | -1 | 'out' | 'in') => st.build(st.spot(u, side, 10.6, 5, { gap: 0.8 }), b => {
    b.shadow(0, 0, 10.6, 5); let i = 0; for (let row = 0; row < 5; row++) for (let j = 0; j < 6 - (row % 2) - (row > 3 ? 1 : 0); j++) { const c = RUGS[(i * 5 + row) % 8], x = (j - (5 - (row % 2)) / 2) * 1.68, y = 0.82 + row * 1.45, out = ((i * 7) % 5) * 0.22; i++; b.cyl(x, y, -2.4 + out, 0.82, 0.82, 4.2, c, 9, { rx: H90 }); const z = 1.82 + out; b.lathe(x, y, z, [[0.68, 0], [0.46, 0]], 9, C.cream, { rx: H90 }); b.lathe(x, y, z, [[0.26, 0], [0, 0]], 7, C.plum, { rx: H90 }); }
    for (const s of [-1, 1]) { b.box(s * 5.15, 0, 1.4, 0.3, 8.6, 0.3, C.plum, { b: 0 }); b.box(s * 5.15, 0, -1.8, 0.3, 8.6, 0.3, C.plum, { b: 0 }); }
    b.box(1.7, 4.4, 2.75, 1.5, 3.9, 0.08, C.coral, { b: 0 }); for (let q = 0; q < 4; q++) b.box(1.7, 4.8 + q * 0.95, 2.8, 1.5, 0.3, 0.06, q % 2 ? C.cream : C.plum, { b: 0 }); st.note(-2.2, 7.3, 1.75, 4.2, 'METERVARA', 'Vi mäter på känn', C.cream); // one of them came loose
  });
  /** Rolls standing on end; they never quite stand still. */
  const standing = (u: number, side: 1 | -1 | 'out' | 'in', n = 5) => st.build(st.spot(u, side, n * 1.5, 2.6, { gap: 1 }), b => {
    b.shadow(0, 0, n * 1.5, 2.6); b.box(0, 0, 0, n * 1.5, 0.5, 2.5, C.plum, { b: 0 }); b.box(0, 2.1, 1.2, n * 1.5, 0.16, 0.12, C.steel, { b: 0 });
    for (let i = 0; i < n; i++) { const h = 6.2 + ((i * 5) % 4) * 1.35, c = RUGS[(i * 3 + n) % 8]; st.move((m, t, near) => pose(m, (i - (n - 1) / 2) * 1.45, 0.4, (i % 2) * 0.5 - 0.3, 0.03 + Math.sin(t * 1.5 + i * 2) * (0.015 + near * 0.05), 0, Math.sin(t * 1.1 + i * 1.7) * (0.02 + near * 0.035)), q => { q.cyl(0, 0, 0, 0.66, 0.66, h, c, 9); for (const y of [h * 0.3, h * 0.75]) q.cyl(0, y, 0, 0.7, 0.7, 0.3, C.cream, 9); q.lathe(0, h + 0.02, 0, [[0.4, 0], [0.22, 0]], 8, C.plum); }, 11); }
  });
  /** A rack that has begun to lean out over the edge. A broom is in charge of it. */
  const leaning = (u: number, side: 1 | -1 | 'out' | 'in') => st.build(st.spot(u, side, 7.4, 4, { gap: 0.9 }), b => {
    b.shadow(0, 0, 7.2, 3.6); b.box(0, 0, -0.7, 7, 0.24, 2.6, C.wood, { b: 0 }); b.tube([[2.2, 0, 1.85], [2.2, 4, 0.75]], 0.1, C.oak, 5); b.box(2.2, 0, 1.75, 1, 0.36, 0.3, C.tomato, { b: 0 }); st.note(-1, 0.4, 1.75, 3.6, 'KVASTEN HÅLLER', '', C.mustard); for (const x of [-2.2, 0.2]) b.box(x, 0, 1.7, 0.12, 0.6, 0.12, C.plum, { b: 0 });
    st.move((m, t, near) => pose(m, 0, 0.2, -1.6, 0.27 + Math.sin(t * 0.9) * 0.008 + Math.abs(Math.sin(t * 7)) * 0.022 * near), q => {
      for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) q.box(s * 3.4, 0, z, 0.22, 13.4, 0.2, C.violet, { b: 0 });
      for (let l = 0; l < 5; l++) { const y = 0.4 + l * 2.55; for (const z of [-1.1, 1.1]) q.box(0, y - 0.26, z, 6.8, 0.26, 0.14, C.cream, { b: 0, rz: l % 2 ? 0.012 : -0.015 }); let x = -3.2; for (let i = 0; x < 2.4; i++) { const w = [2.4, 1.7, 2.6][(i + l) % 3], h = 1.25 + ((i * 3 + l) % 3) * 0.32, tone = [C.coral, C.kraft, C.mint, C.cream, C.violet, C.mustard, 0xe3bd8e][(i * 2 + l * 3) % 7]; q.box(x + w / 2, y, 0.12 + ((i + l) % 3) * 0.18, w - 0.1, h, 2.3, tone, { b: 0.16, rz: ((i + l) % 3 - 1) * 0.035 }); q.box(x + w / 2, y, 0.13 + ((i + l) % 3) * 0.18, 0.26, h + 0.02, 2.33, C.plum, { b: 0 }); x += w + 0.05; } }
      q.box(-1.9, 12.9, 0.6, 1.9, 0.7, 2.6, TONES[1], { b: 0, rx: 0.12 });
    }, 15);
  });
  /** Mast with a platform that goes up and down all day. Mostly up. */
  const mast = (u: number, side: 1 | -1 | 'out' | 'in', w: number) => st.build(st.spot(u, side, 4.6, 4, { gap: 0.8 }), b => {
    const T = 13; b.shadow(0, 0, 4.4, 3.8); b.box(0, 0, 0, 4.2, 0.4, 3.6, C.mustard, { b: 0 }); for (let i = 0; i < 5; i++) b.box(-1.6 + i * 0.8, 0.02, 1.81, 0.4, 0.36, 0.04, C.plum, { b: 0 });
    for (const s of [-0.75, 0.75]) b.box(s, 0.3, -1.3, 0.28, T, 0.36, C.mint, { b: 0 }); for (let i = 0; i < 8; i++) b.box(0, 1.2 + i * 1.55, -1.35, 1.7, 0.16, 0.16, C.cream, { b: 0, rz: i % 2 ? 0.5 : -0.5 }); b.box(0, T + 0.2, -1.1, 2.3, 0.7, 1, C.plum, { b: 0 }); st.lamp(0, T + 1.2, -1.1, 0.34, 0xff8a2a, blink(w, 7)); st.lamp(1.75, 1, 1.5, 0.2, C.mint, blink(w + 3, 7));
    st.move((m, t) => { const q = (Math.sin(t * 0.55 + w) + Math.sin(t * 0.55 + w) ** 3 * 0.4) / 1.4; pose(m, 0, 5.9 + q * 5.2, 0.3); }, q => { q.box(0, 0, 0, 3.6, 0.2, 2.9, C.plum, { b: 0 }); q.box(0, 0.02, 1.47, 3.6, 0.22, 0.06, C.mustard, { b: 0 }); q.box(0, 0.1, -1.4, 1.9, 1.6, 0.16, C.steel, { b: 0 }); q.at(0.1, 0.2, 0, 0.2, () => WARES[w % 6](q)); q.at(-1.1, 0.2, 0.4, -0.3, () => body(q, 0, 0, 0, 0, C.mustard, w), 0.8); }, 14);
    st.move((m, t) => { const q = (Math.sin(t * 0.55 + w) + Math.sin(t * 0.55 + w) ** 3 * 0.4) / 1.4; pose(m, 0, 6.2 - q * 5.2, -1.75); }, q => q.box(0, 0, 0, 1.3, 1.7, 0.4, C.plum, { b: 0 }), 14);
  });
  /** The screw that was left over. It is still being screwed. */
  const leftover = (u: number, side: 1 | -1 | 'out' | 'in', c: number) => st.build(st.spot(u, side, 4.4, 4, { gap: 0.8 }), b => {
    b.shadow(0, 0, 4, 4); b.box(0, 0, 0, 4, 0.8, 3.6, C.oak, { b: 0.08 }); b.cyl(0, 0.8, 0, 1.1, 0.7, 0.16, mix(C.oak, C.plum, 0.5), 10); for (let i = 0; i < 5; i++) b.box(Math.sin(i * 2.2) * 1.4, 0.8, Math.cos(i * 2.2) * 1.2, 0.7, 0.1, 0.16, 0xf0cfa0, { b: 0, ry: i }); st.note(0, 0.12, 1.85, 3.4, 'BLEV ÖVER', '', C.tomato, C.cream);
    st.move((m, t, near) => { pose(m, 0, 0.75 + Math.sin(t * 0.7) * 0.12, 0, 0, -t * 1.3, 0); void near; }, q => screw(q, 0.95, 8.6, c), 10); nut(b, 1.5, 0.8, 1, 0.5, C.steel);
  });
  /** A till that has been going since the sale began, and its receipt. */
  const receipt = (u: number, side: 1 | -1 | 'out' | 'in') => st.build(st.spot(u, side, 4.8, 3, { gap: 0.8 }), b => {
    b.shadow(0, 0, 4.8, 3); b.box(0, 0, 0, 4.6, 1.5, 2.6, C.coral, { b: 0.1 }); b.box(0, 1.5, 0, 4.8, 0.2, 2.8, C.plum, { b: 0 }); b.box(-0.5, 1.7, 0, 2.8, 2.1, 1.7, C.plum, { b: 0.2 }); b.box(-0.5, 2.5, 0.87, 2.2, 0.9, 0.06, C.mint, { b: 0 }); for (let i = 0; i < 6; i++) b.box(-1.2 + (i % 3) * 0.7, 1.85 + Math.floor(i / 3) * 0.3, 0.88, 0.45, 0.2, 0.08, i === 5 ? C.mustard : C.cream, { b: 0 });
    b.box(1.75, 1.7, -0.7, 0.2, 10, 0.2, C.plum, { b: 0 }); b.cyl(0.55, 11.4, -0.7, 0.28, 0.28, 0.1, C.plum, 6); b.box(0.4, 11.5, -0.7, 2.9, 0.2, 0.2, C.plum, { b: 0 }); st.lamp(1.75, 11.95, -0.7, 0.32, C.mustard, blink(2, 5));
    for (let g = 0; g < 6; g++) st.move((m, t, near) => { const q = Math.sin(t * 1.7 - g * 0.9) * (0.12 + near * 0.16); pose(m, -0.1 + q * (6 - g) * 0.12, 3.6 + g * 1.32, 0.15 + Math.sin(g * 1.4 + t * 0.9) * 0.18 - g * 0.13, 0.12 * Math.sin(t * 1.2 + g), 0, q * 0.3); }, q => { q.box(0, 0, 0, 2.9, 1.36, 0.05, C.white, { b: 0 }); for (let i = 0; i < 2; i++) { q.box(-0.55, 0.3 + i * 0.6, 0.03, [1.4, 1, 1.5, 0.8][(i + g) % 4], 0.17, 0.03, 0x8a78a0, { b: 0 }); q.box(1.02, 0.3 + i * 0.6, 0.03, 0.45, 0.17, 0.03, i % 2 ? 0x8a78a0 : C.coral, { b: 0 }); } }, 9);
  });
  // Rows of parcels get a quiet stretch behind them: dark covers over whatever is there.
  for (const u of [0.095, 0.29, 0.555, 0.75]) for (const side of [-1, 1] as const) for (const o of [-1, 7.4, 15.8]) st.build(st.spot(u + o / L, side, 7.9, 1.3, { gap: 1.3, slack: 2, roam: 2 }), b => {
    b.shadow(0, 0, 7.9, 1.5); b.box(0, 0, 0, 7.8, 6.6, 1.1, 0x4a4468, { b: 0 }); for (let i = 0; i < 5; i++) b.box(-3.1 + i * 1.55, 0, 0.56, 0.7, 6.5, 0.14, 0x55507a, { b: 0 }); b.box(0, 6.5, 0, 7.9, 0.16, 1.3, 0x38325a, { b: 0 });
  });
  // Four parts of the hall, each with a colour and tall things of its own: carpets, what was left over, lifts, tills.
  carpets(0.04, 1); standing(0.05, -1); carpets(0.072, -1); standing(0.082, 1); standing(0.122, 1); standing(0.2, 'out'); carpets(0.222, 'out'); standing(0.24, 'out', 4);
  leftover(0.262, 'out', C.mustard); leaning(0.31, -1); leftover(0.322, 1, C.mint); leftover(0.352, -1, C.coral); leaning(0.392, 1); leftover(0.41, -1, C.mustard); leaning(0.425, 1); leftover(0.5, 'out', C.mint);
  mast(0.528, 'out', 1); mast(0.582, 'out', 4); mast(0.652, 'out', 2); mast(0.672, 'out', 5); mast(0.7, -1, 3); mast(0.735, -1, 0); mast(0.768, -1, 1);
  receipt(0.815, 1); receipt(0.835, -1); receipt(0.862, 'out'); receipt(0.915, 'out'); receipt(0.935, 'out'); receipt(0.952, 1); receipt(0.968, -1);

  // Breaths: a few metres of free floor where one sees into the hall.
  for (const [u, side] of [[0.35, -1], [0.605, -1], [0.965, -1]] as const) st.spot(u, side, 9, 3.4, { gap: 0.4, slack: 0, roam: 4 });

  // ------------------------------------------------------------ over the road
  /** Goods on their way from one side to the other, and one thing that should not be there. */
  const belt = (u: number) => st.over(u, (b, hw) => {
    const w = hw + 2.5; for (const z of [-0.75, 0.75]) b.box(0, 7.3, z, w * 2, 0.42, 0.12, C.cream, { b: 0 }); b.box(0, 7.36, 0, w * 2, 0.1, 1.4, C.violet, { b: 0 }); for (let i = 0; i <= 4; i++) for (const z of [-0.8, 0.8]) b.box((i / 2 - 1) * w * 0.98, 7.3, z, 0.08, 12.6, 0.08, C.plum, { b: 0 }); for (const s of [-1, 1]) st.lamp(s * w, 7.9, 0.8, 0.2, C.mustard, blink(s, 3));
    for (let i = 0; i < 6; i++) st.move((m, t) => { const q = (t * 0.07 + i / 6) % 1; pose(m, (q * 2 - 1) * w, 7.47, 0, 0, i * 0.5, 0, Math.max(0.001, Math.min(1, q * 14, (1 - q) * 14))); }, q => { if (i % 2) WARES[(i * 2 + 1) % 6](q); else { q.box(0, 0, 0, 1.8, 0.8, 1.1, TONES[i % 5], { b: 0 }); q.box(0, 0, 0, 0.3, 0.82, 1.12, C.mint, { b: 0 }); } }, 14);
  });
  /** Tape measure pulled out across the road. */
  st.over(0.405, (b, hw) => {
    b.cyl(hw + 1.6, 8.3, -0.7, 2, 2, 1.4, C.tomato, 16, { rx: H90 }); b.lathe(hw + 1.6, 8.3, 0.72, [[1.3, 0], [0, 0.05]], 14, C.cream, { rx: H90 }); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) b.box(s * (hw + 1.2), 8.5 + q * 0.01, -0.5 + q * 0.5, 0.07, 11, 0.07, C.plum, { b: 0 }); b.box(-hw - 1.2, 6.5, 0, 0.3, 1.5, 0.5, C.steel, { b: 0 });
    const r = k.a.rect('tape', 640, 48, (c, w, h) => { c.fillStyle = '#ffd98a'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = '#3b1b4a'; for (let i = 0; i < 80; i++) c.fillRect(i * 8, 0, 2, i % 5 ? 9 : 18); c.font = '900 25px system-ui, sans-serif'; for (let i = 0; i < 10; i++) c.fillText(i === 6 ? 'typ 7' : String(i + 1), 32 + i * 64, 34); });
    b.box(0, 6.65, 0, hw * 2 + 2.6, 1.02, 0.08, C.mustard, { b: 0 }); b.sign(0, 7.16, 0.05, hw * 2 + 2.4, 0.96, r, { two: true });
  });
  /** A crane that has gone home, with somebody's bath in it. */
  const hanging = (u: number, side: number, bed: boolean) => st.over(u, (b, hw) => {
    const x = side * hw * 0.42, top = Math.min(13, 19 - track.at(u * L).y); b.box(0, top + 0.6, 0, hw * 2 + 8, 0.6, 0.5, C.mustard, { b: 0 }); for (let i = 0; i < 6; i++) b.box((i - 2.5) * 4, top + 0.62, 0.27, 0.8, 0.56, 0.04, C.plum, { b: 0, rz: 0.4 }); b.box(x, top, 0, 1.4, 0.8, 1.2, C.tomato, { b: 0 }); st.lamp(x, top - 0.2, 0.7, 0.2, 0xff8a2a, blink(0, 1));
    st.move((m, t, near) => pose(m, x, top, 0, Math.sin(t * 0.9) * (0.05 + 0.05 * near), 0.5 + Math.sin(t * 0.35) * 0.35, Math.sin(t * 0.7 + 1) * 0.05), q => { const y = 6.9 - top; q.box(0, y + 3.2, 0, 0.1, -y - 3.2, 0.1, C.plum, { b: 0 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.tube([[0, y + 3.2, 0], [sx * 1.6, y + 0.4, sz * 0.8]], 0.05, C.cream, 4);
      q.at(0, y, 0, 0, () => { WARES[bed ? 0 : 2](q); if (bed) { q.ball(0.1, 1.45, 0, 0.3, 0xf0b98e, { seg: 7 }); q.ball(0.1, 1.62, -0.03, 0.3, C.tomato, { seg: 6, sy: 0.6 }); } }, 1.7); }, 14);
  });
  belt(0.06); hanging(0.262, -1, true); belt(0.29); hanging(0.54, 1, false); hanging(0.715, 1, true); belt(0.75); hanging(0.878, -1, false); belt(0.96);

  // ------------------------------------------------------------ a work glove that points out the bend
  const glove = (u: number, c: number) => { const p = st.ahead(u, 4.4, 2.2); if (!p) return; const dir = Math.sign(track.at(u * L + 26).k) || 1; st.build(p, b => {
    b.shadow(0, 0, 2.6, 1.4); b.box(0, 0, 0, 1.8, 0.4, 1.3, C.plum, { b: 0 }); b.box(0, 0.3, 0, 0.26, 3.2, 0.26, C.plum, { b: 0 }); for (let i = 0; i < 3; i++) st.lamp(dir * (-0.9 + i * 0.9), 0.62, 0.6, 0.17, C.tomato, t => ((t * 1.8 - i / 3 + 3) % 1 < 0.4 ? 1 : 0.1));
    st.move((m, t) => pose(m, dir * (0.12 + 0.28 * Math.abs(Math.sin(t * 2.6))), 4.2, 0, 0, 0, Math.sin(t * 2.6) * 0.03), q => { q.box(-dir * 0.75, -0.85, 0, 1.7, 1.7, 0.7, c, { b: 0.2 }); q.box(dir * 1.15, 0.05, 0, 2.5, 0.62, 0.62, c, { b: 0.16 }); for (let i = 0; i < 3; i++) q.box(dir * 0.42, -0.42 - i * 0.44 + 0.02, 0.1, 1, 0.42, 0.7, mix(c, C.plum, 0.12), { b: 0.12 }); q.box(-dir * 0.4, 0.75, 0.05, 0.55, 0.85, 0.5, c, { b: 0.14, rz: -dir * 0.5 }); q.box(-dir * 1.95, -1, 0, 0.9, 2, 0.95, C.tomato, { b: 0.12 }); q.box(-dir * 1.5, -1.02, 0, 0.22, 2.04, 1, C.cream, { b: 0 }); }, 6);
  }, 1.45); };
  glove(0.18, C.cream); glove(0.52, C.mustard); glove(0.885, C.cream);

  // ------------------------------------------------------------ the beat: posts behind the barrier, now and then with an arm that reaches in over the road
  const PARTS: [number, number][] = [[0.255, C.violet], [0.505, C.mustard], [0.8, C.mint], [1, C.coral]], tint = (u: number) => PARTS.find(p => u < p[0])![1];
  st.beat((b, side, i, u, s) => {
    const c = tint(u); b.box(0, 0, 0, 0.26, 6.9, 0.26, c, { b: 0 }); b.box(0, 1.5, 0, 0.32, 0.55, 0.32, C.cream, { b: 0 }); b.box(0, 3.6, 0, 0.32, 0.55, 0.32, C.cream, { b: 0 }); if (i % 2) b.pool(0, 1.6, 2, c, 0.4, 0.05);
    if (i % 4 === (side > 0 ? 0 : 2) && openAbove(k, s) && !inJump(k, s) && !st.gates.some(g => Math.abs(track.delta(g, s)) < 7)) { b.box(0, 6.9, 2.4, 0.2, 0.2, 5, c, { b: 0 }); b.box(0, 7.4, 1.5, 0.12, 0.12, 3.1, C.plum, { b: 0, rx: 0.3 }); b.cyl(0, 6.65, 4.7, 0.36, 0.16, 0.28, C.plum, 6); st.lamp(0, 6.66, 4.7, 0.18, c, () => 1); }
  });
  // The aisles in rising order, over the left shoulder, away from the map. Never in front of a landmark.
  const marks = [0.15, 0.475, 0.64, 0.885]; [3, 7, 12, 17, 21, 26, 34, 42].forEach((n, i) => { const u = [0.055, 0.115, 0.21, 0.275, 0.37, 0.54, 0.6, 0.955][i], s = u * L; if (!openAbove(k, s) || inJump(k, s) || marks.some(m => { const e = track.delta(s, m * L); return e > 0 && e < 40; })) return;
    st.over(u, (_b, hw) => board(k, 1.1 - hw, 6.1, 0, 2.3, 2.3, k.a.rect('aisle' + n, 160, 160, (c, w, h) => { const t = tint(u); c.fillStyle = css(t); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(t === C.violet ? C.cream : C.plum); fitText(c, 'GÅNG', w / 2, h * 0.2, w - 30, 40); fitText(c, String(n), w / 2, h * 0.62, w - 22, 116); }), { frame: C.cream, two: true, hang: 4 })); });
  st.finish();
}

// ==================================================================== the restaurant
const GRAVY = 0xcfa06a, MEAT = [0x8a4a26, 0x9a5630, 0x7a3d1e], RYE = 0xc58a4c, PEA = 0x66b83a, LINGON = 0xd3173a, TEAL = 0x1f6d66, COFFEE = 0x4a2416;
const dish = (b: Builder, x: number, y: number, z: number, r: number, i: number) => { b.lathe(x, y, z, [[r * 0.6, 0], [r, r * 0.16], [0, r * 0.08]], 7, C.white); if (i % 3 === 2) { b.ball(x, y + r * 0.2, z, r * 0.55, 0xd08a45, { seg: 7, sy: 0.6 }); b.ball(x, y + r * 0.45, z, r * 0.2, C.cream, { seg: 5 }); } else { for (let j = 0; j < 4; j++) b.ball(x + Math.sin(j * 1.57) * r * 0.32, y + r * 0.26, z + Math.cos(j * 1.57) * r * 0.32, r * 0.25, MEAT[j % 3], { seg: 5 }); b.ball(x - r * 0.45, y + r * 0.2, z, r * 0.25, i % 2 ? 0xffe7a3 : PEA, { seg: 5 }); } };

export function nearRestaurant(k: Kit) {
  const st = new Stage(k), { track } = k, L = track.length;

  // ------------------------------------------------------------ landmarks
  /** The coffee machine. Somebody lives in it. */
  st.build(st.clear(st.ahead(0.17, 11.0, 7.0), 11), b => {
    b.shadow(0, 0, 11.4, 7.4); b.box(0, 0, 0, 10.6, 1.1, 6.6, C.plum, { b: 0.14 }); b.box(-3.7, 1, -0.4, 3.2, 8, 5.4, C.tomato, { b: 0.3 }); b.box(1.6, 1, -2.2, 7.6, 8, 1.9, C.tomato, { b: 0.2 }); b.box(0, 6.4, -0.2, 10.6, 2.7, 6, C.tomato, { b: 0.35 }); b.box(0, 6.25, 0, 10.7, 0.3, 6.1, C.cream, { b: 0 });
    b.cyl(-2.8, 9, -0.6, 1, 1.9, 1.6, C.cream, 12); for (let i = 0; i < 9; i++) b.ball(-2.8 + Math.sin(i * 2.4) * 0.38 * Math.sqrt(i), 10.65, -0.6 + Math.cos(i * 2.4) * 0.38 * Math.sqrt(i), 0.36, i % 2 ? COFFEE : 0x6d3820, { seg: 5, sy: 0.7 }); b.cyl(3.6, 9, -0.8, 0.5, 0.4, 1.3, C.plum, 8); st.steam(3.6, 10.2, -0.8, 0.75, 1.2, 4); st.steam(4.9, 5.3, 2.2, 0.45, 3.4, 4);
    b.cyl(2.3, 5.4, 0.9, 0.5, 0.85, 1, C.plum, 10); // the jug
    b.lathe(2.3, 1.1, 0.9, [[1.9, 0], [2.15, 0.4], [2.15, 2.2], [0, 2.2]], 16, COFFEE); b.lathe(2.3, 3.3, 0.9, [[2.15, 0], [1.9, 0.75], [1.5, 1.1], [1.62, 1.35]], 16, 0xd8f0ea); b.lathe(2.3, 4.2, 0.9, [[1.66, 0], [1.75, 0], [1.75, 0.4], [1.5, 0.4]], 14, C.plum); b.tube([[4.2, 1.9, 1.4], [5.1, 2.2, 1.6], [5.1, 3.9, 1.6], [4, 4.4, 1.3]], 0.24, C.plum, 6);
    st.move((m, t) => pose(m, 2.3 + Math.sin(t * 9) * 0.03, 3.2, 0.9), q => q.cyl(0, 0, 0, 0.17, 0.2, 2.3, 0x7a4326, 6), 9);
    b.box(-3.7, 1.1, 2.32, 1.3, 2.4, 0.12, C.plum, { b: 0 }); b.box(-3.7, 1.1, 2.39, 1.1, 2.2, 0.08, C.mint, { b: 0 }); b.ball(-3.3, 2.1, 2.46, 0.09, C.mustard, { seg: 5 }); b.box(-3.7, 1.1, 2.9, 1.4, 0.05, 0.8, LINGON, { b: 0 }); b.box(-3.7, 4.2, 2.32, 1.7, 1.5, 0.1, C.cream, { b: 0 }); b.box(-3.7, 4.32, 2.38, 1.45, 1.25, 0.06, 0xffe08a, { b: 0, glow: true }); for (const s of [-0.62, 0.62]) b.box(-3.7 + s, 4.3, 2.44, 0.34, 1.3, 0.06, C.violet, { b: 0 }); body(b, -5, 1.1, 2.8, 0.2, C.mustard, 1);
    st.note(1.1, 6.6, 2.9, 7.6, 'BRYGGT 07.15', '', C.cream); for (let i = 0; i < 4; i++) st.lamp(-4.9 + i * 0.55, 7.7, 2.9, 0.22, [C.mint, C.mustard, 0xff7a5a, C.mint][i], blink(i, 4));
  });
  /** Yesterday's plates. They sway when anybody drives by. */
  st.build(st.clear(st.ahead(0.74, 7.4, 6.3), 10), b => {
    b.shadow(0, 0, 6.6, 6); b.box(0, 0, 0, 6.4, 3.4, 5.4, C.steel, { b: 0.1 }); b.box(0, 3.4, 0, 6.7, 0.16, 5.7, TEAL, { b: 0 }); b.box(0, 0.3, 2.7, 5.4, 1.4, 0.1, TEAL, { b: 0 }); st.note(0, 1.9, 2.85, 6, 'DISKEN', '', C.mustard); let y = 3.56;
    for (let g = 0; g < 5; g++) { const y0 = y, h = 1.12; y += h; st.move((m, t, near) => { const a = 0.05 + near * 0.12, q = Math.sin(t * 1.4 - g * 0.35); pose(m, q * a * g * 0.55 + Math.sin(g * 1.3) * 0.32, y0, Math.cos(g * 1.7) * 0.25, 0, 0, -q * a * 0.5); }, q => { for (let i = 0; i < 4; i++) { const r = 2.95 - g * 0.24 + ((g * 3 + i * 5) % 4) * 0.17, c = [C.white, C.cream, C.white, [C.mint, C.coral, C.mustard, C.violet][g % 4]][i]; q.lathe(0, i * 0.28, 0, [[r * 0.55, 0], [r, 0.22], [r * 0.98, 0.28], [r * 0.6, 0.1]], 11, c); } }, 11); }
    st.move((m, t, near) => { const g = 5, a = 0.05 + near * 0.12, q = Math.sin(t * 1.4 - g * 0.35); pose(m, q * a * g * 0.55 + 0.1, y, 0, 0, t * 0.2, -q * a * 0.6); }, q => { q.lathe(0, 0, 0, [[0.6, 0], [0.95, 0.25], [1.05, 1.1], [0.95, 1.1], [0, 0.9]], 12, C.tomato); q.tube([[0.95, 0.35, 0], [1.6, 0.4, 0], [1.6, 0.9, 0], [1, 0.95, 0]], 0.14, C.tomato, 5); q.box(-0.4, 0.8, 0, 0.12, 1.5, 0.3, C.steel, { b: 0, rz: 0.4 }); }, 12);
  }, 1.02);
  /** The mash machine. */
  st.build(st.clear(st.ahead(0.51, 9.9, 6.6), 10), b => {
    b.shadow(0, 0, 9, 6); b.box(0, 0, 0, 8.4, 0.9, 5.2, C.violet, { b: 0.2 }); b.box(-3, 0.8, 0, 2, 7.6, 2.6, C.violet, { b: 0.4 }); b.box(0.2, 7.2, 0, 8, 2.3, 2.9, C.violet, { b: 0.6 }); b.cyl(-4.2, 8.2, 0, 0.5, 0.5, 0.4, C.tomato, 10, { rz: H90 }); b.cyl(1.4, 6.5, 0, 0.45, 0.8, 0.8, C.steel, 10);
    b.lathe(1.4, 0.9, 0, [[1, 0], [1.1, 0.4], [2.35, 1.6], [2.65, 3.3], [2.5, 3.3], [2.2, 2.7]], 18, C.cream); b.lathe(1.4, 3.75, 0, [[2.45, 0], [1.4, 0.35], [0, 0.2]], 14, 0xffe7a3, { smooth: true }); for (const [x, z, r] of [[-0.9, 1.6, 0.6], [2.6, 1.7, 0.45], [4, 0.6, 0.5]]) b.ball(x, 1, z + 0.6, r, 0xffdf90, { seg: 7, sy: 0.5 }); b.ball(3.95, 4.2, 0, 0.5, 0xffe7a3, { seg: 6 });
    st.move((m, t) => pose(m, 1.4 + Math.sin(t * 1.5) * 0.55, 6.6, Math.cos(t * 1.5) * 0.45, 0, t * 4), q => { q.cyl(0, -0.6, 0, 0.16, 0.16, 0.7, C.steel, 6); for (let i = 0; i < 4; i++) { const a = i * PI / 4, p: number[][] = []; for (let j = 0; j <= 8; j++) { const v = j / 8 * PI, w = Math.sin(v) * 0.98 * (v > 1.57 ? 1 : 0.9); p.push([Math.sin(a) * w, -0.5 - (1 - Math.cos(v)) * 1.25, Math.cos(a) * w]); } q.tube(p, 0.075, C.steel, 4); q.tube(p.map(([x, y, z]) => [-x, y, -z]), 0.075, C.steel, 4); } }, 10);
    st.note(0.2, 7.35, 1.55, 7.2, 'MOSMASKINEN', '', C.mint); st.lamp(-3, 9.7, 0, 0.3, 0xff8a2a, blink(0, 1)); st.steam(1.4, 4.4, 0.8, 0.4, 2.6, 3);
  }, 1.1);

  // ------------------------------------------------------------ inside the bends
  /** Crayfish party: hats on, singing, nobody remembers the second verse. */
  st.build(st.clear(st.spot(0.09, 'in', 10.6, 6.4, { gap: 1.1 }), 12), b => {
    b.shadow(0, 0, 10, 6); b.box(0, 0, 0, 10.2, 0.12, 6, C.violet, { b: 0 }); b.box(0, 0.85, 0.2, 7.2, 0.14, 1.9, C.white, { b: 0 }); b.box(0, 0.5, 1.13, 7.2, 0.38, 0.05, LINGON, { b: 0 }); for (const x of [-3, 0, 3]) b.box(x, 0, 0.2, 0.2, 0.85, 1.4, C.wood, { b: 0 });
    b.lathe(0, 1, 0.2, [[0.6, 0], [1.25, 0.3], [0, 0.25]], 14, C.cream); for (let i = 0; i < 7; i++) b.at(Math.sin(i * 2.4) * 0.28 * Math.sqrt(i), 1.38 + (i < 3 ? 0.25 : 0), 0.2 + Math.cos(i * 2.4) * 0.28 * Math.sqrt(i), i * 1.9, () => { b.ball(0, 0, 0, 0.2, 0xe5341d, { seg: 5, sy: 0.7 }); b.box(0, -0.06, -0.3, 0.2, 0.12, 0.4, 0xe5341d, { b: 0 }); for (const s of [-1, 1]) b.box(s * 0.2, 0, 0.32, 0.12, 0.1, 0.3, 0xff5b3c, { b: 0, ry: -s * 0.4 }); });
    for (let i = 0; i < 6; i++) { b.cyl(-3 + i * 1.2, 0.99, 0.75, 0.08, 0.13, 0.24, C.mint, 6); b.cyl(-3.2 + i * 1.25, 0.99, -0.3, 0.32, 0.36, 0.05, C.cream, 8); }
    for (const x of [-4.8, 4.8]) b.box(x, 0, -1.8, 0.14, 4.9, 0.14, C.plum, { b: 0 }); const w: number[][] = []; for (let i = 0; i <= 8; i++) w.push([-4.8 + i * 1.2, 4.85 - Math.sin(i / 8 * PI) * 0.8, -1.8]); b.tube(w, 0.04, C.plum, 4);
    for (let i = 0; i < 4; i++) { const x = -3.3 + i * 2.2, c = [0xffd977, C.tomato, 0xffd977, C.mint][i]; st.move((m, t, near) => pose(m, x, 4.55 - Math.sin((x + 4.8) / 9.6 * PI) * 0.8 + 0.3, -1.8, 0, 0, Math.sin(t * 1.6 + i) * (0.1 + near * 0.2)), q => { q.box(0, -0.35, 0, 0.04, 0.35, 0.04, C.plum, { b: 0 }); q.ball(0, -0.95, 0, 0.62, c, { seg: 9 }); if (!(i % 2)) { for (const s of [-0.22, 0.22]) q.ball(s, -0.85, 0.53, 0.08, C.plum, { seg: 4 }); q.box(0, -1.2, 0.55, 0.4, 0.07, 0.08, C.plum, { b: 0 }); } }, 7); } // paper lanterns
    for (let i = 0; i < 5; i++) st.move((m, t, near) => pose(m, -2.9 + i * 1.45, 0.1, -1.15, 0, 0, Math.sin(t * 2 + 0.2) * (0.1 + near * 0.12)), q => { body(q, 0, 0, 0, 0, [C.mint, C.tomato, C.mustard, C.violet, C.coral][i], i); q.cyl(0, 2.2, 0, 0.3, 0.02, 0.75, [C.tomato, C.mint, C.violet, C.cream, C.mustard][i], 7); q.box(0, 0.98, 0.32, 0.5, 0.55, 0.06, C.white, { b: 0 }); }, 7);
    st.note(-3.3, 0.12, 2.6, 3.4, 'TYST! DE SJUNGER', '', C.cream);
  });
  /** Seven sorts of biscuits. Eight would be showing off. */
  const biscuits = (u: number) => st.build(st.clear(st.spot(u, 'in', 6.6, 6, { gap: 1.1 }), 9), b => {
    b.shadow(0, 0, 6, 6); b.cyl(0, 0, 0, 2.9, 2.9, 0.12, C.coral, 18); b.cyl(0, 0.1, 0, 1, 0.3, 0.9, C.mint, 12); let i = 0;
    for (const [y, r, n] of [[1, 2.5, 9], [2.55, 1.75, 6], [3.85, 1.05, 4]]) { b.lathe(0, y, 0, [[0.2, 0], [r, 0.12], [r + 0.08, 0.3], [r, 0.3], [0, 0.18]], 18, C.white); b.cyl(0, y + 0.1, 0, 0.16, 0.16, 1.5, C.mint, 7); for (let j = 0; j < n; j++) { const a = j / n * PI * 2 + y, q = i++ % 7, x = Math.sin(a) * (r - 0.48), z = Math.cos(a) * (r - 0.48), Y = y + 0.24; if (q === 0) b.lathe(x, Y, z, [[0.14, 0], [0.42, 0], [0.42, 0.22], [0.14, 0.22], [0.14, 0]], 9, 0xe3b06a); else if (q === 1) { b.cyl(x, Y, z, 0.42, 0.38, 0.2, 0xf0cf96, 9); b.ball(x, Y + 0.2, z, 0.17, LINGON, { seg: 5 }); } else if (q === 2) b.box(x, Y, z, 0.8, 0.3, 0.3, 0x6a3a1e, { b: 0.05, ry: a }); else if (q === 3) b.ball(x, Y + 0.25, z, 0.36, 0x54301c, { seg: 7 }); else if (q === 4) { b.box(x, Y, z, 0.62, 0.2, 0.62, 0xf6dba8, { b: 0, ry: a }); b.box(x, Y + 0.2, z, 0.3, 0.05, 0.62, 0x6a3a1e, { b: 0, ry: a }); } else if (q === 5) b.cyl(x, Y, z, 0.4, 0.46, 0.34, 0xd08a45, 8); else b.lathe(x, Y, z, [[0.45, 0], [0.3, 0.3], [0, 0.42]], 8, C.white, { smooth: true }); } }
    b.ball(0, 5.45, 0, 0.26, C.mint, { seg: 7 }); st.note(0, 0.12, 2.75, 3.5, 'SJU SORTER', '', C.plum, C.cream);
  });
  biscuits(0.88);
  /** Potatoes, and the two who peel them. */
  st.build(st.clear(st.spot(0.375, 'in', 9.5, 6.4, { gap: 1.1 }), 12), b => {
    b.shadow(0, 0, 9, 6); let i = 0; for (const [y, r, n] of [[0.45, 2.3, 11], [0.95, 1.6, 8], [1.55, 0.95, 5], [2.05, 0.2, 1]]) for (let j = 0; j < n; j++, i++) { const a = j / n * PI * 2 + y * 3; b.ball(-0.4 + Math.sin(a) * r, y, -0.7 + Math.cos(a) * r * 0.85, 0.62 + (i % 3) * 0.06, [0xc99a5b, 0xb98746, 0xd9ae72][i % 3], { seg: 7, sy: 0.78, ry: i }); }
    for (const s of [-1, 1]) { b.cyl(s * 3.4 - 0.2, 0, 0.8, 0.5, 0.6, 0.7, s < 0 ? C.mint : C.tomato, 8); b.box(s * 2.6, 0.1, 1.9, 0.9, 0.12, 0.7, 0xb98746, { b: 0, ry: s }); st.move((m, t) => pose(m, s * 3.5 - 0.2, 0.35, 0.8, Math.sin(t * 2.4 + s) * 0.05, -s * 0.5), q => { body(q, 0, 0, 0, 0, C.white, s + 1, true); q.cyl(0, 1.75, 0, 0.3, 0.42, 0.6, C.white, 8); q.ball(0, 0.98, 0.72, 0.24, 0xffe7a3, { seg: 6 }); }, 7); for (let j = 0; j < 5; j++) st.move((m, t) => { const v = (t * 0.7 + j / 5) % 1; pose(m, s * 3.3 - 0.2 + s * v * 0.5, 1.3 + Math.sin(v * PI) * 0.7 - v * 1.1, 1.6 + v * 0.5, v * 9, j, 0, 1 - v * 0.4); }, q => q.box(0, 0, 0, 0.34, 0.05, 0.12, 0xb98746, { b: 0 }), 7); }
    st.note(0, 2.6, -2.7, 4.4, 'POTATIS', '', C.mustard); for (const x of [-1.8, 1.8]) b.box(x, 0, -2.8, 0.14, 2.7, 0.14, C.plum, { b: 0 });
  });
  /** Things in aspic. It trembles for everyone who passes. */
  const aspic = (u: number, to: 'in' | 1 | -1) => st.build(st.clear(st.spot(u, to, 5.6, 5.4, { gap: 1.1 }), 7), b => {
    b.shadow(0, 0, 5.4, 5.4); b.cyl(0, 0, 0, 0.9, 0.7, 0.7, C.plum, 12); b.lathe(0, 0.65, 0, [[0.6, 0], [2.6, 0.12], [2.7, 0.4], [2.5, 0.4], [0, 0.25]], 18, C.white); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.ball(Math.sin(a) * 2.15, 1.05, Math.cos(a) * 2.15, 0.27, C.white, { seg: 6, sy: 0.7 }); b.ball(Math.sin(a) * 2.2, 1.2, Math.cos(a) * 2.2, 0.15, C.mustard, { seg: 5 }); }
    st.move((m, t, near) => { const a = 0.02 + near * 0.09, q = Math.sin(t * 11) * a; pose(m, 0, 0.92, 0, Math.sin(t * 9) * a * 0.8, t * 0.1, Math.sin(t * 10 + 1) * a); m.scale(SQUASH.set(1 + q, 1 - q * 1.2, 1 + q)); }, q => { for (let i = 0; i < 10; i++) q.wedge(1, i * PI / 5, PI / 5, [[1.75, 0], [1.72, 0.9], [1.3, 1.7], [0.7, 2.1], [0, 2.05]], i % 2 ? 0x7fe0b8 : 0x55cfa0); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.3 + (i % 5) * 0.32; q.ball(Math.sin(a) * (1.76 - Math.max(0, y - 0.9) * 0.5), y, Math.cos(a) * (1.76 - Math.max(0, y - 0.9) * 0.5), 0.15, i % 3 ? PEA : 0xff8f3f, { seg: 5 }); } q.ball(0, 2.2, 0, 0.35, LINGON, { seg: 7 }); }, 7);
    st.note(0, 0.02, 2.75, 3, 'ALADÅB', '', C.cream);
  });
  aspic(0.664, 'in');

  // ------------------------------------------------------------ tall things that sweep past
  /** Cutlery as tall as lamp posts, in a napkin. */
  const cutlery = (u: number, to: 1 | -1 | 'out' | 'in', n = 4) => st.build(st.spot(u, to, n * 1.5 + 0.4, 1.8, { gap: 0.8 }), b => {
    const w = n * 1.5; b.shadow(0, 0, w + 0.4, 1.8); b.box(0, 0, 0, w + 0.3, 1.5, 1.4, C.cream, { b: 0.12 }); b.box(0, 0.35, 0.02, w + 0.36, 0.3, 1.42, C.tomato, { b: 0 });
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.5, h = 5.6 + ((i * 7 + Math.round(u * 50)) % 4) * 0.7, c = [C.tomato, C.mint, C.mustard, C.violet][(i + Math.round(u * 100)) % 4], z = i % 2 ? 0.25 : -0.2, lean = ((i % 3) - 1) * 0.05; b.at(x, 1, z, 0, () => { b.box(0, 0, 0, 0.5, h * 0.55, 0.26, c, { b: 0.07, rz: lean }); const t = -lean * h * 0.55; if (i % 3 === 0) { b.box(t, h * 0.52, 0, 0.26, 1, 0.16, C.steel, { b: 0 }); b.box(t, h * 0.52 + 0.95, 0, 1.15, 0.35, 0.16, C.steel, { b: 0 }); for (let j = 0; j < 4; j++) b.box(t - 0.48 + j * 0.32, h * 0.52 + 1.25, 0, 0.16, 1.5, 0.14, C.steel, { b: 0 }); } else if (i % 3 === 1) { b.box(t, h * 0.52, 0, 0.24, 1.1, 0.16, C.steel, { b: 0 }); b.lathe(t, h * 0.52 + 1.7, 0, [[0, -0.85], [0.5, -0.5], [0.62, 0], [0.45, 0.6], [0, 0.85]], 10, C.steel, { smooth: true }); } else b.prism(t, h * 0.52, 0, [[-0.24, 0], [0.3, 0], [0.42, 1.2], [0.36, 2.1], [0, 2.8], [-0.24, 2.7]], 0.14, C.steel); }); }
  });
  /** A mill as high as the house, turned by nobody. */
  const mill = (u: number, to: 1 | -1 | 'out' | 'in', c: number) => st.build(st.spot(u, to, 3.4, 3.2, { gap: 0.8 }), b => {
    b.shadow(0, 0, 3.4, 3.4); b.lathe(0, 0, 0, [[1.5, 0], [1.55, 0.6], [1.15, 1.2], [0.85, 2.6], [1.05, 4], [1.3, 4.6], [1.3, 5], [0, 5]], 14, c, { smooth: true }); b.cyl(0, 0.7, 0, 1.58, 1.4, 0.25, C.cream, 14); for (let i = 0; i < 9; i++) b.ball(Math.sin(i * 2.4) * 1.6, 0.1, Math.cos(i * 2.4) * 1.5, 0.13, C.dark, { seg: 4 });
    st.move((m, t, near) => pose(m, 0, 5.05, 0, 0, t * (0.5) + near * 1.5), q => { q.lathe(0, 0, 0, [[1.25, 0], [1.3, 0.5], [0.8, 1.2], [0.35, 1.5], [0, 1.5]], 14, c, { smooth: true }); q.box(0.9, 1.35, 0, 2.4, 0.2, 0.3, C.steel, { b: 0 }); q.cyl(2, 1.4, 0, 0.17, 0.2, 0.9, C.cream, 7); q.ball(0, 1.75, 0, 0.38, C.mustard, { seg: 8 }); q.box(0, 0.12, 1.24, 0.6, 0.35, 0.14, C.cream, { b: 0 }); }, 8);
  });
  /** Toaster with a grudge: throws the toast when somebody passes. */
  const toaster = (u: number, to: 1 | -1 | 'out' | 'in', c: number) => st.build(st.spot(u, to, 4.8, 3.2, { gap: 0.8 }), b => {
    b.shadow(0, 0, 4.8, 3.2); b.box(0, 0, 0, 4.3, 0.3, 2.6, C.plum, { b: 0 }); b.box(0, 0.25, 0, 4.4, 3, 2.7, c, { b: 0.45 }); b.box(0, 1.2, 1.36, 3.6, 0.3, 0.04, C.cream, { b: 0 }); for (const z of [-0.55, 0.55]) b.box(0, 3.2, z, 3, 0.08, 0.6, C.dark, { b: 0 }); b.box(2.3, 1.7, 0, 0.5, 0.3, 0.7, C.plum, { b: 0 }); st.lamp(-1.5, 2.3, 1.4, 0.17, C.tomato, blink(1, 3)); st.steam(0, 3.5, 0, 0.35, 2.2, 3);
    for (const [j, z] of [-0.55, 0.55].entries()) st.move((m, t, near) => { const v = Math.max(0, near - j * 0.12), up = Math.sin(Math.min(1, v * 1.6) * PI) * 2.1; pose(m, 0, 2.05 + up + Math.sin(t * 2 + j) * 0.05, z, 0, up * 0.35, up * 0.12); }, q => { q.box(0, 0, 0, 2.5, 2, 0.4, 0xd9964e, { b: 0.1 }); q.box(0, 0.18, 0, 2.1, 1.6, 0.44, 0xf3cf94, { b: 0 }); }, 7);
  });
  /** Desk bell the size of a car. */
  const bell = (u: number, to: 1 | -1 | 'out' | 'in') => st.build(st.spot(u, to, 3.8, 3.8, { gap: 0.8 }), b => {
    b.shadow(0, 0, 3.8, 3.8); b.cyl(0, 0, 0, 1.85, 1.75, 0.5, C.plum, 16); st.note(0, 0, 1.95, 2.6, 'RING EJ', '', C.cream);
    st.move((m, t, near) => pose(m, 0, 0.6 + Math.abs(Math.sin(t * 9)) * 0.16 * near, 0, Math.sin(t * 17) * 0.07 * near, 0, Math.cos(t * 15) * 0.07 * near), q => { q.lathe(0, 0, 0, [[1.7, 0], [1.72, 0.2], [1.5, 1], [0.8, 1.6], [0, 1.8]], 16, C.mustard, { smooth: true }); q.cyl(0, 1.75, 0, 0.16, 0.16, 0.4, C.steel, 6); q.ball(0, 2.25, 0, 0.27, C.tomato, { seg: 7 }); }, 5);
  });
  mill(0.03, 1, C.tomato); cutlery(0.045, -1); toaster(0.062, 1, C.mint); cutlery(0.078, 1); mill(0.17, -1, C.violet); toaster(0.185, 1, C.coral); bell(0.21, 1); cutlery(0.268, 'out'); mill(0.283, 'out', TEAL); bell(0.332, -1);
  cutlery(0.365, 'out', 5); mill(0.385, 'out', C.tomato); toaster(0.42, 'out', C.violet); cutlery(0.485, 'out'); mill(0.5, 'out', C.mustard); bell(0.518, 1); cutlery(0.555, 'out', 5); mill(0.578, 'out', C.violet); cutlery(0.6, -1); toaster(0.615, 'out', C.mint);
  cutlery(0.685, 'out'); mill(0.705, 'out', C.tomato); cutlery(0.748, 1, 5); mill(0.778, 1, TEAL); cutlery(0.8, 'out'); toaster(0.825, 'out', C.mustard); mill(0.845, 1, C.violet); cutlery(0.87, 'out'); toaster(0.895, 'out', C.mint); cutlery(0.915, 'out', 5); mill(0.935, 'out', C.tomato); bell(0.95, -1); cutlery(0.968, 1);

  // ------------------------------------------------------------ over the road
  /** Crispbread on its pole, dried the old way. */
  const bread = (u: number) => st.over(u, (b, hw) => { const w = hw + 1.6; b.cyl(-w, 7.6, 0, 0.13, 0.13, w * 2, C.wood, 6, { rz: -H90 }); for (const s of [-1, 1]) b.box(s * w * 0.96, 7.5, 0, 0.09, 3.9, 0.09, C.plum, { b: 0 });
    for (let i = 0; i < 9; i++) st.move((m, t) => pose(m, (i - 4) * w * 0.2 + (i % 2) * 0.3, 7.45, 0, t * (0.25 + (i % 3) * 0.06) + i, 0, Math.sin(t * 1.3 + i) * 0.06), q => { const o = { rz: H90 }; q.lathe(0.1, 0, 0, [[0.24, 0], [1.05, 0], [1.05, 0.2], [0.24, 0.2], [0.24, 0]], 14, i % 3 ? RYE : 0xa9703a, o); for (let j = 0; j < 8; j++) q.box(0, Math.sin(j * 0.785) * 0.68 - 0.06, Math.cos(j * 0.785) * 0.68, 0.24, 0.12, 0.12, 0x8a5526, { b: 0 }); }, 12); });
  bread(0.055); bread(0.185); bread(0.31); bread(0.66); bread(0.875);
  /** The tray railway: hangs above the edge of the road and is never on time. */
  const railway = (u0: number, u1: number, side: number, y: number) => {
    const n = Math.round((u1 - u0) * L / 3.2), at = (v: number) => { const s = (u0 + (u1 - u0) * v) * L, f = track.at(s), o = side * (f.w + (side > 0 ? f.sr : f.sl) - 0.5); return { x: f.x + f.rx * o, z: f.z + f.rz * o, ry: f.h, s }; };
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), q = at(i / n), r = at((i + 1) / n), len = Math.hypot(q.x - r.x, q.z - r.z) + 0.06, ry = Math.atan2(r.x - q.x, r.z - q.z); k.b.at(p.x, 0, p.z, ry, () => { for (const e of [-0.42, 0.42]) k.b.box(e, y, 0, 0.12, 0.2, len, C.tomato, { b: 0 }); k.b.box(0, y - 0.02, 0, 0.9, 0.08, 0.16, C.plum, { b: 0 }); if (i % 3 === 0) { k.b.box(side * 0.62, y - 0.1, 0, 0.12, 11.4 - y, 0.12, C.plum, { b: 0 }); k.b.box(side * 0.2, y - 0.16, 0, 0.95, 0.1, 0.12, C.plum, { b: 0 }); } }); }
    for (const v of [0, 1]) { const p = at(v); st.build({ ...p, y: 0 }, b => { b.box(0, y - 0.2, 0, 1.7, 1.9, 1.3, TEAL, { b: 0.1 }); b.box(0, y, v ? -0.66 : 0.66, 1.2, 1.2, 0.06, C.dark, { b: 0 }); for (const e of [-0.7, 0.7]) b.box(e, y + 1.6, 0, 0.1, 9.9 - y, 0.1, C.plum, { b: 0 }); st.lamp(0.6, y + 1.85, v ? -0.6 : 0.6, 0.18, C.mint, blink(v, 2)); }); }
    const count = Math.max(4, Math.round((u1 - u0) * L / 12)), mid = at(0.5); st.build({ x: mid.x, y: 0, z: mid.z, ry: 0, s: mid.s }, () => { for (let i = 0; i < count; i++) st.move((m, t) => { const v = (t * 6 / ((u1 - u0) * L) + i / count) % 1, p = at(v); pose(m, p.x - mid.x, y + 0.2, p.z - mid.z, 0, p.ry, Math.sin(t * 2.2 + i) * 0.05, Math.max(0.001, Math.min(1, v * 40, (1 - v) * 40))); }, q => { q.box(0, 0, 0, 1.15, 0.08, 1.7, [C.mint, C.mustard, C.violet, C.coral][i % 4], { b: 0 }); dish(q, 0, 0.08, 0.2, 0.5, i); q.cyl(0.3, 0.08, -0.55, 0.13, 0.16, 0.42, [LINGON, C.cream, 0xffb347][i % 3], 7); }, (u1 - u0) * L * 0.62); });
  };
  railway(0.085, 0.165, 1, 6.5); railway(0.35, 0.47, 1, 6.5); railway(0.67, 0.75, 1, 6.5);

  // ------------------------------------------------------------ a cake that points out the bend
  const cake = (u: number) => { const p = st.ahead(u, 4.6, 2.4); if (!p) return; const dir = Math.sign(track.at(u * L + 26).k) || 1; st.build(p, b => {
    b.shadow(0, 0, 3, 1.8); b.cyl(0, 0, 0, 0.9, 0.7, 0.3, C.plum, 12); b.box(0, 0.2, 0, 0.3, 2.3, 0.3, C.plum, { b: 0 }); for (let i = 0; i < 3; i++) st.lamp(dir * (-0.9 + i * 0.9), 2.45, 0.7, 0.16, C.tomato, t => ((t * 1.8 - i / 3 + 3) % 1 < 0.4 ? 1 : 0.1));
    st.move((m, t) => pose(m, dir * 0.22 * Math.abs(Math.sin(t * 2.6)), 3.9, 0), q => { const o = (e: number) => [[-1.75 - e, -0.55 - e], [0.1, -0.55 - e], [0.1, -1.35 - e * 1.6], [1.85 + e * 1.4, 0], [0.1, 1.35 + e * 1.6], [0.1, 0.55 + e], [-1.75 - e, 0.55 + e]].map(([x, y]) => [x * dir, y]); q.prism(0, 0, -0.15, o(0.2), 0.5, C.plum); q.prism(0, 0, 0.1, o(0.04), 0.75, C.cream); q.prism(0, 0, 0.3, o(-0.2), 0.5, C.tomato); for (const [x, y] of [[-1.45, 0], [-0.75, 0], [-0.05, 0], [0.65, 0], [1.25, 0], [0.3, 0.62], [0.3, -0.62]]) q.ball(x * dir, y, 0.62, 0.2, C.white, { seg: 5, sy: 0.8 }); }, 6);
  }, 1.4); };
  cake(0.33); cake(0.4); cake(0.6); cake(0.84); cake(0.9);

  // ------------------------------------------------------------ the beat: party picks behind the barrier, and now and then a ladle over the road
  const FRILL = [C.tomato, C.mint, C.violet, C.mustard];
  st.beat((b, side, i, u, s) => {
    const c = FRILL[Math.floor(u * 4)], y = 4.3 + (i % 3) * 0.35; b.box(0, 0, 0, 0.2, y + 0.9, 0.2, C.oak, { b: 0 }); b.ball(0, y, 0, 0.55, i % 3 ? MEAT[i % 3] : LINGON, { seg: 5 }); b.cyl(0, 1.3, 0, 0.4, 0.2, 0.7, c, 5); if (i % 2) b.pool(0, 1.7, 2, c, 0.35, 0.05);
    if (side < 0 && i % 4 === 1 && !inJump(k, s) && !st.gates.some(g => Math.abs(track.delta(g, s)) < 7)) { b.box(0, y, -0.2, 0.2, 8.4 - y, 0.2, C.plum, { b: 0 }); b.box(0, 8.3, 2.4, 0.22, 0.2, 5.4, C.steel, { b: 0 }); b.box(0, 7.1, 5, 0.2, 1.3, 0.2, C.steel, { b: 0 }); b.lathe(0, 6.4, 5, [[0, 0], [0.6, 0.2], [0.8, 0.75], [0, 0.6]], 8, C.steel); }
  }, 6.6, 5.4);
  st.finish();
}
