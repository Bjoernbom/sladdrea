import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GoodId } from '../../shared/types';

/**
 * The eight products on the shopping list. Origin at the bottom, front towards +z, about 0.8 m tall.
 * Geometry and material are shared by every call: do not dispose them from the outside.
 */
const PLUM = 0x4a2560, TOMATO = 0xff5a36, CREAM = 0xfff4e0, MINT = 0x3ed6a8, CORAL = 0xff8a6b,
  VIOLET = 0x9b6bff, MUSTARD = 0xf2b632, KRAFT = 0xc89b6a, LEAF = 0x2f9e6e, COFFEE = 0x5a2f22;

type Paint = number | ((x: number, y: number, z: number) => number);
interface Place { p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number] }

/** One painted piece. A Paint function is asked once per triangle, before the piece is placed. */
function part(src: THREE.BufferGeometry, paint: Paint, at: Place = {}): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src;
  g.deleteAttribute('uv');
  const pos = g.getAttribute('position'), col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const mid = (f: (j: number) => number) => (f(i) + f(i + 1) + f(i + 2)) / 3;
    c.set(typeof paint === 'number' ? paint : paint(mid(j => pos.getX(j)), mid(j => pos.getY(j)), mid(j => pos.getZ(j))));
    for (let j = i; j < i + 3; j++) c.toArray(col, j * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const [px, py, pz] = at.p ?? [0, 0, 0], [rx, ry, rz] = at.r ?? [0, 0, 0], [sx, sy, sz] = at.s ?? [1, 1, 1];
  return g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
}

const cyl = (top: number, bottom: number, h: number, n = 10) => new THREE.CylinderGeometry(top, bottom, h, n);
const ball = (r: number, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const ring = (r: number, t: number, a = 5, b = 12, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);

function slab(points: [number, number][], depth: number) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 1 });
}

