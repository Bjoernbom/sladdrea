/** Självplocket: racks to the ceiling and a mezzanine. */
import { C, css, fitText, mix } from './kit';
import { along, board, fill, lineRoad, openAbove, outerWalls, speckle } from './common';
import { mover } from './props';
import type { Theme } from './road';

const TONES = [C.kraft, 0xd8ab7a, 0xb98655, 0xe3bd8e, 0xa87848];

export const warehouse: Theme = {
  sky: 0x8d93b8, near: 50, far: 210,
  hemi: [0xe9ecff, 0x8a7f92, 1.9], sun: [0xfff2dd, 1.35, -0.35, 1, 0.3],
  floor: { size: 12, draw: (c, w, h) => { c.fillStyle = '#7d8096'; c.fillRect(0, 0, w, h); speckle(c, w, h, 300, ['#868aa1', '#74778d', '#8c90a6'], 24); c.strokeStyle = '#696c82'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); } },
  road: { size: 10, draw: (c, w, h) => { c.fillStyle = '#a4a7bb'; c.fillRect(0, 0, w, h); speckle(c, w, h, 260, ['#adb0c4', '#999cb1', '#b3b6c9'], 26); c.strokeStyle = '#8b8ea5'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(60,58,96,.13)'; c.lineWidth = 15; c.beginPath(); for (const x of [.2, .33, .68, .81]) { c.moveTo(w * x, 0); c.bezierCurveTo(w * (x + .02), h * .3, w * (x - .02), h * .7, w * x, h); } c.stroke(); } },
  shoulder: { size: 1.6, draw: (c, w, h) => { c.fillStyle = css(C.mustard); c.fillRect(0, 0, w, h); c.fillStyle = css(C.plum); for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * w, h); c.lineTo(i * w + w / 2, h); c.lineTo(i * w + w * 1.5, 0); c.lineTo(i * w + w, 0); c.fill(); } } },
  edge: C.white, arrow: 0xffffff, curb: [C.tomato, C.white],
  wall: { profile: [[0, 0], [0, 0.22], [0.1, 0.28], [0.02, 0.42], [-0.04, 0.6], [0.02, 0.8], [0.16, 0.86], [0.24, 0.8], [0.24, 0]], colors: [C.tomato, C.tomato, 0xf2784f], seg: 2 },
  slab: 0x5b4a78, pillar: 0x6d5a94, slip: 'gravy', slow: 'rug', shadow: 0.6,
  ceiling: { y: 19, tex: { size: 14, draw: (c, w, h) => { c.fillStyle = '#4b4a69'; c.fillRect(0, 0, w, h); c.fillStyle = '#43425f'; for (let i = 0; i < 16; i += 2) c.fillRect(0, i * h / 16, w, h / 16); c.fillStyle = '#5f5e80'; c.fillRect(0, 0, 26, h); c.fillRect(0, 0, w, 20); c.fillStyle = '#f3f2ff'; c.fillRect(w * .47, h * .18, w * .1, h * .64); } } },
  stickers: [[0.022, 'GÅNG 1 AV 42'], [0.415, 'LYFT MED BENEN'], [0.965, 'KVITTO, TACK']],
  decorate(k) {
    const { b, a, rnd } = k, up = C.plum, beam = C.tomato;
    // flat picture of a full rack for the rows behind
    const face = a.rect('rackface', 512, 640, (c, w, h) => {
      c.fillStyle = '#4a3a55'; c.fillRect(-2, -2, w + 4, h + 4);
      for (let l = 0; l < 5; l++) { const y = h - l * h / 5; let x = 14; let i = l * 3; while (x < w - 60) { const bw = 56 + (i * 37) % 60, bh = 60 + (i * 53) % 50; c.fillStyle = css(TONES[i % 5]); c.fillRect(x, y - 14 - bh, bw, bh); c.fillStyle = i % 3 ? css(C.cream) : css(C.tomato); c.fillRect(x + bw / 2 - 6, y - 14 - bh, 12, bh); c.fillStyle = 'rgba(40,10,60,.25)'; c.fillRect(x + bw - 5, y - 14 - bh, 5, bh); x += bw + 6; i++; } c.fillStyle = css(C.tomato); c.fillRect(0, y - 14, w, 14); }
      c.fillStyle = css(C.plum); c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h);
    });
    const labels = ['HYLLDA', 'PLATTAN', 'SKRUV ×200', 'KANTIG', 'BRÄDOLF', 'LÅDBERT', 'RESTDEL', 'VÄNSTERBEN'].map((t, i) => a.rect('lab' + t, 192, 96, (c, w, h) => { c.fillStyle = css(TONES[i % 5]); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.plum); fitText(c, t, w / 2, h * .36, w - 20, 40); c.fillRect(20, h * .62, w * .4, 8); c.fillRect(20, h * .76, w * .28, 8); c.fillRect(w * .66, h * .6, w * .22, h * .26); }));
    let bay = 0;
    const rack = (w: number, d: number, levels: number, lh: number) => {
      b.shadow(0, 0, w, d);
      for (const s of [-1, 1]) for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) b.box(s * (w / 2 - 0.09), 0, z, 0.18, levels * lh + 1.2, 0.16, up, { b: 0, k: 1 });
      for (let l = 0; l < levels; l++) {
        const y = l * lh;
        if (l) { b.box(0, y - 0.2, d / 2 - 0.05, w - 0.1, 0.2, 0.12, beam, { b: 0 }); b.box(0, y - 0.08, 0, w - 0.2, 0.06, d - 0.2, 0x6d5a80, { b: 0 }); }
        if (l === 0) for (const q of [-w / 4, w / 4]) b.box(q, 0, 0, w / 2 - 0.4, 0.14, d - 0.3, C.wood, { b: 0 });
        let x = -w / 2 + 0.25;
        while (x < w / 2 - 0.8) {
          const bw = Math.min(rnd.r(1.05, 2.6), w / 2 - 0.2 - x), bh = rnd.r(0.9, lh - 0.55), t = rnd.pick(TONES), y0 = y + (l ? 0 : 0.14);
          if (rnd.chance(0.9)) {
            const cx = x + bw / 2, bd = d - rnd.r(0.3, 0.7);
            b.box(cx, y0, 0, bw - 0.08, bh, bd, l === 0 ? mix(t, C.cream, 0.1) : t, { b: 0 });
            if (rnd.chance(0.5)) b.box(cx, y0, 0, 0.16, bh + 0.02, bd + 0.02, rnd.pick([C.tomato, C.cream, C.mint]), { b: 0 });
            else if (l < 3 && bw > 1.2) b.sign(cx, y0 + bh * 0.55, bd / 2, Math.min(1.3, bw * 0.8), Math.min(1.3, bw * 0.8) / 2, labels[(bay + l) % labels.length], { k: 0.9 });
          }
          x += bw;
        }
      }
    };
    const NUMS = [3, 7, 12, 17, 21, 26, 34, 42];
    const aisle = (i: number, big: boolean) => { const n = NUMS[i % 8]; return a.rect(`gang${n}${big}`, 224, 224, (c, w, h) => { c.fillStyle = css(big ? C.tomato : C.plum); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.cream); fitText(c, 'GÅNG', w / 2, h * .2, w - 40, 56); fitText(c, String(n), w / 2, h * .62, w - 30, 160); }); };
    lineRoad(k, 0.45, [0.05, 0.12], (_s, _side, y) => {
      const n = ++bay;
      if (rnd.chance(0.14) && y < 0.3) return { w: 3.2, d: 2.6, draw: () => { // pallets on the floor
        b.shadow(0, 0, 2.6, 2);
        for (let i = 0; i < 3; i++) b.box(0, i * 0.18, 0, 2.2, 0.12, 1.8, i % 2 ? C.oak : C.wood, { ry: i * 0.04, b: 0 });
        for (let i = 0; i < 5; i++) b.box(0, 0.54 + i * 0.3, 0, 2 - i * 0.12, 0.28, 1.6 - i * 0.1, TONES[i % 5], { ry: (i % 3 - 1) * 0.05, b: 0.04 });
        b.box(0, 0.54, 0, 0.22, 1.24, 1.64, C.tomato, { b: 0 });
      } };
      if (rnd.chance(0.05) && y < 0.3) return { w: 3.4, d: 4, draw: () => b.at(0, 0, 0, 0.5, () => mover(b, a, 'forklift', 1.5)) };
      return { w: 6, d: 2.5, draw: p => b.at(0, -p.y, 0, 0, () => {
        rack(6, 2.5, y > 3 ? 6 : 5, 2.35);
        if (n % 3 === 0) { // blade sign sticking out from the upright
          b.box(-2.95, p.y + 3.5, 1.5, 0.12, 1.25, 1.1, C.plum, { b: 0 }); const r = aisle(n / 3, n % 2 === 0);
          b.sign(-2.89, p.y + 4.125, 1.5, 1, 1.15, r, { ry: Math.PI / 2 }); b.sign(-3.01, p.y + 4.125, 1.5, 1, 1.15, r, { ry: -Math.PI / 2 });
        }
      }) };
    }, 3);
    fill(k, 8.5, 2, 34, 7.6, 3, () => { b.box(0, 0, 0, 7.6, 11, 2.6, 0x54425f, { b: 0 }); for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => b.sign(0, 5.5, 1.31, 7.6, 11, face, { k: 0.8 })); });
        along(k, 44, 16, (i, s, hw) => { if (openAbove(k, s)) board(k, i % 2 ? hw * 0.5 : -hw * 0.5, 7.2, 0, 3.6, 3.6, aisle(i, true), { frame: C.cream, two: true, hang: 3 }); });
    along(k, 17, 5, (_i, s, hw, y) => {
      if (!openAbove(k, s)) return;
      const h = Math.min(11, 17.5 - y);
      b.lathe(0, h, 0, [[1.1, 0], [0.7, 0.7], [0.3, 1.1], [0, 1.1]], 12, C.plum); b.lathe(0, h, 0, [[0, 0], [1.05, 0]], 12, 0xfff6de, { glow: true }); b.box(0, h + 1, 0, 0.08, 18 - y - h, 0.08, C.plum, { b: 0 }); b.pool(0, 0, hw * 0.95, 0xfff0d0, 0.17, 0.035);
    });
    along(k, 22, 12, (_i, s, hw, y) => { if (openAbove(k, s)) { b.box(0, 17.3 - y, 0, hw * 2 + 26, 0.35, 0.5, 0x7a78a0, { b: 0 }); b.box(0, 18.5 - y, 0, hw * 2 + 26, 0.3, 0.5, 0x7a78a0, { b: 0 }); } });
    outerWalls(k, 38, 19, 0x6d6c90, 0x9a9cc0, C.tomato);
  },
};
