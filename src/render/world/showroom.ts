/** Visningsrundan: the showroom. Furnished rooms on both sides of the grey path, and a mezzanine for those who missed something. */
import { nearStore, storeMark } from './near-store';
import { C } from './kit';
import { along, inJump, lineRoad, outerWalls } from './common';
import { potPlant } from './props';
import type { Theme } from './road';
import { BUMPER, CARPET, FAB, PATH, PLANKS, WALLS, edges, squares, storeKit } from './storekit';

const H = 5, ROOF = 15.5, AREA = { x0: 124, x1: 256, z0: -92, z1: 148 };   // the mezzanine covers the far end of the house
const cell = (x: number, z: number) => x > AREA.x0 && x < AREA.x1 && z > AREA.z0 && z < AREA.z1;

export const showroom: Theme = {
  sky: 0xf0d2b4, near: 45, far: 165,
  hemi: [0xfff0dc, 0xc98d6a, 1.95], sun: [0xffe2b8, 1.5, 0.4, 1, -0.5],
  floor: PLANKS, road: PATH, shoulder: CARPET, spot: 0xfff0d0,
  edge: C.cream, arrow: 0xffffff, curb: [C.tomato, C.cream], wall: BUMPER,
  slab: C.cream, pillar: C.cream, slip: 'gravy', slow: 'rug', shadow: 0.55, storeys: true,
  ceiling: { y: ROOF, tex: { size: 9, draw: (c, w, h) => { c.fillStyle = '#6a4560'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a5270'; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#5a3852'; for (let i = 1; i < 4; i++) { c.fillRect(i * w / 4 - 5, 0, 10, h); c.fillRect(0, i * h / 4 - 5, w, 10); } c.fillStyle = '#ffe9c4'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.beginPath(); c.arc(x * w + w / 8, y * h + h / 8, 26, 0, 7); c.fill(); } } } },
  stickers: [[0.02, 'FÖLJ PILARNA'], [0.885, 'SNART FRAMME*']],
  deck: (x, z, y) => y > H - 0.4 && cell(x, z),
  lod: 40, mark: storeMark,
  decorate(k) {
    const { b, rnd, track, place } = k, L = track.length, kit = storeKit(k), { put, dept, gate } = kit;
    place.allow = (x, z, y) => (y > 2.5 ? cell(x, z) : x < AREA.x0 - 0.5);
    squares(k, AREA, PLANKS, H - 0.05, true, false, cell); edges(k, { ...AREA, x0: AREA.x0 - 4 }, H, cell, 0x8fc9b4);
    // on the way
    gate(0.03, 'UTSTÄLLNINGEN', 'FÖLJ PILARNA, ALLIHOP', C.plum); gate(0.325, 'ÖVRE PLANET', 'MER AV SAMMA, FAST HÖGRE UPP', 0x2f7f72);
    const D: [number, string, number, number][] = [[0.075, 'SOFFOR', C.tomato, C.cream], [0.135, 'SÄNGAR', C.violet, C.cream], [0.2, 'KÖK', 0x2f7f72, C.cream], [0.26, 'BELYSNING', C.mustard, C.plum], [0.4, 'BARN', C.mint, C.plum], [0.47, 'MATPLATS', C.coral, C.plum], [0.54, 'ÅNGRA DIG HÄR', C.plum, C.cream], [0.6, 'FÖRVARING', C.tomato, C.cream], [0.735, 'SPEGLAR', C.violet, C.cream], [0.9, 'UTGÅNG? NEJ.', C.tomato, C.cream]];
    for (const [u, t, bg, fg] of D) if (!inJump(k, u * L)) dept(u, t, bg, fg, { top: ROOF - track.at(u * L).y }); dept(0.168, 'GENVÄG (LÄNGRE)', C.mint, C.plum, { x: 5.4, w: 5, arrow: 1, top: ROOF });
    for (const [u, t, bg, fg] of [[0.09, 'SOFFOR', C.tomato, C.cream], [0.15, 'SÄNGAR', C.violet, C.cream], [0.215, 'KÖK', 0x2f7f72, C.cream], [0.285, 'LAMPOR', C.mustard, C.plum], [0.41, 'BARN', C.mint, C.plum], [0.485, 'MATPLATS', C.coral, C.plum], [0.62, 'FÖRVARING', C.tomato, C.cream], [0.75, 'SPEGLAR', C.violet, C.cream], [0.92, 'UTGÅNG? NEJ.', C.plum, C.cream]] as const) kit.mat(u, t, bg, fg);
    put(0.012, 1, kit.pencils, 0.3, 1.5); put(0.02, -1, kit.bags, 0.3, 1.5); put(0.04, 1, kit.mapBoard, 0.3, 1.5); put(0.045, -1, kit.infoDesk, 0.4, 1.4); put(0.985, 1, kit.carts(8, 3), 0.4, 1.25); put(0.97, -1, kit.carts(8, 3), 0.4, 1.25); put(0.25, 1, kit.lampWall, 0.4, 1.35); put(0.265, -1, kit.lampWall, 0.4, 1.35); put(0.56, 1, kit.infoDesk, 0.4, 1.4);
    let n = 0;
    nearStore(k, kit); k.crew();
    lineRoad(k, 0.35, [0.2, 0.6], (_s, _side, y) => { n++; if (y > 0.05 && y < H - 0.05) return null; return n % 6 === 0 ? { w: 3, d: 1.8, draw: p => (n % 4 ? kit.pencils : kit.bags).draw(p) } : n % 11 === 0 ? { w: 2.2, d: 2.2, draw: () => { b.shadow(0, 0, 1.8, 1.8); potPlant(b, 0, 0, 1.8, rnd.pick(FAB)); } } : kit.room(); }, 2.5, 1.5);
    // stairs up to the mezzanine, where nobody is driving
    for (const z of [8, 78]) if (place.take(AREA.x0 - 5.5, z, Math.PI / 2, 7, 10.5, 0.4, 0)) b.at(AREA.x0 - 11, 0, z, Math.PI / 2, () => (z > 20 ? kit.stairs(6, 11, H) : [-1.6, 1.6].forEach(x => b.at(x, 0, 0, 0, () => kit.escalator(2.2, 11, H)))));
    // partition walls further in
    const q = track.bounds; for (let x = q.minX - 26; x < q.maxX + 28; x += 10) for (let z = q.minZ - 26; z < q.maxZ + 28; z += 9.5) { const y = cell(x, z) ? H : 0, ry = rnd.chance(0.5) ? 0 : Math.PI / 2; if (!place.take(x, z, ry, 7, 1.4, 1.6, y)) continue; b.at(x, y, z, ry, () => { b.box(0, 0, 0, 7, rnd.r(4.2, 5), 0.4, rnd.pick(WALLS), { b: 0 }); for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => { kit.picture(-1, 1.8, 0.24, Math.floor(rnd() * 6)); kit.picture(0.6, 1.8, 0.24, Math.floor(rnd() * 6)); }); }); }
    along(k, 24, 9, (i, _s, hw, y) => { for (const s of [-1, 1]) kit.pendant(s * (hw + 0.4), 6.6 + ((i + (s > 0 ? 1 : 0)) % 3) * 0.5, 0, FAB[(i + (s > 0 ? 2 : 0)) % 5], 1.05, ROOF - y - 7); });
    along(k, 14, 3, (_i, _s, hw, y) => b.box(0, ROOF - 0.9 - y, 0, hw * 2 + 14, 0.45, 0.4, 0x8a5f80, { b: 0 }));
    outerWalls(k, 32, ROOF + 0.1, 0xf0c39a, 0xf7dcbc, C.tomato);
  },
};
