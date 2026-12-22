/** Solid posts, moving things, parcels and small shared props. */
import * as THREE from 'three';
import type { MoverLook, PostLook } from '../../shared/types';
import { C, css, FONT, mix, rr, texture, type Atlas, type Builder, type Rnd } from './kit';

export function potPlant(b: Builder, x: number, z: number, s = 1, pot = C.coral, y = 0) {
  b.cyl(x, y, z, 0.32 * s, 0.44 * s, 0.6 * s, pot, 10); b.cyl(x, y + 0.52 * s, z, 0.48 * s, 0.48 * s, 0.12 * s, mix(pot, C.cream, 0.4), 10);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, l = 0.55 + (i % 3) * 0.16;
    b.ball(x + Math.sin(a) * l * 0.55 * s, y + (0.95 + (i % 4) * 0.24) * s, z + Math.cos(a) * l * 0.55 * s, 0.34 * s, i % 2 ? C.leaf : C.leaf2, { seg: 6, sy: 1.5, rz: -Math.sin(a) * 0.6, rx: Math.cos(a) * 0.6 });
  }
}
export function carton(b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, ry = 0) {
  b.box(x, y, z, w, h, d, tone, { ry, b: 0 });
}
export function fir(b: Builder, x: number, z: number, s: number, snow: boolean, seg = 8) {
  b.cyl(x, 0, z, 0.22 * s, 0.18 * s, 0.8 * s, 0x5a3a2a, 6);
  for (let i = 0; i < 4; i++) {
    const r = (1.55 - i * 0.36) * s, y = (0.6 + i * 0.85) * s;
    b.lathe(x, y, z, [[0, 0.1 * s], [r, 0], [r * 0.32, 1.05 * s], [0, 1.25 * s]], seg, i % 2 ? 0x1f6b55 : 0x17594a, { ry: i });
    if (snow) b.lathe(x, y + 0.42 * s, z, [[r * 0.66, 0], [r * 0.33, 0.7 * s], [0, 0.95 * s]], seg, C.snow, { ry: i });
  }
}
export function floorLamp(b: Builder, x: number, z: number, h: number, shade: number, lit = 0xffe2a8) {
  b.cyl(x, 0, z, 0.36, 0.3, 0.1, C.plum, 10); b.cyl(x, 0, z, 0.05, 0.05, h, C.plum, 6);
  b.lathe(x, h - 0.15, z, [[0, 0], [0.52, 0]], 10, lit, { glow: true }); b.lathe(x, h - 0.15, z, [[0.52, 0], [0.3, 0.6], [0, 0.62]], 10, mix(shade, lit, 0.45), { glow: true });
}

