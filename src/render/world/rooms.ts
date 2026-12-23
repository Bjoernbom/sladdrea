/** Driving through a display flat: what is printed on the floor of each room, the cut-open walls between them, and the big things one drives between and under.
 *  Nothing here is solid. All of it stands outside the low walls or hangs at least six metres up. All pictures share a texture of their own, one draw call. */
import { Atlas, C, Geo, col, css, fitText, mix, rr, type Ctx2D, type Rect } from './kit';
import type { Kit, Zone } from './road';
import { FAB, type StoreKit } from './storekit';
import { aisleAt } from '../../sim/aisles';

/** Violet on the floor means the rug that slows. What is only printed there has this instead. */
export const ROSE = 0xec9fae;
const TEAL = 0x2f7f72, PINK = 0xe56a8c, LOW = 6.1;   // LOW = nothing over the road below this
/** A doorway: where, name, what the tag says, its price, colour of the sign and its text, wallpaper of the room one comes into and of the one behind. */
export interface Door { u: number; name: string; tag: string; price: string; bg: number; fg: number; paper: number; behind: number; bunk?: boolean }
export type PrintKey = keyof typeof PRINTS;
export interface Plan { zones: Zone[]; doors: Door[]; /** u and what lies there. */ prints: [number, PrintKey][]; beds: number[]; sofas: [from: number, to: number, side: number][]; /** Stickers on both edges: everybody claims to know the way. */ claims: [number, string][]; /** Where the theme has printed something of its own. */ stickers: number[]; /** Belts painted along the edges. */ belt?: [number, number] }

