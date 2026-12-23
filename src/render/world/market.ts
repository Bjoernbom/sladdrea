/** Morfars julmarknad: blue dusk outside the store, warm stalls, straw goats and a great many small tomtar. */
import * as THREE from 'three';
import { Builder, C, css, Geo, type Spot } from './kit';
import { along, board, fill, lineRoad, speckle, type Module } from './common';
import { fir } from './props';
import type { Kit, Theme } from './road';

const RED = 0xb92a2c, PINE = 0x1f6b45, STRAW = 0xe8b84e, GINGER = 0xa8602f, GOLD = 0xffcf7a, GLOW = 0xffb45c, SNOW = 0xf1f5ff, LOG = 0x6e3d2a, COAT = 0x7d8798;
const BULBS = [0xffd27a, 0xff6a4a, 0x6ff0c6, 0xffe9bd, 0xff9ad0], KNIT = [RED, 0x2f7f72, C.violet, C.mustard, C.tomato], HAT = [0xe0392f, 0xe0392f, 0x2f8f68, 0x8a5ff0];
const STALLS: [string, 'glogg' | 'bread' | 'light' | 'knit' | 'gift' | 'wreath'][] = [['GLÖGG', 'glogg'], ['VANTAR (VÄNSTER)', 'knit'], ['PEPPARKAKOR', 'bread'], ['LJUS, NÄSTAN RAKA', 'light'], ['OKÄNT INNEHÅLL', 'gift'], ['KRANSAR', 'wreath'],
  ['SENAP, 14 SORTER', 'glogg'], ['STICKAT AV MORMOR', 'knit'], ['KNÄCK (HÅLL I PLOMBEN)', 'bread'], ['STEARIN PÅ DUK', 'light'], ['BYTESRÄTT: NEJ', 'gift'], ['GRAN PÅ RULLE', 'wreath']];