/** Obstacle standing on the road; radius r is what the physics uses. */
export function post(b: Builder, a: Atlas, look: PostLook, r: number) {
  for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2; b.box(Math.sin(q) * (r + 0.3), 0.01, Math.cos(q) * (r + 0.3), 0.42, 0.05, 0.2, i % 2 ? C.tomato : C.cream, { ry: q, b: 0 }); }
  b.shadow(0, 0, r * 2.4, r * 2.4);
  switch (look) {
    case 'lamp': // overgrown floor lamp
      b.cyl(0, 0, 0, r, r * 0.8, 0.35, C.plum, 16); b.cyl(0, 0.3, 0, 0.12, 0.12, 3, C.mustard, 8);
      b.lathe(0, 2.7, 0, [[1.25, 0], [1.15, 0.12], [0.62, 1.25], [0, 1.3]], 16, C.tomato); b.lathe(0, 2.72, 0, [[0, 0], [1.2, 0]], 16, 0xffe2a8, { glow: true });
      b.ball(0, 2.75, 0, 0.36, 0xfff3cf, { glow: true, seg: 8 }); b.pool(0, 0, 4.5, 0xffc070, 0.8, 0.06); break;
    case 'plant': potPlant(b, 0, 0, 1.9, C.mint); break;
    case 'pallet':
      for (const z of [-0.6, 0, 0.6]) b.box(0, 0, z, 1.7, 0.12, 0.26, C.wood);
      b.box(0, 0.12, 0, 1.8, 0.08, 1.7, C.oak);
      for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) carton(b, (i % 2 - 0.5) * 0.8, 0.2 + y * 0.58, (i < 2 ? -0.4 : 0.4), 0.76, 0.55, 0.76, [C.kraft, 0xd8ab7a, 0xb98655][(i + y) % 3], (i + y) * 0.05);
      b.box(0, 1.94, 0, 1.66, 0.08, 0.2, C.tomato); break;
    case 'pillar': b.cyl(0, 0, 0, r, r, 4, C.cream, 16); for (let i = 0; i < 3; i++) b.cyl(0, 0.3 + i * 0.6, 0, r + 0.03, r + 0.03, 0.3, C.tomato, 16); break;
    case 'cone':
      b.box(0, 0, 0, 1.05, 0.12, 1.05, C.plum); b.cyl(0, 0.1, 0, 0.42, 0.1, 1.35, C.tomato, 12); b.cyl(0, 0.45, 0, 0.345, 0.27, 0.28, C.cream, 12); b.cyl(0, 0.92, 0, 0.24, 0.17, 0.2, C.cream, 12); break;
    case 'chair': // egg shaped swivel chair
      b.cyl(0, 0, 0, 0.75, 0.6, 0.12, C.plum, 14); b.cyl(0, 0.1, 0, 0.1, 0.1, 0.6, C.steel, 8);
      b.lathe(0, 0.6, 0, [[0, 0], [0.6, 0.08], [0.95, 0.55], [0.95, 0.75], [0.8, 0.75], [0.6, 0.45], [0, 0.4]], 14, C.violet, { smooth: true });
      b.ball(0, 1.75, 0.55, 0.85, C.violet, { seg: 12, sy: 1.05, rx: 0.2 }); b.ball(0, 1.7, 0.22, 0.66, C.coral, { seg: 10 }); b.ball(0, 1.12, -0.1, 0.7, C.coral, { seg: 10, sy: 0.35 }); break;
    case 'pepper': // turned wood pepper mill
      b.lathe(0, 0, 0, [[0, 0], [0.85, 0], [0.88, 0.25], [0.55, 0.9], [0.5, 1.4], [0.72, 1.9], [0.75, 2.1], [0.3, 2.2]], 16, 0x7a3b22, { smooth: true });
      b.lathe(0, 2.15, 0, [[0.35, 0], [0.72, 0.15], [0.7, 0.55], [0.3, 0.85], [0, 0.88]], 16, 0x93492a, { smooth: true }); b.cyl(0, 0.2, 0, 0.9, 0.86, 0.12, C.mustard, 16); b.ball(0, 3.12, 0, 0.17, C.mustard, { seg: 8 }); break;
    case 'snowman':
      b.ball(0, 0.75, 0, 0.95, C.snow, { seg: 14 }); b.ball(0, 1.95, 0, 0.66, C.snow, { seg: 12 }); b.ball(0, 2.8, 0, 0.46, C.snow, { seg: 12 });
      b.cyl(0, 2.25, 0, 0.62, 0.55, 0.22, C.tomato, 12); b.box(0.3, 1.6, -0.6, 0.24, 0.75, 0.1, C.tomato, { rx: 0.15 });
      b.lathe(0, 2.82, -0.42, [[0.09, 0], [0, 0.55]], 6, 0xff8a1f, { rx: -Math.PI / 2 });
      for (const x of [-0.17, 0.17]) b.ball(x, 2.95, -0.4, 0.07, C.dark, { seg: 6 });
      b.box(0, 3.1, 0, 0.7, 0.55, 0.7, C.kraft, { ry: 0.3, b: 0.02 }); b.box(0, 3.12, 0, 0.74, 0.55, 0.14, C.tomato, { ry: 0.3, b: 0 }); break; // carton for a hat
    case 'blocks':
      b.box(0, 0, 0, 1.5, 0.95, 1.5, C.tomato, { b: 0.16 }); b.cyl(0, 0.95, 0, 0.72, 0.72, 0.8, C.mint, 16); b.box(0, 1.75, 0, 1.1, 0.85, 1.1, C.mustard, { ry: 0.6, b: 0.14 });
      b.prism(0, 2.6, 0, [[-0.6, 0], [0.6, 0], [0, 0.8]], 0.7, C.violet, { ry: 0.2 }); break;
    case 'tree': fir(b, 0, 0, 1.05, true, 10); for (let i = 0; i < 16; i++) { const q = i * 2.1, h = 0.9 + i * 0.19, rr2 = 1.45 - i * 0.075; b.ball(Math.sin(q) * rr2, h, Math.cos(q) * rr2, 0.12, [0xffd27a, 0xff8a6b, 0x9ff5da][i % 3], { glow: true, seg: 5 }); } b.pool(0, 0, 4, 0xffb060, 0.6, 0.06); break;
  }
}

