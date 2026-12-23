/** Bollhavet: soft blocks, ball pits, slides and arches. */
import { C, mix, type Spot } from './kit';
import { inJump, along, board, fill, lineRoad, openAbove, outerWalls, speckle, type Module } from './common';
import { BALL_COLORS, type Theme } from './road';

const SOFT = [C.tomato, C.mint, C.violet, C.mustard, C.coral, 0x6fe3c4, 0xb794ff];

export const playland: Theme = {
  sky: 0xbfa8f2, near: 55, far: 215,
  hemi: [0xffffff, 0xb79ae0, 2.0], sun: [0xfff3e0, 1.4, 0.45, 1, 0.35],
  floor: { size: 8, draw: (c, w, h) => { // interlocking foam tiles
    const p = ['#5cc7a6', '#6fd6b6']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = p[(i + j) % 2]; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = p[(i + j) % 2]; for (const q of [.25, .75]) { c.beginPath(); c.arc((i + 1) * w / 4 - 1, (j + q) * h / 4, 13, 0, 7); c.fill(); c.beginPath(); c.arc((i + q) * w / 4, (j + 1) * h / 4 - 1, 13, 0, 7); c.fill(); } }
  } },
  road: { size: 7.5, draw: (c, w, h) => { c.fillStyle = '#f6ead9'; c.fillRect(0, 0, w, h); speckle(c, w, h, 160, ['#f1e2d0', '#fdf6ea'], 24); c.fillStyle = '#eddcca'; c.fillRect(0, 0, w, 8); for (let i = 0; i < 9; i++) { c.fillStyle = ['rgba(155,107,255,.20)', 'rgba(62,214,168,.24)', 'rgba(255,138,107,.22)'][i % 3]; c.beginPath(); c.arc((i * 181 + 60) % w, (i * 113 + 50) % h, 26, 0, 7); c.fill(); } } },
  shoulder: { size: 2, draw: (c, w, h) => { c.fillStyle = '#8a5ff0'; c.fillRect(0, 0, w, h); c.fillStyle = '#9b72fb'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(i * w / 2 + 14, j * h / 2 + 14, w / 2 - 28, h / 2 - 28, 40); c.fill(); } } },
  edge: C.tomato, arrow: C.violet, curb: [C.tomato, C.cream],
  wall: { profile: [[0.1, 0], [-0.08, 0.2], [-0.1, 0.45], [0.02, 0.7], [0.25, 0.82], [0.48, 0.7], [0.6, 0.45], [0.56, 0]], colors: [C.tomato, C.mustard, C.mint, C.violet, C.coral], seg: 3 },
  slab: 0x7a52d8, pillar: C.mustard, slip: 'gravy', slow: 'balls', shadow: 0.4,
  ceiling: { y: 25, tex: { size: 16, draw: (c, w, h) => { c.fillStyle = '#8e78cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a85da'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4 + 12, 0, w / 4 - 24, h); c.fillStyle = '#fff6e6'; for (const [x, y] of [[.125, .3], [.625, .8]]) { c.beginPath(); c.arc(x * w, y * h, 34, 0, 7); c.fill(); } } } },
  stickers: [[0.02, 'SKOR AV. HJULEN PÅ.'], [0.463, 'KALLE, DIN MAMMA VÄNTAR'], [0.975, 'MAX 3 ÅR']],
  lod: 36,
  decorate(k) {
    const { b, a, rnd, balls } = k, y0 = 0;
    const pick = () => rnd.pick(SOFT);
    const arch = (r: number, z: number, y: number, bands: number[], t: number, seg = 14) => bands.forEach((c, j) => { const q = r + j * t * 1.9, pts: number[][] = []; for (let i = 0; i <= seg; i++) { const e = i / seg * Math.PI; pts.push([Math.cos(e) * q, y + Math.sin(e) * q, z]); } b.tube(pts, t, c, r > 3 ? 7 : 5); });
    const heap = (x: number, z: number, w: number, d: number, y: number) => { for (let i = -w / 2 + 0.4; i < w / 2 - 0.2; i += 0.9) for (let j = -d / 2 + 0.4; j < d / 2 - 0.2; j += 0.9) balls.push({ x: x + i, y: y + rnd.r(-0.05, 0.2), z: z + j, r: 0.53, c: rnd.pick(BALL_COLORS) }); };
    const pit = (w: number, d: number) => (p: Spot) => {
      b.shadow(0, 0, w, d); const c = pick();
      for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.3), 0, 0, 0.6, 1.1, d, c, { b: 0.2 }); b.box(0, 0, s * (d / 2 - 0.3), w, 1.1, 0.6, mix(c, C.cream, 0.25), { b: 0.2 }); }
      const sn = Math.sin(p.ry), cs = Math.cos(p.ry), t0 = balls.length; heap(0, 0, w - 1.2, d - 1.2, 0.72);
      for (let i = t0; i < balls.length; i++) { const q = balls[i], x = q.x, z = q.z; q.x = p.x + x * cs + z * sn; q.z = p.z - x * sn + z * cs; q.y += p.y; }
    };
    const block = (x: number, y: number, z: number, s: number, i: number) => { const c = pick(), ry = rnd.r(-0.4, 0.4); i % 4 === 0 ? b.cyl(x, y, z, s * 0.5, s * 0.5, s, c, 14) : i % 4 === 3 ? b.prism(x, y, z, [[-s / 2, 0], [s / 2, 0], [0, s * 0.85]], s * 0.9, c, { ry }) : b.box(x, y, z, s, s, s, c, { ry, b: s * 0.12 }); };
    const letters = ['S', 'L', 'A', 'D', 'R', 'E', 'O', 'Å', 'Ä', 'Ö'];
    const letterBlock = (x: number, y: number, z: number, s: number) => { const i = Math.floor(rnd() * letters.length), c = SOFT[i % 5], ry = rnd.r(-0.3, 0.3); b.at(x, y, z, ry, () => { b.box(0, 0, 0, s, s, s, c, { b: s * 0.12 }); b.sign(0, s / 2, s / 2, s * 0.66, s * 0.66, a.board(letters[i], c, C.cream, 128, 128)); }); };
    const mods: ((lift: boolean) => Module)[] = [
      () => ({ w: 4.4, d: 3.4, draw: () => { b.shadow(0, 0, 4, 3); letterBlock(-1.1, 0, 0, 1.7); letterBlock(0.9, 0, 0.3, 1.5); block(-0.3, 1.65, 0, 1.4, Math.floor(rnd() * 4)); } }),
      () => ({ w: 6.4, d: 4.6, draw: pit(6.2, 4.4) }),
      () => ({ w: 3.4, d: 3.4, draw: () => { b.shadow(0, 0, 3, 3); b.cyl(0, 0, 0, 0.3, 0.3, 4.2, C.cream, 8); for (let i = 0; i < 5; i++) b.lathe(0, 0.05 + i * 0.75, 0, [[0.3, 0], [1.35 - i * 0.2, 0.02], [1.5 - i * 0.2, 0.36], [1.35 - i * 0.2, 0.7], [0.3, 0.72]], 8, SOFT[i], { smooth: true }); b.ball(0, 4.2, 0, 0.5, C.tomato, { seg: 10 }); } }),
      () => ({ w: 5.4, d: 2, draw: () => { b.shadow(0, 0, 5.2, 1.6); arch(0.9, 0, 0, [C.violet, C.mint, C.mustard, C.tomato], 0.24, 9); } }),
      () => ({ w: 5, d: 5, draw: p => { // spiral slide
        b.shadow(0, 0, 4.6, 4.6); b.cyl(0, y0, 0, 0.34, 0.34, 6.4, C.violet, 10); const pts: number[][] = []; for (let i = 0; i <= 20; i++) { const t = i / 20, q = t * Math.PI * 3.4; pts.push([Math.sin(q) * 1.75, 0.65 + t * 4.7, Math.cos(q) * 1.75]); }
        b.tube(pts, 0.62, p.s % 2 > 1 ? C.tomato : C.mint, 6); b.cyl(0, 5.5, 0, 2, 2, 0.24, C.mustard, 14); b.lathe(0, 7.1, 0, [[2.3, 0], [0, 1.9]], 12, C.tomato); for (let i = 0; i < 5; i++) b.cyl(Math.sin(i * 1.257) * 1.8, 5.7, Math.cos(i * 1.257) * 1.8, 0.1, 0.1, 1.45, C.cream, 6); b.ball(0, 9.1, 0, 0.3, C.mustard, { seg: 8 });
      } }),
      () => ({ w: 5, d: 3.2, draw: () => { // climbing frame with net
        b.shadow(0, 0, 4.8, 3); for (const x of [-2.2, 2.2]) for (const z of [-1.3, 1.3]) { b.cyl(x, 0, z, 0.22, 0.22, 4.4, C.mustard, 8); b.ball(x, 4.5, z, 0.34, C.tomato, { seg: 8 }); }
        for (const y of [1.5, 3]) b.box(0, y, 0, 4.4, 0.28, 2.6, y < 2 ? C.mint : C.violet, { b: 0.08 }); for (let i = 0; i < 7; i++) { b.box(-1.95 + i * 0.65, 0, 1.36, 0.06, 4.1, 0.06, C.cream, { b: 0 }); b.box(0, 0.35 + i * 0.6, 1.36, 4.3, 0.06, 0.06, C.cream, { b: 0 }); } block(-1, 3.28, 0, 0.9, 1); block(0.8, 1.78, 0, 0.9, 0);
      } }),
      () => ({ w: 3, d: 3.4, draw: () => { // rocking hedgehog
        b.shadow(0, 0, 2.6, 3); b.ball(0, 1.35, -0.2, 1.25, C.kraft, { seg: 12 }); for (let i = 0; i < 14; i++) { const u = rnd.r(0.05, 0.95), q = rnd.r(1.9, 4.4) + (rnd.chance(0.5) ? 0.4 : 0), s = Math.sqrt(1 - u * u) * 1.1; b.lathe(Math.sin(q) * s, 1.35 + u * 1.1, -0.2 + Math.cos(q) * s, [[0.24, 0], [0, 0.55]], 5, C.plum, { rx: Math.cos(q) * 0.9, rz: -Math.sin(q) * 0.9 }); }
        b.ball(0, 1.2, 0.95, 0.55, C.cream, { seg: 10 }); b.ball(0, 1.25, 1.5, 0.17, C.tomato, { seg: 8 }); for (const s of [-0.28, 0.28]) b.ball(s, 1.5, 1.32, 0.1, C.dark, { seg: 6 }); for (const s of [-0.75, 0.75]) b.box(s, 0, 0, 0.24, 0.3, 2.8, C.tomato, { b: 0.1 });
      } }),
    ];
    const dots = a.rect('dots', 256, 256, (c, w, h) => { c.fillStyle = '#5b3d7a'; c.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { c.fillStyle = '#' + BALL_COLORS[(i * 5 + j * 3 + (i * j) % 4) % 6].toString(16).padStart(6, '0'); c.beginPath(); c.arc((i + (j % 2) / 2) * w / 8.5, (j + .5) * h / 8, 17, 0, 7); c.fill(); } });
    const flatPit = () => { const c = pick(); for (const s of [-1, 1]) { b.box(s * 2.7, 0, 0, 0.6, 1.1, 6, c, { b: 0.2 }); b.box(0, 0, s * 2.7, 6, 1.1, 0.6, mix(c, C.cream, 0.25), { b: 0.2 }); } b.sign(0, 0.85, 0, 5, 5, dots, { rx: -Math.PI / 2 }); };
    let n = 0; const order = [0, 1, 4, 3, 0, 6, 1, 2, 5, 3];
    lineRoad(k, 0.5, [1, 2.6], (_s, _side, y) => {
      const m = mods[order[n++ % order.length]](y > 1);
      if (y < 0.7) return m;
      return { ...m, draw: p => { // raised play deck on foam columns
        b.box(0, -0.4, 0, m.w, 0.4, m.d, SOFT[n % 7], { b: 0.12, k: 1.3 });
        b.at(0, -p.y, 0, 0, () => { for (const x of [-m.w / 2 + 0.6, m.w / 2 - 0.6]) for (const z of [-m.d / 2 + 0.6, m.d / 2 - 0.6]) b.cyl(x, 0, z, 0.35, 0.35, p.y - 0.4, C.cream, 8, { k: 1.2 }); b.shadow(0, 0, m.w, m.d); });
        m.draw(p);
      } };
    });
    fill(k, 14, 6, 24, 6, 6, x => { Math.abs(x) % 3 > 1 ? flatPit() : mods[Math.floor(rnd() * 3) * 2](false).draw({ x: 0, z: 0, y: 0, ry: 0, s: 0, side: 1 }); });
    // rainbow arches across the road
    along(k, 88, 40, (_i, s, hw) => { if (openAbove(k, s)) arch(hw + 1.6, 0, -0.4, [C.violet, C.mint, C.mustard, C.tomato], 0.32, 18); });
    // paper stars, clouds and lamps from the ceiling
    const star: number[][] = []; for (let i = 0; i < 10; i++) { const q = i / 10 * Math.PI * 2, r = i % 2 ? 0.55 : 1.15; star.push([Math.sin(q) * r, Math.cos(q) * r]); }
    along(k, 12, 6, (i, s, hw, y) => {
      if (!openAbove(k, s) || inJump(k, s)) return;
      const x = (i % 2 ? 1 : -1) * hw * (0.35 + (i % 3) * 0.32), h = 8.2 + (i % 4) * 0.7; b.box(x, h, 0, 0.05, 25 - y - h, 0.05, C.cream, { b: 0, k: 1.2 });
      if (i % 3 === 0) { b.ball(x, h, 0, 1, C.white, { seg: 9, sy: 0.75 }); b.ball(x + 1, h - 0.1, 0, 0.7, C.white, { seg: 8, sy: 0.8 }); b.ball(x - 1, h - 0.1, 0.1, 0.75, C.white, { seg: 8, sy: 0.8 }); }
      else if (i % 3 === 1) b.prism(x, h, 0, star, 0.3, [C.mustard, C.coral, C.mint][i % 5 % 3], { rz: 0.2 }); else b.ball(x, h, 0, 0.9, [0xffe6a8, 0xffc6b0, 0xc9f7e4][i % 4 % 3], { glow: true, seg: 12 });
    });
    const T: [string, number, number][] = [['BOLLHAVET', C.tomato, C.cream], ['INGA SKOR', C.mint, C.plum], ['VEMS PAPPA?', C.mustard, C.plum], ['TYST LEK ↓', C.violet, C.cream]];
    along(k, 66, 60, (i, s, hw) => { if (!openAbove(k, s)) return; const [t, bg, fg] = T[i % 4]; board(k, (i % 2 ? 1 : -1) * hw * 0.35, 7.2, 0, 7.4, 1.9, a.board(t, bg, fg, 448, 115, fg), { frame: C.cream, two: true, hang: 5 }); });
    outerWalls(k, 34, 25, 0x7a52d8, 0xe9d9ff, C.mustard);
  },
};
