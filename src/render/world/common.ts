/** Helpers shared by the themes: walking along the road, floors, hanging things. */
import type { Rect, Spot } from './kit';
import { C, type Ctx2D } from './kit';
import type { Kit } from './road';

export interface Module { w: number; d: number; draw(p: Spot): void }
/** Lines both sides of the road with modules, leaving no overlaps. */
export function lineRoad(k: Kit, gap: number, between: [number, number], choose: (s: number, side: number, y: number) => Module | null, slack = 2.5, scale = 1) {
  for (const side of [-1, 1]) for (let s = 4; s < k.track.length - 2;) {
    const m = choose(s, side, k.track.at(s).y);
    if (!m) { s += 3; continue; }
    const w = m.w * scale, p = k.place.beside(s + w / 2, side, w, m.d * scale, gap, slack);
    if (!p) { s += 2; continue; }
    k.b.at(p.x, p.y, p.z, p.ry, () => m.draw(p), scale);
    s += w + k.rnd.r(between[0], between[1]);
  }
}
/** Fills floor further away with cheap things on a jittered grid. */
export function fill(k: Kit, step: number, margin: number, out: number, w: number, d: number, draw: (x: number, z: number, clear: number) => void) {
  const q = k.track.bounds;
  for (let x = q.minX - out; x <= q.maxX + out; x += step) for (let z = q.minZ - out; z <= q.maxZ + out; z += step) {
    const px = x + k.rnd.r(-1, 1) * step * 0.2, pz = z + k.rnd.r(-1, 1) * step * 0.2, c = k.track.clearance(px, pz, k.place.storeys ? 0 : undefined);
    if (c < margin + Math.min(w, d) / 2 || c > out) continue;
    const ry = Math.floor(k.rnd() * 4) * Math.PI / 2;
    if (k.place.take(px, pz, ry, w, d, margin, k.place.storeys ? 0 : undefined)) k.b.at(px, 0, pz, ry, () => draw(px, pz, c));
  }
}
/** Carts and camera fly high here: nothing may hang low. */
export const inJump = (k: Kit, s: number) => k.track.def.features.some(q => { const g = k.track.delta(q.u * k.track.length, s); return q.kind === 'ramp' && g > -6 && g < 32; });
/** Runs fn at even distances with the frame's axis across the road; y = road height. */
export function along(k: Kit, every: number, offset: number, fn: (i: number, s: number, halfWidth: number, y: number) => void) {
  const n = Math.max(1, Math.round(k.track.length / every));
  for (let i = 0; i < n; i++) {
    const s = (i / n) * k.track.length + offset, f = k.track.at(s);
    if (every > 25 && Math.abs(k.track.delta(0, s)) < 16) continue; // keep the start gantry free
    if (every > 25 && inJump(k, s)) continue;
    k.b.at(f.x, f.y, f.z, f.h + Math.PI, () => fn(i, s, f.w + Math.max(f.sl, f.sr), f.y));
  }
}
/** Is the space above the road at s free of a bridge? */
export const openAbove = (k: Kit, s: number) => {
  const f = k.track.at(s);
  return !k.track.samples.some(q => q.y > f.y + 3 && Math.hypot(q.x - f.x, q.z - f.z) < 17);
};
/** Framed board, bottom edge at y, picture on the front and (two) the back. */
export function board(k: Kit, x: number, y: number, z: number, w: number, h: number, r: Rect, o: { frame?: number; two?: boolean; ry?: number; hang?: number } = {}) {
  k.b.at(x, y, z, o.ry ?? 0, () => {
    k.b.box(0, 0, 0, w + 0.3, h + 0.3, 0.2, o.frame ?? C.plum, { b: 0.06, k: 1 });
    k.b.sign(0, h / 2 + 0.15, 0.1, w, h, r);
    if (o.two) k.b.sign(0, h / 2 + 0.15, -0.1, w, h, r, { ry: Math.PI });
    if (o.hang) for (const q of [-0.4, 0.4]) k.b.box(q * w, h + 0.3, 0, 0.06, o.hang, 0.06, C.plum, { b: 0 });
  });
}
export const speckle = (c: Ctx2D, w: number, h: number, n: number, cols: string[], size = 3) => {
  for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.35 + (i % 5) * 0.1; c.beginPath();
    const x = (i * 127.13 + (i % 7) * 31) % w, y = (i * 71.71 + (i % 11) * 17) % h;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -size && x + ox < w + size && y + oy > -size && y + oy < h + size) { c.moveTo(x + ox, y + oy); c.ellipse(x + ox, y + oy, size * (0.4 + (i % 4) * 0.22), size * (0.35 + (i % 3) * 0.2), i, 0, 7); }
    c.fill(); }
  c.globalAlpha = 1;
};
/** Outer walls of the building. */
export function outerWalls(k: Kit, out: number, h: number, lower: number, upper: number, band: number) {
  const q = k.track.bounds, x0 = q.minX - out, x1 = q.maxX + out, z0 = q.minZ - out, z1 = q.maxZ + out, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const side = (x: number, z: number, ry: number, len: number) => k.b.at(x, 0, z, ry, () => {
    const n = Math.ceil(len / 24), w = len / n;
    for (let i = 0; i < n; i++) { const p = (i + 0.5) * w - len / 2; k.b.box(p, 0, 0, w, h * 0.4, 1, lower, { b: 0 }); k.b.box(p, h * 0.4, 0.05, w, h * 0.05, 1.1, band, { b: 0 }); k.b.box(p, h * 0.45, 0, w, h * 0.55, 1, upper, { b: 0 }); k.b.box(p - w / 2, 0, 0.3, 0.9, h, 1, band, { b: 0 }); }
  });
  side(cx, z0, 0, x1 - x0); side(cx, z1, Math.PI, x1 - x0); side(x0, cz, Math.PI / 2, z1 - z0); side(x1, cz, -Math.PI / 2, z1 - z0);
}
