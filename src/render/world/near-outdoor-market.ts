/** Around Julmarknaden: everything is handmade, slightly too large and nearly finished. */
import { type Builder, C, type Spot } from './kit';
import { board } from './common';
import { fir } from './props';
import type { Kit } from './road';
import { armchair, arrow, fireBasket, flames, flicker, heap, label, near, person, SNOW, tilt, type Bend, type Look, type Root, type Scene, type Who } from './near-outdoor';

const RED = 0xb92a2c, PINE = 0x1f6b45, LOG = 0x6e3d2a, GINGER = 0xc27438, CRUST = 0x8c4c26, GOLD = 0xffcf7a, GLOW = 0xffb45c, COPPER = 0xff9f58, WOOL = [C.tomato, 0x2f8f86, C.violet, C.mustard, C.coral], CAPS = [0xe0392f, 0x2f8f68, 0x8a5ff0, C.mustard];
/** One of the locals: pointed hat, beard, opinions. */
const tomte = (i: number, o: Partial<Who> = {}): Who => ({ coat: [0x7d8798, 0x5d6f8f, 0x8a6f5a][i % 3], hat: CAPS[i % 4], tip: true, beard: i % 3 !== 1, legs: LOG, ...o });
const WARM: Partial<Who> = { l: [-0.18, 1.1, 0.48], r: [0.18, 1.1, 0.48] };
const heart = (r: number) => { const p: number[][] = []; for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; p.push([r * 0.062 * 16 * Math.sin(t) ** 3, r * 0.062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return p; };
const ring = (r: number, y: number, n = 12, from = 0, da = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => [Math.sin(from + da * i / n) * r, y + Math.cos(from + da * i / n) * r, 0]);
/** Candle, crooked like all the others. */
function candle(b: Builder, r: number, h: number, c: number) { b.cyl(0, 0, 0, r * 1.7, r * 1.5, 0.3, C.mustard, 9); b.lathe(0, 0.3, 0, [[r, 0], [r * 0.93, h * 0.5], [r * 0.9, h], [r * 0.5, h - 0.12], [0, h - 0.12]], 9, c); for (let i = 0; i < 4; i++) b.box(Math.sin(i * 1.7) * r * 0.92, 0.3 + h * (0.72 - (i % 3) * 0.13), Math.cos(i * 1.7) * r * 0.92, r * 0.34, h * (0.27 + (i % 3) * 0.13), r * 0.34, c, { b: 0 }); b.box(0, h + 0.1, 0, 0.07, 0.4, 0.07, C.dark, { b: 0 }); }
const present = (b: Builder, y: number, w: number, h: number, c: number, r: number, ry: number) => tilt(b, 0, y, 0, 0, ry, 0, () => { b.box(0, 0, 0, w, h, w, c, { b: 0.06 }); b.box(0, 0, 0, w * 0.17, h + 0.03, w + 0.04, r, { b: 0 }); b.box(0, 0, 0, w + 0.04, h + 0.03, w * 0.17, r, { b: 0 }); });

/** The lap has four quarters, each with its own wares and its own awnings: candles where it starts, food and steam, wool, and sweets. */
const quarter = (s: number) => (s < 75 || s >= 615 ? 0 : s < 262 ? 1 : s < 480 ? 2 : 3);
export const marketStripe = (s: number) => [0xe0a02e, RED, 0x3f6fae, 0xc7527e][quarter(s)];

/** Around the bends, in turn: a pole of rock, a plate held by a tomte, two crossed skis. */
export const marketBend: Bend = (k, dir, big, i) => {
  const b = k.b; if (big) { for (const q of [-0.9, 0.9]) for (let j = 0; j < 4; j++) b.box(q, j * 0.65, -0.1, 0.24, 0.65, 0.2, j % 2 ? C.cream : RED, { b: 0 }); arrow(k, 3.2, 1.35, dir, C.cream); b.box(0, 4.45, 0, 3.3, 0.2, 0.4, SNOW, { b: 0 }); b.shadow(0, 0, 2.6, 0.8); return; }
  if (i % 3 === 0) for (let j = 0; j < 3; j++) b.box(0, j * 0.45, -0.05, 0.2, 0.45, 0.14, j % 2 ? C.cream : RED, { b: 0 });
  else if (i % 3 === 1) { person(b, 0, 0, -0.2, 0, tomte(i, { l: [-0.75, 1.25, 0.3], r: [0.75, 1.25, 0.3] })); }
  else for (const e of [-1, 1]) b.box(e * 0.34, 0, -0.06, 0.2, 1.7, 0.07, e > 0 ? C.coral : 0x2f8f86, { b: 0, rz: e * 0.4 });
  const y = i % 3 === 1 ? 3 : 1.95; arrow(k, y, 0.9, dir, C.cream); b.box(0, y + 0.83, 0, 2.2, 0.14, 0.3, SNOW, { b: 0 }); if (i % 3 === 1) b.box(0, 1.3, 0.02, 0.12, 0.9, 0.1, LOG, { b: 0 });
};

export function nearMarket(k: Kit, th: Look) {
  const { b, a } = k, N = near(k, th), { put, live, over, root, scene } = N, G = 1.7, L = k.track.length, OUT = [2.1, 1.8, 1.5], IN = [1.7, 1.45, 1.25];
  const at = (q: Scene, x: number, y: number, z: number, ry = 0) => root(q.p, x, y, z, q.scale, ry);
  const say = (p: Spot, scale: number, w: number, d: number, text: string, o = {}) => N.sign(p, scale, w, d, text, RED, C.cream, { leg: LOG, ...o });
  // the striped poles of the garlands come later, but no board may end up behind them
  for (const [every, from] of [[27, 14], [112, 50]]) for (let i = 0, n = Math.round(L / every); i < n; i++) for (const e of [-1, 1]) { const s = i / n * L + from, c = k.track.at(s); N.post(s, e * (c.w + Math.max(c.sl, c.sr) + 1.35)); }
  const fires: Root[] = [], lights: Root[] = [], steam: Root[] = [];

  // ================================================================ over the road, never lower than six metres (first, so that the posts get their ground)
  // sausage by the metre
  for (const s of [246, 215]) if (over(s, hw => { const w = hw - 0.3; for (const e of [-1, 1]) { b.box(e * w, 0, 0, 0.34, 9.8, 0.34, LOG, { b: 0 }); b.box(e * w, 9.8, 0, 0.6, 0.2, 0.6, SNOW, { b: 0 }); } const n = 11, at = (t: number): [number, number] => [t * w, 9.4 - 1.3 * (1 - t * t)]; for (let i = 0; i < n; i++) { const p = at(i / n * 2 - 1), q = at((i + 1) / n * 2 - 1), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); b.lathe(p[0], p[1], 0, [[0, 0.03], [0.3, L * 0.16], [0.34, L * 0.5], [0.3, L * 0.84], [0, L * 0.97]], 7, i % 2 ? 0xc4482a : 0xb23c22, { rz: Math.atan2(-dx, dy), smooth: true }); } board(k, 0, 6.35, 0, 5, 1.05, label(k, 'KORV, 22 METER', C.cream, RED), { frame: LOG, two: true, hang: 0.5 }); })) break;
  // the cable car: it goes to the other side, and back. That is the whole trip
  const line: { r: Root; hw: number }[] = []; for (const s of [84, 465]) { const g = over(s, hw => { for (const e of [-1, 1]) { for (const f of [-1, 1]) tilt(b, e * hw, 0, 0, f * 0.07, 0, 0, () => b.box(0, 0, f * -0.8, 0.26, 11, 0.26, LOG, { b: 0 })); b.box(e * hw, 10.9, 0, 0.9, 0.4, 1.4, RED, { b: 0 }); b.cyl(e * hw, 10.5, -0.12, 0.6, 0.6, 0.24, C.mustard, 9, { rx: Math.PI / 2 }); } b.tube([[-hw, 11, 0], [hw, 11, 0]], 0.05, C.dark, 3); }); if (g) for (let i = 0; i < 4; i++) line.push({ r: { ...g.root(0, 11, 0), c: [0xf3ead8, 0x4f9a78, 0xe0a63c, 0x7f9fd8][i] }, hw: g.hw }); }
  live(o => { o.box(0, -0.15, 0, 0.5, 0.2, 0.2, C.dark, { b: 0 }); o.tube([[0, -0.1, 0], [0, -1, 0]], 0.04, C.dark, 3); o.box(0, -2.75, 0, 2.3, 0.75, 1.3, 0xffffff, { b: 0 }); o.box(0, -2.86, 0, 2.5, 0.14, 1.45, LOG, { b: 0 }); o.box(0, -2, 0, 2.2, 0.85, 1.1, 0xffc87a, { glow: true, b: 0 }); for (const e of [-1, 0, 1]) for (const f of [-1, 1]) o.box(e * 1.07, -2, f * 0.58, 0.14, 0.85, 0.14, 0xffffff, { b: 0 });
    for (const e of [-0.54, 0.54]) for (const f of [-1, 1]) { o.lathe(e, -2.05, f * 0.56, [[0.24, 0], [0.17, 0.36], [0, 0.38]], 6, 0xf0bd98); o.lathe(e, -1.76, f * 0.58, [[0.25, 0], [0, 0.5]], 6, e > 0 ? 0xc0392f : 0x2f8f68); } o.prism(0, -1.15, 0, [[-1.35, 0], [1.35, 0], [0.7, 0.45], [-0.7, 0.45]], 1.6, SNOW); }, line.map(q => q.r), 100, (p, i, t) => { const u = ((t * 0.09 + i / 4) % 1) * 2 - 1; p.x = u * (line[i].hw - 1); p.rz = Math.sin(t * 2 + i * 1.7) * 0.12; });

  // ================================================================ landmarks
  // 1. The glögg kettle. It has been pouring since the first of December and the mug is not full.
  const kettle = put(134, -1, 10, 8, 2.6, p => {
    const f = p.side; b.shadow(0, 0, 10, 8); for (const e of [-1, 1]) for (const z of [-1, 1]) tilt(b, -2.2 * f + e * 2.6, 0, z * 2.3 - 0.6, -z * 0.12, 0, e * 0.12, () => b.box(0, 0, 0, 0.45, 7.4, 0.45, LOG, { b: 0 })); for (const z of [-1, 1]) b.box(-2.2 * f, 3.2, z * 2.1 - 0.6, 5.4, 0.3, 0.3, LOG, { b: 0 }); b.box(-2.2 * f, 7.1, -0.6, 5.4, 0.35, 5, LOG, { b: 0 });
    tilt(b, -2.2 * f, 7.4, -0.6, 0, 0, -0.3 * f, () => { b.lathe(0, 0, 0, [[0, 0], [2.7, 0], [3.1, 0.7], [2.7, 2.7], [1.5, 4], [1.4, 4.3], [0, 4.3]], 14, COPPER, { smooth: true }); b.lathe(0, 4.3, 0, [[1.7, 0], [1.2, 0.5], [0, 0.65]], 12, RED); b.ball(0, 5.2, 0, 0.42, C.mustard, { seg: 7 }); b.lathe(0, 1.55, 0, [[3.02, 0], [2.93, 0.5]], 14, C.cream);
      b.tube([[2.5 * f, 1.4, 0], [3.7 * f, 2.1, 0], [4.3 * f, 3.3, 0], [5 * f, 3.7, 0]], 0.45, COPPER, 7); b.tube(ring(1.9, 4, 8, -1.35, 2.7), 0.2, LOG, 5); });
    b.lathe(4 * f, 0, -0.6, [[1.5, 0], [1.7, 0.4], [1.75, 2.6], [1.5, 2.6], [1.5, 2.2], [0, 2.2]], 12, C.cream); b.lathe(4 * f, 2.22, -0.6, [[1.5, 0], [0, 0.01]], 12, 0xc02a4e, { glow: true }); b.tube(ring(0.8, 1.4, 8).map(q => [q[0] + 5.6 * f, q[1], -0.6]), 0.2, C.cream, 5);
    for (const [q, u, n] of [[0.36, 0, 3], [0.27, 3, 6], [0.19, 6, 10]]) b.tube(Array.from({ length: n - u + 1 }, (_, i) => { const v = (u + i) / 10; return [(3.55 + v * 0.75) * f, 9.35 - 0.6 * v - 6.5 * v * v, -0.6]; }), q, 0xb01f45, 6); b.tube([[3.75 * f, 8.6, -0.3], [4.05 * f, 6.2, -0.38], [4.28 * f, 3.4, -0.42]], 0.05, 0xff8fa0, 3, { glow: true });
    for (let i = 0; i < 7; i++) b.ball((4.3 + Math.sin(i * 0.9) * 0.6) * f, 2.4 + (i % 3) * 0.28, -0.6 + Math.cos(i * 0.9) * 0.6, 0.15 - (i % 3) * 0.02, 0xd8345a, { seg: 5 }); // splash N.sign({ ...p, side: p.side }, 1.75, 10, 8, 'GLÖGG.|EN KOPP VAR.', RED, C.cream, { z: 2.6, w: 5, y: 2, leg: LOG }); b.pool(0, 3, 8, GLOW, 1); b.halo(4 * f, 3.6, -0.6, 3, 0xffb080, 0.35);
  }, 1.75);
  if (kettle) for (let i = 0; i < 4; i++) steam.push(root(kettle, 4.2 * kettle.side, 2.8, -0.6, 1.75));

  // 2. The big wheel: try the armchairs all the way round.
  const WR = 7.4, HUB = 10, WS = 1.35, wheel = put(300, 1, 13, 7.5, 2.6, p => {
    b.shadow(0, 0, 12, 7); for (const z of [-1.9, 1.9]) for (const e of [-1, 1]) tilt(b, e * 4.4, 0, z, 0, 0, e * 0.412, () => b.box(0, 0, 0, 0.5, HUB * 1.08, 0.5, e * z > 0 ? RED : C.cream, { b: 0 })); b.cyl(0, HUB, -2.3, 0.42, 0.42, 4.6, C.mustard, 8, { rx: Math.PI / 2 }); b.box(0, 0, 0, 10.5, 0.5, 5.4, LOG, { b: 0 });
    b.box(-4.9, 0.5, 2.4, 1.6, 2.6, 1.4, RED, { b: 0.1 }); b.prism(-4.9, 3.1, 2.4, [[-1.1, 0], [1.1, 0], [0, 0.9]], 1.7, SNOW); b.box(-4.9, 1.5, 3.12, 0.95, 0.9, 0.05, GOLD, { glow: true, b: 0 }); say(p, WS, 13, 7.5, 'PROVSITT|ETT VARV', { z: 3.1, w: 5.4 }); for (let i = 0; i < 3; i++) person(b, -3.2 + i * 0.8, 0.5, 2.9, 1.2, tomte(i + 1)); b.pool(0, 3, 9, GLOW, 1);
  }, WS);
  if (wheel) {
    const SPIN = 0.24; live(o => {
      for (const z of [-1.1, 1.1]) { o.tube(ring(WR, 0, 24).map(q => [q[0], q[1], z]), 0.19, C.cream, 4); o.tube(ring(WR * 0.55, 0, 14).map(q => [q[0], q[1], z]), 0.1, RED, 3); for (let i = 0; i < 4; i++) o.box(0, -WR, z, 0.2, WR * 2, 0.14, i % 2 ? C.mustard : RED, { b: 0, rz: i * Math.PI / 4 }); for (let i = 0; i < 24; i++) { const w = i / 24 * Math.PI * 2; o.lathe(Math.sin(w) * WR, Math.cos(w) * WR, z * 1.2, [[0, -0.27], [0.25, 0], [0, 0.27]], 4, i % 3 ? GOLD : 0xff7a4a, { glow: true }); } }
      o.lathe(0, 0, 1.5, [[1.3, 0], [0, 0.3]], 7, GOLD, { glow: true, rx: Math.PI / 2 });
    }, [root(wheel, 0, HUB, 0, WS)], 150, (p, _i, t) => { p.rz = -t * SPIN; });
    live(o => { o.box(0, -0.35, 0, 0.1, 0.5, 2.2, C.mustard, { b: 0 }); for (const e of [-0.72, 0.72]) o.box(0, -1.9, e, 0.08, 1.7, 0.08, C.mustard, { b: 0 }); armchair(o, 0, -2.2, 0, 0, 0xffffff, C.cream); person(o, 0, -2.05, 0.1, 0, { coat: 0x7d8798, hat: CAPS[0], tip: true, beard: true, sit: true }); },
      Array.from({ length: 8 }, (_, i) => ({ ...root(wheel, 0, HUB, 0, WS), c: [C.tomato, C.mint, C.violet, C.mustard, C.coral, C.cream, 0x5a9bd0, C.tomato][i] })), 130, (p, i, t) => { const w = i * Math.PI / 4 + t * SPIN; p.x = Math.sin(w) * WR; p.y = Math.cos(w) * WR; p.rx = Math.sin(t * 1.4 + i) * 0.1; });
  }

  // 3. The sock. One is finished. Feet have been asked for.
  const sock = put(408, -1, 9, 7, 2.6, p => {
    b.shadow(0, 0, 9, 7); b.ball(-2.6, 2.1, -0.2, 2.2, C.violet, { seg: 11 }); for (let i = 0; i < 5; i++) tilt(b, -2.6, 2.1, -0.2, i * 0.7, i * 1.2, 0, () => b.tube(ring(2.2, 0, 14), 0.13, i % 2 ? 0xb594ff : 0x7a4fe0, 3)); b.tube([[-0.8, 0.9, 0.4], [0.4, 0.15, 1.6], [1.8, 0.15, 1], [2.3, 1.4, 0.2]], 0.12, C.violet, 4);
    b.box(2.9, 0, -0.4, 0.4, 4, 0.4, LOG, { b: 0 }); say(p, 1.7, 9, 7, 'STRUMPA|1 AV 2', { z: 2.6, w: 4.4 }); person(b, 3.9, 0, 1.3, -0.6, tomte(1, { hat: C.mustard, beard: false, l: [-0.35, 1.7, 0.3], r: [0.35, 1.7, 0.3] })); b.pool(0, 3, 7, GLOW, 1); b.halo(1.5, 8, 0, 6, GLOW, 0.35);
  }, 1.7);
  if (sock) {
    live(o => { for (let i = 0; i < 6; i++) o.box(0, 2.2 + i * 0.95, 0, 2.6 + (i === 5 ? 0.3 : 0), 0.96, 1.5, i % 2 ? C.cream : C.violet, { b: 0 }); o.box(0.35, 0.7, 0, 3.4, 1.55, 1.5, C.tomato, { b: 0.35 }); o.box(2.1, 0.7, 0, 1.6, 1.3, 1.4, C.mustard, { b: 0.35 }); for (let i = 0; i < 4; i++) for (const f of [-1, 1]) o.prism(-0.9 + i * 0.6, 4.55, f * 0.77, [[0, -0.34], [0.25, 0], [0, 0.34], [-0.25, 0]], 0.04, C.tomato); }, [root(sock, 2.2, 3, -0.3, 1.7)], 105, (p, _i, t, n) => { p.rz = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 5) * 0.04 * n; });
    live(o => { o.cyl(0, -3.6, 0, 0.12, 0.22, 11, C.oak, 6); o.ball(0, 7.5, 0, 0.55, C.tomato, { seg: 8 }); }, [root(sock, 2.2, 10.6, 0.7, 1.7), root(sock, 2.2, 10.6, -1.3, 1.7)], 105, (p, i, t) => { p.rz = (i ? -1 : 1) * (0.85 + Math.max(0, Math.sin(t * 3.4 + i * Math.PI)) * 0.2); });
  }

  // 4. Gingerbread house with planning permission applied for.
  const house = put(594, 1, 9, 8, 2.4, p => {
    b.shadow(0, 0, 9, 8); b.box(0, 0, -0.6, 5.6, 4.6, 4.6, GINGER, { b: 0.12 }); b.prism(0, 4.55, -0.6, [[-2.8, 0], [2.8, 0], [0, 3.6]], 4.6, GINGER); for (const e of [-1, 1]) b.box(e * 1.65, 6.1, -0.6, 5, 0.36, 5.6, CRUST, { rz: -e * 0.91, b: 0 }); b.box(1.75, 6.35, -0.6, 4.6, 0.2, 5.3, SNOW, { rz: -0.91, b: 0 }); // icing on one side only so far
    for (let i = 0; i < 5; i++) b.lathe(0.55 + i * 0.68, 7.9 - i * 0.88, 2.25, [[0, -0.32], [0.33, 0], [0, 0.32]], 5, i % 2 ? C.cream : [RED, C.mint, C.violet][i >> 1], { smooth: true }); b.box(0, 0, 1.72, 1.5, 2.6, 0.12, CRUST, { b: 0 }); b.prism(0, 3.7, 1.75, heart(0.7), 0.14, RED);
    for (const e of [-1, 1]) { b.box(e * 1.8, 1.4, 1.72, 1.1, 1.3, 0.1, GOLD, { glow: true, b: 0 }); b.box(e * 1.8, 1.2, 1.78, 1.4, 0.18, 0.1, C.cream, { b: 0 }); b.box(e * 1.8, 2.7, 1.78, 1.4, 0.18, 0.1, C.cream, { b: 0 }); }
    for (const x of [-4, -2.3]) for (const z of [-2.8, 1.9]) b.box(x, 0, z, 0.14, 8.4, 0.14, C.mustard, { b: 0 }); for (const y of [2.6, 5.2]) b.box(-3.15, y, -0.4, 1.9, 0.14, 5, C.oak, { b: 0 }); for (const y of [3.6, 6.2, 8.2]) b.box(-4, y, -0.4, 0.1, 0.1, 4.8, C.mustard, { b: 0 });
    person(b, -3.2, 5.34, 1, 1.2, tomte(0, { l: [-0.1, 1.2, 0.5], r: [0.3, 1.5, 0.45] })); b.lathe(-2.85, 6.5, 1.35, [[0.05, 0], [0.32, 0.7], [0, 0.85]], 6, C.cream, { rz: 0.7 }); person(b, -3.2, 2.74, -0.6, 1.5, tomte(2, WARM)); N.sign(p, 1.55, 9, 8, 'BYGGLOV:|SÖKT', C.cream, RED, { z: 3.1, w: 4.2, leg: LOG }); b.pool(0, 3, 6, GLOW, 1);
  }, 1.55); void house;

  // ================================================================ inside the bends: one scene each, low
  const rink = scene(107, 1, 11, 7, G, IN, 0.25, (p, sc) => { // chairs are the best skating aid there is
    b.lathe(0, 0.03, -0.4, [[4.3, 0], [4.2, 0.1], [0, 0.1]], 18, 0x9fdcf2); for (let i = 0; i < 14; i++) { const w = i / 14 * Math.PI * 2; b.lathe(Math.sin(w) * 4.4, 0, -0.4 + Math.cos(w) * 4.4 * 0.98, [[0.5, 0], [0.35, 0.4], [0, 0.5]], 5, SNOW); } say(p, sc, 11, 7, 'STOL INGÅR'); person(b, -4.8, 0, 1.8, 1.8, tomte(3, { l: [-0.4, 1.9, 0.2], r: [0.4, 1.9, 0.2] })); b.pool(0, 0, 6, GLOW, 0.7);
  });
  if (rink) live(o => { armchair(o, 0, 0, 0.75, 0, 0xffffff, C.cream); person(o, 0, 0, -0.35, 0, { coat: 0x7d8798, hat: CAPS[0], tip: true, beard: true, l: [-0.4, 1.05, 0.6], r: [0.4, 1.05, 0.6] }); }, [0, 1, 2].map(i => ({ ...at(rink, 0, 0.15, -0.4), c: WOOL[i * 2 % 5] })), 72, (p, i, t) => { const w = t * (0.7 + i * 0.12) + i * 2.1, r = 1.7 + i * 0.75; p.x = Math.sin(w) * r; p.z = Math.cos(w) * r; p.ry = w + Math.PI / 2; p.rz = 0.12; });

  const pond = scene(152, 1, 9, 5.5, G, IN, 0.3, (p, sc) => { // the prize is always a mitten, always the left one
    b.shadow(0, 0, 8, 4); for (let i = 0; i < 8; i++) b.box(-3.15 + i * 0.9, 0, -0.6, 0.88, 2.2 + (i % 2) * 0.12, 0.16, i % 2 ? C.cream : RED, { b: 0 }); b.box(0, 2.25, -0.6, 7.6, 0.2, 0.3, SNOW, { b: 0 }); for (let i = 0; i < 3; i++) { person(b, -2.2 + i * 2, 0, 0.9, Math.PI + (i - 1) * 0.15, tomte(i, { ...WARM, beard: false })); b.tube([[-2.2 + i * 2, 1.05, 0.5], [-2.1 + i * 2, 3, -0.4]], 0.05, LOG, 4); }
    say(p, sc, 9, 5.5, 'VINST:|EN VANTE'); tilt(b, 2.7, 0, -1.6, 0, 0, 0, () => { for (let i = 0; i < 6; i++) b.box((i % 3 - 1) * 0.5, Math.floor(i / 3) * 0.4, 0, 0.46, 0.38, 0.6, WOOL[i % 5], { b: 0 }); }); b.pool(0, 1.6, 4, GLOW, 0.9);
  });
  if (pond) live(o => { o.tube([[0, 0, 0], [0, -0.75, 0]], 0.02, C.cream, 3); o.prism(0, -1.3, 0, [[-0.2, -0.1], [0.2, -0.1], [0.2, 0.15], [0.4, 0.25], [0.34, 0.4], [0.18, 0.36], [0.12, 0.6], [-0.12, 0.6], [-0.2, 0.4]], 0.14, 0xffffff); }, [0, 1, 2].map(i => ({ ...at(pond, -2.1 + i * 2, 3, -0.4), c: WOOL[i] })), 72, (p, i, t) => { p.rz = Math.sin(t * 1.8 + i * 2) * 0.3; p.y = -Math.max(0, Math.sin(t * 0.9 + i * 2)) * 0.7; });

  const loo = scene(515, -1, 10, 5.5, G, OUT, 0.4, (p, sc) => { // there is one
    b.shadow(-3, -0.4, 3, 3); b.at(-3, 0, -0.5, 0, () => { b.box(0, 0, 0, 1.9, 3, 1.8, RED, { b: 0 }); b.box(0, 0.1, 0.92, 1.2, 2.3, 0.08, C.cream, { b: 0 }); b.prism(0, 1.75, 0.99, heart(0.3), 0.06, GOLD, { glow: true }); tilt(b, 0, 3, 0, 0.12, 0, 0, () => { b.box(0, 0, 0, 2.4, 0.16, 2.4, LOG, { b: 0 }); b.box(0, 0.16, 0, 2.3, 0.3, 2.3, SNOW, { b: 0 }); }); }); say(p, sc, 10, 5.5, 'DET FINNS|EN', { w: 4, y: 3.9 }); b.pool(-3, 1.4, 2.6, GLOW, 0.9);
  });
  if (loo) live(o => person(o, 0, 0, 0, 0, { coat: 0xffffff, hat: 0xff5a48, legs: 0xa08070, tip: true, beard: true, l: [-0.12, 0.72, 0.3], r: [0.12, 0.72, 0.3] }), Array.from({ length: 6 }, (_, i) => ({ ...at(loo, -1.4 + i * 0.95, 0, 0.7 + Math.sin(i * 1.9) * 0.2, -Math.PI / 2), c: [0xe6ecff, 0xbfd0ea, 0xf0d2b0][i % 3] })), 72, (p, i, t, n) => { const u = 1 + (5 - i) * 0.12; p.rz = Math.sin(t * 4.4 * u + i) * 0.1; p.y = Math.max(0, Math.sin(t * 5 * u + i)) * (0.07 + 0.18 * n); });

  const globe = (o: Builder, h: number) => { const rows = 5; for (let r = 0; r < rows; r++) { const n = 9 - r * 2, R = 1.25 - r * 0.27; for (let i = 0; i < n; i++) { const w = (i + (r % 2) / 2) / n * Math.PI * 2; o.ball(Math.sin(w) * R, 0.3 + r * h, Math.cos(w) * R, 0.36, SNOW, { seg: 6 }); } } o.lathe(0, 0.1, 0, [[1, 0], [0.75, 1.2], [0, 2.1]], 7, 0xffb850, { glow: true }); }; // lantern built of snowballs
  for (const [s, side] of [[628, 1], [212, 1]]) put(s, side, 9, 5.5, G, p => { b.pool(0, 0, 6, GLOW, 1); for (const [x, z, q] of [[-2.8, -0.6, 1.15], [0.2, 0.7, 0.8], [2.6, -0.5, 1.35]]) b.at(x, 0, z, 0, () => { globe(b, 0.5); b.halo(0, 1.4, 0, 2.6, GLOW, 0.5); }, q); person(b, 1.1, 0, 1.7, 2.6, tomte(s, WARM)); heap(b, -0.9, -1.4, 0.8, 0.7); void p; }, 1.25);

  const tub = scene(338, 1, 7, 5.5, G, OUT, 0.3, (p, sc) => { // hot tub, twenty crowns, bring your own hat
    b.shadow(0, 0, 5, 5); b.cyl(0, 0, -0.3, 2, 2.1, 1.35, LOG, 14); for (const y of [0.25, 0.95]) b.lathe(0, y, -0.3, [[2.1, 0], [2.13, 0.16]], 14, C.mustard); b.lathe(0, 1.36, -0.3, [[1.95, 0], [0, 0.01]], 14, 0x7fd6ee, { glow: true }); for (let i = 0; i < 4; i++) { const w = i * 1.57 + 0.6; person(b, Math.sin(w) * 1.2, 0.35, -0.3 + Math.cos(w) * 1.2, w + Math.PI, tomte(i, { coat: 0xf0bd98, l: [-0.6, 1.2, 0.1], r: [0.6, 1.2, 0.1] })); } say(p, sc, 7, 5.5, 'BAD. MÖSSA|KRÄVS.', { w: 4.6, y: 2.6 }); b.pool(0, 1.5, 4, GLOW, 0.9);
  }); if (tub) for (let i = 0; i < 3; i++) steam.push(at(tub, i - 1, 1.6, -0.3));

  const grill = scene(226, -1, 8, 6, G, OUT, 0.3, (p, sc) => { // one sausage, five opinions
    b.shadow(0, 0, 6, 4); fireBasket(b, 0, -0.2, 0.75); for (let i = 0; i < 5; i++) { const w = i * 1.05 + 1.05; person(b, Math.sin(w) * 2.1, 0, -0.2 + Math.cos(w) * 2.1, w + Math.PI, tomte(i, i === 2 ? WARM : {})); } b.tube([[0, 1.2, -2], [0, 1.75, 0.1]], 0.04, LOG, 4); b.tube([[-0.35, 1.75, 0.05], [0, 1.8, 0.1], [0.35, 1.75, 0.05]], 0.11, 0xc4482a, 5); say(p, sc, 8, 6, 'KLAR OM|EN STUND');
  }); if (grill) fires.push({ ...at(grill, 0, 0.6, -0.2), s: 3 });

  scene(184, -1, 6.5, 5, G, OUT, 0.35, (p, sc) => { // porridge, enough to share
    b.shadow(0, 0, 5, 4); b.lathe(0, 0.5, -0.3, [[0.9, 0], [1.6, 0.4], [1.65, 1.2], [1.8, 1.3], [1.5, 1.35], [0, 1.4]], 12, C.dark); b.lathe(0, 1.8, -0.3, [[1.5, 0], [0.9, 0.18], [0, 0.22]], 12, C.cream); b.box(0.2, 2, -0.3, 0.3, 0.14, 0.3, C.mustard, { b: 0 }); b.tube([[0.4, 1.7, -0.2], [1.6, 3.4, 0.2]], 0.09, C.wood, 4); for (let i = 0; i < 5; i++) b.box(Math.sin(i * 1.26) * 0.9, 0, -0.3 + Math.cos(i * 1.26) * 0.9, 0.24, 0.6, 0.24, 0xffa040, { glow: true, b: 0 }); person(b, -2.2, 0, 0.8, 1.3, tomte(0, WARM)); person(b, 2, 0, 0.9, -1.3, tomte(2, { r: [0.5, 1.9, 0.2] })); say(p, sc, 6.5, 5, 'GRÖT.|MER GRÖT.', { w: 4, y: 2.9 }); b.pool(0, 1, 4, GLOW, 1);
  });

  const net = scene(430, 1, 10, 6, G, IN, 0.25, (p, sc) => { // the machine that wraps the trees
    b.shadow(0, 0, 9, 4); b.cyl(-1.2, 1.5, -1.5, 0.55, 0.55, 1.6, C.steel, 9, { rx: Math.PI / 2 }); b.lathe(-1.2, 1.5, -1.6, [[1.2, -1], [0.55, 0]], 9, C.tomato, { rx: Math.PI / 2 }); b.box(-1.2, 0, -0.6, 1, 1, 1.5, LOG, { b: 0 });
    tilt(b, -1.2, 1.5, -0.2, Math.PI / 2, 0, 0, () => { b.lathe(0, 0, 0, [[0.42, 0], [0.5, 0.8], [0.3, 1.9], [0, 2.3]], 7, PINE); for (let i = 0; i < 3; i++) b.lathe(0, 0.3 + i * 0.5, 0, [[0.52 - i * 0.05, 0], [0.5 - i * 0.05, 0.08]], 7, C.cream); }); for (const e of [-0.15, 0.15]) b.box(-1.2 + e, 1.4, 2.2, 0.16, 0.18, 0.6, LOG, { b: 0 }); b.lathe(-1.2, 1.5, -2.4, [[0.3, 0], [0, 0.8]], 6, CAPS[0], { rx: -Math.PI / 2 });
    for (let i = 0; i < 4; i++) tilt(b, 1.6 + i * 0.85, 0, -1.2 + (i % 2) * 0.3, -0.15, i, 0.1, () => { b.lathe(0, 0.2, 0, [[0.36, 0], [0.42, 1], [0.24, 2.2], [0, 2.8]], 6, i % 2 ? PINE : 0x17594a); b.lathe(0, 0.8, 0, [[0.43, 0], [0.42, 0.1]], 6, C.cream); b.lathe(0, 1.5, 0, [[0.37, 0], [0.35, 0.1]], 6, C.cream); }); person(b, 0.6, 0, 1.3, -1.4, tomte(1, { l: [-0.5, 1.8, 0.2], r: [0.5, 1.8, 0.2] })); say(p, sc, 10, 6, 'NISSE GICK|MED');
  }); void net;

  const choir = scene(640, -1, 9, 5.5, G, OUT, 0.35, (p, sc) => { // no requests
    b.shadow(0, 0, 7, 4); for (let i = 0; i < 2; i++) b.box(0, 0, -0.6 - i * 0.9, 6, 0.4 + i * 0.45, 0.9, LOG, { b: 0 }); person(b, 0, 0, 1.5, Math.PI, tomte(3, { l: [-0.7, 1.6, 0.2], r: [0.6, 1.9, 0.2] })); say(p, sc, 9, 5.5, 'TAR EJ|ÖNSKNINGAR', { y: 2.9 }); b.pool(0, 1, 5, GLOW, 1);
  });
  if (choir) live(o => { person(o, 0, 0, 0, 0, { coat: 0xffffff, hat: 0xff6a58, legs: 0xa08070, tip: true, l: [-0.16, 1.05, 0.42], r: [0.16, 1.05, 0.42] }); o.box(0, 0.95, 0.45, 0.5, 0.36, 0.05, C.cream, { b: 0, rx: -0.4 }); o.box(0, 1.36, 0.2, 0.1, 0.12, 0.06, C.dark, { b: 0 }); }, Array.from({ length: 8 }, (_, i) => ({ ...at(choir, (i % 4 - 1.5) * 1.3 + (i > 3 ? 0.3 : 0), i > 3 ? 0.85 : 0.4, i > 3 ? -1.5 : -0.6), c: WOOL[i % 5] })), 72, (p, i, t, n) => { p.rz = Math.sin(t * 2.2 + (i === 5 ? 1.8 : 0)) * 0.13; p.sy = 1 + Math.max(0, Math.sin(t * 4.4 + (i === 5 ? 2 : 0))) * (0.05 + 0.1 * n); });

  scene(664, 1, 8, 5, 6, IN, 0.2, (p, sc) => { // assorted
    b.shadow(0, 0, 7, 4); for (let i = 0; i < 6; i++) tilt(b, -2.6 + i * 1.05, 0, (i % 2) * 0.8 - 0.9, 0, 0, 0, () => present(b, 0, 0.95 - (i % 3) * 0.12, 0.8 + (i * 0.37 % 0.7), [0xd8ab7a, 0xeadfc8, 0x9a7048][i % 3], i % 2 ? 0x2f6b4a : 0x6e3d2a, i)); person(b, 0.4, 0, 1, 0.3, tomte(0, { l: [-0.5, 1.3, 0.4] })); say(p, sc, 8, 5, 'ALLA:|TILL MOSTER', { y: 3.4 });
  });

  // ================================================================ close by, outside: dense, a breath, a surprise
  // candles, nearly straight: only where the lap starts and ends
  const avenue = (list: number[], side: number, c0 = 0) => list.forEach((s, i) => { const h = 5.6 + ((i * 7 + c0) % 5) * 0.75, rx = Math.sin(i * 2.3) * 0.05, rz = Math.sin(i * 1.7 + c0) * 0.07, p = put(s, side, 1.7, 1.7, G, () => { b.shadow(0, 0, 2, 2); tilt(b, 0, 0, 0, rx, 0, rz, () => candle(b, 0.52, h, [C.cream, RED, C.cream, 0x2f8f86, C.mustard][(i + c0) % 5])); b.pool(0, 1, 3.4, GLOW, 1); b.halo(0, h + 1, 0, 2.2, GLOW, 0.35); }, 1.5, 1.5); if (p) lights.push({ ...root(p, -Math.sin(rz) * h, h + 0.15, Math.sin(rx) * h, 1.5), s: 1.3 }); });
  avenue([22, 29, 36, 43, 50, 57], -1); avenue([34, 41, 48, 55, 62], 1, 2); avenue([668, 675, 682, 689, 696], -1, 1); avenue([684, 691, 698], 1, 3);
  // food: cheeses, stacked by somebody who had to go
  const STACK: [string, [number, number][], (o: Builder) => void][] = [
    ['cheese', [[84, -1], [100, -1], [118, -1], [204, -1], [250, -1], [90, 1], [178, 1]], o => { let y = 0; for (let i = 0; i < 6; i++) { const q = 1.35 - i * 0.14, h = 0.85 + (i * 0.37 % 0.35), c = [0xf2cf72, 0xe9b04a, 0xf3e6c4][i % 3], x = Math.sin(i * 2.1) * 0.12; o.lathe(x, y, 0, [[q, 0], [q, h], [0, h]], 12, i === 4 ? 0xb9482f : c); for (let j = 0; j < 4; j++) o.lathe(x + Math.sin(j * 1.7 + i) * q * 0.99, y + h * (0.35 + (j % 2) * 0.3), Math.cos(j * 1.7 + i) * q * 0.99, [[0, -0.13], [0.12, 0], [0, 0.13]], 5, 0xb07a2a); y += h; } o.box(0.1, y, 0, 0.09, 1.1, 0.09, LOG, { b: 0 }); o.box(0.5, y + 0.62, 0, 0.8, 0.5, 0.06, C.cream, { b: 0 }); }],
    ['wool', [[272, 1], [322, 1], [378, -1], [446, -1], [466, -1], [392, 1], [356, -1]], o => { let y = 0; for (let i = 0; i < 5; i++) { const q = 1.35 - i * 0.17, c = [0x3f6fae, 0xf3ead8, 0x2f8f86, 0x8a6f5a, 0xd9a93c][i]; o.ball(Math.sin(i * 2) * 0.12, y + q * 0.9, 0, q, c, { seg: 9 }); for (let j = 0; j < 3; j++) tilt(o, Math.sin(i * 2) * 0.12, y + q * 0.9, 0, j * 0.9 + i, j * 1.1, 0, () => o.tube(ring(q, 0, 10), 0.08, j % 2 ? 0xfff4e0 : 0x5b5f86, 3)); y += q * 1.68; } for (const e of [-1, 1]) { o.cyl(0, y - 0.7, 0, 0.07, 0.1, 2.5, C.oak, 5, { rz: e * 0.5 }); o.ball(-e * 1.2, y + 1.55, 0, 0.2, C.mustard, { seg: 5 }); } }],
    ['tins', [[486, -1], [500, 1], [556, -1], [580, 1], [608, -1], [538, 1]], o => { let y = 0; for (let i = 0; i < 6; i++) { const w = 2.3 - i * 0.2, h = 1 + (i * 0.37 % 0.4), c = [0xc7527e, 0xf3ead8, 0x4f9a78, 0xe9b9c8, 0xa8602f, 0xf3ead8][i]; if (i % 2) o.lathe(0, y, 0, [[w * 0.52, 0], [w * 0.52, h - 0.2]], 12, c); else o.box(0, y, 0, w, h - 0.2, w * 0.8, c, { b: 0, ry: i * 0.4 }); o.lathe(0, y + h - 0.2, 0, [[w * 0.55, 0], [w * 0.55, 0.2], [0, 0.2]], 12, i % 2 ? CRUST : C.cream); y += h; } for (let i = 0; i < 3; i++) o.prism((i - 1) * 0.3, y + 0.5, 0, heart(0.5), 0.12, i % 2 ? C.cream : GINGER, { rz: (1 - i) * 0.5 }); }],
  ];
  for (const [, list, draw] of STACK) { const got: Root[] = []; for (const [s, side] of list) { const p = put(s, side, 2.7, 2.7, G, () => { b.shadow(0, 0, 2.9, 2.9); b.box(0, 0, 0, 2.5, 0.25, 2.5, C.oak, { b: 0 }); }, 1.6); if (p) got.push(root(p, 0, 0.25, 0, 1.6)); }
    live(draw, got, 88, (p, i, t, n) => { p.rz = Math.sin(t * 1.1 + i * 2) * 0.045 + Math.sin(t * 6 + i) * 0.04 * n; p.rx = Math.sin(t * 0.8 + i) * 0.03; }); }
  // hearts with icing, as big as doors
  for (const [s, side, t] of [[494, -1, 'LAGOM SÖT'], [534, -1, 'HÅRD, MEN GOD'], [546, -1, 'ÄT EJ SKYLTEN'], [562, 1, 'SNÄLL (NÄSTAN)'], [570, -1, 'NÄSTAN HEL']] as const) put(s, side, 5, 2.4, G, p => tilt(b, 0, 0, 0, 0, p.side * 0.5, 0.05, () => { for (const e of [-1.2, 1.2]) b.box(e, 0, -0.4, 0.24, 2.6, 0.24, LOG, { b: 0 }); b.prism(0, 3.9, 0, heart(2.7), 0.5, CRUST); b.prism(0, 3.95, 0.06, heart(2.45), 0.5, GINGER); const h = heart(2.15).map(q => [q[0], q[1] + 3.98, 0.36]); b.tube([...h, h[0]], 0.11, C.cream, 4); for (let i = 0; i < 7; i++) b.box((i - 3) * 0.55, 5.05 - Math.abs(i - 3) * 0.09, 0.34, 0.3, 0.3, 0.12, [RED, 0x2f8f86, C.violet][i % 3], { b: 0, rz: 0.78 }); b.sign(0, 3.9, 0.37, 3.7, 0.78, a.board(t, GINGER, C.cream, 448, 94)); b.pool(0, 2, 3.4, GLOW, 0.8); }), 1.55);
  // fires to warm by, right at the wall
  for (const [s, side] of [[110, -1], [160, -1], [240, -1], [656, -1]]) { const p = put(s, side, 5, 3.4, G, q => { b.shadow(0, 0, 4, 3); b.box(0, 0, 0, 2.2, 1.3, 2.2, C.steel, { b: 0.1 }); b.box(0, 1.3, 0, 2.4, 0.2, 2.4, SNOW, { b: 0 }); fireBasket(b, 0, 0, 0.7); for (const e of [-1, 1]) person(b, e * 2, 0, 0.3, -e * 1.4, tomte(s + e + 1, WARM)); b.at(0, 1.4, 0, 0, () => fireBasket(b, 0, 0, 0.8)); void q; }, 1.5); if (p) fires.push({ ...root(p, 0, 1.9, 0, 1.5), s: 2.6 }); }
  // very big trees with very small feet
  for (const [s, side] of [[168, -1], [368, -1], [432, -1], [456, -1], [614, 1]]) put(s, side, 4, 4, G, () => { b.shadow(0, 0, 4, 4); fir(b, 0, 0, 1.35, true, 7); for (let i = 0; i < 16; i++) { const w = i * 2.4, u = i / 16, r = (1.62 - u * 1.3) * 1.35; b.lathe(Math.sin(w) * r, (0.75 + u * 3) * 1.35, Math.cos(w) * r, [[0, -0.2], [0.2, 0], [0, 0.22]], 4, i % 4 ? GOLD : 0xff7a4a, { glow: true }); } b.pool(0, 0, 4, GLOW, 0.8); }, 1.6);

  // ================================================================ over the edge, never lower than six metres
  // hanging trade signs on striped posts: what is sold here can be read from the shape. None in the tightest bends, none just before a landmark
  const kinds: ((o: Builder) => void)[] = [
    o => { o.box(0, -2.4, 0, 1.5, 1.9, 0.7, C.cream, { b: 0.12 }); o.tube(ring(0.52, -1.45, 8).map(q => [q[0] + 0.95, q[1], 0]), 0.14, C.cream, 4); o.box(0, -0.62, 0, 1.3, 0.12, 0.6, 0xff4a62, { glow: true, b: 0 }); for (const f of [-1, 1]) o.prism(0, -1.45, f * 0.37, heart(0.45), 0.06, RED); },
    o => { o.prism(0, -1.45, 0, heart(1.25), 0.55, CRUST); for (const f of [-1, 1]) { const h = heart(0.95).map(q => [q[0], q[1] - 1.43, f * 0.3]); o.tube([...h, h[0]], 0.09, C.cream, 4); } },
    o => { const m = [[-0.6, 0], [0.6, 0], [0.62, 0.5], [0.95, 0.72], [1.2, 1.1], [1, 1.35], [0.66, 1.1], [0.6, 1.6], [0.3, 2], [-0.3, 2], [-0.62, 1.6]]; tilt(o, 0, -0.4, 0, 0, 0, Math.PI, () => { o.prism(0, 0, 0, m, 0.6, C.violet); o.box(0, -0.1, 0, 1.4, 0.5, 0.75, C.cream, { b: 0 }); for (const f of [-1, 1]) o.prism(0, 1.15, f * 0.32, [[0, -0.4], [0.33, 0], [0, 0.4], [-0.33, 0]], 0.05, C.mustard); }); },
    o => { o.cyl(0, -2.5, 0, 0.42, 0.4, 1.35, RED, 8); o.lathe(0, -1.15, 0, [[0.2, 0], [0.34, 0.25], [0, 0.85]], 6, 0xffd060, { glow: true }); o.cyl(0, -2.65, 0, 0.8, 0.7, 0.16, C.mustard, 8); for (const e of [-1, 1]) o.box(e * 0.62, -2.5, 0, 0.09, 2.4, 0.09, C.mustard, { b: 0, rz: e * 0.22 }); },
  ];
  const hooks: Root[][] = [[], [], [], []]; let arms = 0;
  for (const [s, side] of [[24, 1], [32, -1], [54, -1], [66, 1], [76, 1], [82, 1], [92, -1], [214, -1], [222, 1], [252, 1], [258, -1], [324, 1], [358, 1], [366, 1], [372, -1], [444, -1], [452, 1], [478, -1], [504, 1], [540, 1], [552, -1], [560, 1], [614, -1], [680, 1], [690, -1]]) {
    const h = N.arm(s, side, 2.1, 9, x => { for (let i = 0; i < 6; i++) b.box(0, i * 1.6, 0, 0.4, 1.6, 0.4, i % 2 ? C.cream : [RED, PINE][arms % 2], { b: 0 }); b.box(0, 9.3, x / 2 - 0.1, 0.22, 0.22, x + 0.9, LOG, { b: 0 }); b.tube([[0, 7.4, 0.2], [0, 8, x * 0.45], [0, 9.3, x * 0.62]], 0.1, LOG, 4); b.box(0, 9.52, x / 2, 0.3, 0.14, x, SNOW, { b: 0 }); b.lathe(0, 9.6, 0, [[0, 0], [0.34, 0.34], [0, 0.72]], 5, GOLD, { glow: true }); b.halo(0, 7.6, x, 2.4, GLOW, 0.3); });
    if (h) hooks[[3, 0, 2, 1][quarter(s)]].push({ ...h, y: h.y + 0.3, ry: h.ry + Math.PI / 2, s: 1.1 }), arms++;
  }
  kinds.forEach((d, i) => live(d, hooks[i], 85, (p, j, t, n) => { p.rx = Math.sin(t * 1.3 + j * 1.7) * 0.08 + Math.sin(t * 5.5 + j) * 0.24 * n; }));

  live(flames, [...fires, ...lights], 130, flicker);
  live(o => o.ball(0, 0, 0, 0.8, 0xf4f0ff, { seg: 7 }), steam, 80, (p, i, t) => { const u = (t * 0.28 + i * 0.27) % 1; p.y = u * 5; p.x = (0.6 + Math.sin(t + i * 2) * 0.5) * u * 2; p.s = Math.sin(u * Math.PI) * (0.35 + u * 0.7); p.sy = 0.7; });
  if (N.missed.length) console.debug('market, no room:', N.missed.join(' '));
}