/** Moving thing, front = +z. Returns parts that spin. */
export function mover(b: Builder, a: Atlas, look: MoverLook, r: number) {
  if (look !== 'ball') b.shadow(0, 0, r * 2.2, r * 2.4, 0.04);
  const wheel = (x: number, z: number, q = 0.34) => b.cyl(x - 0.13, q, z, q, q, 0.26, C.dark, 10, { rz: -Math.PI / 2 });
  switch (look) {
    case 'forklift':
      b.box(0, 0.3, -0.35, 1.5, 0.95, 1.9, C.tomato, { b: 0.14 }); b.box(0, 0.45, -1.2, 1.4, 0.95, 0.5, C.plum, { b: 0.12 });
      b.box(0, 1.2, -0.5, 0.8, 0.2, 0.7, C.plum); b.box(0, 1.3, -0.85, 0.8, 0.7, 0.16, C.plum, { rx: -0.1 });
      for (const x of [-0.65, 0.65]) { b.box(x, 1.2, 0.35, 0.1, 1.45, 0.1, C.plum); b.box(x, 1.2, -1.05, 0.1, 1.45, 0.1, C.plum); b.box(x * 0.55, 0.2, 0.75, 0.13, 3.1, 0.13, C.steel); b.box(x * 0.6, 0.18, 1.4, 0.18, 0.08, 1.3, C.steel); wheel(x, 0.4, 0.38); wheel(x, -1, 0.32); }
      b.box(0, 2.6, -0.35, 1.5, 0.12, 1.65, C.tomato); b.box(0, 2.4, 0.75, 0.9, 0.12, 0.16, C.steel);
      b.ball(0, 2.85, -0.7, 0.17, 0xffc23a, { glow: true, seg: 8 });
      for (const x of [-0.5, 0.5]) b.ball(x, 1.02, 0.62, 0.13, 0xfff3cf, { glow: true, seg: 6 });
      b.box(0, 0.28, 1.45, 1.35, 0.1, 1.1, C.wood); carton(b, 0, 0.38, 1.45, 1.2, 0.85, 1, C.kraft); b.box(0, 0.39, 1.45, 0.2, 0.86, 1.02, C.tomato); break;
    case 'trolley': // flatbed with a teetering load
      b.box(0, 0.32, 0, 1.3, 0.14, 2, C.steel); for (const x of [-0.5, 0.5]) { wheel(x, 0.75, 0.2); wheel(x, -0.75, 0.2); b.cyl(x, 0.4, -0.95, 0.05, 0.05, 1.05, C.plum, 6); }
      b.box(0, 1.4, -0.95, 1.15, 0.12, 0.12, C.tomato);
      carton(b, 0, 0.46, 0.05, 1.15, 0.55, 1.6, C.kraft, 0.04); carton(b, 0.03, 1.01, 0, 1.05, 0.45, 1.35, 0xd8ab7a, -0.07); carton(b, -0.02, 1.46, 0.1, 0.8, 0.5, 0.9, 0xb98655, 0.18);
      b.box(0.02, 1.02, 0, 1.08, 0.46, 0.16, C.tomato, { ry: -0.07, b: 0 }); potPlant(b, 0, 0.1, 0.6, C.violet, 1.96); break;
    case 'plow':
      b.box(0, 0.5, -0.5, 1.8, 1, 2.4, 0xff8a1f, { b: 0.16 }); b.box(0, 1.5, -0.75, 1.6, 1.15, 1.4, C.plum, { b: 0.14 }); b.box(0, 1.65, -0.02, 1.35, 0.8, 0.08, 0xffe2a8, { glow: true, b: 0 }); b.box(0, 2.62, -0.75, 1.7, 0.16, 1.5, C.snow, { b: 0.06 });
      for (const x of [-0.85, 0.85]) { wheel(x, 0.3, 0.52); wheel(x, -1.2, 0.52); } b.ball(0, 2.95, -0.7, 0.22, 0xffa52a, { glow: true, seg: 8 });
      b.box(0, 0.1, 1.35, 3.2, 1.15, 0.22, C.steel, { rx: -0.22 }); for (let i = 0; i < 5; i++) b.box(-1.28 + i * 0.64, 0.16, 1.48, 0.32, 0.3, 0.1, i % 2 ? C.cream : C.tomato, { rx: -0.22, b: 0 });
      for (const x of [-0.6, 0.6]) b.ball(x, 1.35, 0.7, 0.17, 0xfff3cf, { glow: true, seg: 6 }); b.pool(0, 4.5, 3.6, 0xffe2a8, 0.9, 0.08); break;
    case 'ball': break; // built by the caller
    case 'vacuum': // floor polisher the size of a kart
      b.cyl(0, 0.08, 0, r, r, 0.42, C.plum, 20); b.lathe(0, 0.5, 0, [[r, 0], [r * 0.93, 0.12], [0, 0.18]], 20, C.cream); b.cyl(0, 0.62, -0.1, 0.36, 0.3, 0.14, C.tomato, 14);
      b.cyl(0, 0.24, 0, r + 0.05, r + 0.05, 0.12, C.mint, 20, { glow: true }); for (const x of [-0.28, 0.28]) { b.ball(x, 0.6, 0.55, 0.15, C.white, { seg: 8 }); b.ball(x, 0.62, 0.67, 0.07, C.dark, { seg: 6 }); } b.cyl(0, 0.7, -0.45, 0.02, 0.02, 0.7, C.plum, 5); b.ball(0, 1.42, -0.45, 0.1, C.tomato, { glow: true, seg: 6 }); break;
  }
}
/** Rolling ball: meatball in the restaurant, stitched play ball elsewhere. */
export function rollingBall(b: Builder, r: number, meat: boolean, rnd: Rnd) {
  if (meat) {
    b.ball(0, 0, 0, r * 0.95, 0x8a4a26, { seg: 14 });
    for (let i = 0; i < 26; i++) { const u = rnd.r(-1, 1), q = rnd() * 6.28, s = Math.sqrt(1 - u * u) * r * 0.86; b.ball(Math.sin(q) * s, u * r * 0.86, Math.cos(q) * s, r * rnd.r(0.16, 0.28), rnd.pick([0x7a3d1e, 0x9a5630, 0xa9653a]), { seg: 6 }); }
  } else for (let i = 0; i < 6; i++) { // beach-ball wedges, built as slices of a sphere
    const c = [C.tomato, C.cream, C.violet, C.cream, C.mint, C.cream][i];
    const pts: number[][] = []; for (let j = 0; j <= 8; j++) { const t = j / 8 * Math.PI; pts.push([Math.sin(t), -Math.cos(t)]); }
    b.wedge(r, i / 6 * Math.PI * 2, Math.PI / 3, pts, c);
  }
}