export const market: Theme = {
  sky: 0x2a5296, near: 45, far: 225,
  hemi: [0xb4ccff, 0x7f86b8, 1.6], sun: [0xffc08a, 1.25, -0.7, 0.75, 0.45],
  floor: { size: 16, draw: (c, w, h) => { c.fillStyle = '#a9c1ee'; c.fillRect(0, 0, w, h); speckle(c, w, h, 200, ['#b8cdf5', '#98b2e6', '#c6d8fa'], 40); c.fillStyle = 'rgba(240,247,255,.6)'; for (let i = 0; i < 70; i++) c.fillRect((i * 151.3) % w, (i * 83.9) % h, 3, 3); } },
  road: { size: 5, draw: (c, w, h) => { // sanded cobbles in fans, trodden warm by a thousand boots
    c.fillStyle = '#875039'; c.fillRect(0, 0, w, h); const n = 8, q = w / n;
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { c.fillStyle = ['#a5674a', '#9b5f43', '#ae7050', '#a16346'][(i * 5 + j * 3 + 40) % 4]; c.beginPath(); c.roundRect((i + (j % 2) / 2) * q + 3, j * q + 3, q - 6, q - 6, 17); c.fill(); }
    speckle(c, w, h, 40, ['#b87a58', '#8c553c'], 16);
  } },
  shoulder: { size: 6, draw: (c, w, h) => { c.fillStyle = '#d3def7'; c.fillRect(0, 0, w, h); speckle(c, w, h, 110, ['#e2eafc', '#c0cff0', '#eef3ff'], 46); c.strokeStyle = 'rgba(130,155,215,.35)'; c.lineWidth = 9; for (const x of [.3, .42, .7]) { c.beginPath(); c.moveTo(w * x, 0); c.bezierCurveTo(w * (x + .05), h * .3, w * (x - .05), h * .7, w * x, h); c.stroke(); }; } },
  edge: C.cream, arrow: 0xffe3b0, curb: [RED, 0xfff4e0],
  wall: { profile: [[0.06, 0], [-0.1, 0.36], [0.1, 0.76], [0.42, 0.84], [0.72, 0.6], [0.74, 0]], colors: [0x2a8054, 0x226f48], seg: 1 }, // one endless fir garland
  slab: LOG, pillar: LOG, slip: 'ice', slow: 'rug', shadow: 0.5,
  stickers: [[0.02, 'HEJ FRÅN MORFAR'], [0.465, 'TOMTEN SER DIG'], [0.86, 'GRÖTEN ÄR I MÅL']],
  decorate(k) {
    const { b, a, rnd, track, place } = k, q = track.bounds, mx = (q.minX + q.maxX) / 2, mz = (q.minZ + q.maxZ) / 2;
    const bulb = (x: number, y: number, z: number, r: number, c: number, o = b, seg = 4) => o.lathe(x, y, z, [[0, -r], [r, 0], [0, r * 1.15]], seg, c, { glow: true }); // two cones: there are thousands
    const pipe = (o: Builder, x: number, y: number, z: number, r: number, h: number, c: number, seg: number, rx = 0) => o.lathe(x, y, z, [[r, 0], [r, h]], seg, c, { rx });
    const stripes = (c: number, n: number) => a.rect(`stripe|${c}|${n}`, n * 26, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = css(i % 2 ? C.cream : c); g.fillRect(i * w / n - 2, -2, w / n + 4, h + 4); } });
    const bow = (x: number, y: number, z: number, s: number, c: number, o = b) => { for (const e of [-1, 1]) o.prism(x, y + 0.12 * s, z, [[-e * 0.06 * s, 0], [e * 0.4 * s, 0.24 * s], [e * 0.4 * s, -0.14 * s]], 0.12 * s, c); };
    const parcel = (x: number, y: number, z: number, w: number, h: number, c: number, r: number, ry = 0, o = b) => o.at(x, y, z, ry, () => { o.box(0, 0, 0, w, h, w, c, { b: 0 }); o.box(0, 0, 0, w * 0.18, h + 0.02, w + 0.03, r, { b: 0 }); o.box(0, 0, 0, w + 0.03, h + 0.02, w * 0.18, r, { b: 0 }); bow(0, h, 0, w, r, o); });
    const heap = (n: number, w: number) => { for (let i = 0; i < n; i++) parcel((i / Math.max(1, n - 1) - 0.5) * w, 0, (i % 2) * 0.5 - 0.2, 0.75 + (i * 0.37 % 0.45), 0.6 + (i * 0.53 % 0.6), KNIT[i % 5], i % 2 ? C.cream : GOLD, i); };
    /** Tomte about 1.5 m tall: mostly hat and beard. */
    const tomte = (o: Builder, hat: number, coat: number, seg = 7, arms = true) => {
      for (const e of [-0.2, 0.2]) o.box(e, 0, 0.06, 0.26, 0.2, 0.42, LOG, { b: 0 });
      o.lathe(0, 0.14, 0, [[0.4, 0], [0.46, 0.2], [0.26, 0.76], [0, 0.8]], seg, coat, { smooth: true });
      o.ball(0, 0.92, 0.04, 0.27, 0xf2b48c, { seg: 6 }); o.lathe(0, 0.32, 0.23, [[0, 0], [0.25, 0.42], [0.27, 0.62], [0, 0.7]], 6, C.cream, { rx: -0.12, smooth: true }); o.ball(0, 0.94, 0.33, 0.09, 0xf08a6a, { seg: 5 });
      for (const e of [-0.12, 0.12]) o.box(e, 1, 0.27, 0.05, 0.07, 0.05, C.dark, { b: 0 });
      o.lathe(0, 1.03, 0, [[0.34, 0], [0.36, 0.1], [0.24, 0.42], [0, 0.44]], seg, hat); o.lathe(0.02, 1.36, 0, [[0.25, 0], [0, 0.6]], seg, hat, { rz: -0.42 }); o.ball(0.27, 1.89, 0, 0.1, C.cream, { seg: 5 });
      if (arms) for (const e of [-1, 1]) { o.box(e * 0.42, 0.42, 0.08, 0.17, 0.42, 0.19, coat, { rz: e * 0.55, b: 0 }); o.ball(e * 0.53, 0.42, 0.1, 0.12, hat, { seg: 5 }); }
    };
    /** Straw goat: a bale for a body, horns wound the wrong way, on wheels because everything here is. */
    const goat = (o: Builder) => {
      o.box(0, 0.24, 0, 1.1, 0.14, 2.3, LOG, { b: 0 }); for (const x of [-0.5, 0.5]) for (const z of [-0.8, 0.8]) o.cyl(x - 0.07, 0.24, z, 0.24, 0.24, 0.14, RED, 7, { rz: -Math.PI / 2 });
      for (const x of [-0.3, 0.3]) for (const z of [-0.62, 0.62]) { pipe(o, x, 0.36, z, 0.17, 0.95, STRAW, 6); pipe(o, x, 0.56, z, 0.2, 0.13, RED, 6); }
      o.cyl(0, 1.56, -0.95, 0.46, 0.46, 1.9, STRAW, 9, { rx: Math.PI / 2 }); for (const z of [-0.6, 0, 0.6]) pipe(o, 0, 1.56, z - 0.07, 0.49, 0.14, RED, 9, Math.PI / 2);
      pipe(o, 0, 1.7, 0.72, 0.28, 0.95, STRAW, 7, 0.45); pipe(o, 0, 1.98, 0.87, 0.32, 0.14, RED, 7, 0.45);
      o.box(0, 2.42, 1.35, 0.4, 0.42, 0.85, STRAW, { rx: 0.3, b: 0.08 }); o.lathe(0, 1.72, 1.62, [[0, 0], [0.13, 0.6]], 5, C.kraft); for (const e of [-1, 1]) { o.ball(e * 0.21, 2.72, 1.45, 0.07, C.dark, { seg: 5 }); o.box(e * 0.33, 2.62, 1.02, 0.34, 0.1, 0.18, STRAW, { rz: e * 0.4, b: 0 });
        const p: number[][] = []; for (let i = 0; i <= 7; i++) { const w = i / 7 * 4.6, r = 0.62 - i * 0.05; p.push([e * (0.14 + i * 0.05), 2.95 + Math.sin(w) * r, 0.62 + Math.cos(w) * r]); } o.tube(p, 0.1, 0xc98f34, 4); }
      o.lathe(0, 1.85, -1.0, [[0.05, 0], [0.18, 0.5], [0, 0.6]], 5, C.kraft, { rx: -0.6 });
    };
    const lantern = (x: number, z: number, s: number, pool = true) => b.at(x, 0, z, 0, () => {
      b.box(0, 0, 0, 0.8, 0.12, 0.8, LOG, { b: 0 }); b.box(0, 0.12, 0, 0.56, 0.95, 0.56, 0xffa544, { glow: true, b: 0 }); b.box(0, 0.12, 0.27, 0.18, 0.4, 0.1, C.cream, { glow: true, b: 0 }); bulb(0, 0.66, 0.32, 0.13, 0xfff6d8);
      for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(e * 0.33, 0.12, f * 0.33, 0.1, 0.95, 0.1, RED, { b: 0 }); b.lathe(0, 1.07, 0, [[0.62, 0], [0.1, 0.42], [0, 0.42]], 4, RED, { ry: Math.PI / 4 }); b.lathe(0, 1.2, 0, [[0.52, 0], [0.1, 0.34], [0, 0.35]], 4, SNOW, { ry: Math.PI / 4 });
      b.halo(0, 0.6, 0, 1.7, GLOW, 0.7); if (pool) b.pool(0, 0, 3, GLOW, 0.8, 0.05);
    }, s);
    const litFir = (s: number, seg = 7) => {
      b.shadow(0, 0, 3 * s, 3 * s); fir(b, 0, 0, s, true, seg);
      for (let i = 0; i < 18; i++) { const w = i * 2.4, t = i / 18, r = (1.62 - t * 1.3) * s; bulb(Math.sin(w) * r, (0.75 + t * 3) * s, Math.cos(w) * r, 0.11 * s + 0.04, i % 5 ? GOLD : BULBS[i % 3]); }
      star(0, 4.35 * s, 0, 0.42 * s, GOLD); b.pool(0, 0, 3 * s, GLOW, 0.7);
    };
    const star5 = (r: number) => { const p: number[][] = []; for (let i = 0; i < 14; i++) { const w = i / 14 * Math.PI * 2, e = i % 2 ? r * 0.48 : r; p.push([Math.sin(w) * e, Math.cos(w) * e]); } return p; }; // seven points: lagom many
    const star = (x: number, y: number, z: number, r: number, c: number, o = b) => o.prism(x, y, z, star5(r), r * 0.24, c, { glow: true });

    // ---- stalls ----
    let stallNo = 0;
    const wares = (kind: (typeof STALLS)[0][1]) => { // counter top at 1.05, front edge at z = 1.1
      if (kind === 'glogg') { b.lathe(-1, 1.05, 0.65, [[0.3, 0], [0.48, 0.2], [0.44, 0.52], [0.5, 0.58]], 10, 0xb8683c, { smooth: true }); b.lathe(-1, 1.55, 0.65, [[0.44, 0], [0, 0.01]], 10, 0xa02038); for (let i = 0; i < 5; i++) b.cyl(-0.1 + i * 0.42, 1.05, 0.75 + (i % 2) * 0.12, 0.12, 0.14, 0.27, i % 2 ? C.cream : RED, 6); }
      else if (kind === 'bread') for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75; b.prism(x, 1.42, 0.8, [[0, -0.36], [0.33, 0.06], [0.2, 0.3], [0, 0.17], [-0.2, 0.3], [-0.33, 0.06]], 0.12, GINGER, { rx: -0.15 }); b.box(x, 1.33, 0.89, 0.34, 0.06, 0.03, C.cream, { b: 0 }); }
      else if (kind === 'light') for (let i = 0; i < 9; i++) { const x = -1.6 + i * 0.4, h = 0.35 + (i * 0.37 % 0.5); b.cyl(x, 1.05, 0.7 + (i % 3) * 0.12, 0.1, 0.09, h, [C.cream, RED, C.cream][i % 3], 6); bulb(x, 1.15 + h, 0.7 + (i % 3) * 0.12, 0.09, 0xfff0b8); }
      else if (kind === 'knit') for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75, c = KNIT[i]; b.box(x, 1.95, 1.0, 0.36, 0.46, 0.13, c, { b: 0 }); b.box(x + 0.24, 2.1, 1.0, 0.14, 0.24, 0.12, c, { rz: -0.5, b: 0 }); b.box(x, 2.38, 1.0, 0.38, 0.13, 0.15, C.cream, { b: 0 }); if (i < 4) b.box(x + 0.3, 1.05, 0.7, 0.55, 0.32, 0.5, KNIT[(i + 2) % 5], { b: 0 }); }
      else if (kind === 'gift') for (let i = 0; i < 5; i++) parcel(-1.45 + i * 0.72, 1.05, 0.65, 0.52, 0.34 + (i % 3) * 0.17, KNIT[(i * 2) % 5], i % 2 ? GOLD : C.cream, i * 0.4);
      else for (let i = 0; i < 3; i++) { const x = -1.2 + i * 1.2, p: number[][] = []; for (let j = 0; j <= 10; j++) { const w = j / 10 * Math.PI * 2; p.push([x + Math.sin(w) * 0.38, 1.62 + Math.cos(w) * 0.38, 0.95]); } b.tube(p, 0.13, PINE, 5); bow(x, 1.2, 1.08, 0.9, RED); }
    };
    const stall = (): Module => ({ w: 4.7, d: 3.5, draw: () => {
      const i = stallNo++, keeper = i % 4 === 0, [text, kind] = STALLS[i % STALLS.length], gable = i % 3 === 1, stripe = i % 2 ? PINE : RED;
      b.shadow(0, 0, 4.6, 3.4);
      b.box(0, 0, -1.4, 4.2, 2.7, 0.14, LOG, { b: 0 }); b.box(0, 1, -1.3, 4, 1.65, 0.06, 0xffc377, { glow: true, b: 0 }); // lit back wall
      b.box(0, 1.72, -1.15, 3.9, 0.08, 0.34, LOG, { b: 0 }); for (let j = 0; j < 5; j++) b.box(-1.6 + j * 0.8, 1.8, -1.15, 0.42, 0.25 + (j * 0.31 % 0.4), 0.26, KNIT[(j + i) % 5], { b: 0 });
      for (const e of [-1, 1]) { b.box(e * 2.05, 0, -0.2, 0.12, 2.7, 2.5, RED, { b: 0 }); b.box(e * 2.08, 0, 1.12, 0.2, 2.75, 0.2, C.cream, { b: 0 }); }
      b.box(0, 0, 0.98, 4, 0.95, 0.16, LOG, { b: 0 }); b.sign(0, 0.48, 1.07, 4, 0.92, stripes(stripe, 9), { k: 0.8 });
      b.box(0, 0.95, 0.72, 4.3, 0.1, 0.95, C.oak, { b: 0 }); b.box(0, 0.93, 1.18, 4.3, 0.16, 0.08, SNOW, { b: 0 });
      wares(kind); if (keeper) b.at(0.55, 0.35, -0.35, 0, () => tomte(b, HAT[(i >> 2) % 4], COAT, 6, false));
      const r = a.board(text, i % 2 ? C.cream : RED, i % 2 ? RED : C.cream, 512, 84);
      if (gable) {
        b.prism(0, 2.7, -0.1, [[-2.55, 0], [2.55, 0], [0, 1.75]], 3, RED); for (const e of [-1, 1]) { b.box(e * 1.42, 3.5, -0.05, 3.35, 0.28, 3.5, SNOW, { rz: -e * 0.6, b: 0 }); b.box(e * 1.36, 3.4, 1.62, 3.2, 0.2, 0.12, C.cream, { rz: -e * 0.6, b: 0 }); }
        star(0, 3.62, 1.52, 0.4, GOLD); b.box(0, 2.62, 1.5, 4.2, 0.72, 0.12, LOG, { b: 0 }); b.sign(0, 2.98, 1.57, 4, 0.64, r);
      } else {
        const st = stripes(stripe, 9); b.box(0, 3.02, 0.3, 4.95, 0.1, 3, LOG, { rx: 0.3, b: 0 }); b.sign(0, 3.13, 0.32, 4.95, 3, st, { rx: 0.3 - Math.PI / 2, k: 0.9 }); b.sign(0, 2.46, 1.76, 4.95, 0.38, st);
        b.box(0, 3.24, -0.45, 5, 0.3, 1.9, SNOW, { rx: 0.3, b: 0 }); b.box(0, 3.42, -0.05, 4, 0.78, 0.14, LOG, { b: 0 }); b.sign(0, 3.81, 0.03, 3.8, 0.62, r); b.box(0, 4.18, -0.05, 4.1, 0.16, 0.3, SNOW, { b: 0 });
      }
      for (let j = 0; j < 8; j++) bulb(-2.1 + j * 0.6, gable ? 2.5 : 2.2, 1.8, 0.12, BULBS[(j + i) % 5]);
      b.halo(0, 1.9, 0.9, 2.6, GLOW, 0.35); b.pool(0, 2.7, 3.4, GLOW, 0.85, 0.05);
    } });

    // ---- other things along the road ----
    const ginger = (): Module => ({ w: 4.6, d: 4, draw: () => {
      const ice = (x: number, y: number, z: number, w: number, h: number, ry = 0) => b.box(x, y, z, w, h, 0.12, C.cream, { ry, b: 0 });
      b.shadow(0, 0, 4.4, 3.8); b.box(0, 0, 0, 3.6, 2.3, 3, GINGER, { b: 0.1 }); b.prism(0, 2.25, 0, [[-1.8, 0], [1.8, 0], [0, 1.75]], 3, GINGER);
      for (const e of [-1, 1]) { b.box(e * 1.08, 2.95, 0, 2.8, 0.26, 3.6, 0x7c4220, { rz: -e * 0.77, b: 0.06 }); b.box(e * 1.1, 3.14, -0.05, 2.7, 0.14, 3.3, SNOW, { rz: -e * 0.77, b: 0 });
        for (let i = 0; i < 6; i++) b.lathe(e * (0.2 + i * 0.36), 3.92 - i * 0.35, 1.84, [[0, -0.17], [0.18, 0], [0, 0.17]], 5, i % 2 ? C.cream : [RED, C.mint, C.violet][i >> 1], { smooth: true }); }
      b.box(0, 0, 1.5, 0.95, 1.6, 0.1, 0x7c4220, { b: 0 }); ice(0, 1.6, 1.52, 1.15, 0.12); for (const e of [-1, 1]) { ice(e * 0.55, 0, 1.52, 0.12, 1.65); b.box(e * 1.18, 0.85, 1.5, 0.7, 0.75, 0.08, GOLD, { glow: true, b: 0 }); ice(e * 1.18, 0.76, 1.54, 0.86, 0.1); ice(e * 1.18, 1.6, 1.54, 0.86, 0.1); ice(e * 1.18, 0.85, 1.54, 0.08, 0.75); }
      b.prism(0, 2.75, 1.52, [[0, -0.36], [0.33, 0.06], [0.2, 0.3], [0, 0.17], [-0.2, 0.3], [-0.33, 0.06]], 0.14, RED); b.box(0.9, 3.4, -0.7, 0.55, 1.35, 0.55, GINGER, { b: 0 }); b.box(0.9, 4.75, -0.7, 0.7, 0.18, 0.7, SNOW, { b: 0.05 });
      for (const e of [-1, 1]) { b.cyl(e * 2.05, 0, 1.6, 0.09, 0.09, 1.2, C.cream, 6); b.cyl(e * 2.05, 1.5, 1.5, 0.42, 0.42, 0.2, e > 0 ? RED : C.mint, 12, { rx: Math.PI / 2 }); b.cyl(e * 2.05, 1.5, 1.68, 0.2, 0.2, 0.05, C.cream, 10, { rx: Math.PI / 2 }); }
      b.pool(0, 2.4, 2.8, GLOW, 0.7);
    } });
    const goatMod = (): Module => ({ w: 3.4, d: 2.6, draw: () => { b.shadow(0, 0, 3, 2.2); b.at(0, 0, 0, Math.PI / 2 * (rnd.chance(0.5) ? 1 : -1), () => goat(b), 1.15); lantern(-1.3, 1.2, 0.6); b.box(1.25, 0, 1.2, 0.1, 0.8, 0.1, LOG, { b: 0 }); board(k, 1.25, 0.7, 1.22, 1.5, 0.42, a.board('EJ BRASVED', RED, C.cream, 256, 72), { frame: C.cream }); } });
    const firMod = (): Module => ({ w: 3.4, d: 3.4, draw: () => { litFir(1.05); parcel(1.2, 0, 1.3, 0.7, 0.6, RED, GOLD, 0.3); parcel(-1.2, 0, 1.3, 0.55, 0.8, C.violet, C.cream, 0.8); } });
    const lights = (): Module => ({ w: 2.8, d: 2, draw: () => { b.shadow(0, 0, 2.6, 1.8); lantern(-0.6, 0, 1.2); lantern(0.5, 0.2, 0.85, false); } });
    const gifts = (): Module => ({ w: 3.8, d: 2, draw: () => { b.shadow(0, 0, 3.6, 1.8); heap(4, 2.8); parcel(-0.5, 1.02, -0.1, 0.65, 0.5, RED, GOLD, 0.5); parcel(0.55, 1.15, 0, 0.6, 0.45, C.mint, C.cream, 0.2); } });
    /** Grandfather's sleigh, side on. He sits in it. He has right of way. */
    const sleigh = (): Module => ({ w: 9.4, d: 3.4, draw: (p: Spot) => {
      b.shadow(0, 0, 9, 3); const f = p.side > 0 ? -1 : 1; // nose in the driving direction
      b.at(0, 0, 0, f > 0 ? 0 : Math.PI, () => {
        for (const z of [-0.85, 0.85]) { b.tube([[-3.4, 0.14, z], [1.6, 0.14, z], [2.5, 0.3, z], [3.05, 0.85, z], [2.95, 1.5, z], [2.5, 1.62, z]], 0.12, C.mustard, 6); for (const x of [-2.4, -0.4, 1.4]) b.box(x, 0.14, z, 0.14, 0.7, 0.14, C.mustard, { b: 0 }); }
        b.prism(0, 0.75, 0, [[-3.3, 0], [1.7, 0], [2.6, 0.7], [2.75, 1.5], [2.3, 1.62], [1.7, 0.85], [-0.4, 0.75], [-1.2, 1.35], [-3.5, 1.5]], 2.2, RED);
        for (const z of [-1.13, 1.13]) { b.tube([[-3.5, 2.25, z], [-1.25, 2.12, z], [-0.45, 1.52, z], [1.65, 1.62, z], [2.3, 2.38, z]], 0.1, GOLD, 5); for (let i = 0; i < 6; i++) b.ball(-3 + i * 0.85, 1.12, z, 0.12, GOLD, { glow: true, seg: 5 }); }
        for (let i = 0; i < 7; i++) parcel(-3 + (i % 4) * 0.62, 2.0 + (i > 3 ? 0.72 : 0), (i % 2) * 0.8 - 0.4, 0.75, 0.7, KNIT[i % 5], i % 2 ? GOLD : C.cream, i * 0.5); b.ball(-1.9, 2.5, 0, 0.8, C.kraft, { seg: 8, sy: 1.2 }); b.cyl(-1.9, 3.3, 0, 0.24, 0.42, 0.4, C.kraft, 8);
        b.at(0.3, 1.4, 0, Math.PI / 2 - f * 0.95, () => { tomte(b, 0xe0392f, COAT, 10); for (const e of [-0.13, 0.13]) b.tube([0, 1, 2, 3, 4, 5, 6].map(j => [e + Math.sin(j * 1.047) * 0.1, 1.03 + Math.cos(j * 1.047) * 0.1, 0.32]), 0.02, C.mustard, 4); }, 1.55);
      });
      b.pool(0, 2.2, 5, GLOW, 0.7); lantern(-4.1, 1, 0.9); lantern(4.1, 1, 0.9);
      board(k, 0, 0.35, 1.5, 4.4, 0.7, a.board('MORFARS SLÄDE. RÖR EJ.', C.cream, RED, 512, 82), { frame: LOG });
    } });

    // Two big things turn slowly in the middle of the field.
    const solid = new THREE.MeshLambertMaterial({ vertexColors: true }), shine = new THREE.MeshBasicMaterial({ vertexColors: true });
    const BIG = 1.25, turning = (x: number, z: number, speed: number, draw: (o: Builder) => void) => {
      const o = new Builder(a, 0, true), g = new THREE.Group(); draw(o); for (const s of o.solid.values()) g.add(new THREE.Mesh(s.build(), solid)); if (o.glow.idx.length) g.add(lamp(o.glow, shine));
      g.position.set(x, 0, z); g.scale.setScalar(BIG); k.group.add(g); k.tick.push(t => { g.rotation.y = t * speed; });
    };
    const spots = (list: [number, number][], r: number) => list.find(([x, z]) => place.take(x, z, 0, r * 2, r * 2, 2));
    const car = spots([[4, 142], [8, 146], [0, 148]], 9.6);
    if (car) {
      const [x, z] = car;
      b.at(x, 0, z, 0, () => { b.shadow(0, 0, 18, 18); b.cyl(0, 0, 0, 7.6, 7.4, 0.6, RED, 24); b.cyl(0, 0.6, 0, 7.3, 7.3, 0.06, C.oak, 24); b.pool(0, 0, 14, GLOW, 1); b.halo(0, 5, 0, 9, GLOW, 0.4); }, BIG);
      turning(x, z, 0.32, o => {
        o.cyl(0, 0.6, 0, 1.5, 1.5, 6, C.cream, 12); for (let i = 0; i < 6; i++) o.box(Math.sin(i * 1.047) * 1.5, 1.4, Math.cos(i * 1.047) * 1.5, 0.9, 4, 0.12, GOLD, { ry: i * 1.047, glow: true, b: 0 });
        for (let i = 0; i < 12; i++) { const w = i / 12 * Math.PI * 2; o.wedge(8, w, Math.PI / 6, [[1, 0.8], [0.55, 1.03], [0, 1.28]], i % 2 ? C.cream : RED); o.wedge(8, w, Math.PI / 6, [[0.99, 0.68], [1, 0.8]], i % 2 ? RED : C.cream); o.ball(Math.sin(w) * 8, 5.45, Math.cos(w) * 8, 0.24, BULBS[i % 5], { glow: true, seg: 5 }); }
        o.lathe(0, 9.4, 0, [[2.6, -0.55], [1.2, 0.5], [0, 0.85]], 12, SNOW); star(0, 11.2, 0, 1, GOLD, o);
        for (let i = 0; i < 6; i++) { const w = i * 1.047; o.cyl(Math.sin(w) * 5.6, 0.6, Math.cos(w) * 5.6, 0.08, 0.08, 6.4, GOLD, 6); o.at(Math.sin(w) * 5.6, 0.75 + (i % 2) * 0.55, Math.cos(w) * 5.6, w + Math.PI / 2, () => { if (i % 2) goat(o); else { o.box(0, 0.4, 0, 1.3, 0.9, 2.2, C.violet, { b: 0.15 }); o.at(0, 0.9, 0, 0, () => tomte(o, HAT[i % 4], COAT, 6)); } }, 1.1); }
      });
    }
    const chime = spots([[24, -76], [26, -82], [22, -88]], 7.6); // a candle carousel, the size of a house
    if (chime) {
      const [x, z] = chime, tiers: [number, number][] = [[5, 0.8], [3.7, 4.4], [2.5, 7.6]];
      b.at(x, 0, z, 0, () => { b.shadow(0, 0, 13, 13); b.cyl(0, 0, 0, 5.6, 5.4, 0.8, LOG, 8); for (const [r, y] of tiers) { if (y > 1) { b.cyl(0, y - 0.25, 0, r, r, 0.25, RED, 8); b.cyl(0, y, 0, r + 0.05, r + 0.05, 0.08, SNOW, 8); } for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + 0.39, h = y > 7 ? 2.4 : 3; b.cyl(Math.sin(w) * (r - 0.35), y, Math.cos(w) * (r - 0.35), 0.12, 0.12, h, i % 2 ? C.cream : RED, 5); if (i % 2) { b.cyl(Math.sin(w) * (r + 0.2), y, Math.cos(w) * (r + 0.2), 0.18, 0.18, 0.9, C.cream, 6); b.ball(Math.sin(w) * (r + 0.2), y + 1.15, Math.cos(w) * (r + 0.2), 0.2, 0xfff0b8, { glow: true, seg: 5, sy: 1.7 }); } } } b.cyl(0, 10, 0, 2.3, 2.1, 0.25, RED, 8); b.pool(0, 0, 12, GLOW, 1); b.halo(0, 5, 0, 8, GLOW, 0.4); }, BIG);
      turning(x, z, -0.55, o => {
        o.cyl(0, 0.8, 0, 0.16, 0.12, 11.4, C.mustard, 6); tiers.forEach(([r, y], t) => { const n = 6 - t; for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; o.at(Math.sin(w) * (r - 1.3), y + 0.05, Math.cos(w) * (r - 1.3), w + Math.PI / 2, () => (t === 1 ? fir(o, 0, 0, 0.45, true, 5) : tomte(o, HAT[(i + t) % 4], COAT, 6)), t ? 1.05 : 1.45); } });
        for (let i = 0; i < 10; i++) o.at(0, 11.4, 0, i * 0.628, () => { o.box(0, 0, 2.4, 0.95, 0.08, 3.9, i % 2 ? C.mustard : C.oak, { rz: 0.5, b: 0 }); }); o.ball(0, 12.2, 0, 0.45, GOLD, { glow: true, seg: 8 });
      });
    }
    const marks = [car, chime], tree = spots([[-204, -8], [-208, -4], [-210, -14]], 6);
    if (tree) b.at(tree[0], 0, tree[1], 0, () => { litFir(3.6, 12); for (let i = 0; i < 9; i++) parcel(Math.sin(i * 0.7) * 5.4, 0, Math.cos(i * 0.7) * 5.4, 1.5, 1.2 + (i % 3) * 0.4, KNIT[i % 5], GOLD, i); });

    const pole = (x: number, h: number) => { for (let j = 0; j < 7; j++) pipe(b, x, j * h / 7, 0, 0.15, h / 7, j % 2 ? C.cream : RED, 6); bulb(x, h + 0.1, 0, 0.36, GOLD, b, 6); };
    const sleighs: [number, number][] = [[0.045, 1], [0.44, -1], [0.7, 1]], free = (s: number) => !sleighs.some(w => Math.abs(track.delta(w[0] * track.length + 8, s)) < 10); // nothing in front of grandfather
    // ---- garlands of bulbs on striped poles; the poles claim their ground before the stalls do ----
    along(k, 27, 14, (i, s, hw) => {
      const w = hw + 1.35, f = track.at(s); if (!free(s) || ![-1, 1].every(e => track.clearance(f.x + f.rx * e * w, f.z + f.rz * e * w) > 0.7)) return;
      for (const e of [-1, 1]) { place.take(f.x + f.rx * e * w, f.z + f.rz * e * w, f.h, 0.4, 0.4, 0.2); pole(e * w, 9.1); bow(e * w, 2.6, 0.2, 2, RED); }
      for (const z of [0, i % 2 ? 1 : -1]) { const pts: number[][] = [], sag = z ? 1 : 1.7; for (let j = 0; j <= 16; j++) { const t = j / 8 - 1; pts.push([t * w, 9 - sag * (1 - t * t), z * (1 - t * t) * 1.6]); } b.tube(pts, 0.05, PINE, 3); pts.forEach((p, j) => { if (j && j < 16 && j !== 8) bulb(p[0], p[1] - 0.24, p[2], 0.24, BULBS[(j + i) % 5], b, 5); }); }
      star(0, 6.95 + 0.5, 0, 0.75, i % 2 ? 0xff7a4a : GOLD);
    });
    along(k, 112, 50, (i, s, hw) => { const w = hw + 1.35, f = track.at(s); for (const e of [-1, 1]) { place.take(f.x + f.rx * e * w, f.z + f.rz * e * w, f.h, 0.4, 0.4, 0.2); pole(e * w, 10.8); } b.tube([[-w, 10.7, 0], [w, 10.7, 0]], 0.06, PINE, 4); board(k, hw * (i % 2 ? 1 : -1) * 0.3, 8.1, 0, 8.6, 1.85, a.board(['MORFARS JULMARKNAD', 'TOMTEN HAR RAST', 'GRÖT ↑ GRANAR ↑ ALLT ↑'][i % 3], RED, C.cream, 512, 110, C.cream), { frame: LOG, two: true, hang: 0.5 }); });

    const order = [stall, stall, firMod, stall, goatMod, stall, stall, lights, stall, ginger, stall, gifts, stall, firMod, stall, lights];
    const turn: Record<string, number> = { '-1': 0, '1': 7 }, todo = [...sleighs];
    lineRoad(k, 1.75, [1, 2.4], (s, side) => {
      const j = todo.findIndex(w => w[1] === side && s > w[0] * track.length); if (j >= 0) { todo.splice(j, 1); return sleigh(); }
      return order[turn[side]++ % order.length]();
    }, 2, 1.32);

    // ---- lights and bows in the garland wall ----
    for (const side of [-1, 1]) for (let i = 0, n = Math.round(track.length / 2.7); i < n; i++) {
      const f = track.at(i / n * track.length), o = side * (f.w + (side > 0 ? f.sr : f.sl) + 0.2); if (track.clearance(f.x + f.rx * o, f.z + f.rz * o) < 0) continue;
      b.at(f.x + f.rx * o, f.y, f.z + f.rz * o, Math.atan2(-side * f.rx, -side * f.rz), () => { if (i % 8 === 4) { b.box(0, 0.36, 0.2, 0.24, 0.3, 0.3, 0xd8392f, { b: 0 }); bow(0, 0.28, 0.2, 1.9, 0xd8392f); } else bulb(0, 0.62 + (i % 2) * 0.16, 0.14 - (i % 2) * 0.12, 0.2, BULBS[i % 5]); });
    }

    // ---- the store behind it all, then forest and cottages ----
    const sx = q.maxX + 38; place.take(sx + 9, 20, -Math.PI / 2, 130, 20, -99);
    b.at(sx, 0, 20, -Math.PI / 2, () => {
      const W = 128; b.box(0, 0, -9, W, 13, 18, 0x33406e, { b: 0, k: 1.2 }); b.box(0, 13, -9, W + 1.6, 1.2, 19.6, SNOW, { b: 0.5 }); b.box(0, 5.6, 0.7, W, 0.5, 1.8, RED, { b: 0 }); b.box(0, 6.1, 0.7, W, 0.35, 1.9, SNOW, { b: 0.1 });
      for (let i = 0; i < 16; i++) { const x = -W / 2 + 4 + i * 8; b.box(x, 0.6, 0.05, 6.4, 4.6, 0.1, [0xffc27a, 0xffd89a][i % 2], { glow: true, b: 0 }); b.box(x, 0.6, 0.12, 0.2, 4.6, 0.12, 0x33406e, { b: 0 }); for (const e of [-1.6, 1.6]) star(x + e, 3.6, 0.3, 0.6, i % 2 ? 0xff7a4a : 0xfff0b8); b.pool(x, 5, 6, GLOW, 0.6); }
      const r = a.rect('storeName', 1024, 176, () => {}); b.box(0, 7, 0.3, 34, 5.4, 0.7, C.tomato, { glow: true, b: 0.2 }); b.sign(0, 9.7, 0.72, 29, 29 / r.a, r);
    });
    const cottage = () => { b.box(0, 0, 0, 5, 2.8, 4, RED, { b: 0, k: 1.1 }); b.prism(0, 2.8, 0, [[-2.5, 0], [2.5, 0], [0, 2]], 4, RED); for (const e of [-1, 1]) { b.box(e * 1.45, 3.65, 0, 3.7, 0.4, 4.8, SNOW, { rz: -e * 0.68, b: 0.1 }); for (const f of [-1, 1]) b.box(e * 1.25, 1, f * 2.02, 1, 1.1, 0.08, 0xffd07a, { glow: true, b: 0 }); b.box(e * 2.52, 1, 0, 0.08, 1.1, 1.2, 0xffd07a, { glow: true, b: 0 }); } b.box(1.2, 4, 0.6, 0.7, 1.7, 0.7, LOG, { b: 0 }); b.pool(0, 3.2, 3.4, GLOW, 0.6); b.pool(0, -3.2, 3.4, GLOW, 0.6); };
    const farFir = (s: number) => { for (let i = 0; i < 3; i++) { const e = (1.6 - i * 0.42) * s, y = (0.3 + i * 1.15) * s; b.lathe(0, y, 0, [[e, 0], [0, 1.9 * s]], 5, i % 2 ? 0x1f6b5c : 0x175650, { ry: i }); b.lathe(0, y + 0.62 * s, 0, [[e * 0.72, 0], [0, 1.36 * s]], 5, 0xc9d8f8, { ry: i }); } };
    let far = 0; fill(k, 9.2, 9, 52, 5.4, 5.4, (x, z, c) => { far++; if (marks.some(m => m && Math.hypot(m[0] - x, m[1] - z) < 24)) return; if (c > 12 && far % 11 === 0) b.at(0, 0, 0, 0, cottage, 1.3); else if (c < 24 && far % 6 === 0) { b.lathe(0, 0, 0, [[2.3, 0], [1.7, 0.7], [0, 1.2]], 7, SNOW, { smooth: true }); lantern(1.6, 1.6, 1); } else if (rnd.chance(0.62)) farFir(rnd.r(1.5, 2.8)); });

    crowd(k, free, o => tomte(o, 0xe0392f, COAT, 6)); sky(k, mx, mz); sparse(k, shine);
  },
};