const BUILD: Record<GoodId, () => THREE.BufferGeometry[]> = {
  // A stack of pebbles with its hat on crooked.
  lamp: () => [
    part(cyl(0.17, 0.21, 0.06, 12), PLUM, { p: [0, 0.03, 0] }),
    part(ball(0.13), VIOLET, { p: [0, 0.16, 0], s: [1, 0.85, 1] }),
    part(ball(0.1), CREAM, { p: [0.01, 0.32, 0], s: [1, 0.8, 1] }),
    part(ball(0.075), MINT, { p: [0, 0.44, 0], s: [1, 0.8, 1] }),
    part(cyl(0.13, 0.32, 0.29, 12), (_x, y) => (y < -0.14 ? 0xffe9a8 : TOMATO), { p: [0.02, 0.645, 0], r: [0.06, 0, -0.17] }),
    part(cyl(0.325, 0.335, 0.045, 12), CREAM, { p: [-0.003, 0.51, 0], r: [0.06, 0, -0.17] }),
    part(ball(0.035, 6, 4), MUSTARD, { p: [0.05, 0.81, 0] }),
  ],
  // Pot with a face and too much hair.
  plant: () => [
    part(cyl(0.21, 0.15, 0.3, 12), TOMATO, { p: [0, 0.17, 0] }),
    part(cyl(0.24, 0.24, 0.07, 12), CORAL, { p: [0, 0.33, 0] }),
    part(cyl(0.2, 0.2, 0.02, 10), COFFEE, { p: [0, 0.37, 0] }),
    part(ball(0.026, 5, 4), PLUM, { p: [-0.07, 0.21, 0.185] }),
    part(ball(0.026, 5, 4), PLUM, { p: [0.07, 0.21, 0.185] }),
    part(ring(0.04, 0.011, 4, 5, Math.PI), PLUM, { p: [0, 0.175, 0.178], r: [0.15, 0, Math.PI] }),
    ...[0, 1, 2, 3, 4, 5, 6].map(i => {
      const a = (i / 6) * Math.PI * 2 + 0.3, mid = i === 6, lean = mid ? 0.05 : 0.72, len = mid ? 0.21 : 0.17 + (i % 2) * 0.03;
      const out = mid ? 0 : 0.05 + Math.sin(lean) * len;
      const leaf = ball(1, 6, 4).scale(0.085, len, 0.03);
      leaf.rotateX(lean).rotateY(a);
      return part(leaf, i % 2 ? LEAF : MINT, { p: [Math.sin(a) * out, 0.38 + Math.cos(lean) * len, Math.cos(a) * out] });
    }),
  ],
  // The chair with ears.
  chair: () => [
    part(slab([[-0.2, 0], [0.2, 0], [0.23, 0.26], [0.21, 0.42], [0.1, 0.32], [-0.1, 0.32], [-0.21, 0.42], [-0.23, 0.26]], 0.05), VIOLET, { p: [0, 0.4, -0.2], r: [-0.14, 0, 0] }),
    part(cyl(0.05, 0.05, 0.03, 8), CREAM, { p: [0, 0.6, -0.17], r: [1.43, 0, 0] }),
    part(cyl(0.27, 0.24, 0.07, 12), PLUM, { p: [0, 0.35, 0.02] }),
    part(ball(0.25, 12, 5), MUSTARD, { p: [0, 0.39, 0.03], s: [1, 0.22, 1] }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) =>
      part(cyl(0.04, 0.024, 0.36, 6), (_x, y) => (y < -0.17 ? CREAM : KRAFT), { p: [x * 0.17, 0.17, 0.02 + z * 0.16], r: [-z * 0.2, 0, x * 0.2] })),
  ],
  // Stands on one corner, as only the well-stuffed can.
  pillow: () => {
    const side = (dir: number) => {
      const g = new THREE.PlaneGeometry(2, 2, 8, 8), p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), puff = Math.pow(Math.max(0, (1 - x ** 4) * (1 - y ** 4)), 0.55);
        p.setXYZ(i, x * 0.29 * (1 - 0.16 * (1 - y * y)), y * 0.29 * (1 - 0.16 * (1 - x * x)), puff * 0.14 - 0.05 * Math.exp(-(x * x + y * y) * 14));
      }
      if (dir < 0) g.rotateY(Math.PI);
      g.computeVertexNormals();
      let tri = 0; // two triangles per cell, row by row: stripes follow the columns
      return part(g, () => ([2, 5].includes((tri++ >> 1) % 8) ? CREAM : CORAL), { p: [0, 0.4, 0], r: [0, 0, Math.PI / 4] });
    };
    return [
      side(1), side(-1),
      part(ball(0.035, 6, 4), PLUM, { p: [0, 0.4, 0.1] }), part(ball(0.035, 6, 4), PLUM, { p: [0, 0.4, -0.1] }),
      ...[0, 1, 2, 3].map(i => {
        const a = i * Math.PI / 2;
        return part(new THREE.ConeGeometry(0.05, 0.1, 6).translate(0, -0.04, 0), VIOLET, { p: [Math.sin(a) * 0.36, 0.4 - Math.cos(a) * 0.36, 0], r: [0, 0, a], s: [1, 0.75, 1] });
      }),
    ];
  },
  // More bucket than mug.
  mug: () => [
    part(cyl(0.25, 0.2, 0.5, 14), (_x, y) => (y > 0.24 ? COFFEE : MINT), { p: [-0.05, 0.25, 0] }),
    part(cyl(0.242, 0.229, 0.13, 14), (x, _y, z) => (Math.round(Math.atan2(x, z) / (Math.PI / 7) - 0.5) % 2 ? CREAM : PLUM), { p: [-0.05, 0.27, 0] }),
    part(ring(0.245, 0.028, 4, 14), CREAM, { p: [-0.05, 0.505, 0], r: [Math.PI / 2, 0, 0] }),
    part(ring(0.13, 0.036, 5, 8, Math.PI * 1.1), MINT, { p: [0.17, 0.27, 0], r: [0, 0, -Math.PI * 0.55] }),
    part(ring(0.055, 0.02, 4, 5, Math.PI), CREAM, { p: [-0.08, 0.62, 0], r: [0, 0, Math.PI / 2] }),
    part(ring(0.055, 0.02, 4, 5, Math.PI), CREAM, { p: [-0.08, 0.73, 0], r: [0, 0, -Math.PI / 2] }),
  ],
  // Three candles that never agreed on a height.
  candle: () => [
    part(cyl(0.12, 0.19, 0.07, 12), PLUM, { p: [0, 0.035, 0] }),
    part(cyl(0.035, 0.05, 0.36, 7), PLUM, { p: [0, 0.22, 0] }),
    part(ring(0.23, 0.032, 5, 10, Math.PI), PLUM, { p: [0, 0.36, 0], r: [0, 0, Math.PI] }),
    ...([[-0.23, 0.15, CORAL], [0, 0.27, CREAM], [0.23, 0.2, MINT]] as const).flatMap(([x, h, c]) => [
      part(cyl(0.085, 0.055, 0.045, 8), MUSTARD, { p: [x, 0.385, 0] }),
      part(cyl(0.048, 0.052, h, 8), c, { p: [x, 0.4 + h / 2, 0] }),
      part(new THREE.OctahedronGeometry(0.05), TOMATO, { p: [x, 0.465 + h, 0], s: [0.75, 1.5, 0.75] }),
    ]),
  ],
  // Twenty past eight, which on this face is a moustache.
  clock: () => [
    part(cyl(0.31, 0.31, 0.15, 18), TOMATO, { p: [0, 0.42, 0], r: [Math.PI / 2, 0, 0] }),
    part(cyl(0.25, 0.25, 0.03, 18), CREAM, { p: [0, 0.42, 0.075], r: [Math.PI / 2, 0, 0] }),
    ...[0, 1, 2, 3].map(i => part(box(0.03, 0.055, 0.02), CORAL, { p: [Math.sin(i * Math.PI / 2) * 0.205, 0.42 + Math.cos(i * Math.PI / 2) * 0.205, 0.092], r: [0, 0, -i * Math.PI / 2] })),
    ...[-1, 1].flatMap(x => [
      part(box(0.17, 0.04, 0.02), PLUM, { p: [x * 0.075, 0.375, 0.1], r: [0, 0, -x * 0.5] }),
      part(ball(0.03, 6, 4), PLUM, { p: [x * 0.085, 0.49, 0.09] }),
      part(cyl(0.045, 0.03, 0.19, 6), PLUM, { p: [x * 0.18, 0.1, 0], r: [0, 0, x * 0.4] }),
    ]),
    part(ball(0.04, 6, 4), CORAL, { p: [0, 0.425, 0.11] }),
    part(cyl(0.05, 0.09, 0.07, 8), VIOLET, { p: [0, 0.755, 0] }),
  ],
  // One screw left over.
  shelf: () => {
    const T = 0.035, D = 0.2;
    const list = [
      part(box(T, 0.74, D), KRAFT, { p: [-0.24, 0.43, 0] }), part(box(T, 0.74, D), KRAFT, { p: [0.24, 0.43, 0] }),
      part(box(0.48, 0.7, 0.02), PLUM, { p: [0, 0.43, -0.09] }),
      ...[0.1, 0.34, 0.57, 0.8].map(y => part(box(0.54, T, D + 0.02), CREAM, { p: [0, y, 0] })),
      part(cyl(0.03, 0.02, 0.09, 6), PLUM, { p: [-0.2, 0.045, 0] }), part(cyl(0.03, 0.02, 0.09, 6), PLUM, { p: [0.2, 0.045, 0] }),
      ...([[-0.19, 0.17, TOMATO, 0], [-0.135, 0.14, MINT, 0], [-0.08, 0.16, VIOLET, 0], [0, 0.15, MUSTARD, 0.35]] as const)
        .map(([x, h, c, r]) => part(box(0.045, h, 0.14), c, { p: [x, 0.36 + h / 2, 0.01], r: [0, 0, r] })),
      part(ball(0.075), CORAL, { p: [0.14, 0.43, 0.01] }),
      part(box(0.19, 0.13, 0.15), MINT, { p: [-0.1, 0.185, 0.02] }), part(box(0.06, 0.03, 0.01), CREAM, { p: [-0.1, 0.2, 0.1] }),
      part(box(0.17, 0.05, 0.14), TOMATO, { p: [0.12, 0.143, 0.01] }), part(box(0.14, 0.045, 0.13), VIOLET, { p: [0.11, 0.19, 0.01] }),
      part(cyl(0.06, 0.04, 0.09, 7), TOMATO, { p: [0.1, 0.635, 0.02] }), part(new THREE.IcosahedronGeometry(0.07), LEAF, { p: [0.1, 0.715, 0.02], s: [1, 0.75, 1] }),
      part(ring(0.05, 0.018, 4, 8), MUSTARD, { p: [-0.12, 0.655, 0.02] }),
    ];
    for (const g of list) g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.09, 0, 0, 0)).translate(-0.035, 0, 0);
    return list;
  },
};

let material: THREE.MeshLambertMaterial | null = null;
const cache = new Map<GoodId, THREE.BufferGeometry>();

function geometry(id: GoodId): THREE.BufferGeometry {
  let g = cache.get(id);
  if (!g) {
    const parts = BUILD[id]();
    g = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    g.computeBoundingBox();
    g.translate(0, -g.boundingBox!.min.y, 0);
    // Darker towards the floor, so the shapes keep their volume without shadows.
    const pos = g.getAttribute('position'), col = g.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      const k = 0.78 + 0.22 * Math.min(1, pos.getY(i) / 0.45);
      col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    cache.set(id, g);
  }
  return g;
}

export function goodMesh(id: GoodId): THREE.Object3D {
  material ??= new THREE.MeshLambertMaterial({ vertexColors: true });
  const m = new THREE.Mesh(geometry(id), material);
  m.name = `good-${id}`;
  return m;
}