// ---------------------------------------------------------------- what is printed on the floor, up = the way one drives
interface Print { w: number; len: number; px: [number, number]; /** Middle of it, -1..1 across. */ d?: number; draw: (c: Ctx2D, w: number, h: number) => void }
const fill = (c: Ctx2D, color: number | string, x: number, y: number, w: number, h: number, r = 0) => { c.fillStyle = typeof color === 'number' ? css(color) : color; if (r) { rr(c, x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h); };
const dot = (c: Ctx2D, color: number | string, x: number, y: number, rx: number, ry = rx) => { c.fillStyle = typeof color === 'number' ? css(color) : color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const line = (c: Ctx2D, color: number | string, width: number, pts: number[][], dash: number[] = []) => { c.strokeStyle = typeof color === 'number' ? css(color) : color; c.lineWidth = width; c.lineCap = dash.length ? 'butt' : 'round'; c.lineJoin = 'round'; c.setLineDash(dash); c.beginPath(); pts.forEach(p => (p.length === 2 ? c.lineTo(p[0], p[1]) : c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]))); c.stroke(); c.setLineDash([]); };
const aisle = (n: string): Print => ({ w: 7.6, len: 8.2, px: [300, 330], draw: (c, w, h) => { c.fillStyle = css(C.cream); fitText(c, 'GÅNG', w / 2, h * 0.14, w * 0.8, 72); fitText(c, n, w / 2, h * 0.63, w - 8, 250); } });
const claim = (text: string, dir: number): Print => ({ w: 1.9, len: 2.2, px: [112, 130], draw: (c, w, h) => { fill(c, C.cream, 2, 2, w - 4, h - 4, 18); c.fillStyle = css(C.plum); fitText(c, text, w / 2, h * 0.2, w - 14, 34); const y = h * 0.64, q = dir * w * 0.32; line(c, C.tomato, 17, [[w / 2 - q, y], [w / 2 + q, y]]); line(c, C.tomato, 17, [[w / 2 + q * 0.25, y - 27], [w / 2 + q, y], [w / 2 + q * 0.25, y + 27]]); } });
const PRINTS = {
  /** Two living-room rugs, flat as paper, from wall to wall. */
  bows: { w: 14, len: 9, px: [600, 340], draw: (c, w, h) => { fill(c, TEAL, 0, 0, w, h, 16); fill(c, C.cream, 16, 16, w - 32, h - 32, 10); fill(c, TEAL, 30, 30, w - 60, h - 60, 6); c.save(); c.beginPath(); c.rect(30, 30, w - 60, h - 60); c.clip(); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const s = (w - 60) / 4, x = 30 + (i + 0.5) * s, y = 30 + (j + 1) * (h - 60) / 2; for (const [r, q] of [[0.47, C.coral], [0.33, C.cream], [0.19, C.mustard]] as const) { c.fillStyle = css((i + j) % 2 && r === 0.47 ? 0x86b59c : q); c.beginPath(); c.arc(x, y, r * s, Math.PI, 0); c.fill(); } } c.restore(); } },
  zigzag: { w: 14, len: 7, px: [600, 270], draw: (c, w, h) => { fill(c, 0xc9503a, 0, 0, w, h, 14); fill(c, C.cream, 14, 14, w - 28, h - 28, 8); c.save(); c.beginPath(); c.rect(26, 26, w - 52, h - 52); c.clip(); fill(c, 0xc9503a, 0, 0, w, h); for (let j = -1; j < 4; j++) { const p: number[][] = []; for (let i = 0; i <= 8; i++) p.push([i * w / 8, j * 90 + (i % 2 ? 0 : 70)]); line(c, j % 2 ? C.cream : C.mustard, 30, p); } c.restore(); } },
  /** One small rug on each side of the bed that is not there. */
  bedside: { w: 14, len: 7, px: [600, 290], draw: (c, w, h) => { for (const s of [0, 1]) { const x = w * (s ? 0.62 : 0.02), W = w * 0.36, q = s ? 0xd98a2b : 0xc9503a; fill(c, q, x, 4, W, h - 8, 44); fill(c, C.cream, x + 14, 18, W - 28, h - 36, 32); for (let i = 0; i < 4; i++) fill(c, i % 2 ? 0xf0b9a4 : q, x + 30 + i * (W - 60) / 4, 34, (W - 60) / 4 - 8, h - 68, 14); } for (const [x, y] of [[0.47, 0.6], [0.53, 0.42]]) { fill(c, C.plum, w * x - 15, h * y - 36, 30, 72, 15); dot(c, C.coral, w * x, h * y - 14, 11, 16); } } },
  towel: { w: 14, len: 6, px: [600, 240], draw: (c, w, h) => { fill(c, 0xf7ead2, 0, 0, w, h, 6); for (const q of [0.05, 0.12, 0.81, 0.88]) fill(c, 0xc9503a, w * q, 0, w * 0.04, h); for (const q of [0.08, 0.86]) fill(c, 0xc9503a, 0, h * q, w, h * 0.06); c.fillStyle = css(C.plum); fitText(c, 'TORKA AV', w / 2, h * 0.36, w * 0.58, 78); fitText(c, 'HJULEN', w / 2, h * 0.67, w * 0.58, 78); } },
  /** The duck is the bath mat. */
  duck: { w: 9.5, len: 9, px: [430, 410], draw: (c, w, h) => { const o = (g: number) => { c.beginPath(); c.ellipse(w * 0.43, h * 0.67, w * 0.36 + g, h * 0.25 + g, 0, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.66, h * 0.31, w * 0.2 + g, 0, 7); c.fill(); c.beginPath(); c.moveTo(w * 0.02, h * 0.42); c.lineTo(w * 0.3, h * 0.52); c.lineTo(w * 0.12, h * 0.74); c.fill(); }; c.fillStyle = css(C.cream); o(13); c.fillStyle = css(C.mustard); o(0); dot(c, 0xd99a1f, w * 0.38, h * 0.66, w * 0.17, h * 0.11); dot(c, C.tomato, w * 0.88, h * 0.35, w * 0.1, h * 0.05); dot(c, C.plum, w * 0.71, h * 0.26, 15); dot(c, C.cream, w * 0.72, h * 0.25, 5); } },
  /** The mat every nursery has: a town with a road of its own. */
  town: { w: 14.4, len: 17, px: [510, 600], draw: (c, w, h) => {
    c.scale(0.85, 0.85); w = 600; h = 706; fill(c, 0x7fbf8a, 0, 0, w, h, 26); const way = [[w * 0.3, h + 30], [w * 0.3, h * 0.72, w * 0.82, h * 0.74, w * 0.72, h * 0.5], [w * 0.62, h * 0.28, w * 0.24, h * 0.36, w * 0.3, -30]], cross = [[-30, h * 0.36], [w * 0.2, h * 0.3, w * 0.7, h * 0.12, w + 30, h * 0.2]];
    for (const p of [cross, way]) line(c, C.cream, 96, p); for (const p of [cross, way]) line(c, 0x7d7f93, 80, p); for (const p of [cross, way]) line(c, C.cream, 7, p, [30, 26]);
    dot(c, 0x8ecbd0, w * 0.2, h * 0.55, w * 0.12, h * 0.06); dot(c, C.cream, w * 0.2, h * 0.55, 13, 8);
    const house = (x: number, y: number, q: number) => { fill(c, C.cream, w * x, h * y, 92, 78); c.fillStyle = css(q); c.beginPath(); c.moveTo(w * x - 14, h * y); c.lineTo(w * x + 46, h * y - 54); c.lineTo(w * x + 106, h * y); c.fill(); fill(c, C.plum, w * x + 34, h * y + 34, 26, 44); };
    house(0.5, 0.86, 0xc9503a); house(0.08, 0.2, C.mustard); house(0.44, 0.45, TEAL); house(0.78, 0.36, 0xc9503a); for (const [x, y] of [[0.88, 0.68], [0.9, 0.86], [0.1, 0.72], [0.12, 0.88], [0.55, 0.08], [0.9, 0.06]]) { dot(c, C.leaf, w * x, h * y, 34); dot(c, C.leaf2, w * x - 6, h * y - 8, 20); }
  } },
  /** Somebody has been left alone with the crayons. */
  crayon: { w: 14, len: 8, px: [600, 320], draw: (c, w, h) => { const z = (x: number, y: number, n: number, q: number) => { const p: number[][] = []; for (let i = 0; i < n; i++) p.push([w * x + i * 26, h * (y + (i % 2 ? 0.24 : 0))]); line(c, q, 15, p); }; z(0.05, 0.12, 9, 0xc9503a); z(0.52, 0.66, 9, TEAL); line(c, 0x7a4fc0, 15, [[w * 0.06, h * 0.85], [w * 0.2, h * 0.3, w * 0.32, h * 1.1, w * 0.46, h * 0.62]]); dot(c, C.plum, w * 0.72, h * 0.3, 62); dot(c, 0xf4dfb8, w * 0.72, h * 0.3, 48); for (const q of [-18, 18]) dot(c, C.plum, w * 0.72 + q, h * 0.26, 7); line(c, C.plum, 9, [[w * 0.72 - 24, h * 0.36], [w * 0.72 - 10, h * 0.45, w * 0.72 + 10, h * 0.45, w * 0.72 + 24, h * 0.36]]); } },
  /** Laid for one, and it is a big one. */
  table: { w: 14, len: 9, px: [600, 390], draw: (c, w, h) => { fill(c, C.cream, 0, 0, w, h, 8); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) fill(c, 0xe9a48c, i * w / 8, j * h / 5, w / 8, h / 5); dot(c, C.plum, w / 2, h / 2, h * 0.41); dot(c, 0xfffaf0, w / 2, h / 2, h * 0.39); dot(c, 0xe7d8c4, w / 2, h / 2, h * 0.27); dot(c, 0xfffaf0, w / 2, h / 2, h * 0.255); const g = 0x6d6a86; fill(c, g, w * 0.12, h * 0.42, 17, h * 0.46, 8); fill(c, g, w * 0.09, h * 0.34, 52, 24, 10); for (const q of [0, 18, 36]) fill(c, g, w * 0.09 + q, h * 0.12, 15, h * 0.26, 6); fill(c, g, w * 0.865, h * 0.5, 18, h * 0.38, 8); fill(c, g, w * 0.86, h * 0.12, 30, h * 0.42, 14); } },
  /** The number is the one on the shopping list, so it depends on where the print ends up. */
  aisle: aisle(''),
  /** Where the cart should stand: one mark for every wheel. */
  stand: { w: 5, len: 5.6, px: [230, 260], d: 0.25, draw: (c, w, h) => { fill(c, C.plum, 0, 0, w, h, 34); fill(c, C.cream, 10, 10, w - 20, h - 20, 26); for (const [x, y] of [[0.27, 0.24], [0.73, 0.24], [0.2, 0.6], [0.8, 0.6]]) { fill(c, C.plum, w * x - 11, h * y - 27, 22, 54, 11); fill(c, C.coral, w * x - 4, h * y - 14, 8, 28, 4); } c.fillStyle = css(C.tomato); fitText(c, 'STÅ HÄR', w / 2, h * 0.84, w - 44, 48); } },
  stand2: { w: 5, len: 5.6, px: [230, 260], d: -0.3, draw: (c, w, h) => { fill(c, C.plum, 0, 0, w, h, 34); fill(c, C.cream, 10, 10, w - 20, h - 20, 26); for (const [x, y] of [[0.27, 0.24], [0.73, 0.24], [0.2, 0.6], [0.8, 0.6]]) { fill(c, C.plum, w * x - 11, h * y - 27, 22, 54, 11); fill(c, C.coral, w * x - 4, h * y - 14, 8, 28, 4); } c.fillStyle = css(C.tomato); fitText(c, 'NEJ, HÄR', w / 2, h * 0.84, w - 44, 48); } },
} satisfies Record<string, Print>;
const BELT: Print = { w: 1.5, len: 8, px: [96, 540], draw: (c, w, h) => { fill(c, 0x38343f, 0, 0, w, h); for (let i = 0; i < 8; i++) fill(c, 0x47424f, 0, i * h / 8, w, h / 26); fill(c, C.cream, 0, h * 0.02, w, 24); fill(c, C.tomato, 8, h * 0.02 + 7, w - 16, 10); fill(c, C.coral, 24, h * 0.16, 46, 60, 8); fill(c, C.kraft, 14, h * 0.4, 66, 84, 4); fill(c, C.tomato, 44, h * 0.4, 10, 84); dot(c, C.leaf2, 48, h * 0.7, 26); dot(c, C.leaf, 42, h * 0.69, 14); fill(c, C.mustard, 22, h * 0.84, 54, 36, 14); } };

