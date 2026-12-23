/** Everything a furniture warehouse is full of: room sets, tills, racks, bins, counters, escalators. Shared by the indoor themes. */
import { C, Geo, col, css, fitText, mix, rr, type Ctx2D, type Rect, type Spot } from './kit';
import { board, speckle, type Module } from './common';
import { floorLamp, mover, potPlant } from './props';
import type { Kit, Tex, Theme } from './road';

export const WALLS = [0xf3c7a6, 0x8fc9b4, 0xe98f77, 0xb9a3e6, 0xf0d9a8, 0x6d5a94, 0xf6b9b0, 0x4f8f83];
/** Room sets: a strong wall and the one big thing that stands against it. */
const SETS: [wall: number, hero: number, floor: number][] = [[0x1f8f80, C.tomato, 0xe9c79c], [0xf0a030, C.violet, 0xf1e0c8], [0xe5533a, 0xffe3bd, 0xb9804e], [0x8557dc, C.mint, 0xe9c79c], [0xff9478, 0x1f7f72, 0xf1e0c8], [0x503a8e, C.coral, 0xd8d2e8], [0xe56a8c, 0x2f8f7f, 0xe9c79c]];
export const FAB = [C.tomato, C.violet, C.mint, C.mustard, C.coral, 0x5b3d7a, 0x2f7f72, 0xf3dcc0];
export const TONES = [C.kraft, 0xd8ab7a, 0xb98655, 0xe3bd8e, 0xa87848];
const NAMES = ['LÅNGSITT', 'SOVSNARK', 'TREBENTE', 'KUDDKRIG', 'HÖRNMYS', 'SKRUVLÖS', 'FIKABORD', 'DAMMSUG', 'STAPLA', 'TUPPLUR'];
const PRICES = ['1 295:-', '499:-', '2 995:-', '79:-', '895:-', '5 kr/st', '3 495:-', '149:-'];

