/** Självplocket: racks to the ceiling and a mezzanine. */
import { C } from './kit';
import { along, board, fill, inJump, lineRoad, openAbove, outerWalls, speckle } from './common';
import type { Theme } from './road';
import { CONCRETE, HAZARD, LOWCEIL, PLANKS, STEELRAIL, edges, squares, storeKit } from './storekit';

const H = 7, ROOF = 21, AREA = { x0: 92, x1: 112, z0: 8, z1: 56 };
const cell = (x: number, z: number) => x > AREA.x0 && x < AREA.x1 && z > AREA.z0 && z < AREA.z1;

export const warehouse: Theme = {
  sky: 0x8d93b8, near: 45, far: 116,
  hemi: [0xe9ecff, 0x8a7f92, 1.9], sun: [0xfff2dd, 1.35, -0.35, 1, 0.3],
  floor: { size: 12, draw: (c, w, h) => { c.fillStyle = '#7d8096'; c.fillRect(0, 0, w, h); speckle(c, w, h, 300, ['#868aa1', '#74778d', '#8c90a6'], 24); c.strokeStyle = '#696c82'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); } },
  road: CONCRETE, shoulder: HAZARD,
  edge: C.white, arrow: 0xffffff, curb: [C.tomato, C.white],
  wall: STEELRAIL,
  slab: 0x5b4a78, pillar: 0x6d5a94, slip: 'gravy', slow: 'rug', shadow: 0.6,
  ceiling: { y: ROOF, tex: { size: 14, draw: (c, w, h) => { c.fillStyle = '#4b4a69'; c.fillRect(0, 0, w, h); c.fillStyle = '#43425f'; for (let i = 0; i < 16; i += 2) c.fillRect(0, i * h / 16, w, h / 16); c.fillStyle = '#5f5e80'; c.fillRect(0, 0, 26, h); c.fillRect(0, 0, w, 20); c.fillStyle = '#f3f2ff'; c.fillRect(w * .47, h * .18, w * .1, h * .64); } } },
  stickers: [[0.022, 'GÅNG 1 AV 42'], [0.415, 'LYFT MED BENEN'], [0.965, 'KVITTO, TACK']],
  storeys: true, deck: (x, z, y) => y > H - 0.4 && cell(x, z),
  lod: 40,
  decorate(k) {
    const { b, track, place } = k, L = track.length, kit = storeKit(k), { put, gate, dept } = kit; kit.rackFace();
    place.allow = (x, z, y) => (y < 4 ? track.clearance(x, z, H) > 0.4 : cell(x, z));   // tall racks never reach up through the bridge
    // the small-parts floor: a steel mezzanine beside the bridge
    squares(k, AREA, PLANKS, H - 0.05, true, false, cell); squares(k, AREA, LOWCEIL, H - 0.6, false, true, cell); edges(k, { x0: AREA.x0 - 4, x1: AREA.x1 + 4, z0: AREA.z0 - 4, z1: AREA.z1 + 4 }, H, cell);
    for (const x of [AREA.x0 + 1, AREA.x1 - 1]) for (let z = AREA.z0 + 1; z < AREA.z1; z += 11) if (place.take(x, z, 0, 1, 1, 0.1, 0)) b.at(x, 0, z, 0, () => { b.box(0, 0, 0, 0.6, H - 0.6, 0.6, C.plum, { b: 0 }); b.box(0, 0, 0, 0.7, 1.2, 0.7, C.tomato, { b: 0 }); });
    for (const z of [AREA.z0 + 4, AREA.z1 - 4, AREA.z1 - 9]) for (const x of [AREA.x0 + 5, AREA.x1 - 6]) if (place.take(x, z, 0, 6.8, 2.2, 0.5, H)) b.at(x, H, z, 0, () => kit.rack(6.6, 1.9, 2, 2));
    // signs and the things every such hall has
    gate(0.034, 'SJÄLVPLOCK', 'BÄR INTE ENSAM. BE NÅGON ANNAN BÄRA.', C.plum); dept(0.5, 'SKRUV & SMÅTT', C.mint, C.plum, { top: 13 }); if (!inJump(k, 0.93 * L)) dept(0.93, 'TILL KASSORNA', C.tomato, C.cream, { top: 13 });
    put(0.012, 1, kit.infoDesk, 0.4, 1.4); put(0.022, -1, kit.pencils, 0.3, 1.5); put(0.985, -1, kit.trolleys, 0.4, 1.4); put(0.05, 1, kit.trolleys, 0.4, 1.4); put(0.955, 1, kit.bags, 0.3, 1.5);
    for (const [u, s] of [[0.105, 1], [0.205, -1], [0.43, -1], [0.455, -1], [0.9, -1]]) put(u, s, kit.forklift, 0.4, 1.15);
    for (const [u, t] of [[0.2, 'GÅNG 12'], [0.38, 'GÅNG 21'], [0.52, 'GÅNG 34'], [0.7, 'PLAN 2'], [0.945, 'KASSOR']] as const) kit.mat(u, t, t[0] === 'K' ? C.tomato : C.plum, C.cream);
    let n = 0;
    k.crew();
    lineRoad(k, 0.4, [0.04, 0.1], (_s, _side, y) => {
      n++; if (n % 8 === 0 && y < 0.3) return { ...kit.pallet, w: 4.6, d: 3.8, draw: p => b.at(0, 0, 0, 0, () => kit.pallet.draw(p), 1.45) };
      if (y > 0.3 && y < H - 0.05 || y > 4) return null;
      const m = n; return { w: 6, d: 2.5, draw: () => { kit.rack(6, 2.5, 6, 2.5); if (m % 3 === 0) { const r = kit.aisle(m / 3, m % 2 === 0); b.box(-2.95, 3.5, 1.5, 0.12, 1.25, 1.1, C.plum, { b: 0 }); for (const s of [1, -1]) b.sign(-2.95 + s * 0.065, 4.125, 1.5, 1, 1.15, r, { ry: s * Math.PI / 2 }); } } };
    }, 3);
    fill(k, 8.2, 1.6, 34, 7.6, 2.8, (x, z) => (cell(x, z) || cell(x + 4, z) || cell(x - 4, z) ? kit.farRack(7.6, 4.6, 2.6) : kit.farRack(7.6, 14, 2.6, Math.abs(Math.round(z / 8.2)))));
    along(k, 44, 16, (i, s, hw) => { if (openAbove(k, s)) board(k, i % 2 ? hw * 0.16 : -hw * 0.02, 5.3, 0, 3.4, 3.4, kit.aisle(i, true), { frame: C.cream, two: true, hang: 5 }); });
    along(k, 17, 5, (_i, s, hw, y) => {
      if (!openAbove(k, s)) return;
      const h = Math.min(12, 18.5 - y);
      b.lathe(0, h, 0, [[1.1, 0], [0.7, 0.7], [0.3, 1.1], [0, 1.1]], 12, C.plum); b.lathe(0, h, 0, [[0, 0], [1.05, 0]], 12, 0xfff6de, { glow: true }); b.box(0, h + 1, 0, 0.08, ROOF - 1 - y - h, 0.08, C.plum, { b: 0 }); b.pool(0, 0, hw * 0.95, 0xfff0d0, 0.17, 0.035);
    });
    along(k, 22, 12, (_i, s, hw, y) => { if (openAbove(k, s)) for (const h of [ROOF - 1.7, ROOF - 0.5]) b.box(0, h - y, 0, hw * 2 + 26, 0.33, 0.5, 0x7a78a0, { b: 0 }); });
    outerWalls(k, 38, ROOF, 0x6d6c90, 0x9a9cc0, C.tomato);
  },
};