export function rooms(k: Kit, kit: StoreKit, plan: Plan) {
  const { b, track, place } = k, L = track.length, a = new Atlas(2048, 0.82), g = new Geo(), white = col(0xffffff), def = track.def;
  const rect = (key: string, p: Print) => a.rect(key, p.px[0], p.px[1], (c, w, h) => { c.clearRect(-3, -3, w + 6, h + 6); p.draw(c, w, h); });
  const aisleRect = (s: number) => { const n = String(aisleAt(track, s)); return rect('aisle' + n, aisle(n)); };
  // The tallest pictures first, otherwise there is not room for all of them.
  const nameOf = (q: Door) => a.rect('name' + q.name, 480, 128, (c, w, h) => { fill(c, q.bg, -2, -2, w + 4, h + 4); line(c, q.fg, 5, [[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10], [10, 10]], [16, 10]); c.fillStyle = css(q.fg); fitText(c, q.name, w / 2, h * 0.54, w - 46, 96); });
  const tagOf = (q: Door) => a.rect('tag' + q.name, 226, 190, (c, w, h) => { fill(c, C.cream, -2, -2, w + 4, h + 4); fill(c, C.tomato, -2, h * 0.4, w + 4, h); c.fillStyle = css(C.plum); fitText(c, q.tag, w / 2, h * 0.21, w - 16, 46); c.fillStyle = css(C.cream); fitText(c, q.price, w / 2, h * 0.72, w - 18, 96); });
  for (const [key, p] of [...new Set(plan.prints.map(q => q[1]).filter(q => q !== 'aisle'))].map(key => [key, PRINTS[key]] as [string, Print]).concat(plan.belt ? [['belt', BELT]] : []).sort((p, q) => q[1].px[1] - p[1].px[1])) rect(key, p);
  for (const [u, key] of plan.prints) if (key === 'aisle') aisleRect(u * L);
  plan.doors.forEach(tagOf); plan.doors.forEach(nameOf);
  const lay = (s: number, len: number, d0: number, d1: number, r: Rect, y = 0.007) => {
    const n = Math.max(2, Math.round(len / 1.1)), m = Math.max(1, Math.round((d1 - d0) / 5));
    for (let i = 0; i <= n; i++) { const f = track.at(s + (i / n - 0.5) * len); for (let j = 0; j <= m; j++) { const t = j / m, d = d0 + (d1 - d0) * t, v = g.v(f.x + f.rx * d, f.y + y, f.z + f.rz * d, 0, 1, 0, white, 1, r.u0 + (r.u1 - r.u0) * t, r.v0 + (r.v1 - r.v0) * i / n); if (i < n && j < m) { g.tri(v, v + 1, v + m + 1); g.tri(v + 1, v + m + 2, v + m + 1); } } }
  };

  // Prints keep clear of everything one must see, of each other and of the walls between the rooms.
  const taken: [number, number][] = [[-7, 7]], hold = (s: number, before: number, after: number) => { taken.push([s - before, s + after]); };
  for (const s of k.mats) hold(s, 3.4, 3.4);   // the numbers of the shopping list were painted first
  for (const f of def.features) { const s = f.u * L; if (f.kind === 'boost') hold(s, 4, 4); else if (f.kind === 'post') continue; else if (f.kind === 'mover') hold(s, 2.5, 2.5); else hold(s, 1.5, f.len + 1.5); }
  for (const u of def.boxes) hold(u * L, 3, 3);
  for (const z of plan.zones) hold(z.u * L, 0.5, 0.5);
  for (const u of plan.stickers) hold(u * L, 3.2, 3.2);
  const n0 = Math.round(L / 15), arrow = (s: number) => (Math.floor(s / L * n0) + 0.5) / n0 * L;   // where road.ts paints its arrows
  const zoneOf = (s: number) => plan.zones.reduce((q, z, i) => (z.u * L <= s ? i : q), 0);
  const clash = (s: number, half: number) => taken.some(([p, q]) => { const m = (p + q) / 2; return Math.abs(track.delta(m, s)) < half + (q - p) / 2; });
  const claimed = (s: number, half: number) => { taken.push([s - half, s + half]); for (let q = -half; q <= half; q += 6) k.mats.push(((s + q) % L + L) % L); };
  /** Free floor near s in the same room. What is to be read keeps out of the way of the arrows, if there is room for that. */
  const spot = (s: number, len: number, reach: number, read: boolean) => {
    for (const strict of read ? [true, false] : [false]) for (let o = 0; o <= reach; o += 0.5) for (const q of o ? [s + o, s - o] : [s]) if (zoneOf(q) === zoneOf(s) && !clash(q, len / 2) && !(strict && Math.abs(arrow(q) - q) < len / 2 + 2.2)) { claimed(q, len / 2); return q; }
    return null;
  };

  // ---------------------------------------------------------------- the walls between the rooms, cut open where the road goes through
  const own = b.signs; b.signs = g;   // the signs of the doors come from this picture too
  for (const q of plan.doors) {
    const s = q.u * L, f = track.at(s), hw = f.w + Math.max(f.sl, f.sr), x0 = hw + 0.8, name = nameOf(q), tag = tagOf(q);
    const wide = [-1, 1].map(side => (place.take(f.x + f.rx * side * (x0 + 1.7), f.z + f.rz * side * (x0 + 1.7), f.h, 3.4, 1.2, 0.3, f.y) ? 3.4 : 1.1));
    b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      const top = 8.9;
      [-1, 1].forEach((side, i) => { const w = wide[i], x = side * (x0 + w / 2), e = side * (x0 - 0.02);
        b.box(x, 0, 0.27, w, top, 0.16, q.behind, { b: 0, k: 1.05 }); b.box(x, 0, -0.27, w, top, 0.16, q.paper, { b: 0, k: 1.05 }); b.box(x, 0, 0.38, w, 0.35, 0.08, C.cream, { b: 0 }); b.box(x, 0, -0.38, w, 0.35, 0.08, C.cream, { b: 0 });
        b.box(x, 0, 0, w - 0.1, top, 0.4, C.kraft, { b: 0 }); for (let y = 0.6; y < top - 1; y += 1.5) b.box(e, y, 0, 0.14, 0.9, 0.36, y % 3 < 1.5 ? 0xf3dcc0 : 0xe9c79c, { b: 0, k: 1.1 });   // the inside of the wall: insulation between the boards
        b.box(e, 0, 0.27, 0.16, top, 0.2, C.plum, { b: 0 }); b.box(e, 0, -0.27, 0.16, top, 0.2, C.plum, { b: 0 }); if (w > 3) { b.shadow(x, 0, w, 1.4); kit.picture(x + side * 0.2, 2.5, 0.4, Math.floor(q.u * 97 + i * 3) % 6); }
      });
      if (q.bunk) { // the bunk bed is the doorway: one sleeps over the traffic
        const D = 5.4, out = (z: number, side: number) => { let x = hw + 1.05; while (track.clearance(f.x + f.rx * side * x - f.tx * z, f.z + f.rz * side * x - f.tz * z, f.y) < 0.95) x += 0.1; return x; };   // the road bends while one is under it
        const X = Math.max(...[-1, 1].flatMap(side => [-0.8, -D].map(z => out(z, side))));
        for (const side of [-1, 1]) for (const z of [-0.8, -D]) { const x = side * out(z, side); b.box(x, 0, z, 0.55, top + 0.7, 0.55, C.oak, { b: 0.08 }); b.ball(x, top + 0.95, z, 0.42, C.tomato, { seg: 7 }); }
        b.box(0, LOW + 0.05, -(D + 0.8) / 2, X * 2 + 0.6, 0.5, D - 0.2, C.oak, { b: 0, k: 1.7 }); for (let i = -4; i <= 4; i++) b.box(i * X / 4.6, LOW + 0.02, -(D + 0.8) / 2, 0.5, 0.1, D - 0.4, C.cream, { b: 0, k: 1.7 }); b.box(0, LOW + 0.55, -(D + 0.8) / 2, X * 2 - 0.6, 0.75, D - 0.7, C.cream, { b: 0.2 }); b.box(-2.4, LOW + 0.9, -(D + 0.8) / 2, X * 1.35, 0.75, D - 0.5, C.mustard, { b: 0.22 }); b.box(X - 2, LOW + 1.25, -(D + 0.8) / 2, 2.6, 0.8, 3.4, C.white, { b: 0.26 });
        for (const y of [top - 0.35, LOW + 1.2]) b.box(0, y, -D - 0.1, X * 2, 0.35, 0.3, C.oak, { b: 0 });
        for (const side of [-1, 1]) { const q = Math.max(out(-0.8, side), out(-D, side)) + 1.2; b.box(side * q, 1.15, -3.1, 2.3, 0.5, D - 0.4, C.oak, { b: 0 }); b.box(side * q, 1.6, -3.1, 2.1, 0.6, D - 0.8, side > 0 ? C.coral : TEAL, { b: 0.18 }); }
        for (let i = 0; i < 7; i++) b.box(out(-1.75, 1) + 0.1, 0.9 + i * 0.85, -1.75, 0.22, 0.2, 1.6, C.tomato, { b: 0 });
      }
      b.box(0, LOW, 0, (x0 + 0.5) * 2, top - LOW, 0.62, q.behind, { b: 0, k: 1.05 }); b.box(0, LOW, -0.36, (x0 + 0.5) * 2, top - LOW, 0.1, q.paper, { b: 0, k: 1.05 }); b.box(0, LOW - 0.02, 0, (x0 + 0.3) * 2, 0.2, 0.8, C.plum, { b: 0 }); b.box(0, top, 0, (x0 + 1) * 2, 0.28, 0.9, C.cream, { b: 0 });
      b.box(-1.5, LOW + 0.25, 0.36, 9.5, 2.45, 0.12, C.cream, { b: 0 }); b.sign(-1.5, LOW + 1.475, 0.44, 9.2, 2.24, name);
      b.at(6.1, LOW + 1.62, 0.62, 0, () => { b.prism(0, 0, 0, [[-1.85, -1.55], [1.85, -1.55], [1.85, 1.35], [1.1, 2.1], [-1.1, 2.1], [-1.85, 1.35]], 0.18, C.cream, { rz: -0.07 }); b.cyl(0.12, 1.75, 0.06, 0.24, 0.24, 0.08, C.plum, 10, { rx: Math.PI / 2 }); b.sign(0, -0.08, 0.12, 3.4, 2.75, tag, { rz: -0.07 }); });
    });
    const at = spot(s + 6, 4.1, 16, true); if (at !== null) lay(at, 3.9, -7.1, 7.1, name);
  }
  b.signs = own;

  // ---------------------------------------------------------------- the floor itself
  for (const [u, key] of plan.prints) { const p: Print = PRINTS[key], s = spot(u * L, p.len + 0.4, 14, p.len < 10 && !['bows', 'zigzag', 'table'].includes(key)); if (s === null) continue; const d = (p.d ?? 0) * track.at(s).w; lay(s, p.len, d - p.w / 2, d + p.w / 2, key === 'aisle' ? aisleRect(s) : rect(key, p)); }
  // On the slow edges, never on the road: they point at the walls, both of them, and both are sure.
  for (const [u, text] of plan.claims) for (const side of [-1, 1]) { const s = u * L, f = track.at(s), p = claim(text, side), m = side * (f.w + (side > 0 ? f.sr : f.sl) / 2 + 0.05); lay(s, p.len, m - p.w / 2, m + p.w / 2, rect(`claim${text}${side}`, p)); }
  if (plan.belt) for (let s = plan.belt[0] * L; s < plan.belt[1] * L - BELT.len; s += BELT.len) for (const side of [-1, 1]) { const w = track.at(s).w, m = side * (w - 1.25); lay(s + BELT.len / 2, BELT.len, m - 0.75, m + 0.75, rect('belt', BELT)); }

  // ---------------------------------------------------------------- a bed for giants: half on each side, and the duvet over everybody
  for (const u of plan.beds) {
    const f = track.at(u * L), hw = f.w + Math.max(f.sl, f.sr), X = hw + 0.75, D = 9;
    for (const side of [-1, 1]) place.take(f.x + f.rx * side * (X + 1.4), f.z + f.rz * side * (X + 1.4), f.h, 2.8, D + 0.8, 0.2, f.y);
    b.at(f.x, f.y, f.z, f.h + Math.PI, () => {
      for (const side of [-1, 1]) { const x = side * (X + 1.4);
        b.box(x, 0.35, 0, 2.7, 0.75, D, C.wood, { b: 0 }); for (const z of [-1, 1]) b.box(x, 0, z * (D / 2 - 0.5), 1.4, 0.4, 0.5, C.plum, { b: 0 }); b.box(x, 1.1, 0, 2.8, 1.5, D - 0.3, C.cream, { b: 0.2 }); for (const y of [1.45, 1.95]) b.box(side * (X - 0.01), y, 0, 0.1, 0.18, D - 0.7, y > 1.6 ? C.coral : TEAL, { b: 0 });
        b.box(side * (X + 1.5), 2.5, -D / 2 + 1.3, 2.6, 0.9, 2, C.white, { b: 0.3, rx: 0.3 }); b.box(x, 0, -D / 2 - 0.25, 3.1, 6, 0.5, PINK, { b: 0.16 }); b.box(x, 0, D / 2 + 0.2, 3.1, 3.3, 0.4, PINK, { b: 0.14 }); b.shadow(x, 0, 3, D);
      }
      // Quilted: patches along an arch, highest in the middle, never below LOW over the road and its edges.
      const N = 9, arch = (t: number) => [t * (hw + 0.7), LOW + 2.75 - 2.35 * t * t], P = Array.from({ length: N + 1 }, (_, i) => arch(i / N * 2 - 1));
      P.unshift([-(X + 2.1), 2.7]); P.push([X + 2.1, 2.7]);
      for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], l = Math.hypot(x1 - x0, y1 - y0); for (let j = 0; j < 3; j++) b.box((x0 + x1) / 2, (y0 + y1) / 2 - 0.2, (j - 0.8) * 2.25, l + 0.12, 0.42, 2.3, (i + j) % 2 ? 0xffa58a : 0xf7dcc2, { b: 0.17, rz: Math.atan2(y1 - y0, x1 - x0), k: 1.75 }); }
    });
  }
  // ---------------------------------------------------------------- one sofa, as long as the bend
  for (const [from, to, side] of plan.sofas) { let i = 0; for (let s = from * L; s < to * L; s += 2.35, i++) {
    const p = place.beside(s, side, 2.2, 1.9, 0.3, 0.5); if (!p) continue; const c = 0xc9503a;
    b.at(p.x, p.y, p.z, p.ry, () => { b.box(0, 0.1, 0.1, 2.5, 0.95, 1.8, mix(c, C.plum, 0.25), { b: 0 }); b.box(0, 0.5, -0.72, 2.5, 2, 0.5, c, { b: 0 }); b.box(0, 1.02, 0.15, 2.3, 0.4, 1.5, mix(c, C.cream, 0.18), { b: 0.12 }); if (i % 2) b.box(0.2, 1.4, -0.25, 1, 0.9, 0.35, FAB[1 + (i * 3) % 6], { b: 0.12, rx: -0.25, rz: 0.15 }); });
  } }
  k.surface(g, { size: 1, px: 2048, over: 2, image: a.el, draw: () => {} }, true);
}