/** How much light is left when somebody turns it off; the sky and our own lamps follow the fog. */
const DUSK = new THREE.Color(market.sky).b, left = (scene: THREE.Scene) => { const f = scene.fog as THREE.Fog | null; return f ? Math.min(1, f.color.b / DUSK) : 1; };
const lamp = (g: Geo, mat: THREE.MeshBasicMaterial) => { const m = new THREE.Mesh(g.build(), mat); m.onBeforeRender = (_r, scene) => { mat.color.setScalar(0.15 + 0.85 * left(scene)); }; return m; };
/** Thousands of lamps in one mesh would all be drawn all the time: cut it into squares that can be left out. */
function sparse(k: Kit, mat: THREE.MeshBasicMaterial) {
  const g = k.b.glow, cells = new Map<string, { geo: Geo; seen: Map<number, number> }>();
  for (let i = 0; i < g.idx.length; i += 3) {
    const v0 = g.idx[i] * 3, key = Math.floor(g.pos[v0] / 72) + ',' + Math.floor(g.pos[v0 + 2] / 72); let c = cells.get(key); if (!c) cells.set(key, c = { geo: new Geo(), seen: new Map() });
    for (let j = 0; j < 3; j++) { const v = g.idx[i + j]; let n = c.seen.get(v); if (n === undefined) { n = c.geo.n; c.seen.set(v, n); for (const q of ['pos', 'nor', 'col'] as const) c.geo[q].push(g[q][v * 3], g[q][v * 3 + 1], g[q][v * 3 + 2]); } c.geo.idx.push(n); }
  }
  for (const c of cells.values()) k.group.add(lamp(c.geo, mat)); k.b.glow = new Geo();
}

