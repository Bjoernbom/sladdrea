/** Golven under hjulen, ett för varje avdelning. They share one picture: every floor has a column of its own, seen from the middle of the road out to its edge and
 *  mirrored on the other side, so the whole lap is one draw call. Large shapes and soft joints: a floor must be calm forty metres away. */
import { C, type Ctx2D } from './kit';
import { BUMPER, CARPET } from './storekit';
import type { Tex, Zone } from './road';

const HALF = 7.5, W = 512, H = 1024, GUTTER = 14;   // metres from the middle to the edge; pixels of a column
interface Floor { size: number; paint: (c: Ctx2D, size: number) => void }   // painted in metres, x = 0 in the middle of the road; repeats every `size` metres along it
const pick = (a: string[], i: number, j: number) => a[(((i * 7 + j * 5 + i * j * 3) % a.length) + a.length) % a.length];
const back = (c: Ctx2D, color: string, size: number) => { c.fillStyle = color; c.fillRect(-1, 0, HALF + 2, size); };
/** Square tiles with a joint. */
const tiles = (side: number, color: (i: number, j: number) => string, joint = ''): Floor['paint'] => (c, size) => {
  for (let i = -1; i < HALF / side + 1; i++) for (let j = 0; j < Math.round(size / side); j++) { c.fillStyle = color(Math.abs(i < 0 ? -i - 1 : i), j); c.fillRect(i * side, j * side, side + 0.01, side + 0.01); if (joint) { c.strokeStyle = joint; c.lineWidth = 0.07; c.strokeRect(i * side, j * side, side, side); } }
};
const disc = (c: Ctx2D, x: number, y: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

const FLOORS = {
  /** Oak planks, laid along the way people walk. */
  oak: { size: 10, paint: (c, size) => { for (let i = -1; i < 13; i++) for (let j = -1; j < 4; j++) { const y = j * 2.5 + (i & 1 ? 1.25 : 0) + (i % 3) * 0.4, k = (j + 4) % 4; c.fillStyle = pick(['#d8a970', '#cf9e64', '#deb27b', '#c9965d'], i + 2, k); c.fillRect(i * 0.625, y, 0.625, 2.5); if (j === 3) c.fillRect(i * 0.625, y - size, 0.625, 2.5); c.fillStyle = 'rgba(110,62,24,.38)'; c.fillRect(i * 0.625, y, 0.045, 2.5); c.fillRect(i * 0.625, y, 0.625, 0.05); } } },
  /** Quilted carpet: like driving on the bed itself. */
  soft: { size: 10, paint: (c, size) => { back(c, '#d6a09d', size); c.strokeStyle = '#e6bbb4'; c.lineWidth = 0.17; c.beginPath(); for (let i = -4; i < 9; i++) { c.moveTo(i * 2.5, 0); c.lineTo(i * 2.5 + size, size); c.moveTo(i * 2.5, size); c.lineTo(i * 2.5 + size, 0); } c.stroke(); for (let i = -1; i < 7; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 === 0) disc(c, i * 1.25, j * 1.25, 0.17, '#f4d5cb'); } },
  kitchen: { size: 7.5, paint: tiles(1.875, (i, j) => ((i + j) % 2 ? '#f3e8d4' : '#8fb5a4')) },
  bath: { size: 7.5, paint: tiles(0.9375, (i, j) => pick(['#a9d3cf', '#b9dedb', '#9cc8c5', '#c6e5e1'], i, j), '#dcf0ec') },
  /** Foam tiles that hook into each other. */
  play: { size: 7.5, paint: (c, size) => { const s = 1.875, K = ['#eda98f', '#a5d3b6', '#efd08a', '#c3b0e0'], at = (i: number, j: number) => K[(((i < 0 ? 0 : i) + (j % 4) * 2 + (j % 4 >> 1)) % 4)]; for (let i = -1; i < 5; i++) for (let j = 0; j < 4; j++) { c.fillStyle = at(i, j); c.fillRect(i * s, j * s, s + 0.01, s + 0.01); } for (let i = -1; i < 5; i++) for (let j = 0; j < 5; j++) { disc(c, i * s + s / 2, j * s + 0.13, 0.25, at(i, (j + 3) % 4)); if (j < 4) disc(c, (i + 1) * s + 0.13, j * s + s / 2, 0.25, at(i, j)); } void size; } },
  /** Herringbone in a darker wood. */
  dining: { size: 10, paint: (c, size) => { const s = 1.25, h = 0.625; for (let i = -1; i < 7; i++) for (let j = -3; j < 19; j++) { const y = j * h, up = i & 1 ? s : 0, dn = i & 1 ? 0 : s; c.fillStyle = pick(['#a9674c', '#b77457', '#9d5d45'], i + 1, (j + 16) % 16); c.beginPath(); c.moveTo(i * s, y + up); c.lineTo((i + 1) * s, y + dn); c.lineTo((i + 1) * s, y + dn + h); c.lineTo(i * s, y + up + h); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,26,24,.35)'; c.lineWidth = 0.05; c.stroke(); } void size; } },
  /** Self-serve: worn concrete and a painted bay for every trolley. */
  bays: { size: 10, paint: (c, size) => { back(c, '#a4a7bb', size); for (const [x, y, r] of [[1.4, 2.2, 1], [3.6, 7.4, 1.3], [5.9, 3, 0.9], [2.5, 5, 0.6]]) disc(c, x, y, r, '#abaec2'); c.fillStyle = '#8f92a9'; c.fillRect(-1, 0, 10, 0.07); c.fillRect(-1, 5, 10, 0.07); c.fillStyle = 'rgba(60,58,96,.13)'; c.fillRect(1.3, 0, 0.28, size); c.fillRect(2.9, 0, 0.28, size); c.fillStyle = '#f4e8d2'; for (const y of [0.4, 5.4]) c.fillRect(4.7, y, 2.8, 0.24); c.fillRect(4.7, 0.4, 0.24, 3.4); c.fillRect(4.7, 5.4, 0.24, 3.4); } },
  /** Lamps: a dark carpet with a pool of light under each one. */
  dusk: { size: 10, paint: (c, size) => { back(c, '#4d3a63', size); for (const [x, y] of [[2.4, 2.5], [5.9, 7.5], [2.4, 12.5], [5.9, -2.5]]) { disc(c, x, y, 1.75, '#5d4570'); disc(c, x, y, 1.35, '#7a5b7c'); disc(c, x, y, 0.85, '#a9826f'); } } },
} satisfies Record<string, Floor>;
export type FloorKind = keyof typeof FLOORS;
const KINDS = Object.keys(FLOORS) as FloorKind[];

const SHEET: Tex = { size: 1, pw: W * KINDS.length, px: H, draw: (c, w, h) => KINDS.forEach((kind, i) => {
  const { size, paint } = FLOORS[kind] as Floor, cw = w / KINDS.length, g = GUTTER * cw / W;
  c.save(); c.beginPath(); c.rect(i * cw, 0, cw, h); c.clip(); c.translate(i * cw + g, 0); c.scale((cw - g * 2) / HALF, h / size); paint(c, size); c.restore();
}) };
export const floor = (kind: FloorKind): Tex => FLOOR[kind];
const FLOOR = Object.fromEntries(KINDS.map((kind, i) => [kind, { size: FLOORS[kind].size, draw: () => {}, sheet: SHEET, part: [(i + GUTTER / W) / KINDS.length, (i + 1 - GUTTER / W) / KINDS.length] }])) as unknown as Record<FloorKind, Tex>;

/** The look of a room from u on: a floor, and a wall in the colour of the room. Edge and shoulder are the same all the way, they tell where it gets slow. */
export const room = (u: number, kind: FloorKind, accent: number, o: Partial<Zone> = {}): Zone => ({ u, road: FLOOR[kind], shoulder: CARPET, edge: C.cream, arrow: ['kitchen', 'bath', 'play'].includes(kind) ? C.plum : 0xffffff, curb: [C.tomato, C.cream], wall: { ...BUMPER, colors: [accent, C.cream] }, spot: 0xfff0d0, ...o });
