/** Near layer of Bollhavet: foam noodles, climbing towers, a tipping bucket, a tall goose-necked measuring stick and a tea party. */
import { C, css, mix, type Spot } from './kit';
import { chevron, circle, ease, ring, type Mark, type Near } from './near-play';

const SOFT = [C.tomato, C.mint, C.violet, C.mustard, C.coral, C.cream];

/** Sitting plush animal, nose along +z, about 2 m high. ears: 0 round, 1 long, 2 antlers. */
export function plush(n: Near, x: number, y: number, z: number, ry: number, s: number, c: number, ears: number, asleep = false) {
  const b = n.b, light = mix(c, C.cream, 0.6);
  b.at(x, y, z, ry, () => {
    b.ball(0, 0.62, 0, 0.62, c, { seg: 7, sy: 1.05 }); b.ball(0, 0.62, 0.2, 0.46, light, { seg: 6 }); b.ball(0, 1.55, 0.05, 0.5, c, { seg: 8, sy: 0.92 }); b.ball(0, 1.42, 0.42, 0.25, light, { seg: 6, sy: 0.75 }); b.ball(0, 1.5, 0.64, 0.085, C.plum, { seg: 5 });
    for (const q of [-1, 1]) {
      b.ball(q * 0.36, 0.2, 0.52, 0.26, c, { seg: 5 }); b.ball(q * 0.62, 0.85, 0.16, 0.2, c, { seg: 5, sy: 1.5 }); asleep ? b.box(q * 0.2, 1.64, 0.47, 0.17, 0.04, 0.05, C.plum, { b: 0 }) : b.ball(q * 0.2, 1.68, 0.46, 0.075, C.plum, { seg: 5 });
      if (ears === 0) b.ball(q * 0.38, 1.95, 0, 0.2, c, { seg: 6 }); else if (ears === 1) b.ball(q * 0.2, 2.4, -0.05, 0.15, c, { seg: 6, sy: 3.4 }); else { b.tube([[q * 0.25, 1.95, 0], [q * 0.75, 2.2, 0], [q * 0.95, 2.65, 0]], 0.09, C.oak, 5); b.tube([[q * 0.62, 2.14, 0], [q * 0.6, 2.55, 0]], 0.08, C.oak, 5); }
    }
  }, s);
}

