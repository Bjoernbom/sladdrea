/** Nattöppet: the lamp department after closing time, with every single lamp switched on. */
import * as THREE from 'three';
import { C, Geo, col, fitText, mix, type Spot } from './kit';
import { along, board, fill, inJump, lineRoad, openAbove, outerWalls, speckle, type Module } from './common';
import type { Theme } from './road';
import { first, marks, near } from './near-play';

const NEON = [0xff5fa2, 0x54f0cf, 0xffc65a, 0xb58bff, 0xff7a4d];
const SHADE = [0xffb04a, 0xff7d5c, 0xffd98a, 0xff6f9c, 0x9f7bff, 0x4fdcc0];
const SHEET = [0xfff6ea, 0xf3e9f2, 0xfffaf0];
const ROOF = 24, NIGHT = 0x1a0d38;

export const night: Theme = {
  sky: 0x2c1658, near: 50, far: 250,
  hemi: [0xe6dcff, 0x8468c0, 2.15], sun: [0xffe3c0, 1.0, -0.4, 1, 0.35],
  floor: { size: 10, draw: (c, w, h) => { // polished stone with lamps mirrored in it
    c.fillStyle = '#3a2370'; c.fillRect(0, 0, w, h); speckle(c, w, h, 260, ['#412878', '#331d64', '#472d82'], 22);
    c.strokeStyle = '#2a1656'; c.lineWidth = 6; for (const q of [0, .5, 1]) { c.strokeRect(0, 0, w * q, h); c.strokeRect(0, 0, w, h * q); }
  } },
  road: { size: 7.5, draw: (c, w, h) => {
    c.fillStyle = '#8f98c9'; c.fillRect(0, 0, w, h); speckle(c, w, h, 420, ['#959ece', '#8991c2', '#9ba4d3'], 9);
    c.strokeStyle = '#7a83b6'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.fillStyle = '#7a83b6'; c.fillRect(w / 2 - 3, 0, 6, h / 2); c.fillRect(0, h / 2 - 3, w, 6);
    for (const x of [.25, .75]) { const g = c.createLinearGradient((x - .2) * w, 0, (x + .2) * w, 0); g.addColorStop(0, 'rgba(255,236,205,0)'); g.addColorStop(.5, 'rgba(255,236,205,.13)'); g.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = g; c.fillRect((x - .2) * w, 0, w * .4, h); } // long reflections
  } },
  shoulder: { size: 2.4, draw: (c, w, h) => { c.fillStyle = '#4b2f8c'; c.fillRect(0, 0, w, h); c.fillStyle = '#573a9c'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc((i + .5) * w / 3, (j + .5) * h / 3, 42, 0, 7); c.fill(); } } },
  edge: 0xffd98a, arrow: 0xfff0c4, curb: [C.tomato, C.cream],
  wall: { profile: [[0, 0], [-0.03, 0.4], [0.08, 0.6], [0.3, 0.68], [0.52, 0.6], [0.6, 0.4], [0.58, 0]], colors: [0x5b3a94, 0x6d48ab], seg: 3 },
  slab: 0x6d48ab, pillar: C.mustard, slip: 'ice', slow: 'rug', shadow: 0.6,
  ceiling: { y: ROOF, tex: { size: 18, draw: (c, w, h) => { c.fillStyle = '#1d0f3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#271650'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4 + 10, 0, w / 4 - 20, h); c.fillStyle = '#150a2e'; c.fillRect(0, h * .46, w, h * .08); c.fillStyle = '#ffd98a'; for (const [x, y] of [[.12, .2], [.62, .3], [.37, .75], [.87, .85]]) { c.beginPath(); c.arc(x * w, y * h, 7, 0, 7); c.fill(); } } } },
  stickers: [[0.02, 'SLÄCK NÄR DU GÅR'], [0.35, 'SCHH. SOFFAN SOVER.'], [0.875, 'VARFÖR ÄR DU VAKEN?']],
  lod: 36,
  marks, first,
  decorate(k) {
    near(k);
    const { b, a, rnd, track, place } = k, L = track.length, q = track.bounds;

    // ---- moving lights: lava, charging lamps and sparks running along the rail, all in one instanced mesh
    interface Bead { x: number; y: number; z: number; r: number; c: number; go?: (o: Bead, t: number) => void; s: number }
    const beads: Bead[] = [];

    // Lit things are most of the triangles here, so they are kept per area: what is behind the camera is not drawn.
    const areas = new Map<string, Geo>();
    const inArea = (x: number, z: number, fn: () => void) => { const id = Math.floor(x / 80) + ',' + Math.floor(z / 80), old = b.glow; let g = areas.get(id); if (!g) areas.set(id, g = new Geo()); b.glow = g; fn(); b.glow = old; };

    // ---- glowing rail on both sides of the road, colour drifting from zone to zone
    const zone = (s: number) => { const t = ((s / L) % 1 + 1) % 1 * 10, i = Math.floor(t); return mix(NEON[i % 5], NEON[(i + 1) % 5], Math.max(0, (t - i) * 3 - 2)); };
    const safe = (c: { k: number }, d: number) => (d * c.k > 0.96 ? 0.96 / c.k : d), prof = [[0.16, 0.62], [0.16, 0.84], [0.44, 0.84], [0.44, 0.62]];
    const n2 = Math.round(L / 2.5);
    for (const side of [-1, 1]) {
      const g = b.glow, l = b.lights, g0 = g.n, l0 = l.n;
      for (let i = 0; i <= n2; i++) {
        const s = i / n2 * L, f = track.at(s), e = f.w + (side > 0 ? f.sr : f.sl), c = col(zone(s));
        prof.forEach(([o, y], j) => { const d = safe(f, side * (e + o)); g.v(f.x + f.rx * d, f.y + y, f.z + f.rz * d, 0, 1, 0, col(mix(zone(s), 0xffffff, j === 1 || j === 2 ? 0.45 : 0.1))); });
        for (const [o, v] of [[-3.4, 0], [0, 0.5]]) { const d = safe(f, side * (e + o)); l.v(f.x + f.rx * d, f.y + 0.05, f.z + f.rz * d, 0, 1, 0, c, 0.75, 0.5, v); }
        if (i === n2) break;
        for (let j = 0; j < 3; j++) { const p = g0 + i * 4 + j, r = p + 4; side > 0 ? (g.tri(p, p + 1, r), g.tri(p + 1, r + 1, r)) : (g.tri(p, r, p + 1), g.tri(p + 1, r, r + 1)); }
        const p = l0 + i * 2; l.tri(p, p + 1, p + 2); l.tri(p + 1, p + 3, p + 2);
      }
      for (let i = 0, n = Math.round(L / 26); i < n; i++) beads.push({ x: 0, y: 0, z: 0, r: 0.24, c: 0xffffff, s: i / n * L, go: (o, t) => { const s = (o.s + t * 34) % L, f = track.at(s), d = safe(f, side * (f.w + (side > 0 ? f.sr : f.sl) + 0.3)); o.x = f.x + f.rx * d; o.y = f.y + 0.88; o.z = f.z + f.rz * d; } });
    }

    // ---- lamps
    /** Lit surface of revolution, colour from bottom (c0) to top (c1). */
    const lit = (x: number, y: number, z: number, pr: number[][], c0: number, c1: number, seg = 10, rib = 0) => { for (let i = 0; i < pr.length - 1; i++) b.lathe(x, y, z, [pr[i], pr[i + 1]] as [number, number][], seg, mix(c0, c1, i / Math.max(1, pr.length - 2)), { glow: true, k: rib && i % 2 ? 1 - rib : 1 }); };
    /** Paper globe with ribs, brightest a little below the middle. */
    const globe = (x: number, y: number, z: number, r: number, c: number, rows = 7, seg = 10) => {
      for (let i = 0; i < rows; i++) { const p = (j: number): [number, number] => [Math.sin(j / rows * Math.PI) * r, -Math.cos(j / rows * Math.PI) * r * 0.9], e = Math.abs((i + 0.5) / rows - 0.42) * 1.7; b.lathe(x, y, z, [p(i), p(i + 1)], seg, mix(mix(c, 0xfff8e2, 0.72), mix(c, C.plum, 0.12), Math.min(1, e)), { glow: true, k: i % 2 ? 0.93 : 1 }); }
      if (rows > 5) b.cyl(x, y + r * 0.86, z, r * 0.2, r * 0.2, r * 0.08, C.plum, 6);
    };
    const lamp = (x: number, y: number, z: number, h: number, kind: number, c: number, seg = 10) => {
      const s = h / 2.4, hot = mix(c, 0xfff6d8, 0.5), foot = [C.plum, C.mustard, C.cream, 0x54307f][kind % 4];
      b.lathe(x, y, z, [[0.44 * s, 0], [0.38 * s, 0.1 * s], [0.06 * s, 0.14 * s], [0.06 * s, h * 0.8]], Math.min(seg, 8), foot);
      const t = y + h;
      switch (kind % 5) {
        case 0: lit(x, t - 0.8 * s, z, [[0.75 * s, 0], [0.6 * s, 0.4 * s], [0.36 * s, 0.8 * s], [0, 0.82 * s]], hot, c, seg); break;
        case 1: globe(x, t - 0.55 * s, z, 0.6 * s, c, seg > 7 ? 6 : 4, seg); break;
        case 2: lit(x, t - 1.1 * s, z, [[0.45 * s, 0], [0.45 * s, 0.55 * s], [0.45 * s, 1.1 * s], [0, 1.1 * s]], hot, c, seg); break;
        case 3: lit(x, t - 0.6 * s, z, [[0.85 * s, 0], [0.8 * s, 0.25 * s], [0.5 * s, 0.5 * s], [0, 0.62 * s]], hot, c, seg); break;
        default: for (let i = 0; i < 3; i++) lit(x, t - (1.1 - i * 0.38) * s, z, [[0.3 * s, 0], [(0.72 - i * 0.14) * s, 0.02], [0.32 * s, 0.38 * s]], hot, c, seg);
      }
    };
    /** Lava lamp: only the back of the glass is drawn, so the blobs show in front of it. (x, z) is local, p the module. */
    const lava = (p: Spot, x: number, y: number, z: number, h: number, c: number, blob: number) => {
      const r = h * 0.17, y0 = y + h * 0.26, gh = h * 0.6, metal = C.steel;
      b.lathe(x, y, z, [[0, 0], [r * 1.25, 0], [r * 0.7, h * 0.14], [r * 1.05, h * 0.26], [0, h * 0.26]], 12, metal);
      b.lathe(x, y0, z, [[r * 0.5, gh], [r * 0.95, gh * 0.45], [r, 0]], 12, c, { glow: true }); b.lathe(x, y0 + gh, z, [[r * 0.56, 0], [r * 0.36, h * 0.14], [0, h * 0.14]], 12, metal);
      b.halo(x, y0 + gh * 0.5, z, h * 0.55, c, 0.55);
      const sn = Math.sin(p.ry), cs = Math.cos(p.ry), wx = p.x + x * cs + z * sn, wz = p.z - x * sn + z * cs;
      for (let i = 0; i < 3; i++) { const ph = i * 1.7 + x * 3 + p.s, sp = 0.35 + i * 0.09; beads.push({ x: wx, y: 0, z: wz, r: r * (0.62 - i * 0.09), c: i % 2 ? blob : mix(blob, 0xffffff, 0.3), s: 0, go: (o, t) => { const v = 0.5 - 0.5 * Math.cos(t * sp + ph); o.y = p.y + y0 + r * 0.5 + v * (gh - r * 1.1); o.x = wx + Math.sin(t * 0.5 + ph) * r * 0.2; } }); }
    };
    const chandelier = (x: number, y: number, z: number, r: number, top: number, c: number) => {
      b.box(x, y + r * 0.9, z, 0.09, top - y - r * 0.9, 0.09, C.mustard, { b: 0 }); b.lathe(x, y - r * 0.35, z, [[0, 0], [r * 0.2, r * 0.18], [r * 0.09, r * 0.6], [r * 0.2, r * 1.1], [0, r * 1.3]], 8, C.mustard);
      for (let i = 0; i < 6; i++) { const e = i / 6 * Math.PI * 2, s = Math.sin(e), o = Math.cos(e), R = r * (i % 2 ? 0.68 : 1), u = i % 2 ? r * 0.42 : 0; b.tube([[x, y + u, z], [x + s * R * 0.55, y + u - r * 0.28, z + o * R * 0.55], [x + s * R, y + u + r * 0.08, z + o * R]], 0.05, C.mustard, 3); b.cyl(x + s * R, y + u + r * 0.06, z + o * R, 0.1, 0.1, r * 0.22, C.cream, 5); b.ball(x + s * R, y + u + r * 0.42, z + o * R, r * 0.13, 0xfff0c0, { glow: true, seg: 5, sy: 1.6 }); }
      b.ball(x, y - r * 0.5, z, r * 0.16, c, { glow: true, seg: 6 }); b.halo(x, y + r * 0.2, z, r * 1.9, 0xffc46a, 0.6);
    };

    // ---- white sheets: a round grid that takes the height of what stands below and hangs down in folds
    const cloth = new Geo();
    const sheet = (p: Spot, x0: number, z0: number, w: number, d: number, H: (x: number, z: number) => number, far = false) => {
      const N = far ? 12 : 20, R = far ? 3 : 4, S = 2, c = col(rnd.pick(SHEET)), n0 = cloth.n, sn = Math.sin(p.ry), cs = Math.cos(p.ry), ph = rnd() * 6;
      for (let r = 0; r <= R + S; r++) for (let i = 0; i <= N; i++) {
        const e = i / N * Math.PI * 2, sx = Math.sin(e), sz = Math.cos(e), pw = (v: number) => Math.sign(v) * Math.abs(v) ** 0.42, t = Math.min(1, r / R), down = Math.max(0, r - R) / S;
        const wave = Math.sin(e * 7 + ph) * 0.12 * down + Math.sin(e * 5 + ph * 2) * 0.05 * down, f = t * (1 + down * 0.1) + wave, lx = pw(sx) * w / 2 * f, lz = pw(sz) * d / 2 * f;
        const top = H(pw(sx) * t, pw(sz) * t) - (r === R ? 0.07 : 0), y = top * (1 - down) + (down === 1 ? 0.03 : 0), X = x0 + lx, Z = z0 + lz;
        cloth.v(p.x + X * cs + Z * sn, p.y + y, p.z - X * sn + Z * cs, 0, 1, 0, c, (1 - 0.22 * down) * (1 + Math.sin(e * 7 + ph) * 0.24 * down));
      }
      for (let r = 0; r < R + S; r++) for (let i = 0; i < N; i++) { const v = n0 + r * (N + 1) + i; cloth.tri(v, v + N + 1, v + 1); cloth.tri(v + 1, v + N + 1, v + N + 2); }
    };
    const step = (v: number, e: number) => 1 / (1 + Math.exp(-v * e));
    const sofaH = (x: number, z: number) => 0.85 + 0.85 * step(-z - 0.3, 14) + 0.32 * step(Math.abs(x) - 0.78, 22) * (1 - step(-z - 0.3, 14));
    const chairH = (x: number, z: number) => 0.8 + 1.15 * step(-z - 0.25, 12) - 0.2 * x * x;
    const clockH = (x: number, z: number) => 3.5 - 0.45 * (x * x + z * z);
    const lampH = (x: number, z: number) => 2.7 - 1.5 * step(Math.hypot(x, z) - 0.62, 9);
    const slippers = (x: number, z: number) => { for (const s of [-0.22, 0.22]) { b.box(x + s, 0, z, 0.3, 0.14, 0.62, C.tomato, { b: 0.05 }); b.ball(x + s, 0.16, z + 0.1, 0.17, C.coral, { seg: 6, sy: 0.7 }); } };
    const tag = (x: number, z: number, i: number) => board(k, x, 0, z, 1.5, 1.12, a.price(['SPÖKBERT', 'VILA', 'TUPPLUR', 'LAKANIA'][i % 4], ['0:-', '795:-', 'zzz', '149:-'][i % 4]), { ry: 0.2 });

    // ---- neon
    const neon = (text: string, i: number) => a.rect('neon' + text, 512, 176, (c, w, h) => {
      const hex = '#' + NEON[i % 5].toString(16).padStart(6, '0'), hex2 = '#' + NEON[(i + 2) % 5].toString(16).padStart(6, '0');
      c.fillStyle = '#160a30'; c.fillRect(-2, -2, w + 4, h + 4); c.lineJoin = c.lineCap = 'round';
      const glowing = (colr: string, lw: number, fn: () => void) => { c.strokeStyle = c.shadowColor = colr; c.shadowBlur = 26; c.lineWidth = lw; fn(); fn(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = lw * 0.36; fn(); };
      glowing(hex2, 9, () => { c.beginPath(); c.roundRect(18, 18, w - 36, h - 36, 34); c.stroke(); });
      c.globalAlpha = 0; let px = 108; do fitText(c, text, w / 2, h / 2, 9999, px -= 4); while (c.measureText(text).width > w - 96); c.globalAlpha = 1;
      c.strokeStyle = c.shadowColor = hex; c.shadowBlur = 22; c.lineWidth = 11; c.strokeText(text, w / 2, h * 0.53); c.shadowBlur = 0; c.fillStyle = '#fffaf0'; c.fillText(text, w / 2, h * 0.53);
    });
    const TEXTS = ['NATTÖPPET', 'SIST UT SLÄCKER', 'STÄNGT (ÖPPET)', 'LAMPOR → LAMPOR', 'VI SER DIG', '40 W TYSTNAD'];
    const neonArrow = (dir: number, c: number, s: number) => { // three fat tubes, one behind the other
      for (let i = 0; i < 3; i++) { const x = dir * (i - 1.25) * 1.15 * s; b.tube([[x, -1 * s, 0.16], [x + dir * 0.95 * s, 0, 0.16], [x, 1 * s, 0.16]], 0.17 * s, mix(c, 0xffffff, 0.12 + i * 0.22), 6, { glow: true }); }
    };

    // ---- things along the road
    let turn = 0;
    const face = (cols5: number) => a.rect('lampwall' + cols5, 128 * cols5, 640, (c, w, h) => { // a wall of lamps as a picture
      c.fillStyle = '#1b0e3a'; c.fillRect(-2, -2, w + 4, h + 4); const cols = ['#ffb04a', '#ff7d5c', '#ffd98a', '#ff6f9c', '#9f7bff', '#4fdcc0'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < cols5; i++) {
        const x = (i + 0.5) * w / cols5, y = (r + 0.42) * h / 4, cc = cols[(i * 2 + r * 3 + (i * r) % 2) % 6], g = c.createRadialGradient(x, y, 0, x, y, 88);
        g.addColorStop(0, cc); g.addColorStop(1, 'rgba(27,14,58,0)'); c.globalAlpha = 0.55; c.fillStyle = g; c.fillRect(x - 88, y - 88, 176, 176); c.globalAlpha = 1;
        c.fillStyle = '#5b3a94'; c.fillRect(x - 4, y, 8, 76); c.fillRect(x - 24, y + 68, 48, 9); c.fillStyle = cc; c.beginPath();
        const t = (i + r * 2) % 4; t === 0 ? c.arc(x, y, 38, 0, 7) : t === 1 ? (c.moveTo(x - 46, y + 26), c.lineTo(x - 18, y - 36), c.lineTo(x + 18, y - 36), c.lineTo(x + 46, y + 26)) : t === 2 ? c.roundRect(x - 26, y - 42, 52, 74, 8) : c.ellipse(x, y + 14, 50, 44, 0, Math.PI, 0);
        c.fill(); c.fillStyle = 'rgba(255,250,225,.8)'; c.beginPath(); c.ellipse(x, y + 8, 17, 14, 0, 0, 7); c.fill();
      }
      c.fillStyle = '#6d48ab'; for (let r = 1; r <= 4; r++) c.fillRect(0, r * h / 4 - 11, w, 11); c.fillRect(0, 0, 12, h); c.fillRect(w - 12, 0, 12, h);
    }), shelfFace = face(5), endFace = face(1);
    const shelf = (): Module => ({ w: 6.4, d: 1.9, draw: () => {
      const n = ++turn, H = 4.7; b.shadow(0, 0, 6.2, 1.8);
      b.box(0, 0, -0.75, 6.2, H, 0.16, 0x3a2068, { b: 0 }); for (const s of [-1, 1]) b.box(s * 3.05, 0, 0, 0.14, H + 0.1, 1.6, 0x7a54ba, { b: 0 });
      b.sign(0, H / 2, -0.85, 6.1, H - 0.1, shelfFace, { ry: Math.PI, k: 0.85 });
      for (const s of [-1, 1]) { b.sign(s * 3.13, H / 2, -0.02, 1.4, H - 0.1, endFace, { ry: s * Math.PI / 2 }); b.box(s * 3.05, 0, 0.82, 0.16, H + 0.1, 0.05, mix(SHADE[n % 6], 0xffffff, 0.25), { glow: true, b: 0 }); }
      for (let r = 0; r < 3; r++) { b.box(0, 0.12 + r * 1.5, 0, 6.2, 0.13, 1.6, 0x8a64ca, { b: 0 }); for (let i = 0; i < 3; i++) lamp(-2 + i * 2 + (r % 2) * 0.3 - 0.15, 0.25 + r * 1.5, 0.1, 1.16 + ((i + r) % 3) * 0.08, [0, 2, 3, 0, 2][(n + i * 2 + r) % 5], SHADE[(n + i + r * 2) % 6], 5); }
      b.box(0, H, 0, 6.3, 0.14, 1.7, 0x7a54ba, { b: 0 }); lamp(-1.6, H + 0.14, 0, 1.8, n, SHADE[n % 6], 8); lamp(1.7, H + 0.14, 0, 1.5, n + 3, SHADE[(n + 3) % 6], 8);
      b.pool(0, 2, 4.4, 0xffb45a, 0.65);
    } });
    const rack = (y: number): Module => ({ w: 6.4, d: 1.9, draw: () => { // the same shelf with the lamps as pictures; beside the bridge it reaches down to the floor
      const n = ++turn, H = 3.6, T = H + y; b.at(0, -y, 0, 0, () => b.shadow(0, 0, 6.2, 1.8)); b.box(0, -y, 0, 6.2, T, 1.5, 0x3a2068, { b: 0 }); b.box(0, H, 0, 6.4, 0.16, 1.7, 0x8a64ca, { b: 0 });
      for (const s of [0, Math.PI]) { const z = Math.cos(s) * 0.76; b.sign(0, H / 2 - 1.2, z, 6.1, 4.8, shelfFace, { ry: s }); if (y > 3.6) b.sign(0, H / 2 - 6, z, 6.1, 4.8, shelfFace, { ry: s, k: 0.8 }); }
      for (const s of [-1, 1]) { b.sign(s * 3.11, H / 2 - 1.2, 0, 1.4, 4.8, endFace, { ry: s * Math.PI / 2 }); b.box(s * 3.12, -y, 0.8, 0.14, T, 0.06, mix(SHADE[n % 6], 0xffffff, 0.25), { glow: true, b: 0 }); }
      for (let i = 0; i < 3; i++) lamp(-2 + i * 2, H + 0.16, 0, 1.5 + (i + n) % 2 * 0.5, n + i, SHADE[(n + i * 2) % 6], 6);
    } });
    const lavas: Module = { w: 4.6, d: 2.4, draw: p => { const n = ++turn; b.shadow(0, 0, 4.4, 2.2); b.cyl(-1.2, 0, 0, 1, 1, 0.35, 0x54307f, 14); b.cyl(1.1, 0, 0, 1.1, 1.1, 0.7, 0x6d48ab, 14); lava(p, -1.2, 0.35, 0, 4.4, NEON[n % 5], NEON[(n + 2) % 5]); lava(p, 1.1, 0.7, 0, 3, NEON[(n + 3) % 5], NEON[(n + 1) % 5]); b.pool(0, 1.2, 3.6, NEON[n % 5], 0.7); } };
    const globes: Module = { w: 5.2, d: 3.4, draw: () => { const n = ++turn, c = [0xffc27a, 0xffa68a, 0xffe0a0][n % 3]; b.shadow(0, 0, 4.8, 3); for (const [x, z, r, y] of [[-1.2, -0.2, 1.45, 1.5], [1.5, 0.3, 0.95, 1.05], [0.9, -0.7, 0.8, 3.3]]) { if (y > 3) b.cyl(x, 0, z, 0.07, 0.07, y, C.plum, 4); else b.cyl(x, 0, z, r * 0.5, r * 0.5, 0.25, C.plum, 8); r > 1 ? globe(x, y, z, r, c, 7, 10) : globe(x, y, z, r, c, 5, 8); } b.halo(-1.2, 1.7, 0, 2.9, c, 0.5); b.pool(0, 1.2, 4.6, c, 0.8); } };
    const floorLamps: Module = { w: 4.4, d: 2.2, draw: () => { const n = ++turn; b.shadow(0, 0, 4, 2); for (let i = 0; i < 3; i++) lamp(-1.5 + i * 1.5, 0, i % 2 ? 0.45 : -0.35, 2.6 + ((i * 2 + n) % 3) * 0.75, n + i, SHADE[3 + (n + i * 2) % 3], 8); b.pool(0, 1, 4, 0xffc070, 0.8); } };
    const covered = (kind: number): Module => kind === 0
      ? { w: 5, d: 2.8, draw: p => { const n = ++turn; b.shadow(0, 0, 4.9, 2.7); sheet(p, 0, 0, 4.2, 2, sofaH); tag(1.6, 1.25, n); if (n % 2) slippers(-1, 1.2); } }
      : { w: 5.2, d: 2.8, draw: p => { const n = ++turn; b.shadow(0, 0, 5, 2.6); sheet(p, -1.35, 0, 1.9, 1.9, chairH); n % 2 ? sheet(p, 1.1, -0.2, 1.05, 0.95, clockH) : sheet(p, 1.1, 0, 1.6, 1.6, lampH); slippers(-1.3, 1.2); } };
    const charger: Module = { w: 5, d: 2.2, draw: p => { // vacuums asleep on their shelves
      const n = ++turn; b.shadow(0, 0, 4.8, 2); b.box(0, 0, -0.9, 4.8, 4.3, 0.16, 0x3a2068, { b: 0 }); for (const s of [-2.4, 2.4]) b.box(s, 0, 0, 0.16, 4.4, 1.9, C.mint, { b: 0 });
      const sn = Math.sin(p.ry), cs = Math.cos(p.ry);
      for (let r = 0; r < 3; r++) { b.box(0, 0.15 + r * 1.35, 0, 4.7, 0.14, 1.9, 0x8a64ca, { b: 0 }); b.box(0, 1.35 + r * 1.35, -0.78, 4.4, 0.1, 0.06, 0x54f0cf, { glow: true, b: 0 });
        for (let i = 0; i < 2; i++) if ((r + i + n) % 5) { const x = -1.15 + i * 2.3; { const y = 0.82 + r * 1.35, e = { rx: 1.25 }; b.lathe(x, y, 0, [[0.56, -0.16], [0.56, 0.08], [0.48, 0.16], [0, 0.18]], 9, C.cream, e); b.lathe(x, y, 0, [[0.6, -0.06], [0.6, 0.03]], 9, C.tomato, e); b.cyl(x, y + 0.2, 0.12, 0.17, 0.14, 0.12, C.tomato, 7, e); for (const o of [-0.2, 0.2]) b.box(x + o, y - 0.14, 0.2, 0.2, 0.05, 0.05, C.plum, { b: 0, rz: -o }); } // eyes shut
          beads.push({ x: p.x + (x + 0.75) * cs + 0.98 * sn, y: p.y + 0.22 + r * 1.35, z: p.z - (x + 0.75) * sn + 0.98 * cs, r: 0.12, c: 0x7dffb0, s: r * 1.1 + i * 2, go: (o, t) => { o.r = 0.07 + 0.07 * (0.5 + 0.5 * Math.sin(t * 1.6 + o.s)); } }); } }
      board(k, 0, 4.4, 0, 3.6, 0.8, a.board(['LADDAR. SCHH.', 'ZZZ 38 %', 'ROBOTEN VILAR'][n % 3], C.mint, C.plum, 384, 86)); b.pool(0, 1.6, 3.2, 0x54f0cf, 0.6);
    } };
    const neonStand = (side: number): Module => ({ w: 5.4, d: 2.4, draw: () => {
      const n = ++turn, c = NEON[n % 5]; b.shadow(0, 0, 5, 1.8);
      b.at(0, 0, 0, side * 0.42, () => {
        for (const x of [-1.9, 1.9]) { b.cyl(x, 0, 0, 0.1, 0.1, 2, C.plum, 6); b.box(x, 0, 0, 0.6, 0.14, 1.5, C.plum, { b: 0 }); }
        if (n % 2) { b.box(0, 1.5, 0, 5, 2.9, 0.22, 0x160a30, { b: 0.08 }); b.at(0, 2.95, 0, 0, () => neonArrow(-side, c, 1.05)); } else board(k, 0, 1.6, 0, 6, 2.06, neon(TEXTS[(n / 2) % 6], n), { frame: C.plum, two: true });
        b.halo(0, 2.9, 0.4, 2.6, c, 0.3);
      }); b.pool(0, 1.8, 4, c, 0.8);
    } });
    const stems = (y: number): Module => ({ w: 5, d: 2.2, draw: () => { // very tall lamps standing on the floor below the bridge
      const n = ++turn; b.at(0, -y, 0, 0, () => b.shadow(0, 0, 4.6, 2)); for (let i = 0; i < 2; i++) { const x = (i - 0.5) * 2.4, h = 1.7 + ((i + n) % 3) * 0.95; b.cyl(x, -y, 0, 0.55, 0.45, 0.2, C.plum, 8); b.cyl(x, -y, 0, 0.09, 0.09, y + h, C.mustard, 5); globe(x, h + 0.7, 0, 0.8, SHADE[(n + i) % 6], 5, 8); } b.halo(0, 3, 0, 2.6, 0xffc27a, 0.4);
    } });
    // giant desk lamps lean in over the road; they get their floor first
    let dl = 0;
    for (let s = 34; s < L - 20; s += 41) {
      const f = track.at(s), side = f.k > 0.004 ? -1 : f.k < -0.004 ? 1 : dl % 2 ? 1 : -1;
      if (f.y > 0.3 || inJump(k, s) || !openAbove(k, s)) continue;
      const o = side * (f.w + (side > 0 ? f.sr : f.sl) + 2.5), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(-side * f.rx, -side * f.rz);
      if (!place.take(x, z, ry, 3.2, 3.2, 0.5)) continue;
      const c = [0xb58bff, C.mint, C.mustard, C.violet, 0xff6f9c][dl++ % 5], dk = mix(c, C.plum, 0.35);
      b.at(x, 0, z, ry, () => {
        b.shadow(0, 0, 3.2, 3.2); b.lathe(0, 0, 0, [[1.5, 0], [1.5, 0.3], [1.2, 0.5], [0, 0.55]], 14, c); b.ball(0, 0.7, 0, 0.42, dk, { seg: 8 });
        for (const u of [-0.2, 0.2]) { b.tube([[u, 0.7, 0], [u, 6.4, -1.1]], 0.11, C.cream, 6); b.tube([[u, 6.4, -1.1], [u, 11.6, 4]], 0.11, C.cream, 6); }
        b.ball(0, 6.4, -1.1, 0.42, dk, { seg: 8 }); b.ball(0, 11.6, 4, 0.36, dk, { seg: 8 });
        b.lathe(0, 9.6, 4.9, [[2, 0], [1.8, 0.7], [1, 1.7], [0.5, 2.3], [0, 2.4]], 14, c, { rx: -0.22 }); lit(0, 9.62, 4.9, [[0, 0], [1.9, 0]], 0xffeec0, 0xffeec0, 14); b.ball(0, 9.6, 4.9, 0.7, 0xfffbe8, { glow: true, seg: 10 });
        b.cone(0, 9.5, 4.9, 1.7, 4.6, 9.2, 0xffcf7a); b.halo(0, 9.5, 4.9, 3.2, 0xffc870, 0.6); b.pool(0, 7, 7.5, 0xffc46a, 0.62, 0.055);
      });
    }
    let n = 0;
    lineRoad(k, 0.55, [1.6, 4.2], (_s, side, y) => {
      n++;
      if (y > 0.7 && n % 4 === 0) return null; // air between them, the hall below is worth seeing
      const o = y > 0.7 ? (n % 2 && y > 2 ? rack(y) : stems(y)) : [shelf(), covered(0), neonStand(side), globes, floorLamps, lavas, covered(1), rack(0), charger, globes, neonStand(side), lavas][n % 12];
      return { ...o, draw: p => inArea(p.x, p.z, () => o.draw(p)) };
    });
    // further away: walls of lamps and more sheets
    let m = 0;
    fill(k, 11, 5, 32, 6.4, 6.4, (x, z) => {
      if (m++ % 3 === 2) { const p: Spot = { x, z, y: 0, ry: Math.floor(m / 3) * Math.PI / 2, s: m, side: 1 }; sheet(p, 0, 0, 4.6, 2.4, sofaH, true); b.pool(0, 0, 4.5, 0xb58bff, 0.5); return; }
      b.box(0, 0, 0, 6.2, 6.6, 1.6, 0x2c1758, { b: 0 }); for (const s of [0, Math.PI]) b.sign(Math.sin(s) * 0.81, 3.3, Math.cos(s) * 0.81, 6.2, 6.4, shelfFace, { ry: s, k: 0.95 }); for (const s of [-1, 1]) b.sign(s * 3.11, 3.3, 0, 1.6, 6.4, endFace, { ry: s * Math.PI / 2, k: 0.95 });
      b.pool(0, 3.4, 4.5, SHADE[m % 6], 0.55); b.pool(0, -3.4, 4.5, SHADE[m % 6], 0.55);
    });
    // a sky of paper lanterns, never over the road
    const hung: number[][] = [];
    for (let i = 0; i < 900 && hung.length < 56; i++) {
      const x = rnd.r(q.minX - 28, q.maxX + 28), z = rnd.r(q.minZ - 28, q.maxZ + 28), r = rnd.r(0.9, 2.1), y = rnd.r(8.5, 18);
      if (track.clearance(x, z) < r + 1 || hung.some(o => Math.hypot(o[0] - x, o[1] - z) < 7)) continue;
      hung.push([x, z]); const c = rnd.pick([0xffc27a, 0xffb06a, 0xffe0a0, 0xff9a8a, 0xffc27a, 0xc7a0ff]);
      inArea(x, z, () => b.at(x, 0, z, 0, () => { globe(0, y, 0, r, c, 5, 8); b.box(0, y + r * 0.9, 0, 0.05, ROOF - y - r * 0.9, 0.05, 0x54307f, { b: 0 }); if (i % 3 === 0) b.halo(0, y, 0, r * 2.1, c, 0.4); }));
    }
    along(k, 70, 26, (i, s, hw, y) => { if (openAbove(k, s)) chandelier((i % 2 ? 1 : -1) * hw * 0.55, 10.6, 0, 2.3, ROOF - y, NEON[i % 5]); });
    along(k, 74, 52, (i, s, hw, y) => { if (openAbove(k, s)) { board(k, (i % 2 ? 1 : -1) * hw * 0.3, 7.6, 0, 7.8, 2.68, neon(TEXTS[i % 6], i + 1), { frame: 0x54307f, two: true }); for (const x of [-3, 3]) b.box((i % 2 ? 1 : -1) * hw * 0.3 + x, 10.5, 0, 0.06, ROOF - y - 10.5, 0.06, 0x54307f, { b: 0 }); } });
    // sign on the bridge, read from the road below
    for (let s = 0, best = 0; s < L; s += 1) { const f = track.at(s); if (f.y < 6 || best) continue; const u = track.samples.find(o => o.y < 1 && Math.hypot(o.x - f.x, o.z - f.z) < 1.5); if (!u) continue; best = 1;
      const e = f.w + Math.max(f.sl, f.sr) + 1.1; b.at(u.x - u.tx * e, 0, u.z - u.tz * e, u.h + Math.PI, () => { board(k, 0, f.y - 0.75, 0, 8.4, 1.5, a.board('BRON BÄR. OFTAST.', NIGHT, NEON[2], 640, 114, NEON[0]), { frame: C.tomato }); });
      for (const o of [-6, -2, 2, 6]) b.at(u.x + u.tx * o, f.y - 0.57, u.z + u.tz * o, u.h, () => b.box(0, 0, 0, 9, 0.06, 0.3, 0xffd98a, { glow: true, b: 0 })); }
    // ---- walls with high windows, the moon in one on each side
    const out = 34; outerWalls(k, out, ROOF, 0x3a2068, 0x44277a, 0x6d48ab);
    const pane = new Geo(), X0 = q.minX - out, X1 = q.maxX + out, Z0 = q.minZ - out, Z1 = q.maxZ + out;
    const wall = (x: number, z: number, ry: number, len: number, moonAt: number) => {
      const sn = Math.sin(ry), cs = Math.cos(ry), nx = Math.ceil(len / 24), w = len / nx;
      const v = (px: number, py: number, pz: number, c: number) => pane.v(x + px * cs + pz * sn, py, z - px * sn + pz * cs, sn, 0, cs, col(c));
      const quad = (x0: number, y0: number, x1: number, y1: number, pz: number, c0: number, c1: number) => { const o = v(x0, y0, pz, c0); v(x1, y0, pz, c0); v(x1, y1, pz, c1); v(x0, y1, pz, c1); pane.tri(o, o + 1, o + 2); pane.tri(o, o + 2, o + 3); };
      const disc = (cx: number, cy: number, r: number, pz: number, c: number, seg = 24) => { const o = v(cx, cy, pz, c); for (let i = 0; i <= seg; i++) v(cx + Math.cos(i / seg * 6.2832) * r, cy + Math.sin(i / seg * 6.2832) * r, pz, c); for (let i = 0; i < seg; i++) pane.tri(o, o + 1 + i, o + 2 + i); };
      for (let i = 0; i < nx; i++) {
        const p = (i + 0.5) * w - len / 2, a0 = p - 8, a1 = p + 8; quad(a0 - 0.6, 11.6, a1 + 0.6, 22.8, 0.62, 0x8a64ca, 0x6d48ab); quad(a0, 12.2, a1, 22.2, 0.68, 0x4a63c8, 0x182a78);
        for (let j = 0; j < 9; j++) { const sx = a0 + 0.6 + ((j * 5.3 + i * 3.7) % 14.8), sy = 13 + ((j * 3.1 + i * 1.9) % 8.6), r = 0.09 + (j % 3) * 0.05; quad(sx - r, sy - r, sx + r, sy + r, 0.74, 0xffffff, 0xffffff); }
        if (i === Math.floor((moonAt + len / 2) / w)) { disc(p + 1.2, 17.2, 4.5, 0.78, 0x7f95e8); disc(p + 1.2, 17.2, 3.9, 0.82, 0xfff3cf); for (const [dx, dy, r] of [[-1.4, 1, 0.8], [1.2, -0.6, 1.05], [-0.4, -2, 0.55], [1.5, 1.9, 0.45]]) disc(p + 1.2 + dx, 17.2 + dy, r, 0.86, 0xe9d6a6, 12); }
        for (const o of [-2.7, 2.7]) quad(p + o - 0.17, 12.2, p + o + 0.17, 22.2, 0.95, 0x8a64ca, 0x6d48ab); quad(a0, 17 - 0.15, a1, 17 + 0.15, 0.95, 0x8a64ca, 0x8a64ca);
      }
    };
    wall((X0 + X1) / 2, Z0, 0, X1 - X0, -20); wall((X0 + X1) / 2, Z1, Math.PI, X1 - X0, (X0 + X1) / 2); wall(X0, (Z0 + Z1) / 2, Math.PI / 2, Z1 - Z0, 20); wall(X1, (Z0 + Z1) / 2, -Math.PI / 2, Z1 - Z0, -20);
    const panes = new THREE.Mesh(pane.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); k.group.add(panes);
    const cg = cloth.build(); cg.computeVertexNormals(); const clothMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2c48 }); k.group.add(new THREE.Mesh(cg, clothMat));
    const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true }), beadMat = new THREE.MeshBasicMaterial(); k.patches([...areas.values()], lampMat);
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), beadMat, beads.length), M = new THREE.Matrix4();
    beads.forEach((o, i) => im.setColorAt(i, col(o.c))); im.frustumCulled = false; k.group.add(im); k.sift(im, 1, 110);
    let hemi: THREE.HemisphereLight | undefined; // tells how dark somebody has made it
    k.tick.push(t => {
      hemi ??= k.group.children.find(o => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight | undefined; const v = 1 - 0.93 * (1 - (hemi?.intensity ?? night.hemi[2]) / night.hemi[2]); lampMat.color.setScalar(v); beadMat.color.setScalar(v); clothMat.emissiveIntensity = v;
      for (let i = 0; i < beads.length; i++) { const o = beads[i]; o.go?.(o, t); im.setMatrixAt(i, M.makeScale(o.r, o.r, o.r).setPosition(o.x, o.y, o.z)); } im.instanceMatrix.needsUpdate = true;
    });
  },
};