/** Parcel texture: kraft paper, tape cross, winking face. */
export function parcelTexture() {
  return texture(256, 256, (c, w, h) => {
    c.fillStyle = '#dca970'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a8763f'; c.lineWidth = 14; c.strokeRect(0, 0, w, h);
    c.fillStyle = css(C.tomato); c.fillRect(w / 2 - 28, 0, 56, h); c.fillRect(0, h / 2 - 28, w, 56);
    c.save(); c.translate(w / 2, h / 2); c.rotate(-0.1);
    c.fillStyle = css(C.plum); rr(c, -74, -80, 148, 160, 30); c.fill(); c.fillStyle = css(C.cream); rr(c, -65, -71, 130, 142, 24); c.fill();
    // a parcel that winks: one open eye, one shut, a crooked smile
    c.fillStyle = c.strokeStyle = css(C.plum); c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.arc(-27, -20, 13, 0, 7); c.fill();
    c.beginPath(); c.moveTo(12, -18); c.lineTo(42, -24); c.stroke();
    c.beginPath(); c.arc(2, 6, 32, 0.25, 2.5); c.stroke(); c.restore();
  }, false);
}
export const glowDisc = (hard = false) => texture(128, 128, (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(hard ? 0.55 : 0.35, 'rgba(255,255,255,.55)'); g.addColorStop(hard ? 0.8 : 0.7, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
}, false);
export type { THREE };