// ---- floors, ceilings and walls shared by several themes ----
const tiles = (bg: string, line: string, specks: string[], n = 2): Tex['draw'] => (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); speckle(c, w, h, 420, specks, 6); c.strokeStyle = line; c.lineWidth = 4;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c.strokeRect(i * w / n, j * h / n, w / n, h / n);
};
/** The grey path through the showroom: worn in the middle by everybody who followed the arrows. */
export const PATH: Tex = { size: 8, draw: (c, w, h) => { c.fillStyle = '#a6adc4'; c.fillRect(0, 0, w, h); speckle(c, w, h, 900, ['#b1b8ce', '#9aa1b9', '#b9c0d4'], 4); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 40; c.beginPath(); c.moveTo(w * .3, 0); c.lineTo(w * .3, h); c.moveTo(w * .72, 0); c.lineTo(w * .72, h); c.stroke(); } };
export const PLANKS: Tex = { size: 8, draw: (c, w, h) => { c.fillStyle = '#b9804e'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = ['#c48b57', '#b67b49', '#cb9561', '#ad7443'][(i * 3 + j * 5) % 4]; c.fillRect(i * w / 8 + 1.5, (j * h / 2 + (i % 2) * h / 4) % h, w / 8 - 3, h / 2 - 3); if ((i % 2) && j) c.fillRect(i * w / 8 + 1.5, -h / 4, w / 8 - 3, h / 2 - 3); } } };
export const TERRAZZO: Tex = { size: 6, draw: tiles('#e9dccb', '#d2c2ad', ['#dccab5', '#f5eadb', '#d9b9a4', '#cfc3d6']) };
export const CONCRETE: Tex = { size: 10, draw: (c, w, h) => { c.fillStyle = '#a4a7bb'; c.fillRect(0, 0, w, h); speckle(c, w, h, 260, ['#adb0c4', '#999cb1', '#b3b6c9'], 26); c.strokeStyle = '#8b8ea5'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(60,58,96,.13)'; c.lineWidth = 15; c.beginPath(); for (const x of [.2, .33, .68, .81]) { c.moveTo(w * x, 0); c.bezierCurveTo(w * (x + .02), h * .3, w * (x - .02), h * .7, w * x, h); } c.stroke(); } };
export const CARPET: Tex = { size: 3, draw: (c, w, h) => { c.fillStyle = '#7d5a9c'; c.fillRect(0, 0, w, h); speckle(c, w, h, 5000, ['#8d69ad', '#6d4b8b', '#9776b6'], 6); } };
export const DOORMAT: Tex = { size: 2, draw: (c, w, h) => { c.fillStyle = '#4c3558'; c.fillRect(0, 0, w, h); c.fillStyle = '#5d4469'; for (let i = 0; i < 16; i += 2) c.fillRect(0, i * h / 16, w, h / 18); speckle(c, w, h, 900, ['#6a5077', '#42304d'], 3); } };
export const HAZARD: Tex = { size: 1.6, draw: (c, w, h) => { c.fillStyle = css(C.cream); c.fillRect(0, 0, w, h); c.fillStyle = css(C.tomato); for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * w, h); c.lineTo(i * w + w / 2, h); c.lineTo(i * w + w * 1.5, 0); c.lineTo(i * w + w, 0); c.fill(); } } };
export const CHECK: Tex = { size: 7.2, draw: (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#fbeedb' : '#f3cfb4'; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } } };
/** Office tiles with strip lights: the low ceiling under an upper floor. */
export const LOWCEIL: Tex = { size: 8, draw: (c, w, h) => { c.fillStyle = '#d9cfe0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9adc6'; c.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.strokeRect(i * w / 4, j * h / 4, w / 4, h / 4); c.fillStyle = '#fffdf4'; c.fillRect(w * .28, h * .06, w * .19, h * .88); c.fillStyle = '#8f83a0'; c.beginPath(); c.arc(w * .88, h * .38, 12, 0, 7); c.fill(); } };
export const BUMPER: Theme['wall'] = { profile: [[0, 0], [-0.03, 0.44], [0.12, 0.7], [0.48, 0.7], [0.6, 0.44], [0.58, 0]], colors: [C.tomato, C.cream], seg: 3 };
export const STEELRAIL: Theme['wall'] = { profile: [[0.02, 0], [0.06, 0.3], [-0.04, 0.58], [0.08, 0.85], [0.24, 0.8], [0.24, 0]], colors: [C.tomato, C.tomato, 0xf2784f], seg: 2 };

export interface Area { x0: number; x1: number; z0: number; z1: number }
/** Floor or ceiling made of the 4 m squares that lie inside. */
export function squares(k: Kit, r: Area, tex: Tex, y: number, up: boolean, glow: boolean, inside: (x: number, z: number) => boolean) {
  const g = new Geo(), n = up ? 1 : -1, white = col(0xffffff);
  for (let x = r.x0; x < r.x1; x += 4) for (let z = r.z0; z < r.z1; z += 4) if (inside(x + 2, z + 2)) {
    const q = [[x, z], [x, z + 4], [x + 4, z + 4], [x + 4, z]].map(([p, o]) => g.v(p, y, o, 0, n, 0, white, 1, p / tex.size, o / tex.size));
    up ? (g.tri(q[0], q[1], q[2]), g.tri(q[0], q[2], q[3])) : (g.tri(q[0], q[2], q[1]), g.tri(q[0], q[3], q[2]));
  }
  k.surface(g, tex, glow);
}
/** Where an upper floor at height y ends inside the area: front of the slab and a railing, open where the road comes through. foot = wall down to the ground. */
export function edges(k: Kit, r: Area, y: number, cell: (x: number, z: number) => boolean, foot?: number) {
  const { b } = k;
  for (let x = r.x0; x < r.x1; x += 4) for (let z = r.z0; z < r.z1; z += 4) if (cell(x + 2, z + 2)) for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const nx = x + 2 + dx, nz = z + 2 + dz; if (nx < r.x0 || nx > r.x1 || nz < r.z0 || nz > r.z1 || cell(nx, nz)) continue;
    const ex = x + 2 + dx / 2, ez = z + 2 + dz / 2, open = k.track.clearance(ex, ez, y) < 0.8;
    b.at(ex, y, ez, Math.atan2(dx, dz), () => {
      b.box(0, open ? -0.68 : -1.15, 0.08, 4, open ? 0.66 : 1.15, 0.22, C.tomato, { b: 0, k: 1 }); if (!open) b.box(0, -0.62, 0.1, 4, 0.16, 0.22, C.cream, { b: 0 }); if (foot !== undefined && !open) b.box(0, -y, -0.1, 4, y - 0.6, 0.2, foot, { b: 0, k: 1.5 }); if (open) return;
      b.box(0, 1.12, 0, 4, 0.14, 0.18, C.plum, { b: 0 }); for (const q of [0.3, 0.7]) b.box(0, q, 0, 4, 0.06, 0.06, C.cream, { b: 0 }); for (const q of [-1.9, 0.1]) b.box(q, 0, 0, 0.12, 1.14, 0.12, C.plum, { b: 0 });
    });
  }
}

const ROOMS: Record<string, string> = { living: 'VARDAGSRUM 14 m²', bed: 'SOVRUM FÖR TVÅ 9 m²', kitchen: 'KÖK UTAN DISK 11 m²', dining: 'MATPLATS, HELT TYST', office: 'HEMMAKONTOR 2 m²', kids: 'BARNRUM, NYSTÄDAT', wardrobe: 'GARDEROB, NÄSTAN NOG' };
export type RoomKind = keyof typeof ROOMS;

export function storeKit(k: Kit) {
  const { b, a, rnd } = k;
  const tag = (i: number) => a.price(NAMES[i], PRICES[i % 8]);
  const priceTag = (x: number, y: number, z: number, ry = 0, s = 1) => board(k, x, y, z, 1.15 * s, 0.86 * s, tag(Math.floor(rnd() * 10)), { ry, frame: C.plum });
  const pillow = (x: number, y: number, z: number, c: number, rz = 0) => b.box(x, y, z, 0.62, 0.55, 0.22, c, { rx: -0.25, rz, b: 0.09 });
  const sofa = (x: number, z: number, w: number, c: number, ry = 0) => b.at(x, 0.08, z, ry, () => {
    const d = mix(c, C.plum, 0.22);
    b.box(0, 0.16, 0, w, 0.42, 1.25, d, { b: 0 }); b.box(0, 0.4, -0.5, w, 0.95, 0.36, c, { b: 0.13, rx: -0.08 });
    for (const s of [-1, 1]) b.box(s * (w / 2 - 0.16), 0.16, 0.04, 0.38, 0.78, 1.3, c, { b: 0.13 });
    const n = Math.max(1, Math.round((w - 0.7) / 1)), q = (w - 0.72) / n;
    for (let i = 0; i < n; i++) b.box(-w / 2 + 0.36 + q * (i + 0.5), 0.55, 0.1, q - 0.04, 0.26, 1, mix(c, C.cream, 0.16), { b: 0.08 });
    pillow(-w / 2 + 0.75, 0.8, -0.12, rnd.pick(FAB), 0.15); pillow(w / 2 - 0.75, 0.8, -0.12, rnd.pick(FAB), -0.2);
  });
  const table = (x: number, z: number, w: number, h: number, d: number, c: number) => { b.box(x, 0.08 + h - 0.1, z, w, 0.1, d, c, { b: 0 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(x + sx * (w / 2 - 0.12), 0.08, z + sz * (d / 2 - 0.12), 0.09, h - 0.1, 0.09, mix(c, C.plum, 0.4), { b: 0 }); };
  const chair = (x: number, z: number, c: number, ry: number) => b.at(x, 0.08, z, ry, () => { b.box(0, 0.45, 0, 0.55, 0.12, 0.55, c, { b: 0 }); b.box(0, 0.55, -0.24, 0.55, 0.62, 0.1, c, { b: 0, rx: -0.1 }); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) b.box(sx, 0, sz, 0.06, 0.45, 0.06, C.wood, { b: 0 }); });
  const shelf = (x: number, z: number, w: number, h: number, c: number) => {
    b.box(x, 0.08, z - 0.16, w, h, 0.05, mix(c, C.plum, 0.35), { b: 0 });
    for (const s of [-1, 1]) b.box(x + s * w / 2, 0.08, z, 0.07, h, 0.4, c, { b: 0 });
    const n = Math.round(h / 0.62);
    for (let i = 0; i <= n; i++) b.box(x, 0.08 + i * (h - 0.06) / n, z, w, 0.07, 0.4, c, { b: 0 });
    for (let i = 0; i < n; i++) { let p = -w / 2 + 0.14; while (p < w / 2 - 0.3) { const t = rnd.r(0.16, 0.5), q = rnd.r(0.22, 0.45); if (rnd.chance(0.75)) b.box(x + p + t / 2, 0.14 + i * (h - 0.06) / n, z + 0.02, t - 0.03, q, 0.26, rnd.pick(FAB), { b: 0 }); p += t; } }
  };
  const picture = (x: number, y: number, z: number, i: number) => {
    const r = a.rect('pic' + i, 120, 150, (c, w, h) => {
      const p = ['#ff5a36', '#3ed6a8', '#9b6bff', '#f2b632', '#ff8a6b', '#3b1b4a'];
      c.fillStyle = '#fff4e0'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = p[i % 6]; c.beginPath(); c.arc(w * .5, h * .38, 36, 0, 7); c.fill();
      c.fillStyle = p[(i + 2) % 6]; c.beginPath(); c.moveTo(10, h - 10); c.lineTo(w * (.35 + i * .06), h * .45); c.lineTo(w - 10, h - 10); c.fill(); c.fillStyle = p[(i + 5) % 6]; c.fillRect(10, h - 30, w - 20, 20);
    });
    b.box(x, y, z, 1.04, 1.28, 0.08, C.plum, { b: 0 }); b.sign(x, y + 0.64, z + 0.05, 0.92, 1.16, r);
  };
  const pendant = (x: number, y: number, z: number, c: number, r = 0.55, up = 4) => { b.box(x, y + r * 0.9, z, 0.05, up, 0.05, C.plum, { b: 0 }); b.lathe(x, y, z, [[r, 0], [r * 0.9, r * 0.45], [r * 0.25, r], [0, r]], 12, c); b.lathe(x, y + 0.02, z, [[0, 0], [r * 0.94, 0]], 12, 0xfff0c8, { glow: true }); };
  /** Fake window: evening light and curtains. */
  const window_ = (x: number, z: number, c: number) => { b.box(x, 1.05, z, 1.9, 1.7, 0.08, C.white, { b: 0 }); for (const s of [-0.45, 0.45]) b.box(x + s, 1.15, z + 0.03, 0.8, 1.5, 0.06, 0xffe9c0, { b: 0, glow: true }); for (const s of [-1, 1]) b.box(x + s * 1.15, 0.5, z + 0.12, 0.5, 2.45, 0.14, c, { b: 0 }); b.box(x, 2.92, z + 0.12, 3, 0.07, 0.07, C.plum, { b: 0 }); };

  // ---------------------------------------------------------------- room sets
  let turn = 0;
  const order: RoomKind[] = ['living', 'kitchen', 'bed', 'dining', 'kids', 'living', 'office', 'bed', 'wardrobe', 'kitchen'];
  const wide = (kind: RoomKind) => a.rect('room' + kind, 480, 60, (c, w, h) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.cream); fitText(c, ROOMS[kind], w / 2, h * 0.54, w - 24, 46); });
  /** Somebody who is only passing by: seen from afar, moves nothing. */
  const visitor = (x: number, y: number, z: number, ry: number, i: number) => b.at(x, y, z, ry, () => {
    b.cyl(0, 0, 0, 0.24, 0.2, 0.9, [0x3d4a63, 0x6a4a3a, 0x4a3a5a][i % 3], 6); b.cyl(0, 0.85, 0, 0.36, 0.22, 0.85, FAB[i % 7], 7); for (const q of [-1, 1]) b.box(q * 0.36, 0.95, 0.1, 0.14, 0.66, 0.16, FAB[i % 7], { b: 0, rx: -0.5, rz: q * 0.12 });
    b.ball(0, 1.98, 0, 0.29, [0xf0b98e, 0x9a6a48, 0xe0a878][i % 3], { seg: 7 }); b.ball(0, 2.08, -0.06, 0.3, [0x5a3a2a, 0x2a1a20, 0xd8a040][(i + 1) % 3], { seg: 6, sy: 0.75 });
  }, 1.15);
  const PLINTH = 0.46;
  /** A furnished room like in the showroom, open towards the road: a plinth that lifts it clear of the bumper, one strong wall, one big thing, one lit lamp. */
  const room = (w = 8, d = 5, want?: RoomKind): Module => ({ w, d, draw: () => {
    const kind = want ?? order[turn % order.length]; turn++;
    const [wc, f, fl] = SETS[(turn * 3) % SETS.length], sd = turn % 2 ? 1 : -1, z0 = -d / 2, G = 1.3, Z = (z0 + 0.3) / G, X = (w / 2 - 0.3) / G;
    b.box(0, 0, 0, w, PLINTH, d, fl, { b: 0 }); b.box(0, 0, d / 2 + 0.02, w, PLINTH * 0.72, 0.06, wc, { b: 0, k: 1.3 });
    b.box(0, PLINTH, z0 + 0.13, w, 3.5, 0.26, wc, { b: 0, k: 1.12 }); b.box(0, PLINTH, z0 + 0.29, w, 0.2, 0.06, C.cream, { b: 0 });
    b.box(sd * (w / 2 - 0.12), PLINTH, -d * 0.16, 0.24, 3.5, d * 0.62, mix(wc, C.cream, 0.3), { b: 0 }); b.box(-sd * (w / 2 - 0.12), PLINTH, -d * 0.3, 0.24, 3.5, d * 0.36, mix(wc, C.plum, 0.18), { b: 0 });
    b.box(0, PLINTH + 3.5, z0 + 0.2, w, 0.95, 0.4, C.plum, { b: 0 }); b.sign(0, PLINTH + 3.98, z0 + 0.41, 6.4, 0.8, wide(kind));
    b.pool(0, 0.4, 3, 0xffc98a, 0.45, PLINTH + 0.06);
    b.at(0, PLINTH - 0.08, 0, 0, () => {
      if (kind === 'living') {
        b.box(0, 0.08, 0.7, 4.6, 0.05, 2.1, mix(f, C.cream, 0.55), { b: 0 }); sofa(-sd * 0.35, Z + 0.95, 3.9, f); b.cyl(-sd * 0.35, 0.08, 1.05, 0.62, 0.62, 0.42, C.oak, 12); b.cyl(-sd * 0.2, 0.5, 1.05, 0.12, 0.16, 0.26, C.tomato, 7);
        floorLamp(b, sd * (X - 0.5), Z + 0.8, 2.3, C.mustard); picture(-sd * 1.1, 1.62, Z + 0.05, turn % 6); picture(sd * 0.3, 1.62, Z + 0.05, (turn + 3) % 6);
      } else if (kind === 'bed') {
        b.box(0, 0.08, Z + 1.9, 3.3, 0.36, 3.5, C.wood, { b: 0 }); b.box(0, 0.36, Z + 1.95, 3.1, 0.36, 3.3, C.cream, { b: 0.12 }); b.box(0, 0.45, Z + 2.45, 3.24, 0.4, 2.35, f, { b: 0.15 }); b.box(0, 0.1, Z + 0.2, 3.7, 1.75, 0.24, mix(f, C.plum, 0.35), { b: 0.1 });
        for (const s of [-0.76, 0.76]) b.box(s, 0.72, Z + 0.78, 1.25, 0.36, 0.7, C.white, { b: 0.13, rx: 0.35 });
        for (const s of [-1, 1]) { b.box(s * 2.3, 0.08, Z + 0.45, 0.7, 0.6, 0.6, C.oak, { b: 0 }); b.cyl(s * 2.3, 0.68, Z + 0.45, 0.12, 0.05, 0.3, C.plum, 6); b.lathe(s * 2.3, 0.95, Z + 0.45, [[0.42, 0], [0.24, 0.48], [0, 0.48]], 9, 0xffdf9e, { glow: true }); }
      } else if (kind === 'kitchen') {
        const q = -sd; for (let i = 0; i < 3; i++) { const x = q * (X - 0.75 - i * 1.4); b.box(x, 0.08, Z + 0.45, 1.36, 1, 0.85, f, { b: 0.04 }); b.box(x, 0.74, Z + 0.9, 0.6, 0.06, 0.06, C.cream, { b: 0 }); if (i !== 1) b.box(x, 1.75, Z + 0.28, 1.36, 0.85, 0.5, f, { b: 0.04 }); }
        const x = q * (X - 2.15); b.box(x, 1.08, Z + 0.47, 4.3, 0.09, 0.95, C.cream, { b: 0 }); b.box(x, 1.68, Z + 0.35, 4.1, 0.05, 0.3, 0xffe2a8, { glow: true, b: 0 }); b.box(x, 1.62, Z + 0.35, 1.1, 0.26, 0.7, C.steel, { b: 0 }); b.box(x, 1.88, Z + 0.3, 0.45, 0.8, 0.4, C.steel, { b: 0 }); b.cyl(x + 0.2, 1.17, Z + 0.45, 0.24, 0.24, 0.3, C.tomato, 8);
        b.box(sd * (X - 0.65), 0.08, Z + 0.55, 1.15, 2.35, 1, C.steel, { b: 0.06 }); b.box(sd * (X - 0.65) - 0.4, 1.1, Z + 1.08, 0.07, 0.8, 0.07, C.plum, { b: 0 });
        b.box(0, 0.08, 0.85, 2.8, 0.9, 0.95, C.cream, { b: 0 }); b.box(0, 0.98, 0.85, 3.1, 0.11, 1.15, C.wood, { b: 0 }); for (let i = 0; i < 3; i++) b.ball((i - 1) * 0.32, 1.26, 0.85, 0.19, [C.tomato, C.mustard, C.leaf2][i], { seg: 6 });
      } else if (kind === 'dining') {
        b.cyl(0, 0.08, 0.1, 2.1, 2.1, 0.04, mix(f, C.cream, 0.5), 16); b.cyl(0, 0.85, 0.1, 1.45, 1.45, 0.11, C.oak, 16); b.cyl(0, 0.08, 0.1, 0.55, 0.12, 0.8, C.oak, 8);
        for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.78; b.at(Math.sin(q) * 1.75, 0, 0.1 + Math.cos(q) * 1.45, q + Math.PI, () => chair(0, 0, f, 0), 1.2); } for (const s of [-0.7, 0.7]) b.cyl(s, 0.96, 0.15, 0.24, 0.28, 0.05, C.white, 9); picture(sd * 1.9, 1.5, Z + 0.05, turn % 6);
        b.lathe(0, 2, 0.1, [[0.85, 0], [0.6, 0.45], [0.14, 0.72], [0, 0.72]], 12, C.tomato); b.lathe(0, 2.02, 0.1, [[0, 0], [0.8, 0]], 12, 0xfff0c8, { glow: true }); b.box(0, 2.7, 0.1, 0.05, 0.75, 0.05, C.plum, { b: 0 }); b.box(0, 3.4, Z / 2 + 0.05, 0.08, 0.08, -Z, C.plum, { b: 0 });
      } else if (kind === 'office') {
        table(-sd * 0.4, Z + 0.75, 3, 0.95, 1.05, C.oak); b.box(-sd * 0.4, 1.03, Z + 0.55, 1.5, 0.95, 0.1, C.plum, { b: 0 }); b.box(-sd * 0.4, 1.12, Z + 0.61, 1.34, 0.76, 0.04, 0x9ff5da, { glow: true, b: 0 }); b.at(-sd * 0.4, 0, Z + 1.75, Math.PI - 0.5, () => chair(0, 0, f, 0), 1.35);
        b.cyl(-sd * 0.4, 0.08, 0.6, 1.5, 1.5, 0.04, f, 14); floorLamp(b, sd * (X - 0.5), Z + 0.7, 2.2, C.coral); for (const y of [1.9, 2.4]) { b.box(-sd * 1.9, y, Z + 0.25, 1.6, 0.08, 0.4, C.cream, { b: 0 }); for (let i = 0; i < 4; i++) b.box(-sd * 1.9 - 0.55 + i * 0.36, y + 0.08, Z + 0.25, 0.26, 0.3 + (i % 2) * 0.1, 0.28, FAB[(i + turn) % 7], { b: 0 }); }
      } else if (kind === 'kids') { // loft bed with a slide, blocks, a bear-ish thing
        const x = -sd * 0.7; for (const p of [-1.5, 1.5]) for (const q of [0.15, 1.45]) b.box(x + p, 0.08, Z + q, 0.17, 2.3, 0.17, C.oak, { b: 0 }); b.box(x, 1.4, Z + 0.8, 3.1, 0.2, 1.5, C.oak, { b: 0 }); b.box(x, 1.6, Z + 0.8, 2.9, 0.28, 1.3, f, { b: 0.08 }); b.box(x, 2.02, Z + 1.48, 3.1, 0.16, 0.08, C.oak, { b: 0 });
        b.box(x - sd * 0.9, 0.68, Z + 2.5, 0.95, 0.09, 2.5, C.mustard, { b: 0, rx: 0.6 }); b.ball(sd * 0.55, 2.35, Z + 0.18, 0.42, 0xfff0b8, { glow: true, seg: 9 });
        for (let i = 0; i < 3; i++) b.box(x + sd * (0.3 + (i % 2) * 0.55), 0.1 + (i > 1 ? 0.52 : 0), 1.1, 0.52, 0.52, 0.52, FAB[(i + turn) % 5], { ry: i, b: 0 });
        const q = sd * (X - 0.7); b.ball(q, 0.66, 0.7, 0.6, 0x9a6a48, { seg: 8 }); b.ball(q, 1.42, 0.75, 0.42, 0x9a6a48, { seg: 8 }); b.ball(q, 1.34, 1.1, 0.17, 0xd9b08a, { seg: 5 }); for (const s of [-0.3, 0.3]) b.ball(q + s, 1.78, 0.7, 0.16, 0x7a4f34, { seg: 5 });
      } else { // wardrobe
        for (let i = 0; i < 2; i++) { const q = -sd * (X - 1.15 - i * 2.15); b.box(q, 0.08, Z + 0.1, 2.05, 2.75, 0.1, C.cream, { b: 0 }); for (const s of [-1.02, 1.02]) b.box(q + s, 0.08, Z + 0.45, 0.1, 2.75, 0.8, C.cream, { b: 0 }); for (const y of [0.55, 2.4, 2.75]) b.box(q, y, Z + 0.45, 2.05, 0.08, 0.8, C.cream, { b: 0 }); for (let j = 0; j < 5; j++) b.box(q - 0.74 + j * 0.37, 1 + (j % 3) * 0.12, Z + 0.47, 0.26, 1.25 - (j % 3) * 0.12, 0.55, FAB[(i * 3 + j) % 8], { b: 0 }); }
        b.cyl(-sd * 0.5, 0.08, 0.7, 1, 0.9, 0.55, f, 12); b.box(sd * (X - 0.8), 0.08, Z + 0.75, 1.15, 2.5, 0.1, C.plum, { b: 0, rx: -0.12 }); b.box(sd * (X - 0.8), 0.2, Z + 0.83, 0.97, 2.24, 0.06, 0xd8f4ee, { b: 0, rx: -0.12, glow: true });
      }
    }, G);
    if (turn % 2) priceTag(-sd * (w / 2 - 0.95), PLINTH, d / 2 - 0.35, 0.25 * sd, 1.15);
  } });

  // ---------------------------------------------------------------- small things that only exist in such a store
  /** Pencils and paper tape: take ten. */
  const pencils: Module = { w: 1.8, d: 1.2, draw: () => {
    b.shadow(0, 0, 1.6, 1); b.box(0, 0, 0, 1.1, 1.35, 0.6, C.plum, { b: 0.05 }); b.box(0, 1.35, 0.05, 1.3, 0.35, 0.7, C.tomato, { b: 0.05, rx: 0.2 });
    for (let i = 0; i < 9; i++) b.cyl(-0.5 + i * 0.125, 1.62, 0.1 - (i % 2) * 0.12, 0.035, 0.035, 0.42, i % 3 ? C.oak : C.cream, 5, { rx: 0.15 });
    b.cyl(-0.5, 0.95, 0.35, 0.17, 0.17, 0.12, C.cream, 10, { rx: Math.PI / 2 }); b.box(-0.5, 0.05, 0.42, 0.1, 0.95, 0.02, C.cream, { b: 0 });
    b.box(0, 1.7, -0.25, 0.1, 1.2, 0.1, C.plum, { b: 0 }); board(k, 0, 2.7, -0.2, 1.7, 0.85, a.rect('pennor', 256, 128, (c, w, h) => { c.fillStyle = css(C.cream); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.plum); fitText(c, 'PENNOR', w / 2, h * .32, w - 30, 54); c.fillStyle = css(C.tomato); fitText(c, 'EN. INTE FEMTON.', w / 2, h * .74, w - 30, 30); }));
  } };
  /** The big carrier bags, in our own colours. */
  const bag = (x: number, y: number, z: number, s: number, c: number, ry = 0) => b.at(x, y, z, ry, () => {
    b.prism(0, 0, 0, [[-0.55, 0], [0.55, 0], [0.75, 0.85], [-0.75, 0.85]], 0.5, c); for (const q of [-0.26, 0.26]) b.tube([[-0.32, 0.8, q], [-0.24, 1.2, q], [0.24, 1.2, q], [0.32, 0.8, q]], 0.04, C.plum, 4);
    b.sign(0, 0.45, 0.26, 0.86, 0.3, a.board('STORA LAGOM', c, C.cream, 256, 64));
  }, s);
  const bags: Module = { w: 3, d: 1.8, draw: () => {
    b.shadow(0, 0, 2.8, 1.6); for (const q of [-1.2, 1.2]) b.box(q, 0, -0.3, 0.12, 2.6, 0.12, C.plum, { b: 0 }); b.box(0, 2.5, -0.3, 2.5, 0.12, 0.12, C.plum, { b: 0 });
    for (let i = 0; i < 3; i++) bag(-0.8 + i * 0.8, 1.05, -0.2 + i * 0.02, 1, [C.tomato, 0x2f7f72, C.tomato][i]); bag(-0.5, 0, 0.5, 1.15, C.violet, 0.3); bag(0.8, 0, 0.45, 1, 0x2f7f72, -0.3); priceTag(0, 2.6, -0.3, 0, 1);
  } };
  const infoDesk: Module = { w: 5, d: 3, draw: () => {
    b.shadow(0, 0, 4.8, 2.8); b.box(0, 0, 0.3, 4.4, 1.1, 1, C.tomato, { b: 0.1 }); b.box(0, 1.1, 0.3, 4.7, 0.14, 1.2, C.cream, { b: 0.04 }); b.box(0, 0.35, 0.82, 4.4, 0.16, 0.04, C.cream, { b: 0 });
    b.box(-1.2, 1.24, 0.2, 0.9, 0.6, 0.1, C.plum, { b: 0 }); b.box(1.3, 1.24, 0.35, 0.3, 0.12, 0.3, C.mint, { b: 0 }); b.ball(0.5, 1.32, 0.5, 0.13, C.mustard, { seg: 8 });
    b.ball(0.2, 1.9, -0.5, 0.26, 0xf0b98e, { seg: 8 }); b.box(0.2, 0.7, -0.5, 0.66, 1, 0.4, C.mint, { b: 0.1 }); b.ball(0.2, 2.03, -0.56, 0.28, 0x5a3a2a, { seg: 8, sy: 0.8 }); // somebody works here
    for (const q of [-2.1, 2.1]) b.cyl(q, 0, -0.9, 0.09, 0.09, 4.2, C.plum, 6); board(k, 0, 3, -0.9, 4, 1.1, a.board('KUNDTJÄNST', C.mint, C.plum, 384, 104), { frame: C.plum }); board(k, 1.35, 1.24, 0.72, 1.5, 0.42, a.board('NUMMER 4 812', C.plum, C.mint, 256, 72));
  } };
  const mapBoard: Module = { w: 4, d: 1, draw: () => {
    b.shadow(0, 0, 3.8, 0.8); for (const q of [-1.6, 1.6]) b.cyl(q, 0, 0, 0.09, 0.09, 1, C.plum, 6);
    board(k, 0, 0.8, 0, 3.4, 2.55, a.rect('hittarhem', 340, 256, (c, w, h) => {
      c.fillStyle = css(C.cream); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.plum); fitText(c, 'DU ÄR HÄR', w / 2, 34, w - 40, 40); [C.mint, C.coral, C.violet, C.mustard, C.tomato, 0xb9a3e6].forEach((q, i) => { c.fillStyle = css(q); rr(c, 24 + (i % 3) * 100, 66 + Math.floor(i / 3) * 74, 90, 64, 10); c.fill(); });
      c.strokeStyle = css(C.plum); c.lineWidth = 8; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(40, 100); c.bezierCurveTo(120, 60, 90, 200, 180, 170); c.bezierCurveTo(260, 140, 200, 80, 300, 90); c.stroke(); c.fillStyle = css(C.tomato); c.beginPath(); c.arc(178, 170, 13, 0, 7); c.fill(); fitText(c, 'tyvärr', w / 2, h - 22, 200, 30);
    }));
  } };
  const cart = (z: number, c: number) => { // plain cart for the rows by the doors
    b.box(0, 0.55, z, 0.85, 0.06, 1.1, C.steel, { b: 0 }); for (const q of [-0.44, 0.44]) b.box(q, 0.75, z, 0.05, 0.42, 1.2, C.steel, { b: 0, rx: -0.08 }); b.box(0, 0.8, z + 0.58, 0.85, 0.42, 0.05, c, { b: 0 }); b.box(0, 1.28, z - 0.62, 0.98, 0.1, 0.1, c, { b: 0 });
    for (const q of [-0.36, 0.36]) b.box(q, 0, z, 0.08, 0.6, 0.9, 0x8a8fa0, { b: 0 });
  };
  const carts = (n = 7, lanes = 3): Module => ({ w: lanes * 1.35 + 0.6, d: n * 0.42 + 1.6, draw: () => {
    b.shadow(0, 0, lanes * 1.3, n * 0.42 + 1.4); for (let l = 0; l < lanes; l++) b.at((l - (lanes - 1) / 2) * 1.35, 0, 0, 0, () => { for (let i = 0; i < n; i++) cart((i - n / 2) * 0.42, [C.tomato, C.mint, C.violet][l % 3]); });
    for (let l = 0; l <= lanes; l++) b.box((l - lanes / 2) * 1.35, 0.2, 0, 0.1, 0.1, n * 0.42 + 1.3, C.tomato, { b: 0 });
  } });

  // ---------------------------------------------------------------- tills and the way out
  /** A till that lies along the road: you drive past the belt, the goods, the cashier and the lit number. */
  const till = (n: number, open = true): Module => ({ w: 6.8, d: 2.9, draw: () => {
    b.shadow(0, 0, 6.8, 2.9); b.box(0, 0, 0, 6.8, 0.34, 2.9, 0x6d5a94, { b: 0 }); b.at(0, 0.34, 0, 0, () => {
    b.box(0, 0, 0.75, 6.4, 1, 1.25, C.cream, { b: 0.06 }); b.box(0, 0.28, 0.76, 6.44, 0.26, 1.27, C.tomato, { b: 0 }); b.box(-0.6, 1, 0.75, 4.9, 0.08, 0.95, 0x2b3a44, { b: 0 }); b.box(2.55, 1, 0.75, 1.2, 0.1, 1.1, C.steel, { b: 0 });
    for (let i = 0; i < 5; i++) b.box(-2.6 + i * 0.95, 1.08, 0.75 + (i % 2 - 0.5) * 0.24, 0.6 + (i % 2) * 0.2, 0.4 + (i * 0.37 % 0.5), 0.55, [C.kraft, C.mint, C.coral, C.violet, C.kraft][(i + n) % 5], { b: 0 }); b.box(0.75, 1.08, 0.75, 0.1, 0.14, 0.9, C.mustard, { b: 0 });
    b.box(1.75, 0, -0.45, 1.5, 1.15, 0.8, C.plum, { b: 0 }); b.box(1.35, 1.15, -0.3, 0.9, 0.72, 0.12, C.plum, { b: 0, ry: 0.35 }); b.box(1.38, 1.24, -0.22, 0.74, 0.52, 0.05, 0x9ff5da, { glow: true, b: 0, ry: 0.35 });
    b.box(0.5, 0.5, -0.75, 0.8, 1.15, 0.5, C.tomato, { b: 0.1 }); b.ball(0.5, 1.98, -0.75, 0.32, [0xf0b98e, 0x9a6a48, 0xe0a878][n % 3], { seg: 8 }); b.ball(0.5, 2.12, -0.8, 0.34, [0x5a3a2a, 0x2a1a20, 0xd8a040][n % 3], { seg: 7, sy: 0.8 }); b.box(0.9, 1.15, -0.4, 0.16, 0.16, 0.75, C.tomato, { b: 0 });
    b.cyl(2.75, 0, -0.45, 0.12, 0.12, 3.3, C.plum, 6); b.box(2.75, 3.2, -0.45, 1.5, 1.5, 1.5, open ? C.mustard : 0x6a5a78, { glow: open, b: 0 }); const r = a.board(String(n), open ? C.mustard : 0x6a5a78, C.plum, 96, 96); for (const q of [0, 1, -1]) b.at(2.75, 3.95, -0.45, q * Math.PI / 2, () => b.sign(0, 0, 0.76, 1.4, 1.4, r));
    b.box(-2.8, 0, -0.5, 0.9, 1.6, 0.4, C.cream, { b: 0 }); for (let i = 0; i < 3; i++) b.box(-2.8, 0.3 + i * 0.42, -0.4, 1, 0.28, 0.7, [C.mint, C.mustard, C.violet][i], { b: 0 }); // sweets at eye height for children
    });
  } });
  /** Belt barriers for a queue that nobody respects. */
  const queue = (len = 6): Module => ({ w: len, d: 2.6, draw: () => { for (const z of [-0.9, 0.9]) { for (let i = 0; i <= 2; i++) { const x = (i - 1) * (len / 2 - 0.3); b.cyl(x, 0, z, 0.26, 0.2, 0.08, C.plum, 8); b.cyl(x, 0, z, 0.06, 0.06, 1.05, C.steel, 6); b.ball(x, 1.08, z, 0.1, C.tomato, { seg: 5 }); } b.box(0, 0.82, z, len - 0.6, 0.16, 0.04, C.tomato, { b: 0 }); } } });
  const kiosk: Module = { w: 8, d: 4.4, draw: () => {
    b.shadow(0, 0, 7.8, 4.2); b.box(0, 0, 0.5, 7, 1.15, 2, C.cream, { b: 0.08 }); for (let i = 0; i < 9; i++) b.box(-3.1 + i * 0.775, 0.1, 1.52, 0.4, 0.95, 0.05, i % 2 ? C.tomato : C.mint, { b: 0 }); b.box(0, 1.15, 0.6, 7.3, 0.14, 2.3, C.steel, { b: 0 }); b.box(0, 0, -1.8, 7.4, 4.4, 0.3, 0x2f7f72, { b: 0 });
    for (const q of [-3.4, 3.4]) b.box(q, 1.2, 1.4, 0.14, 2.7, 0.14, C.plum, { b: 0 }); for (let i = 0; i < 8; i++) b.box(-3.33 + i * 0.95, 3.75, 0.95, 0.96, 0.12, 2.1, i % 2 ? C.cream : C.tomato, { b: 0, rx: 0.3 }); // awning
    for (let i = 0; i < 6; i++) b.at(-2.4 + i * 0.5, 1.4, 0.9, 0.2, () => { b.ball(0, 0, 0, 0.16, 0xe3a45c, { seg: 7, sy: 0.7 }); b.box(0, -0.06, 0, 0.2, 0.18, 0.75, 0xe3a45c, { b: 0.05 }); b.box(0, 0.05, 0, 0.11, 0.14, 0.9, 0xb0442c, { b: 0.04 }); }); // sausages in a row
    b.cyl(1.4, 1.29, 0.7, 0.4, 0.4, 0.9, C.steel, 12); b.cyl(1.4, 2.19, 0.7, 0.44, 0.1, 0.14, C.tomato, 12); for (let i = 0; i < 3; i++) { b.cyl(2.3 + i * 0.35, 1.29, 0.9, 0.12, 0.09, 0.5, [C.tomato, C.mustard, C.cream][i], 8); }
    b.at(0, 4.3, 0.6, 0, () => { b.box(0, 0, 0, 3.1, 0.62, 0.7, 0xe3a45c, { b: 0.14 }); b.box(0, 0.35, 0.1, 3.7, 0.5, 0.5, 0xb0442c, { b: 0.2 }); for (let i = 0; i < 6; i++) b.box(-1.35 + i * 0.54, 0.82, 0.12, 0.34, 0.09, 0.16, C.mustard, { b: 0, ry: i % 2 ? 0.7 : -0.7 }); }); // the giant one on the roof
    board(k, 0, 2.55, 1.75, 5.6, 0.95, a.board('SISTA KORVEN  5:-', C.tomato, C.cream, 512, 88), { frame: C.plum }); b.pool(0, 2.4, 3.6, 0xffc070, 0.5, 0.08);
  } };

  // ---------------------------------------------------------------- restaurant
  const BROWN = 0x8a4a26, GRAVY = 0xa9602f;
  const plate = (x: number, y: number, z: number, r: number, balls: number) => {
    b.lathe(x, y, z, [[0, 0], [r * 0.6, 0], [r, r * 0.16], [r * 0.6, r * 0.06], [0, r * 0.06]], r > 0.8 ? 16 : 8, C.white); b.lathe(x, y + r * 0.07, z, [[r * 0.62, 0], [r * 0.5, r * 0.05], [0, r * 0.07]], r > 0.8 ? 12 : 7, GRAVY, { smooth: true });
    for (let i = 0; i < balls; i++) { const q = i * 2.4, l = i ? r * (0.2 + 0.09 * (i % 3)) : 0; b.ball(x + Math.sin(q) * l, y + r * (0.24 + (i % 5 === 0 ? 0.2 : 0)), z + Math.cos(q) * l, r * 0.19, i % 2 ? BROWN : 0x9a5630, { seg: r > 0.8 ? 8 : 4 }); }
    if (r > 0.8) { b.ball(x + r * 0.42, y + r * 0.2, z + r * 0.36, r * 0.2, 0xd6203f, { seg: 8, sy: 0.6 }); b.ball(x - r * 0.45, y + r * 0.2, z + r * 0.2, r * 0.26, 0xffe6a0, { seg: 8, sy: 0.7 }); }
  };
  const giantPlate: Module = { w: 5, d: 5, draw: () => { b.shadow(0, 0, 4.8, 4.8); b.cyl(0, 0, 0, 2, 1.6, 0.8, 0x1f6d66, 18); plate(0, 0.8, 0, 2.4, 13); b.box(1.2, 1.8, -0.6, 0.12, 2.6, 0.12, C.plum, { rz: -0.2, b: 0 }); b.prism(1.85, 4, -0.6, [[0, 0.9], [1.7, 0.45], [0, 0]], 0.1, C.tomato, { rz: -0.2 }); } };
  const counter: Module = { w: 11, d: 4, draw: () => {
    b.shadow(0, 0, 10.8, 3.8); b.box(0, 0, 0.6, 10.4, 1.05, 1.3, 0x1f6d66, { b: 0.08 }); for (let i = 0; i < 13; i++) b.box(-4.8 + i * 0.8, 0.12, 1.27, 0.55, 0.75, 0.04, i % 2 ? C.cream : C.coral, { b: 0 }); b.box(0, 1.05, 0.6, 10.6, 0.12, 1.5, C.steel, { b: 0 }); for (const z of [1.5, 1.7, 1.9]) b.box(0, 0.86, z, 10.4, 0.06, 0.1, C.steel, { b: 0 });
    for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.76; b.box(x, 1.17, 0.6, 1.5, 0.1, 0.95, C.steel, { b: 0 }); if (i % 2 === 0) for (let j = 0; j < 9; j++) b.ball(x - 0.5 + (j % 4) * 0.32, 1.38 + (j > 3 ? 0.2 : 0), 0.6 + (j % 2 - 0.5) * 0.4, 0.2, j % 2 ? BROWN : 0x9a5630, { seg: 5 }); else b.ball(x, 1.25, 0.6, 0.6, i === 1 ? 0xffe6a0 : i === 3 ? GRAVY : 0xd6203f, { seg: 9, sy: 0.4 }); b.box(x, 2.25, 0.6, 1.5, 0.14, 0.7, C.plum, { b: 0 }); b.box(x, 2.22, 0.6, 1.2, 0.03, 0.4, 0xffb45e, { glow: true, b: 0 }); }
    for (const s of [-5.1, 5.1]) b.box(s, 1.1, 0.2, 0.12, 2.1, 0.12, C.plum, { b: 0 }); b.box(0, 0, -1.8, 10.8, 5.6, 0.3, C.cream, { b: 0 }); b.box(0, 0.9, -1.63, 10.8, 0.12, 0.06, C.tomato, { b: 0 });
    for (const [x, hat] of [[-2.6, 1], [1.8, 1]]) { b.box(x, 0.7, -0.7, 0.7, 1, 0.42, C.white, { b: 0.1 }); b.ball(x, 1.95, -0.7, 0.28, 0xf0b98e, { seg: 8 }); b.cyl(x, 2.12, -0.7, 0.26, 0.34, 0.5 * hat, C.white, 10); }
    const m = ['Köttbullar 8 st ....... 49:-', 'Köttbullar 80 st ... 399:-', 'Lingon, oändligt ......... 5:-'];
    board(k, 0, 3.1, -1.6, 6.6, 2.2, a.rect('storemenu', 512, 170, (c, w, h) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.cream); c.textAlign = 'left'; m.forEach((t, i) => fitText(c, t, 24, 34 + i * 50, w - 48, 38, 800)); }), { frame: C.oak }); b.pool(0, 1.8, 4.4, 0xffb060, 0.5, 0.1);
  } };
  const cafe: Module = { w: 4, d: 4, draw: () => {
    const c = rnd.pick([C.tomato, C.mustard, C.mint, C.coral]); b.shadow(0, 0, 3.6, 3.6); b.cyl(0, 0, 0, 0.55, 0.4, 0.08, C.plum, 8); b.cyl(0, 0, 0, 0.1, 0.1, 0.9, C.plum, 6); b.cyl(0, 0.88, 0, 1.15, 1.15, 0.1, C.cream, 16);
    for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.5; chair(Math.sin(q) * 1.5, Math.cos(q) * 1.5, c, q + Math.PI); } for (const [x, z] of [[-0.45, 0.2], [0.45, -0.2]]) { b.box(x, 0.98, z, 0.85, 0.04, 0.6, rnd.pick([C.tomato, C.mint]), { b: 0 }); plate(x, 1.02, z, 0.25, 4); }
  } };
  const trays: Module = { w: 2.6, d: 1.6, draw: () => { b.shadow(0, 0, 2.4, 1.4); for (const q of [-1.1, 1.1]) b.box(q, 0, 0, 0.12, 2.5, 1.1, C.steel, { b: 0 }); for (let i = 0; i < 5; i++) { b.box(0, 0.3 + i * 0.44, 0, 2.1, 0.06, 1, [C.tomato, C.mint, C.mustard][i % 3], { b: 0 }); if (i % 2) b.cyl(0.4, 0.36 + i * 0.44, 0, 0.2, 0.28, 0.09, C.white, 8); } board(k, 0, 2.55, 0, 2.3, 0.6, a.board('BRICKRETUR', C.mint, C.plum, 256, 68)); } };

  // ---------------------------------------------------------------- market hall: things you did not come for
  /** Wire bin with a heap of the same thing. */
  const bin = (what: number): Module => ({ w: 3, d: 3, draw: () => {
    b.shadow(0, 0, 2.6, 2.6); const c = FAB[what % 8]; b.box(0, 0.12, 0, 2.3, 0.1, 2.3, C.plum, { b: 0 });
    for (const y of [0.35, 0.65, 0.95, 1.25]) for (const s of [-1.15, 1.15]) { b.box(0, y, s, 2.36, 0.05, 0.05, C.steel, { b: 0 }); b.box(s, y, 0, 0.05, 0.05, 2.36, C.steel, { b: 0 }); } for (const p of [-1.15, 1.15]) for (const q of [-1.15, 1.15]) b.box(p, 0, q, 0.09, 1.4, 0.09, C.steel, { b: 0 }); b.box(0, 0.2, 0, 2.15, 0.75, 2.15, mix(c, C.plum, 0.3), { b: 0 });
    for (let i = 0; i < 9; i++) { const q = i * 2.4, l = Math.sqrt(i / 9) * 0.8, y = 1.35 - l * 0.35 + (i % 3) * 0.08, x = Math.sin(q) * l, z = Math.cos(q) * l;
      if (what % 3 === 0) b.box(x, y - 0.2, z, 0.88, 0.3, 0.88, i % 3 ? c : FAB[(what + 3) % 8], { ry: i, rx: 0.2, b: 0 }); else if (what % 3 === 1) b.ball(x, y, z, 0.36, i % 2 ? c : C.cream, { seg: 6 }); else b.cyl(x, y - 0.2, z, 0.2, 0.31, 0.45, i % 3 ? c : C.cream, 7, { rx: 0.5, ry: i }); }
    b.box(0, 1.3, -1.15, 0.08, 1.7, 0.08, C.plum, { b: 0 }); board(k, 0, 2.6, -1.1, 1.9, 1.42, a.price(['KUDDELIN', 'BOLLINGE', 'SLURKAN'][what % 3], ['19:-', '3 för 2', '9:-'][what % 3]), { frame: C.plum });
  } });
  const lampWall: Module = { w: 7.4, d: 3, draw: () => {
    b.shadow(0, 0, 7, 2.6); b.box(0, 0, -1.3, 7.2, 5.8, 0.25, 0x5b3d7a, { b: 0 }); b.box(0, 5.4, 0, 7.2, 0.2, 2.6, C.plum, { b: 0 }); b.box(0, 0, -0.5, 7, 0.9, 1.4, C.cream, { b: 0 });
    for (let i = 0; i < 7; i++) { const x = -3 + i, y = 3.4 + (i * 0.7 % 1.4), r = 0.42 + (i % 3) * 0.1; pendant(x, y, 0.3 - (i % 2) * 0.7, FAB[i % 5], r, 5.4 - y - r); } for (let i = 0; i < 5; i++) { const x = -2.7 + i * 1.35; b.cyl(x, 0.9, -0.4, 0.2, 0.06, 0.55, C.plum, 8); b.lathe(x, 1.4, -0.4, [[0.42, 0], [0.24, 0.5], [0, 0.5]], 10, [0xffdf9e, 0xffc1a0, 0xd8c4ff][i % 3], { glow: true }); }
    b.pool(0, 0.8, 3.4, 0xffc070, 0.35, 0.1); board(k, 0, 4.55, 1.2, 4.6, 0.75, a.board('LAMPOR. ALLA PÅ.', C.mustard, C.plum, 384, 62), { frame: C.plum });
  } };
  const bush = (x: number, z: number, y: number, r: number, i: number) => { b.cyl(x, y, z, r * 0.55, r * 0.75, r, FAB[i % 5], 6); for (let j = 0; j < 3; j++) b.ball(x + (j - 1) * r * 0.55, y + r * (1.7 + (j % 2) * 0.7), z + (j % 2) * r * 0.2, r * 0.75, j % 2 ? C.leaf : C.leaf2, { seg: 5, sy: 1.4, rz: (1 - j) * 0.5 }); };
  const plants: Module = { w: 7, d: 3.4, draw: () => {
    b.shadow(0, 0, 6.6, 3); for (let r = 0; r < 3; r++) { b.box(0, 0, -1 + r * 0.95, 6.4, 1.5 - r * 0.55, 0.95, mix(C.wood, C.cream, r * 0.12), { b: 0 }); for (let i = 0; i < 4 + r; i++) { const x = -2.7 + i * (5.4 / (3 + r)); if (r === 1 && i % 2) { b.cyl(x, 0.95, -0.05, 0.2, 0.28, 0.34, C.tomato, 6); b.ball(x, 1.7, -0.05, 0.3, C.leaf, { seg: 6, sy: 1.7 }); b.ball(x + 0.3, 1.75, -0.05, 0.14, C.leaf, { seg: 5, sy: 1.6 }); } else bush(x, -1 + r * 0.95, 1.5 - r * 0.55, 0.42 + (i % 2) * 0.1, i + r); } }
    for (const q of [-3.1, 3.1]) b.box(q, 0, -1.4, 0.12, 5, 0.12, C.plum, { b: 0 }); board(k, 0, 4, -1.4, 5, 1, a.board('VÄXTER (LEVER ÄN)', C.leaf, C.cream, 448, 90), { frame: C.cream });
  } };
  /** Wall of glass, pots or candles. */
  const wares = (what: number): Module => ({ w: 6.6, d: 2.4, draw: () => {
    const t: [string, number][] = [['GLAS & PORSLIN', 0x2f7f72], ['LJUS SOM LUKTAR', C.violet], ['LÅDOR TILL LÅDOR', C.tomato]]; b.shadow(0, 0, 6.4, 2.2); b.box(0, 0, -0.95, 6.4, 4.4, 0.2, mix(t[what % 3][1], C.cream, 0.55), { b: 0 }); for (const s of [-3.2, 3.2]) b.box(s, 0, 0, 0.14, 4.4, 2, C.cream, { b: 0 });
    for (let l = 0; l < 5; l++) { const y = 0.2 + l * 0.8; b.box(0, y, 0, 6.3, 0.09, 1.7 - l * 0.12, C.oak, { b: 0 }); for (let i = 0; i < 7; i++) { const x = -2.7 + i * 0.9, c = FAB[(i + l * 3 + what) % 8]; if (what % 3 === 0) b.lathe(x, y + 0.09, 0.4, [[0.2, 0], [0.31, 0.5], [0, 0.42]], 6, i % 3 ? mix(c, C.white, 0.5) : C.white); else if (what % 3 === 1) { b.cyl(x, y + 0.09, 0.4, 0.24, 0.24, 0.24 + (i % 3) * 0.14, c, 6); b.ball(x, y + 0.42 + (i % 3) * 0.14, 0.4, 0.08, 0xffdf9e, { glow: true, seg: 4, sy: 1.6 }); } else b.box(x, y + 0.09, 0.3, 0.78, 0.35 + (i % 2) * 0.2, 0.9, c, { b: 0 }); } }
    b.box(0, 4.4, 0, 6.6, 1.05, 0.3, C.plum, { b: 0 }); b.sign(0, 4.92, 0.16, 6, 0.86, a.board(t[what % 3][0], C.plum, C.cream, 448, 64));
  } });
  const rugs: Module = { w: 5, d: 3, draw: () => { b.shadow(0, 0, 4.8, 2.8); for (let i = 0; i < 9; i++) { const x = -1.9 + (i % 5) * 0.95, r = i > 4 ? 0.4 : 0.44; b.cyl(x + (i > 4 ? 0.45 : 0), 0, i > 4 ? 0.4 : -0.7, r, r, 2.6 + (i * 0.7 % 1.3), FAB[i % 8], 10); b.cyl(x + (i > 4 ? 0.45 : 0), 2 - (i % 3) * 0.4, i > 4 ? 0.4 : -0.7, r + 0.02, r + 0.02, 0.24, C.cream, 10); } b.box(0, 0.9, 1, 4.6, 0.12, 0.12, C.steel, { b: 0 }); priceTag(1.6, 0, 1.25, 0, 1.4); } };

  // ---------------------------------------------------------------- warehouse
  const labels = ['HYLLDA', 'PLATTAN', 'SKRUV ×200', 'KANTIG', 'BRÄDOLF', 'LÅDBERT', 'RESTDEL', 'VÄNSTERBEN'];
  const label = (i: number) => a.rect('lab' + labels[i % 8], 192, 96, (c, w, h) => { c.fillStyle = css(TONES[i % 5]); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.plum); fitText(c, labels[i % 8], w / 2, h * .36, w - 20, 40); c.fillRect(20, h * .62, w * .4, 8); c.fillRect(20, h * .76, w * .28, 8); c.fillRect(w * .66, h * .6, w * .22, h * .26); });
  /** Flat pictures of a full rack, for rows further in: four bays of wide cartons and wrapped pallets, and the end with its bracing. */
  const rackFace = () => a.rect('rackface', 512, 480, (c: Ctx2D, w, h) => {
    c.fillStyle = '#3f3150'; c.fillRect(-2, -2, w + 4, h + 4); const lh = h / 5, post = 12, bw = w / 2;
    const flat = (x: number, y: number, q: number, t: number, i: number) => { const hh = 17; c.fillStyle = css(t); c.fillRect(x, y - hh, q, hh - 1.5); c.fillStyle = 'rgba(40,10,60,.22)'; c.fillRect(x, y - 4, q, 2.5); c.fillStyle = css(C.cream); c.fillRect(x + q * 0.1, y - hh + 4, q * 0.2, 7); c.fillStyle = css(i % 2 ? C.tomato : C.mint); c.fillRect(x + q * 0.62, y - hh, 6, hh - 1.5); };
    for (let l = 0; l < 5; l++) for (let m = 0; m < 2; m++) {
      const y = h - l * lh - 13, x = m * bw + post + 6, q = bw - post - 12, i = l * 2 + m; c.fillStyle = '#8a5a34'; c.fillRect(x, y - 4, q, 4); for (const p of [0, 0.44, 0.9]) c.fillRect(x + q * p, y - 9, q * 0.1, 9); // pallet
      const top = y - 9;
      if (i % 5 === 3) { c.fillStyle = '#c9c2e2'; rr(c, x + 8, top - 56, q - 16, 56, 8); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(x + 14, top - 8 - j * 13); c.lineTo(x + q - 14, top - 16 - j * 13); c.stroke(); } c.fillStyle = css(C.cream); c.fillRect(x + q * 0.4, top - 42, 44, 26); c.fillStyle = css(C.plum); c.fillRect(x + q * 0.4 + 6, top - 34, 30, 4); c.fillRect(x + q * 0.4 + 6, top - 26, 20, 4); }
      else if (i % 5 === 1) for (let j = 0; j < 2; j++) { const g = q / 2 - 4, px = x + j * (g + 8); c.fillStyle = css(TONES[(i + j) % 5]); c.fillRect(px, top - 46 - j * 12, g, 46 + j * 12); c.fillStyle = css(j ? C.cream : C.tomato); c.fillRect(px + g / 2 - 5, top - 46 - j * 12, 10, 46 + j * 12); c.fillStyle = css(C.cream); c.fillRect(px + 8, top - 34, 26, 18); }
      else for (let j = 0, n = 2 + (i % 3 > 0 ? 2 : 1); j < n; j++) { const s = (j * 7 + i * 3) % 14; flat(x + s, top - j * 17, q - 14 - (j % 2) * 16, TONES[(i + j * 2) % 5], i + j); }
      c.fillStyle = css(C.tomato); c.fillRect(m * bw, h - l * lh - 13, bw, 13); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(m * bw, h - l * lh - 13, bw, 3);
    }
    c.fillStyle = '#ff8a2a'; for (const x of [0, bw - post / 2, w - post]) c.fillRect(x, 0, post, h);
  });
  const rackEnd = () => a.rect('rackend', 128, 480, (c: Ctx2D, w, h) => {
    c.fillStyle = '#3f3150'; c.fillRect(-2, -2, w + 4, h + 4); for (let l = 0; l < 5; l++) { const y = h - l * h / 5; c.fillStyle = css(TONES[l]); c.fillRect(20, y - 14 - 50 - (l % 2) * 14, w - 40, 50 + (l % 2) * 14); c.fillStyle = '#8a5a34'; c.fillRect(18, y - 14, w - 36, 6); }
    c.strokeStyle = '#ff8a2a'; c.lineWidth = 7; for (let l = 0; l < 5; l++) { const y = h - l * h / 5; c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y - h / 10); c.lineTo(8, y - h / 5); c.stroke(); } c.fillStyle = '#ff8a2a'; c.fillRect(0, 0, 15, h); c.fillRect(w - 15, 0, 15, h);
  });
  let bay = 0;
  /** Pallet rack. Low levels are open and full of loose flat packs, the top ones hold wrapped pallets. */
  const rack = (w: number, d: number, levels: number, lh: number) => {
    b.shadow(0, 0, w, d); bay++;
    for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.09), 0, d / 2 - 0.08, 0.18, levels * lh + 0.9, 0.16, C.plum, { b: 0, k: 1 }); b.box(s * (w / 2 - 0.09), 0, d / 2 + 0.12, 0.34, 0.7, 0.1, C.mustard, { b: 0 }); }
    for (let l = 0; l < levels; l++) {
      const y = l * lh; if (l) { b.box(0, y - 0.24, d / 2 - 0.05, w - 0.1, 0.24, 0.12, C.tomato, { b: 0 }); if (l < 3) b.box(0, y - 0.08, 0, w - 0.2, 0.06, d - 0.2, 0x6d5a80, { b: 0 }); } else for (const q of [-w / 4, w / 4]) b.box(q, 0, 0, w / 2 - 0.4, 0.14, d - 0.3, C.wood, { b: 0 });
      if (l < 2 && (bay + l * 3) % 6 === 0) { // flat packs standing on edge
        for (let x = -w / 2 + 0.3; x < w / 2 - 0.4;) { const t = rnd.r(0.8, 1.3); b.box(x + t / 2, y + (l ? 0 : 0.14), 0, t - 0.04, lh * rnd.r(0.62, 0.8), d - 0.35, rnd.pick(TONES), { b: 0, rz: rnd.chance(0.2) ? 0.07 : 0 }); x += t; }
        continue;
      }
      for (let x = -w / 2 + 0.25; x < w / 2 - 0.8;) {
        const bw = Math.min(l > 2 ? rnd.r(2.75, 4) : l ? rnd.r(1.9, 2.9) : rnd.r(1.3, 2.7), w / 2 - 0.2 - x), bh = rnd.r(1.1, lh - 0.5), t = rnd.pick(TONES), y0 = y + (l ? 0 : 0.14);
        if (rnd.chance(0.94)) {
          const cx = x + bw / 2, bd = d - rnd.r(0.3, 0.7); b.box(cx, y0, 0, bw - 0.08, bh, bd, l > 2 && rnd.chance(0.3) ? 0xd9d3ea : l === 0 ? mix(t, C.cream, 0.1) : t, { b: 0 });
          if (rnd.chance(l > 2 ? 0.15 : 0.4)) b.box(cx, y0, 0, 0.16, bh + 0.02, bd + 0.02, rnd.pick([C.tomato, C.cream, C.mint]), { b: 0 });
          else if (l < 3 && bw > 1.2) b.sign(cx, y0 + bh * 0.55, bd / 2, Math.min(1.3, bw * 0.8), Math.min(1.3, bw * 0.8) / 2, label(bay + l), { k: 0.9 });
        }
        x += bw;
      }
    }
  };
  /** Cheap rack: a box with pictures on all four sides, orange posts and a few real cartons on top. num = aisle number on the ends. */
  const farRack = (w: number, h: number, d: number, num?: number) => {
    b.box(0, 0, 0, w, h, d, 0x3f3150, { b: 0 }); const cutTo = (f: Rect) => ({ ...f, v1: f.v0 + (f.v1 - f.v0) * Math.min(1, h / 11.8) }), f = cutTo(rackFace()), e = cutTo(rackEnd());
    for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => { b.sign(0, h / 2, d / 2 + 0.01, w, h, f, { k: 0.95 }); b.sign(w / 2 + 0.01, h / 2, 0, d, h, e, { ry: Math.PI / 2, k: 0.9 }); if (num !== undefined) b.sign(w / 2 + 0.06, 3.6, 0, 1.7, 1.7, aisle(num), { ry: Math.PI / 2 }); });
    for (const s of [-1, 1]) b.box(s * (w / 2 - 0.05), 0, d / 2, 0.2, h + 0.6, 0.2, 0xff8a2a, { b: 0 }); for (let i = 0; i < 2; i++) b.box(-w / 4 + i * w / 2, h, 0, w / 2 - 0.7, rnd.r(0.6, 1.5), d - 0.5, rnd.pick(TONES), { b: 0 });
  };
  /** Board with the number of an aisle, see sim/aisles.ts. Always plum: a mint one is on the shopping list. */
  const aisle = (n: number, big = false) => a.rect(`gang${n}${big}`, big ? 160 : 100, big ? 160 : 100, (c, w) => { c.scale(w / 160, w / 160); c.fillStyle = css(C.plum); c.fillRect(-4, -4, 168, 168); c.fillStyle = css(C.cream); fitText(c, 'GÅNG', 80, 32, 130, 40); fitText(c, String(n), 80, 99, 138, 116); });
  const pallet: Module = { w: 3.2, d: 2.6, draw: () => {
    b.shadow(0, 0, 2.6, 2); const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) b.box(0, i * 0.18, 0, 2.2, 0.12, 1.8, i % 2 ? C.oak : C.wood, { ry: i * 0.04, b: 0 });
    for (let i = 0; i < 5; i++) b.box(0, n * 0.18 + i * 0.32, 0, 2.1 - i * 0.1, 0.3, 1.7 - i * 0.08, TONES[i % 5], { ry: (i % 3 - 1) * 0.05, b: 0 }); b.box(0, n * 0.18, 0, 0.22, 1.63, 1.74, C.tomato, { b: 0 }); b.sign(0.6, n * 0.18 + 0.5, 0.86, 0.8, 0.4, label(bay++));
  } };
  const forklift: Module = { w: 3.4, d: 4, draw: () => b.at(0, 0, 0, 0.5, () => { mover(b, a, 'forklift', 1.5); b.box(0, 1.25, -0.45, 0.6, 0.75, 0.4, 0x2f7f72, { b: 0.1 }); b.ball(0, 2.2, -0.42, 0.24, 0xf0b98e, { seg: 8 }); }, 1.15) };
  /** Flat trolleys pushed together, waiting for the big things. */
  const trolleys: Module = { w: 4.6, d: 3, draw: () => { b.shadow(0, 0, 4.4, 2.8); for (let i = 0; i < 4; i++) { const x = -1.65 + i * 1.1; b.box(x, 0.32, 0, 0.95, 0.1, 2.2, C.steel, { b: 0 }); for (const q of [-0.4, 0.4]) { b.box(x + q, 0.4, -1.05, 0.06, 1.05, 0.06, C.plum, { b: 0 }); for (const z of [-0.8, 0.8]) b.box(x + q, 0, z, 0.1, 0.32, 0.3, C.dark, { b: 0 }); } b.box(x, 1.4, -1.05, 0.95, 0.12, 0.12, C.tomato, { b: 0 }); } b.box(-1.65, 0.42, 0.1, 0.8, 0.9, 1.8, C.kraft, { b: 0 }); } };

  // ---------------------------------------------------------------- between the floors
  /** Escalator rising along +z from y = 0 to h over len. */
  const escalator = (w: number, len: number, h: number) => {
    const q = Math.atan2(h, len), l = Math.hypot(len, h), n = Math.round(len / 0.8);
    b.box(0, h / 2 - 0.75, len / 2, w + 0.3, 0.8, l, 0x6d5a94, { b: 0, rx: -q }); for (let i = 0; i < n; i++) b.box(0, i * h / n, (i + 0.5) * len / n, w - 0.3, h / n, len / n, i % 2 ? 0x8a8fa0 : C.steel, { b: 0 });
    for (const s of [-1, 1]) { b.box(s * w / 2, h / 2 + 0.05, len / 2, 0.12, 0.95, l, 0xbfe6dc, { b: 0, rx: -q }); b.box(s * w / 2, h / 2 + 1, len / 2, 0.24, 0.16, l + 0.5, C.tomato, { b: 0, rx: -q }); }
  };
  const stairs = (w: number, len: number, h: number) => {
    const n = 18, q = Math.atan2(h, len), l = Math.hypot(len, h); for (let i = 0; i < n; i++) { b.box(0, i * h / n - 0.1, (i + 0.5) * len / n, w, h / n + 0.1, len / n + 0.05, i % 2 ? C.oak : 0xd0a070, { b: 0 }); }
    b.box(0, h / 2 - 0.7, len / 2, w, 0.5, l, C.cream, { b: 0, rx: -q }); for (const s of [-1, 1]) b.box(s * w / 2, h / 2 + 1, len / 2, 0.14, 0.14, l, C.plum, { b: 0, rx: -q }); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) b.box(s * w / 2, i / 6 * h, i / 6 * len, 0.09, 1.1, 0.09, C.plum, { b: 0 });
  };
  /** Lift shaft of posts and glass bars. */
  const shaft = (h: number) => { b.shadow(0, 0, 3.6, 3.6); b.box(0, 0, 0, 3.6, 0.3, 3.6, C.plum, { b: 0 }); for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) b.box(x, 0, z, 0.22, h, 0.22, C.cream, { b: 0 }); for (let y = 3.4; y <= h; y += 3.9) for (const s of [-1.6, 1.6]) { b.box(0, y, s, 3.2, 0.18, 0.12, C.cream, { b: 0 }); b.box(s, y, 0, 0.12, 0.18, 3.2, C.cream, { b: 0 }); } b.box(0, h, 0, 3.8, 1, 3.8, C.tomato, { b: 0 }); for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * Math.PI / 2, () => b.sign(0, h + 0.5, 1.92, 3.2, 0.8, a.board('HISS (UPPTAGEN)', C.tomato, C.cream, 256, 64))); };

  // ---------------------------------------------------------------- signs over the road
  /** Runs fn with x across the road, facing the carts that come, y = road height. hw = distance to the outer wall. */
  const over = (u: number, fn: (hw: number, y: number) => void) => { const f = k.track.at(u * k.track.length); b.at(f.x, f.y, f.z, f.h + Math.PI, () => fn(f.w + Math.max(f.sl, f.sr), f.y)); };
  /** Hanging sign with the name of the department: as wide as the gap between the list and the map on a phone, and low enough to be read below them. top = height of the ceiling above the road. */
  const dept = (u: number, text: string, bg: number, fg: number, o: { y?: number; w?: number; x?: number; top?: number; arrow?: -1 | 0 | 1 } = {}) => over(u, () => {
    const w = o.w ?? 7, h = w / 4, y = o.y ?? 5.15, x = o.x ?? 0.5, top = o.top ?? 9.3, turned = o.arrow ?? 0; const r = a.rect(`dept${text}`, 400, 100, c => { c.fillStyle = css(bg); c.fillRect(-2, -2, 404, 104); c.fillStyle = css(fg); fitText(c, text, turned ? 235 : 200, 54, turned ? 300 : 374, 82); if (turned) { c.translate(44, 50); c.rotate(turned === 1 ? 0 : Math.PI); c.strokeStyle = css(fg); c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.moveTo(4, -20); c.lineTo(24, 0); c.lineTo(4, 20); c.stroke(); } });
    board(k, x, y, 0, w, h, r, { frame: C.cream, two: true, hang: Math.max(0.3, top - y - h - 0.3) });
  });
  /** Picture printed on the floor of the road around s, from d0 to d1 across (metres, + = right), readable for those who arrive. */
  const floorSign = (s: number, len: number, d0: number, d1: number, r: Rect) => {
    const g = b.signs, white = col(0xffffff), n = Math.max(2, Math.round(len / 0.8)), m = 3;
    for (let i = 0; i <= n; i++) { const f = k.track.at(s + (i / n - 0.5) * len); for (let j = 0; j <= m; j++) { const t = j / m, d = d0 + (d1 - d0) * t, v = g.v(f.x + f.rx * d, f.y + 0.035, f.z + f.rz * d, 0, 1, 0, white, 1, r.u0 + (r.u1 - r.u0) * t, r.v0 + (r.v1 - r.v0) * i / n); if (i < n && j < m) { g.tri(v, v + 1, v + m + 1); g.tri(v + 1, v + m + 2, v + m + 1); } } }
  };
  /** Name of the department as a mat across the road. Moves a little so that it lies between the arrows and clear of everything one must see. */
  const mat = (u: number, name: string | ((s: number) => string), bg: number, fg: number) => {
    const L = k.track.length, step = L / Math.round(L / 15), def = k.track.def, i0 = Math.round(u * L / step);
    for (const i of [i0, i0 + 1, i0 - 1, i0 + 2]) {
      const s = i * step, near = (q: number, pad: number) => Math.abs(k.track.delta(q * L, s)) < pad;
      if (near(0, 9) || k.mats.some(q => Math.abs(k.track.delta(q, s)) < 7) || def.boxes.some(q => near(q, 7)) || def.goods.some(q => near(q.u, 5)) || def.features.some(f => { const e = k.track.delta(f.u * L, s); return e > -5 && e < ('len' in f ? f.len : 2) + 5; })) continue;
      const text = typeof name === 'string' ? name : name(s), r = a.rect('mat' + text, 400, 170, (c, w, h) => { c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4); c.strokeStyle = css(fg); c.lineWidth = 7; c.setLineDash([22, 12]); rr(c, 12, 12, w - 24, h - 24, 16); c.stroke(); c.fillStyle = css(fg); fitText(c, text, w / 2, h * 0.54, w - 56, 104); });
      floorSign(s, 5.4, -5.4, 5.4, r); k.mats.push(s); return;
    }
  };
  /** Gate across the road into the next part of the store. The text keeps to the middle. */
  const gate = (u: number, text: string, sub: string, bg: number, y = 5.7, h = 2.4) => over(u, hw => {
    const w = hw + 1.6; for (const s of [-1, 1]) { b.box(s * w, 0, 0, 1, y + h, 1, bg, { b: 0 }); for (let i = 0; i < 3; i++) b.box(s * w, 1 + i * 1.6, 0, 1.06, 0.5, 1.06, C.cream, { b: 0 }); b.shadow(s * w, 0, 1.6, 1.6); }
    b.box(0, y, 0, w * 2 + 1, h, 0.9, bg, { b: 0.12 }); b.box(0, y - 0.12, 0, w * 2, 0.16, 1, C.cream, { b: 0 });
    const r = a.rect('gate' + text, 560, 150, (c, W, H) => { c.fillStyle = css(bg); c.fillRect(-2, -2, W + 4, H + 4); c.fillStyle = css(C.cream); fitText(c, text, W / 2, H * .4, W - 12, 108); c.globalAlpha = 0.9; fitText(c, sub, W / 2, H * .84, W - 12, 34, 800); }), q = Math.min(8.6, h * r.a * 0.97);
    b.sign(0.4, y + h / 2, 0.47, q, q / r.a, r);
  });
  /** Free floor beside the road at u: reserves it and draws the thing there, facing the road. */
  const put = (u: number, side: number, m: Module, gap = 0.4, scale = 1, slack = 4, turn_ = 0) => {
    const p: Spot | null = k.place.beside(u * k.track.length, side, (turn_ ? m.d : m.w) * scale, (turn_ ? m.w : m.d) * scale, gap, slack); if (!p) return false;
    b.at(p.x, p.y, p.z, p.ry + turn_, () => m.draw(p), scale); return true;
  };
  return { priceTag, sofa, table, chair, shelf, picture, pendant, room, pencils, bag, bags, infoDesk, mapBoard, carts, till, queue, kiosk, giantPlate, counter, cafe, trays, bin, lampWall, plants, wares, rugs, rack, rackFace, farRack, aisle, pallet, forklift, trolleys, escalator, stairs, shaft, over, dept, mat, floorSign, gate, put, visitor };
}
export type StoreKit = ReturnType<typeof storeKit>;