export function toys(n: Near, marks: Mark[]) {
  const { b } = n, letter = (s: string, c: number, f: number) => n.k.a.board(s, c, f, 80, 80);
  /** Raised floor on foam columns, where the road is high up. */
  const deck = (p: Spot, w: number, d: number, c: number) => { if (p.y < 0.4) return; b.box(0, -0.45, 0, w, 0.45, d, c, { b: 0.12 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(x * (w / 2 - 0.5), -p.y, z * (d / 2 - 0.5), 0.4, 0.4, p.y - 0.4, C.cream, 7); b.shadow(0, 0, w, d, 0.02 - p.y); };

  // ---- bend markers: foam chevrons on blocks, and now and then a stuffed glove that points
  const glove = (dir: number, c: number) => { b.cyl(-dir * 0.95, 0, 0, 0.42, 0.42, 0.4, C.cream, 9, { rz: -dir * Math.PI / 2 }); b.ball(-dir * 0.25, 0, 0, 0.58, c, { seg: 8 }); b.tube([[0, 0.2, 0.05], [dir * 0.65, 0.24, 0.08], [dir * 1.3, 0.2, 0.05]], 0.22, c, 7); b.ball(dir * 1.3, 0.2, 0.05, 0.22, c, { seg: 6 }); b.tube([[-dir * 0.2, 0.4, 0.1], [dir * 0.02, 0.95, 0.12]], 0.18, c, 6); b.ball(dir * 0.02, 0.95, 0.12, 0.18, c, { seg: 5 }); for (let i = 0; i < 3; i++) b.ball(dir * (0.18 - i * 0.03), -0.05 - i * 0.2, 0.26, 0.2, mix(c, C.plum, 0.06 * i), { seg: 5 }); };
  const pointers = () => marks.forEach((m, i) => n.open(m) && n.piece({ ...m, side: 0 }, () => {
    if (i % 4 === 2) { b.cyl(0, 0, 0, 0.6, 0.5, 0.35, C.violet, 9); for (let j = 0; j < 5; j++) b.lathe(0, 0.35 + j * 0.26, 0, [[0.24, 0], [0.3, 0.1], [0.24, 0.2]], 7, C.cream); n.part(0, 2.15, 0, 0, () => glove(m.dir, C.tomato), (o, q) => { o.x = m.dir * (0.14 * Math.sin(q.t * 5) - 0.75); o.s = 0.9; o.rz = 0.3 * ring(q.hit); }, 1.6); return; }
    const c = [C.violet, C.mint, 0, C.mustard][i % 4]; b.box(0, 0, 0, 1.5, 1.05, 0.9, c, { b: 0.14 });
    n.part(0, 2.05, 0, 0, () => { b.prism(-0.34 * m.dir, 0, 0, chevron(1.1, 1.85, 0.62, m.dir), 0.5, C.tomato); b.prism(0.42 * m.dir, 0, 0, chevron(1.1, 1.85, 0.62, m.dir), 0.42, C.cream); }, (o, q) => { o.rz = 0.16 * ring(q.hit, 11); o.s = 1.08; }, 1.4);
  }, { sense: 12, far: 95 }));

  // ---- the tall things by the wall
  const noodles = (p: Spot, i: number, count = 3) => { for (let j = 0; j < count; j++) { const x = (j - (count - 1) / 2) * 1.05, z = (j % 2) * 0.5 - 0.2, h = 7 + ((i * 3 + j * 5) % 7) * 0.75, c = SOFT[(i + j) % 5], e = Math.sin(i * 2.1 + j) * 0.8; b.cyl(x, 0.02 - p.y, z, 0.62, 0.5, 0.4, C.plum, 7);
    n.soft(0.9, () => { const at = (q: number) => [x + e * q * q, -p.y + (h + p.y) * q, z]; for (let q = 0; q < 4; q++) b.tube([at(q / 4), at((q + 1) / 4)], 0.36, q % 2 ? C.cream : c, 6); b.ball(x + e, h, z, 0.36, c, { seg: 6 }); }); } b.shadow(0, 0, count, 1.6, 0.02 - p.y); };
  /** Round cushions with one letter each, on edge and turned to those who come. Never red, never square: the parcels are. */
  const pile = (p: Spot, word: string, i: number, s = 2.5) => { deck(p, 2.8, 2.8, C.cream); b.shadow(0, 0, s, 2, 0.02 - p.y); b.box(0, 0, 0, 1.7, 0.4, 1.5, C.plum, { b: 0.1, ry: p.side * 0.75 });
    [...word].reverse().forEach((l, j) => { const at = (i + j) % 3, c = [C.mint, C.violet, C.mustard][at], ry = p.side * 0.75 + Math.sin(i * 1.7 + j * 2.3) * 0.1; b.at(Math.sin(i + j * 1.9) * 0.14 * j, 0.3 + s / 2 + j * s * 0.95, 0, ry, () => { for (const [z, r, w] of [[0, s / 2, 0.55], [0, s / 2 - 0.12, 0.85]]) b.prism(0, 0, z, circle(r, 14), w, r === s / 2 ? c : mix(c, C.cream, 0.18)); b.sign(0, 0, 0.44, s * 0.6, s * 0.6, letter(l, mix(c, C.cream, 0.18), at === 1 ? C.cream : C.plum)); }); }); };
  /** Hoops to crawl through, with somebody who is on the way. */
  const hoops = (p: Spot, i: number) => { deck(p, 5, 3, C.mint); b.shadow(0, 0, 5, 3, 0.02 - p.y); b.box(0, 0, 0, 4.9, 0.22, 2.2, C.cream, { b: 0.08 }); for (let j = 0; j < 4; j++) { const r = 1.75 + 0.75 * Math.sin((i * 4 + j) * 0.55) ** 2; b.tube(Array.from({ length: 10 }, (_, q) => { const e = q / 9 * Math.PI; return [-1.95 + j * 1.3, 0.1 + Math.sin(e) * r * 1.45, Math.cos(e) * Math.min(r, 1.45)]; }), 0.27, [C.violet, C.cream, C.mustard, C.cream][j], 6); }
    if (i % 2 === 0) n.part(0, 0.2, 0, -p.side * Math.PI / 2, () => plush(n, 0, 0, 0, 0, 0.75, [C.kraft, 0xb794ff][i % 4 / 2], i % 4 ? 1 : 0), (o, q) => { o.z = 2.2 * Math.sin(q.t * 0.5 + i); o.y = 0.12 * Math.abs(Math.sin(q.t * 5)); o.ry = Math.cos(q.t * 0.5 + i) > 0 ? 0 : Math.PI; }, 3); };
  /** Big soft rollers that lie in a heap; the top one cannot lie still. */
  const roller = (c: number, r: number) => { b.cyl(-2.1, 0, 0, r, r, 4.2, c, 12, { rz: -Math.PI / 2 }); for (const x of [-1.3, 0.9]) b.lathe(x, 0, 0, [[r + 0.02, 0], [r + 0.03, 0.4]], 12, C.cream, { rz: -Math.PI / 2 }); for (const x of [-2.12, 2.12]) { b.prism(x, 0, 0, circle(r * 0.62, 10), 0.06, C.cream, { ry: Math.PI / 2 }); b.prism(x, 0, 0, circle(r * 0.3, 8), 0.1, c, { ry: Math.PI / 2 }); } };
  const rollers = (p: Spot, i: number) => { deck(p, 4.6, 4, C.violet); b.shadow(0, 0, 4.6, 4, 0.02 - p.y); const cs = [C.mint, C.coral, C.mustard, C.violet]; for (const z of [-0.95, 0.95]) b.at(0, 0.95, z, 0, () => roller(cs[(i + (z > 0 ? 1 : 0)) % 4], 0.95)); n.part(0, 2.6, 0, 0, () => roller(cs[(i + 2) % 4], 0.95), (o, q) => { const a = 0.12 * Math.sin(q.t * 1.3 + i) + 0.35 * ring(q.hit, 5, 1); o.rx = a * 2; o.z = a * 0.7; }, 2.6); };
  /** Net wall where the balls that nobody wanted have got stuck. */
  const net = (p: Spot, i: number) => { const y0 = -p.y, H = 7.4; b.shadow(0, 0, 5.4, 1, y0 + 0.02); for (const x of [-2.6, 2.6]) { b.cyl(x, y0, 0, 0.3, 0.26, H - y0, C.violet, 7); b.ball(x, H + 0.25, 0, 0.45, C.mustard, { seg: 7 }); } b.box(0, H - 0.25, 0, 5.2, 0.22, 0.22, C.violet, { b: 0 }); b.box(0, 0.3, 0, 5.2, 0.22, 0.22, C.violet, { b: 0 });
    for (let j = 1; j < 7; j++) { b.box(-2.6 + j * 0.743, 0.4, 0, 0.07, H - 0.7, 0.07, C.cream, { b: 0 }); b.box(0, 0.4 + j * 1, 0, 5.2, 0.07, 0.07, C.cream, { b: 0 }); } for (let j = 0; j < 8; j++) b.ball(-2.1 + ((j * 5 + i * 3) % 7) * 0.7, 1 + ((j * 3 + i) % 7) * 0.88, 0.12, 0.5, SOFT[(i + j) % 6], { seg: 6 });
    n.part(((i % 3) - 1) * 1.3, 4.2 + (i % 2), 0.5, 0, () => b.ball(0, 0, 0, 0.62, [C.violet, C.mustard, C.mint][i % 3], { seg: 8 }), (o, q) => { const h = q.hit < 2.2 ? q.hit : 0; o.z = 0.5 * Math.abs(ring(h || 9, 7, 1.2)); o.y = -0.3 * Math.abs(ring(h || 9, 9, 1)); }, 1.2); };
  /** Rocking animals, all on the way in the same direction as you and none of them getting there. */
  const rocker = (p: Spot, i: number) => { deck(p, 4.4, 2.6, C.mustard); b.shadow(0, 0, 4, 2.2, 0.02 - p.y); n.part(0, 0, 0, -p.side * Math.PI / 2, () => {
    const kind = i % 3, c = [C.mint, C.violet, C.coral][kind], light = mix(c, C.cream, 0.55); for (const x of [-0.75, 0.75]) b.tube(Array.from({ length: 7 }, (_, j) => { const e = (j / 6 - 0.5) * 1.5; return [x, 3.2 - Math.cos(e) * 3, Math.sin(e) * 3]; }), 0.17, C.oak, 5); for (const x of [-0.7, 0.7]) for (const z of [-0.8, 0.8]) b.cyl(x, 0.4, z, 0.2, 0.24, 1.2, light, 6);
    b.at(0, 2.05, 0, 0, () => { b.ball(0, 0, 0, 1.05, c, { seg: 9 }); b.ball(0, 0.05, -0.75, 0.88, c, { seg: 8 }); b.ball(0, 0.05, 0.6, 0.92, c, { seg: 8 }); }); b.box(0, 2.95, -0.3, 1.2, 0.3, 1.2, C.tomato, { b: 0.1 });
    if (kind === 0) { b.ball(0, 3.6, 1.35, 0.72, c, { seg: 8 }); b.box(0, 3.35, 2.05, 0.75, 0.24, 0.8, C.mustard, { b: 0.08 }); b.ball(0, 2.6, -1.6, 0.4, light, { seg: 6 }); } // duck
    else if (kind === 1) { b.ball(0, 3.1, 1.4, 0.85, c, { seg: 8 }); b.tube([[0, 3, 2.1], [0, 2.1, 2.55], [0, 1.7, 3], [0, 2.1, 3.35]], 0.24, c, 6); for (const x of [-1, 1]) b.ball(x * 0.9, 3.2, 1.15, 0.6, light, { seg: 7 }); } // elephant
    else { b.tube([[0, 2.4, 1.1], [0, 3.6, 1.5], [0, 4.7, 1.6]], 0.42, c, 7); b.ball(0, 4.8, 1.75, 0.62, c, { seg: 8 }); b.ball(0, 4.65, 2.3, 0.34, light, { seg: 6 }); for (const x of [-0.28, 0.28]) b.cyl(x, 5.3, 1.6, 0.13, 0.05, 0.7, C.cream, 5); } // goat
    const [ey, ez] = [[3.8, 1.9], [3.35, 2.1], [4.95, 2.25]][kind]; for (const x of [-0.34, 0.34]) b.ball(x, ey, ez, 0.1, C.plum, { seg: 5 }); b.cyl(-0.8, 3.1, 0.7, 0.1, 0.1, 1.6, C.mustard, 5, { rz: -Math.PI / 2 }); }, (o, q) => { const a = (0.1 + 0.16 * Math.exp(-Math.min(q.hit, 9) * 0.5)) * Math.sin(q.t * 2.4 + i * 0.7); o.rx = a; o.z = a * 3; o.s = 1.06; }, 3.6); };
  const roof = (x: number, y: number, z: number, r: number, c: number) => { for (let i = 0; i < 3; i++) b.lathe(x, y + i * r * 0.42, z, [[r * (1 - i * 0.3), 0], [r * (0.62 - i * 0.28), r * 0.46]], 9, i % 2 ? C.cream : c); b.ball(x, y + r * 1.32, z, 0.26, C.mustard, { seg: 6 }); };
  /** Climbing tower with a slide that comes down along the road. */
  const tower = (p: Spot, i: number) => {
    const c = SOFT[i % 3], y0 = -p.y, d = p.side; b.shadow(0, 0, 9, 4.4, 0.02 - p.y);
    for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.4]) b.cyl(x - d * 2, y0, z, 0.24, 0.24, 8 - y0, C.mustard, 7);
    for (const y of [2.6, 5.4]) b.box(-d * 2, y, 0, 3.7, 0.3, 3.3, y < 3 ? C.mint : C.violet, { b: 0.08 }); roof(-d * 2, 8, 0, 2.9, c);
    for (let j = 0; j < 5; j++) { b.box(-d * 2 - 1.4 + j * 0.7, y0, 1.45, 0.07, 5.4 - y0, 0.07, C.cream, { b: 0 }); if (j) b.box(-d * 2, j * 0.62 - 0.2, 1.45, 3.2, 0.07, 0.07, C.cream, { b: 0 }); }
    for (const z of [-1.5, 1.5]) b.box(-d * 2, 5.7, z, 3.4, 0.75, 0.12, c, { b: 0 });
    const pts: number[][] = []; for (let q = 0; q <= 9; q++) { const t = q / 9; pts.push([-d * 0.3 + d * t * 5, 6 - 5.3 * ease(t), Math.sin(t * 9) * 0.5]); } b.tube(pts, 0.78, i % 2 ? C.mint : C.coral, 8); for (const q of [0, 9]) b.lathe(pts[q][0], pts[q][1], pts[q][2], [[0.74, 0], [0.98, 0.12], [0.74, 0.24]], 9, C.cream, { rz: -d * Math.PI / 2 });
    if (p.y > 0.4) b.box(d * 3.5, y0, 0, 1.4, p.y + 0.1, 1.4, C.cream, { b: 0.1 });
    n.part(-d * 2, 5.7, 0.6, 0, () => plush(n, 0, 0, 0, 0, 0.85, [C.coral, C.kraft, 0xb794ff][i % 3], i % 3), (o, q) => { o.y = Math.abs(ring(q.hit, 7, 0.9)) * 0.8; o.ry = p.side * 0.5 + Math.sin(q.t * 0.8 + i) * 0.35; }, 2);
    n.say(['HÖJDEN|AV LEK', 'EN I|TAGET', 'RUTSCHA|LAGOM'][i % 3], C.cream, C.plum, { up: true, w: 3.6, y: 3.6 });
  };
  /** Laundry basket with somebody in it who has to see what drives past. */
  const peek = (p: Spot, i: number) => { const c = SOFT[(i * 2 + 1) % 5]; b.shadow(0, 0, 3, 3); if (p.y > 0.3) b.cyl(0, -p.y, 0, 0.9, 0.9, p.y, C.cream, 8); b.lathe(0, 0, 0, [[0, 0], [1.1, 0], [1.45, 2], [1.6, 2.05], [1.6, 2.3], [1.3, 2.3], [1.1, 1.6], [0, 1.6]], 11, c); for (let j = 0; j < 3; j++) b.lathe(0, 0.35 + j * 0.5, 0, [[1.18 + j * 0.09, 0], [1.24 + j * 0.09, 0.2]], 11, C.cream);
    n.part(0, 1.1, 0, p.side * 0.7, () => plush(n, 0, 0, 0, 0, 1.15, [C.kraft, 0xb794ff, C.coral][i % 3], (i + 1) % 3), (o, q) => { const up = q.hit < 2.6 ? ease(q.hit * 5) * (1 - ease((q.hit - 1.9) * 1.6)) : 0; o.y = -1.5 + up * 1.7 + 0.16 * ring(q.hit, 14, 2.4); o.rz = 0.12 * Math.sin(q.t * 9) * up; }, 3); };
  /** Balls that shoot up out of a tub. */
  const fountain = (p: Spot, i: number) => { b.shadow(0, 0, 4.4, 4.4); if (p.y > 0.3) b.cyl(0, -p.y, 0, 1.4, 1.4, p.y, C.cream, 9); b.lathe(0, 0, 0, [[1.7, 0], [2.1, 0.2], [2.1, 1], [1.8, 1.15], [1.6, 0.9], [0, 0.9]], 12, SOFT[i % 3], { smooth: true }); b.cyl(0, 0.9, 0, 0.5, 0.35, 0.9, C.plum, 8); for (let j = 0; j < 9; j++) b.ball(Math.sin(j * 2.4) * 1.1, 1, Math.cos(j * 2.4) * 1.1, 0.38, SOFT[j % 6], { seg: 5 });
    for (let j = 0; j < 9; j++) n.part(0, 1.6, 0, j * 2.4, () => b.ball(0, 0, 0, 0.42, SOFT[j % 5], { seg: 6 }), (o, q) => { const u = (q.t * 0.62 + j / 9) % 1; o.y = 26 * u * (1 - u) * (0.86 + (j % 3) * 0.1); o.z = u * 1.35; }, 7); };

  // ---- three landmarks, each seen from the stretch before it
  // the measuring stick with a neck
  n.view(n.put(0.142, 1, 9, 7, p => {
    const y0 = -p.y, spots = [[0.5, 0.2], [-0.45, 0.42], [0.35, 0.62], [-0.3, 0.8]]; b.shadow(0, 0, 9, 6, y0 + 0.02);
    b.at(0, y0, 0, 0, () => { for (const x of [-2.3, 2.3]) for (const z of [-1.1, 1.1]) b.cyl(x * 0.9, 0, z, 0.55, 0.65, 4.2, C.mustard, 8); b.ball(0, 5.2, 0, 2.6, C.mustard, { seg: 12, sy: 0.85 }); b.ball(-2.2, 5, 0, 1.6, C.mustard, { seg: 9 }); for (let i = 0; i < 7; i++) b.ball(Math.sin(i * 2.4) * 1.9, 5 + (i % 3) * 0.7, Math.cos(i * 2.4) * 1.55, 0.68, C.coral, { seg: 6 }); for (const z of [-1.5, 1.5]) b.box(0, 0, z, 6.8, 0.6, 0.7, C.tomato, { b: 0.2 }); });
    n.part(1.4, y0 + 5.6, 0, 0, () => {
      b.lathe(0, 0, 0, [[1.5, 0], [0.95, 2.5], [0.72, 8.5], [0.66, 10.6]], 9, C.mustard, { smooth: true }); for (const [x, t] of spots) b.ball(x, t * 10, 0.35, 0.55, C.coral, { seg: 6 });
      b.at(0, 10.9, 0, p.side * 0.9, () => { b.ball(0, 0.2, 0.7, 1.15, C.mustard, { seg: 10, sy: 0.85 }); b.ball(0, -0.15, 1.75, 0.8, C.cream, { seg: 8, sy: 0.75 }); for (const s of [-1, 1]) { b.ball(s * 0.32, 0, 2.42, 0.1, C.plum, { seg: 5 }); b.ball(s * 0.72, 0.62, 1.35, 0.2, C.plum, { seg: 6 }); b.cyl(s * 0.42, 0.9, 0.4, 0.13, 0.13, 0.9, C.mustard, 6); b.ball(s * 0.42, 1.95, 0.4, 0.27, C.tomato, { seg: 6 }); b.ball(s * 1.25, 0.65, 0.3, 0.36, C.coral, { seg: 6, sy: 0.6 }); } });
      for (let i = 0; i < 4; i++) b.lathe(0, 8.9 + i * 0.28, 0, [[0.78, 0], [1, 0.14], [0.78, 0.28]], 9, i % 2 ? C.cream : C.tomato); b.box(0.5, 7, 0.75, 0.6, 2, 0.2, C.tomato, { b: 0.06 });
    }, (o, q) => { o.rz = 0.045 * Math.sin(q.t * 0.9); o.rx = 0.05 + 0.09 * Math.max(0, ring(q.hit, 5, 0.8)); }, 13);
    b.box(-0.9, y0, 2.9, 1.9, 13, 0.24, C.plum, { b: 0 }); b.box(-0.9, y0 + 0.2, 3, 1.6, 12.6, 0.1, C.cream, { b: 0 }); for (let i = 0; i < 25; i++) b.box(-1.7 + (i % 5 ? 0.25 : 0.45), y0 + 0.5 + i * 0.5, 3.06, i % 5 ? 0.5 : 0.9, 0.1, 0.04, i % 5 ? C.plum : C.tomato, { b: 0 }); n.say('LÄNGRE|ÄN DU', C.tomato, C.cream, { up: true });
  }, { far: 230, sense: 45, gap: 1.6, slack: 9, name: 'langa lena' }));

  // the bucket that tips when somebody comes
  n.view(n.put(0.43, -1, 12, 8, p => {
    const y0 = -p.y; b.shadow(0, 0, 12, 8, y0 + 0.02); for (const s of [-1, 1]) { for (const z of [-2.4, 2.4]) b.tube([[s * 5, y0, z], [s * 4.3, 13, 0]], 0.34, C.violet, 7); for (const y of [4, 8]) b.box(s * (5 - (y - y0) / 26), y, 0, 0.3, 0.3, 4.8 * (1 - (y - y0) / 17), C.mustard, { b: 0 }); b.ball(s * 4.3, 13, 0, 0.8, C.mustard, { seg: 8 }); }
    b.cyl(-4.3, 13, 0, 0.26, 0.26, 8.6, C.plum, 7, { rz: -Math.PI / 2 });
    b.at(0, y0, 0, 0, () => { for (const s of [-1, 1]) { b.box(s * 4, 0, 0.6, 0.9, 1.7, 7, C.tomato, { b: 0.25 }); b.box(0, 0, 0.6 + s * 3.1, 8, 1.7, 0.9, C.mint, { b: 0.25 }); } for (let i = 0; i < 26; i++) b.ball(Math.sin(i * 2.4) * 0.66 * Math.sqrt(i), 1.25 + (i % 3) * 0.12, 0.6 + Math.cos(i * 2.4) * 0.46 * Math.sqrt(i), 0.62, SOFT[i % 6], { seg: 5 }); });
    const T = (q: { hit: number }) => q.hit, tip = (h: number) => (h > 7 ? 0 : 2.25 * ease((h - 0.35) * 1.5) * (1 - ease((h - 3.6) * 0.5)));
    n.part(0, 13, 0, 0, () => { b.lathe(0, -3.4, 0, [[0, 0], [1.9, 0], [2.7, 4.2], [2.95, 4.25], [2.95, 4.7], [2.5, 4.7], [1.75, 0.5], [0, 0.5]], 14, C.tomato); b.lathe(0, -2, 0, [[2.25, 0], [2.5, 1.1]], 14, C.cream); for (const s of [-1, 1]) b.cyl(s * 2.7, 0, 0, 0.55, 0.55, 0.5, C.mustard, 8, { rz: Math.PI / 2 }); for (let i = 0; i < 9; i++) b.ball(Math.sin(i * 2.4) * 1.5, 0.9, Math.cos(i * 2.4) * 1.5, 0.62, SOFT[(i + 1) % 6], { seg: 5 }); }, (o, q) => { o.rx = tip(T(q)) + 0.04 * Math.sin(q.t * 2.2); }, 5);
    for (let i = 0; i < 14; i++) n.part((i % 5 - 2) * 0.8, 12.6, 2.2, 0, () => { b.ball(0, 0, 0, 0.6, SOFT[i % 6], { seg: 6 }); }, (o, q) => { const h = T(q) - 0.8 - i * 0.12; if (h < 0 || h > 1.6) { o.s = 0; return; } o.y = -Math.min(11 + p.y, 9 * h * h); o.z = 1.1 * h; o.x = (i % 3 - 1) * h * 0.5; }, 12);
    n.say('TÖMS VID|BEHOV', C.cream, C.plum, { up: true });
  }, { far: 230, sense: 42, gap: 1.4, slack: 8, name: 'hinken' }));

  // LAGOM in blocks, not quite
  n.view(n.put(0.76, -1, 8, 7, p => {
    b.shadow(0, 0, 8, 7); for (let i = 0; i < 3; i++) b.box(-2.4 + i * 2.4, 0, -0.6 + (i % 2), 2.2, 2.2, 2.2, SOFT[(i + 2) % 5], { ry: 0.2 * (i - 1) }); b.box(0, 2.2, 0, 4.6, 0.4, 3.6, C.oak, { b: 0.1 });
    const lean = (t: number, j: number) => Math.sin(t * 0.8 - j * 0.35) * 0.028 * (j + 1);
    [...'MOGAL'].forEach((l, j) => { const s = 3 - j * 0.14, c = [0x9fe8cf, C.cream, 0xffdc8a, 0xd9c6ff, C.cream][j]; n.part(0, 2.6, 0, 0, () => { b.at([0, 0.55, -0.35, 0.7, 0.1][j], j * 2.9, 0, p.side * 0.95 + [0.05, -0.1, 0.12, -0.06, 0.1][j], () => { b.box(0, 0, 0, s, s - 0.08, s, c, { b: 0.3 }); glyph(l, s); }); }, (o, q) => { const w = 1 + 2.4 * Math.max(0, 1 - q.hit / 3); o.rz = lean(q.t * (q.hit < 3 ? 1 : 1), j) * w; }, 16); });
    n.part(0.1, 2.6 + 14.02, 0, 0, () => plush(n, 0, 0, 0, p.side * 0.95, 1.2, 0xb794ff, 2), (o, q) => { const w = 1 + 2.4 * Math.max(0, 1 - q.hit / 3), a = lean(q.t, 4) * w; o.x = -Math.sin(a) * 14.02; o.y = (Math.cos(a) - 1) * 14.02; o.rz = a; }, 4);
    n.say('HÅLL|ANDAN', C.plum, C.cream, { up: true, w: 3.4, y: 0.9 });
  }, { far: 230, sense: 40, gap: 1.6, slack: 8, name: 'lagomtornet' }));
  /** Letters as solid bars, so that they can sway with their block. */
  function glyph(l: string, s: number) {
    const S: Record<string, number[][][]> = { L: [[[-0.24, 0.32], [-0.24, -0.3], [0.24, -0.3]]], A: [[[-0.28, -0.32], [0, 0.34], [0.28, -0.32]], [[-0.15, -0.1], [0.15, -0.1]]], G: [[[0.26, 0.2], [0.05, 0.33], [-0.2, 0.22], [-0.28, 0], [-0.2, -0.22], [0.05, -0.32], [0.26, -0.18], [0.26, 0], [0.05, 0]]], O: [[[0, 0.32], [-0.22, 0.2], [-0.28, 0], [-0.22, -0.2], [0, -0.32], [0.22, -0.2], [0.28, 0], [0.22, 0.2], [0, 0.32]]], M: [[[-0.3, -0.32], [-0.26, 0.32], [0, -0.08], [0.26, 0.32], [0.3, -0.32]]] };
    for (const l2 of S[l] ?? []) b.tube(l2.map(q => [q[0] * s * 1.25, s / 2 + q[1] * s * 1.2, s / 2]), s * 0.082, C.plum, 5); // only towards those who come, or the word reads double
    for (const f of [1, 2, 3]) b.at(0, s / 2, 0, f * Math.PI / 2, () => b.prism(0, 0, s / 2, circle(s * 0.2, 10), 0.08, C.violet));
  }

  // ---- inside the bends: one scene each, low towards the road
  n.put(0.165, -1, 12, 8, p => { // tea party
    deck(p, 12, 8, C.violet); b.cyl(0, 0, 0, 2.3, 2.3, 0.14, C.cream, 16); b.cyl(0, 0.1, 0, 0.4, 0.4, 0.8, C.mustard, 8); b.cyl(0, 0.9, 0, 1.9, 1.9, 0.2, C.tomato, 16); b.lathe(0, 1.1, 0, [[0.5, 0], [0.66, 0.35], [0.4, 0.75], [0, 0.85]], 9, C.mint, { smooth: true }); b.tube([[0.55, 1.4, 0], [0.9, 1.55, 0], [1.1, 1.9, 0]], 0.09, C.mint, 5);
    for (let i = 0; i < 5; i++) { const q = -1.9 + i * 0.95 + Math.PI, x = Math.sin(q) * 3.1, z = Math.cos(q) * 2.7; b.cyl(Math.sin(q) * 1.35, 1.1, Math.cos(q) * 1.35, 0.13, 0.19, 0.24, C.cream, 7); n.part(x, 0, z, q + Math.PI, () => plush(n, 0, 0, 0, 0, 1.15 + (i % 2) * 0.2, [C.kraft, 0xb794ff, C.coral, C.mint, C.mustard][i], i % 3), (o, w) => { o.ry = 0.5 * ease(1 - w.hit / 3) * (i - 2) * 0.4; o.rz = 0.05 * Math.sin(w.t * 1.8 + i * 1.3); o.y = 0.35 * Math.abs(ring(w.hit - i * 0.12, 8, 1.4)); }, 2.5); }
    for (const x of [-5.4, 5.4]) b.cyl(x, 0, -3.4, 0.12, 0.12, 5, C.mustard, 6); b.tube([[-5.4, 4.9, -3.4], [-2.7, 4, -3.4], [0, 3.7, -3.4], [2.7, 4, -3.4], [5.4, 4.9, -3.4]], 0.04, C.plum, 3); for (let i = 0; i < 9; i++) { const x = -4.6 + i * 1.15; b.prism(x, 3.75 + (x / 5.4) ** 2 * 1.1, -3.4, [[-0.4, 0], [0.4, 0], [0, -0.85]], 0.08, SOFT[i % 5]); }
    n.say('FIKA.|FULLSATT.', C.cream, C.tomato);
  }, { gap: 1.1, slack: 8, name: 'fika', far: 110 });
  n.put(0.505, 1, 14, 9, p => { // a beach
    b.shadow(0, 0, 14, 9); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(-6 + i * 2, 0, s * 4, 1.95, 1, 0.9, SOFT[(i + (s > 0 ? 0 : 2)) % 5], { b: 0.2 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * 6.5, 0, -3 + i * 2, 0.9, 1, 1.95, SOFT[(i * 2 + 1) % 5], { b: 0.2 });
    const dots = n.pic('dots', 288, 176, (c, w, h) => { c.fillStyle = '#5b3d7a'; c.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { c.fillStyle = css(SOFT[(i * 5 + j * 3 + (i * j) % 4) % 6]); c.beginPath(); c.arc((i + (j % 2) / 2) * w / 13, (j + .5) * h / 9, 11.5, 0, 7); c.fill(); } }); b.sign(0, 0.78, 0, 12.2, 7.2, dots, { rx: -Math.PI / 2 });
    for (let i = 0; i < 16; i++) b.ball(Math.sin(i * 2.4) * 1.4 * Math.sqrt(i), 0.75, Math.cos(i * 2.4) * 0.8 * Math.sqrt(i), 0.5, SOFT[i % 6], { seg: 5 });
    for (const x of [-5.2, -3.6]) for (const z of [-3.4, -2]) b.cyl(x, 0, z, 0.16, 0.16, 4.4, C.cream, 6); b.box(-3.4, 4.4, -2.7, 5, 0.22, 1.5, C.mint, { b: 0.06 }); for (let i = 0; i < 6; i++) b.box(-5.3, 0.7 + i * 0.62, -2.7, 0.1, 0.1, 1.3, C.cream, { b: 0 });
    n.part(-1.6, 4.6, -2.7, Math.PI / 2, () => plush(n, 0, 0, 0, 0, 0.95, C.kraft, 2), (o, q) => { const u = (q.t % 6) / 6, j = (u - 0.55) / 0.2; if (j < 0) o.y = Math.abs(Math.sin(q.t * 5)) * 0.25 * ease(u * 4); else if (j < 1) { o.z = j * 3.4; o.y = 3.2 * j - 7.4 * j * j; o.rx = j * 6; } else o.s = 0; }, 5);
    n.part(2.6, 0.9, 0.8, 0, () => { b.lathe(0, 0, 0, [[0.8, 0.1], [1.25, 0], [1.5, 0.3], [1.25, 0.62], [0.8, 0.5]], 12, C.tomato, { smooth: true }); plush(n, 0, -0.35, 0, 0, 1.05, C.coral, 0); }, (o, q) => { o.x = Math.sin(q.t * 0.5) * 1.6; o.ry = q.t * 0.4; o.rz = 0.07 * Math.sin(q.t * 1.9); o.y = 0.1 * Math.sin(q.t * 1.7); }, 4);
    b.cyl(5.2, 0, -2.4, 0.12, 0.12, 4.8, C.cream, 6); b.lathe(5.2, 4.1, -2.4, [[2.5, 0], [1.4, 0.8], [0, 1.1]], 10, C.mustard); b.ball(5.2, 5.25, -2.4, 0.2, C.tomato, { seg: 5 });
    n.say('EGEN BOLL|KRÄVS', C.violet, C.cream);
  }, { gap: 1.1, slack: 8, name: 'strand', far: 110 });
  n.put(0.6, 1, 13, 9, p => { // the train
    b.shadow(0, 0, 12, 8.6); const at = (u: number) => { const q = u * Math.PI * 2; return [Math.sin(q) * 5.1, Math.cos(q) * 3.1]; }; for (const r of [0.93, 1.07]) b.tube(Array.from({ length: 25 }, (_, i) => { const [x, z] = at(i / 24); return [x * r, 0.24, z * r]; }), 0.09, C.steel, 4); for (let i = 0; i < 22; i++) { const [x, z] = at(i / 22); b.box(x, 0.02, z, 0.32, 0.16, 1.5, C.oak, { b: 0, ry: Math.atan2(x / 5.1 ** 2, z / 3.1 ** 2) }); }
    b.lathe(0, 0, 0, [[3, 0], [2.6, 0.9], [1.5, 1.9], [0, 2.3]], 11, C.mint, { smooth: true }); b.box(0.2, 2.1, 0, 1.4, 1.4, 1.4, C.tomato, { ry: 0.4 }); b.box(0.1, 3.5, 0, 1.1, 1.1, 1.1, C.mustard, { ry: 0.1 }); b.prism(0.1, 4.6, 0, [[-0.7, 0], [0.7, 0], [0, 0.9]], 1, C.violet);
    for (let i = 0; i < 4; i++) n.part(0, 0.3, 0, 0, () => { b.box(0, 0.28, 0, 1.15, 0.7, 1.6, SOFT[i], { b: 0.1 }); for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) b.cyl(x - 0.06, 0.24, z, 0.26, 0.26, 0.12, C.plum, 7, { rz: -Math.PI / 2 }); if (i === 0) { b.cyl(0, 0.62, -0.1, 0.4, 0.4, 1, C.mint, 9, { rx: Math.PI / 2 }); b.box(0, 0.9, -0.5, 1.1, 1, 0.6, C.tomato, { b: 0.1 }); b.lathe(0, 0.95, 0.55, [[0.13, 0], [0.13, 0.4], [0.27, 0.65]], 7, C.plum); } else plush(n, 0, 0.55, 0, 0, 0.62, [C.kraft, 0xb794ff, C.coral][i - 1], i % 3); }, (o, q) => { const u = q.t * 0.09 - i * 0.074, [x, z] = at(u), [x2, z2] = at(u + 0.01); o.x = x; o.z = z; o.ry = Math.atan2(x2 - x, z2 - z); o.y = 0.05 * Math.abs(Math.sin(q.t * 9 + i)); }, 7);
    n.say('TÅGET ÄR|SENT', C.cream, C.plum);
  }, { gap: 1, slack: 8, name: 'tag', far: 110 });
  n.put(0.785, 1, 5.4, 5.4, p => fountain(p, 1), { slack: 6, name: 'fontan' });
  n.put(0.9, -1, 8, 5, p => { // nap time
    b.shadow(0, 0, 8, 5); b.box(0, 0, 0, 7.6, 0.8, 4.6, C.cream, { b: 0.25 }); b.box(0, 0.7, 0.9, 7.4, 0.5, 2.7, C.violet, { b: 0.22 }); for (let i = 0; i < 5; i++) b.box(-3 + i * 1.5, 1.2, 0.9, 0.3, 0.03, 2.6, C.mint, { b: 0 });
    for (let i = 0; i < 3; i++) { b.box(-2.4 + i * 2.4, 0.8, -1.6, 1.9, 0.5, 1, [C.mint, C.tomato, C.mustard][i], { b: 0.18 }); n.part(-2.4 + i * 2.4, 0.75, -0.7, 0, () => plush(n, 0, 0, 0, 0, 1, [C.kraft, C.coral, 0xb794ff][i], i, true), (o, q) => { const wake = i === 1 ? ease(1.4 - q.hit) : 0; o.rx = -1.05 + wake * 0.8; o.y = 0.25; o.s = 1 + 0.045 * Math.sin(q.t * 1.5 + i); }, 2.5); }
    n.say('SCHH.|LAGERVILA.', C.plum, C.cream, { w: 4.4 });
  }, { gap: 0.9, slack: 4, name: 'vila' });

  // ---- a last thing before the finishing line: a humming top as high as a house, on the outside of the hairpin
  n.put(0.888, 1, 9, 9, p => { b.shadow(0, 0, 9, 9); b.lathe(0, 0, 0, [[4.2, 0], [4, 0.6], [0.8, 0.75], [0, 0.6]], 16, C.violet); n.part(0, 0.7, 0, 0, () => { const pr: [number, number][] = [[0.12, 0], [0.7, 1.1], [2.5, 2.9], [3.7, 4.3], [3.9, 5], [3.4, 5.9], [1.9, 6.9], [0.6, 7.5], [0.35, 7.7], [0.35, 10], [0, 10.1]]; const cs = [C.plum, C.tomato, C.cream, C.tomato, C.mint, C.cream, C.mustard, C.mustard, C.cream, C.cream]; for (let i = 0; i < pr.length - 1; i++) b.lathe(0, 0, 0, [pr[i], pr[i + 1]], 14, cs[i]); b.ball(0, 10.4, 0, 0.8, C.tomato, { seg: 8 }); for (let i = 0; i < 7; i++) b.ball(Math.sin(i * 0.898) * 3.72, 5, Math.cos(i * 0.898) * 3.72, 0.55, i % 2 ? C.plum : C.violet, { seg: 5 }); }, (o, q) => { const w = q.t * 1.1; o.ry = q.t * 3.2 + w; o.rx = 0.13 * Math.cos(w); o.rz = 0.13 * Math.sin(w); o.y = 0; }, 11); n.say('SNURRAR|SEDAN MÅNDAG', C.mustard, C.plum, { up: true, w: 4.4, y: 1.2 }); }, { far: 230, gap: 1.2, slack: 8, name: 'snurran' });

  // ---- a marble run over the road
  const run = (u: number, i: number) => n.over(u, 2, (h, y) => {
    const hi = i % 2 ? 1 : -1, W = h - 0.2, Y = (x: number) => 8.5 + x * hi / W * 0.85 - Math.sin((x / W + 1) * Math.PI) * 0.28;
    for (const s of [-1, 1]) { b.cyl(s * W, -y, 0, 0.7, 0.6, 0.5, C.plum, 9); for (let j = 0; j < 4; j++) { const t = Y(s * W) + 0.4, lo = -y + j * (t + y) / 4; b.cyl(s * W, lo, 0, 0.4, 0.4, (t + y) / 4, j % 2 ? C.cream : SOFT[(i + j) % 5], 8); } b.ball(s * W, Y(s * W) + 0.8, 0, 0.62, C.mustard, { seg: 7 }); }
    for (const z of [-0.42, 0.42]) b.tube(Array.from({ length: 13 }, (_, j) => { const x = -W + j / 12 * 2 * W; return [x, Y(x), z]; }), 0.12, i % 2 ? C.mint : C.tomato, 5); for (let j = 1; j < 9; j++) { const x = -W + j / 9 * 2 * W; b.box(x, Y(x) - 0.2, 0, 0.16, 0.12, 1.1, C.cream, { b: 0 }); }
    for (let j = 0; j < 4; j++) n.part(0, 0, 0, 0, () => { b.ball(0, 0, 0, 0.6, SOFT[(j + i) % 5], { seg: 8 }); b.lathe(0, -0.09, 0, [[0.6, 0], [0.62, 0.09], [0.6, 0.18]], 9, C.cream); }, (o, q) => { const u2 = (q.t * 0.24 + j / 4) % 1, x = hi * (W - u2 * u2 * 2 * W); o.x = x; o.y = Y(x) + 0.55; o.rz = hi * u2 * u2 * 24; o.s = Math.min(1, u2 * 12, (1 - u2) * 20); }, 11);
  });
  run(0.0466, 0); run(0.225, 1); run(0.527, 0); run(0.807, 1); run(0.956, 0);

  // ---- gates over the road, every one with a shape of its own
  const gate = (u: number, draw: (h: number, y: number) => void) => n.over(u, 1.6, draw, { far: 110 });
  const rainbow = (h: number, y: number) => [C.violet, C.mint, C.mustard, C.tomato].forEach((c, j) => { const r = h - 0.6 + j * 0.6, pts: number[][] = [[r, -y, 0]]; for (let i = 0; i <= 18; i++) { const e = i / 18 * Math.PI; pts.push([Math.cos(e) * r, 1.8 + Math.sin(e) * r, 0]); } b.tube([...pts, [-r, -y, 0]], 0.32, c, 7); });
  /** Two crayons that have not been able to agree on a straight line. */
  const crayons = (cs: number[]) => (h: number, y: number) => { [-1, 1].forEach((s, i) => { const c = cs[i]; b.cyl(s * h, -y, 0, 0.75, 0.75, 7.4 + y, c, 8); b.lathe(s * h, 1.2, 0, [[0.78, 0], [0.78, 0.7]], 8, C.cream); b.lathe(s * h, 5.6, 0, [[0.78, 0], [0.78, 0.7]], 8, C.cream); b.cyl(s * h, 7.4, 0, 0.72, 0.24, 1.3, C.oak, 8); b.cyl(s * h, 8.7, 0, 0.24, 0.06, 0.5, c, 7); });
    for (const s of [0, 1]) b.tube(Array.from({ length: 13 }, (_, j) => { const t = j / 24 + s / 2, x = (t * 2 - 1) * h; return [x, 9.2 + Math.sin(t * 25) * 0.8 * Math.sin(t * Math.PI), 0]; }), 0.2, cs[s], 5); };
  /** Building blocks with a roof, by somebody who wanted a door. */
  const portal = (h: number, y: number) => { for (const s of [-1, 1]) { if (y > 0.3) b.cyl(s * h, -y, 0, 0.6, 0.6, y, C.cream, 8); b.box(s * h, 0, 0, 1.7, 2, 1.7, C.mint, { b: 0.2 }); b.cyl(s * h, 2, 0, 0.8, 0.8, 1.8, C.cream, 10); b.box(s * h, 3.8, 0, 1.6, 1.9, 1.6, C.violet, { b: 0.2 }); b.cyl(s * h, 5.7, 0, 0.75, 0.75, 1.5, C.mustard, 10); }
    const m = 7, w = (h * 2 + 1.8) / m; for (let i = 0; i < m; i++) b.box(-h - 0.9 + (i + 0.5) * w, 7.2, 0, w - 0.05, 0.9, 1.4, [C.violet, C.cream][i % 2], { b: 0.12 }); for (const [x, s2] of [[-h, 1.1], [0, 2], [h, 1.1]]) b.prism(x, 8.1, 0, [[-s2 * 1.5, 0], [s2 * 1.5, 0], [0, s2 * 1.1]], 1.1, x ? C.mustard : C.mint); };
  /** A single hoop, as big as a house. */
  const hoop = (h: number, y: number) => { const cy = 2.6, R = Math.hypot(h, cy), a0 = -Math.asin(cy / R), N = 13, span = Math.PI - 2 * a0; for (const s of [-1, 1]) b.cyl(s * h, -y, 0, 0.9, 0.7, y + 0.3, C.plum, 9); for (let i = 0; i < N; i++) b.tube([0, 1, 2].map(j => { const e = a0 + span * (i + j / 2) / N; return [Math.cos(e) * R, cy + Math.sin(e) * R, 0]; }), 0.52, i % 2 ? C.cream : C.coral, 8); };
  gate(0.118, rainbow); gate(0.185, crayons([C.violet, C.mustard])); gate(0.355, portal); gate(0.45, hoop); gate(0.575, crayons([C.mint, C.coral])); gate(0.635, rainbow); gate(0.845, portal); gate(0.925, hoop);

  return () => {
  pointers();
  // ---- rhythm along the wall: every stretch its own family, a breath, a surprise. Letters keep 25 m away from the parcels.
  const L = n.L, word = (u: number, side: number, w: string, i: number) => { for (const o of [0, 8, -8, 16, -16, 24, -24, 32]) { const s = u * L + o; if (n.k.track.def.boxes.some(q => { const d = n.k.track.delta(s, q * L); return Math.abs(d) < 27; })) continue; const p = n.spot(s / L, side, 2.8, 2.8); if (p) { n.piece(p, () => pile(p, w, i)); return; } } n.missed.push(w); };
  n.put(0.022, 1, 10, 4.6, p => tower(p, 0), { gap: 0.7, name: 't0' });
  n.row(0.03, 0.062, 1, 3.2, 1.7, 1.1, (i, p) => noodles(p, i)); n.row(0.012, 0.042, -1, 3.2, 1.7, 1.6, (i, p) => noodles(p, i + 4));
  n.put(0.072, 1, 3.4, 3.4, p => peek(p, 0)); word(0.058, -1, 'HEJ', 0); n.put(0.092, 1, 3.4, 3.4, p => peek(p, 1)); n.put(0.105, 1, 5, 5, p => fountain(p, 1)); word(0.13, 1, 'JO', 2);
  n.put(0.155, 1, 5, 5, p => fountain(p, 0)); n.row(0.165, 0.205, 1, 5.6, 1.2, 0.9, (i, p) => net(p, i)); n.put(0.215, 1, 10, 4.6, p => tower(p, 1), { name: 't1' });
  word(0.235, 1, 'ÅÄÖ', 1); n.put(0.262, 1, 3.4, 3.4, p => peek(p, 2)); n.row(0.268, 0.3, 1, 4.6, 4, 1.4, (i, p) => rollers(p, i)); n.row(0.245, 0.275, -1, 4.6, 4, 2.2, (i, p) => rollers(p, i + 1));
  n.row(0.312, 0.345, 1, 4.4, 2.6, 1.2, (i, p) => rocker(p, i)); word(0.375, 1, 'NEJ', 2); word(0.372, -1, 'MEN', 3); n.put(0.36, -1, 3.4, 3.4, p => peek(p, 3));
  n.row(0.44, 0.468, -1, 5, 3, 0.7, (i, p) => hoops(p, i)); n.put(0.475, -1, 3.4, 3.4, p => peek(p, 4)); word(0.487, -1, 'AJ', 1); n.row(0.5, 0.532, -1, 4.4, 2.6, 1, (i, p) => rocker(p, i + 1)); n.put(0.54, -1, 3.4, 3.4, p => peek(p, 2)); n.put(0.552, -1, 10, 4.6, p => tower(p, 2), { name: 't2' }); n.put(0.572, -1, 5, 5, p => fountain(p, 2));
  word(0.6, -1, 'KÖ', 4); n.row(0.62, 0.655, -1, 3.2, 1.7, 1.5, (i, p) => noodles(p, i)); n.put(0.667, -1, 3.4, 3.4, p => peek(p, 5)); n.row(0.655, 0.68, 1, 3.2, 1.7, 2, (i, p) => noodles(p, i + 2));
  n.put(0.782, -1, 3.4, 3.4, p => peek(p, 0)); n.row(0.795, 0.832, -1, 5.6, 1.2, 0.9, (i, p) => net(p, i + 1)); word(0.85, -1, 'SLUT', 0); word(0.852, 1, 'OJ', 2);
  n.put(0.862, 1, 10, 4.6, p => tower(p, 1), { name: 't3' }); word(0.91, 1, 'HEJ', 1); n.put(0.925, 1, 3.4, 3.4, p => peek(p, 1)); n.row(0.935, 0.978, 1, 4.6, 4, 1.2, (i, p) => rollers(p, i + 2)); word(0.94, -1, 'NU', 3); n.row(0.95, 0.978, -1, 5, 3, 0.8, (i, p) => hoops(p, i + 1));
  };
}