/** Small tomtar in the snow just outside the garland. They hop when they feel like it, all in one draw call. */
function crowd(k: Kit, free: (s: number) => boolean, draw: (o: Builder) => void) {
  const { track, rnd } = k, o = new Builder(k.a, 0, true), at: { x: number; z: number; ry: number; p: number; s: number }[] = []; draw(o);
  for (let s = 10; s < track.length && at.length < 26; s += track.length / 60) {
    const side = at.length % 2 ? 1 : -1, f = track.at(s + rnd.r(-3, 3)), d = side * (f.w + (side > 0 ? f.sr : f.sl) + 1.35), x = f.x + f.rx * d, z = f.z + f.rz * d, ry = Math.atan2(-side * f.rx - f.tx * 0.8, -side * f.rz - f.tz * 0.8);
    if (free(s) && k.place.take(x, z, ry, 0.6, 0.5, 0.55)) at.push({ x, z, ry, p: rnd.r(0, 6), s: rnd.r(0.9, 1.15) });
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), im = new THREE.InstancedMesh([...o.solid.values()][0].build(), mat, at.length), m = new THREE.Matrix4(), e = new THREE.Euler(), r = new THREE.Quaternion(), p = new THREE.Vector3(), v = new THREE.Vector3();
  const hat = [0xffffff, 0xffe2b0, 0xcfe0ff, 0xffd0d8]; at.forEach((_, i) => im.setColorAt(i, new THREE.Color(hat[i % 4]))); im.frustumCulled = false; k.group.add(im);
  k.tick.push(t => { at.forEach((c, i) => { const h = Math.max(0, Math.sin(t * 5 + c.p)) * (Math.sin(t * 0.6 + c.p * 2) > 0 ? 1 : 0); r.setFromEuler(e.set(0, c.ry + Math.sin(t * 1.1 + c.p) * 0.3, Math.sin(t * 2.4 + c.p) * 0.08)); im.setMatrixAt(i, m.compose(p.set(c.x, h * 0.45, c.z), r, v.set(c.s, c.s * (1 + h * 0.1), c.s))); }); im.instanceMatrix.needsUpdate = true; });
}

/** Afterglow behind snowy hills, a few stars and slow, heavy snow. */
function sky(k: Kit, mx: number, mz: number) {
  const lin = (h: number) => ({ value: new THREE.Color(h) }), uni = { dim: { value: 1 }, haze: lin(market.sky), hill: lin(0x5c80bf), low: lin(0xffb27c), mid: lin(0x8a78c4), high: lin(0x1f4590), top: lin(0x0d1f50) };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: uni,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform float dim; uniform vec3 haze,hill,low,mid,high,top;
      void main(){ vec3 n = normalize(d); float e = n.y, w = atan(n.x,n.z), h = .06+.022*sin(w*3.+1.)+.018*sin(w*7.+2.)+.008*sin(w*17.), g = .55+.45*sin(w+2.2);
        vec3 c = mix(mix(mid,low,g), mid, smoothstep(.06,.2,e)); c = mix(c, high, smoothstep(.12,.38,e)); c = mix(c, top, smoothstep(.36,.95,e));
        c = mix(mix(haze, hill, smoothstep(.0,.09,e)), c, smoothstep(h-.003,h+.003,e)); gl_FragColor = vec4(c*dim,1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = -10; k.group.add(dome);
  dome.onBeforeRender = (_r, scene) => { uni.dim.value = left(scene as THREE.Scene); };
  const { rnd } = k, pts: number[] = []; for (let i = 0; i < 260; i++) { const w = rnd() * 6.283, e = rnd.r(0.3, 1.4), R = 235; pts.push(mx + Math.sin(w) * Math.cos(e) * R, Math.sin(e) * R, mz + Math.cos(w) * Math.cos(e) * R); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); k.group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 2, sizeAttenuation: false, fog: false })));
  const N = 520, pos = new Float32Array(N * 3).map(() => rnd()), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 800 } },
    vertexShader: `uniform float t,px; varying float a; void main(){ vec3 box = vec3(40.,18.,40.), p = position*box + vec3(sin(t*.5+position.y*40.)*1.3, -t*(1.1+position.x*.7), cos(t*.4+position.x*30.)*1.3);
      p = mod(p-cameraPosition+box*.5,box)-box*.5; vec4 v = viewMatrix*vec4(p+cameraPosition,1.); gl_Position = projectionMatrix*v; a = smoothstep(2.,5.,-v.z)*(1.-smoothstep(14.,20.,-v.z)); gl_PointSize = (.07+position.z*.09)*px*projectionMatrix[1][1]/max(1.,-v.z); }`,
    fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(1.,.98,.94,a*.85*(1.-smoothstep(.2,.5,length(gl_PointCoord-.5)))); }',
  });
  const flakes = new THREE.Points(fg, mat), res = new THREE.Vector2(); flakes.frustumCulled = false; flakes.renderOrder = 9; k.group.add(flakes);
  flakes.onBeforeRender = r => { r.getDrawingBufferSize(res); mat.uniforms.px.value = res.y * 0.5; }; k.tick.push(t => { mat.uniforms.t.value = t + 100; });
}
