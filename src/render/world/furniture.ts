/** Mystery parcels: a low open flat-pack with a question mark, and floating above it the piece of furniture that is already out. */
import * as THREE from 'three';
import { Builder, C, css, fitText, mix, rr, seeded, texture, type Atlas } from './kit';

export interface FurnitureBoxes { meshes: THREE.InstancedMesh[]; set(i: number, m: THREE.Matrix4): void; commit(): void; burst(i: number): void; dispose(): void }

// ---- wrapping: one 1024 texture in four cells ----
type Cell = [number, number, number, number];
const SIDE: Cell = [0, 0, 512, 180], WARM: Cell = [512, 312, 256, 256], FLAP: Cell = [768, 312, 256, 128];
function wrapping() {
  return texture(1024, 640, (c) => {
    const cell = (r: Cell, f: (w: number, h: number) => void) => { c.save(); c.translate(r[0], r[1]); c.beginPath(); c.rect(0, 0, r[2], r[3]); c.clip(); f(r[2], r[3]); c.restore(); };
    const kraft = (w: number, h: number) => { c.fillStyle = '#dfae76'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,70,30,.10)'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 6, h); c.strokeStyle = '#a8713a'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); };
    const strap = (x: number, h: number) => { c.fillStyle = css(C.plum); c.fillRect(x - 21, 0, 42, h); c.fillStyle = css(C.mint); c.fillRect(x - 15, 0, 30, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 15, 0, 8, h); };
    const mark = (x: number, y: number, s: number, fg: number, rim: number) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `900 ${s}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`; c.lineWidth = s * 0.17; c.strokeStyle = css(rim); c.strokeText('?', x, y); c.fillStyle = css(fg); c.fillText('?', x, y); };
    const sticker = (x: number, y: number, w: number, h: number, a: number) => {
      c.save(); c.translate(x, y); c.rotate(a); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = css(C.cream); rr(c, -w / 2, -h / 2, w, h, 8); c.fill(); c.fillStyle = css(C.tomato); rr(c, -w / 2, -h / 2, w, h * 0.55, 8); c.fill();
      c.fillStyle = css(C.cream); fitText(c, 'STORA LAGOM', 0, -h * 0.21, w - 12, h * 0.36); c.fillStyle = css(C.plum); fitText(c, 'MÖBEL. TROLIGEN.', 0, h * 0.29, w - 14, h * 0.24); c.restore();
    };
    cell(SIDE, (w, h) => {
      kraft(w, h); strap(74, h); strap(w - 74, h);
      c.fillStyle = css(C.plum); rr(c, 132, 8, w - 264, h - 16, 30); c.fill(); c.fillStyle = css(C.tomato); rr(c, 140, 16, w - 280, h - 32, 24); c.fill();
      mark(w / 2, h * 0.54, 168, C.cream, C.plum); sticker(w - 76, h - 36, 130, 56, -0.07);
      c.strokeStyle = c.fillStyle = css(C.plum); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; // this side up
      for (const x of [22, 50]) { c.beginPath(); c.moveTo(x, h - 28); c.lineTo(x, h - 78); c.moveTo(x - 10, h - 66); c.lineTo(x, h - 80); c.lineTo(x + 10, h - 66); c.stroke(); }
    });
    cell(WARM, (w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#f0a53a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    cell(FLAP, (w, h) => { c.fillStyle = '#efc48f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8713a'; c.lineWidth = 10; c.strokeRect(0, 0, w, h); });
  }, false);
}

/** The carton: low and open, all four flaps folded out. Origin = middle of a 1.6 m cube. */
function carton() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  const quad = (p: number[][], r: Cell, back?: Cell) => { // corners: bottom left, bottom right, top right, top left as seen from the front
    for (const [q, cell] of [[p, r], ...(back ? [[[p[1], p[0], p[3], p[2]], back]] : [])] as [number[][], Cell][]) {
      const n = pos.length / 3; a.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]); b.set(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]); a.cross(b).normalize();
      q.forEach((v, i) => { pos.push(v[0], v[1], v[2]); nor.push(a.x, a.y, a.z); uv.push((cell[0] + (i === 1 || i === 2 ? cell[2] - 2 : 2)) / 1024, 1 - (cell[1] + (i < 2 ? cell[3] - 2 : 2)) / 640); });
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  };
  const w = 0.76, d = 0.62, y0 = -0.8, y1 = -0.26;
  quad([[-w, y0, d], [w, y0, d], [w, y1, d], [-w, y1, d]], SIDE); quad([[w, y0, -d], [-w, y0, -d], [-w, y1, -d], [w, y1, -d]], SIDE);
  quad([[w, y0, d], [w, y0, -d], [w, y1, -d], [w, y1, d]], SIDE); quad([[-w, y0, -d], [-w, y0, d], [-w, y1, d], [-w, y1, -d]], SIDE);
  quad([[-w, y0, -d], [w, y0, -d], [w, y0, d], [-w, y0, d]], FLAP); quad([[-w, y1 - 0.06, d], [w, y1 - 0.06, d], [w, y1 - 0.06, -d], [-w, y1 - 0.06, -d]], WARM);
  for (const s of [-1, 1]) quad([[s * w, y1, s * d], [-s * w, y1, s * d], [s * (0.05 - w), y1 - 0.1, s * (d + 0.34)], [s * (w - 0.05), y1 - 0.1, s * (d + 0.34)]], FLAP, FLAP);
  for (const s of [-1, 1]) quad([[s * w, y1, -s * d], [s * w, y1, s * d], [s * (w + 0.32), y1 + 0.12, s * (d - 0.05)], [s * (w + 0.32), y1 + 0.12, -s * (d - 0.05)]], FLAP, FLAP);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// ---- furniture, about 1 m tall, standing on y = 0, front = +z. One bright colour each, so that a row can be told apart from afar ----
const two = (c: number) => [c, mix(c, C.white, 0.42), mix(c, C.plum, 0.25)] as const;
const PIECES: ((b: Builder) => void)[] = [
  b => { // chair with a round back
    const [c, l, d] = two(0xa06bff);
    for (const [x, z] of [[-0.29, 0.24], [0.29, 0.24], [-0.29, -0.26], [0.29, -0.26]]) b.box(x, 0, z, 0.11, 0.5, 0.11, d, { b: 0, rx: z > 0 ? -0.08 : 0.08 });
    b.box(0, 0.44, 0, 0.8, 0.17, 0.72, l, { b: 0.05 }); b.box(0, 0.56, -0.34, 0.8, 0.62, 0.14, c, { b: 0.06, rx: -0.12 });
  },
  b => { // floor lamp, lit
    const [c, , d] = two(0xff5230);
    b.cyl(0, 0, 0, 0.32, 0.27, 0.08, d, 12); b.cyl(0, 0.05, 0, 0.055, 0.055, 0.6, d, 6);
    b.lathe(0, 0.5, 0, [[0.54, 0], [0.28, 0.58], [0, 0.58]], 14, c); b.lathe(0, 0.52, 0, [[0, 0], [0.53, 0]], 14, 0xfff3c0); b.lathe(0, 0.54, 0, [[0.55, 0], [0.51, 0.09]], 14, 0xfff3c0);
  },
  b => { // shelf with odds and ends
    const [c, l, d] = two(0xffb52a), w = 0.92; for (const x of [-1, 1]) b.box(x * w / 2, 0, 0, 0.1, 1.1, 0.4, c, { b: 0 }); for (let i = 0; i < 4; i++) b.box(0, i * 0.333, 0, w + 0.1, 0.1, 0.4, c, { b: 0 });
    b.box(0, 0.03, -0.17, w, 1, 0.03, d, { b: 0 }); b.box(0, 0.09, 0, 0.09, 0.94, 0.36, c, { b: 0 });
    for (const [x, y, q, h] of [[-0.24, 0.1, 0.22, 0.19], [0.23, 0.1, 0.28, 0.14], [-0.3, 0.43, 0.12, 0.2], [-0.15, 0.43, 0.12, 0.15], [0.23, 0.43, 0.2, 0.2], [0.2, 0.77, 0.26, 0.15], [-0.23, 0.77, 0.16, 0.2]]) b.box(x, y, 0.02, q, h, 0.26, l, { b: 0 });
  },
  b => { // sofa
    const [c, l, d] = two(0x2fd8a6);
    b.box(0, 0, 0, 1.06, 0.14, 0.56, d, { b: 0 }); b.box(0, 0.12, 0, 1.16, 0.26, 0.68, d, { b: 0.05 }); b.box(0, 0.34, -0.27, 1.16, 0.52, 0.22, c, { b: 0.08, rx: -0.1 });
    for (const s of [-1, 1]) { b.box(s * 0.58, 0.12, 0.02, 0.24, 0.52, 0.7, c, { b: 0.08 }); b.box(s * 0.23, 0.36, 0.08, 0.44, 0.15, 0.52, l, { b: 0.05 }); }
  },
  b => { // table with a stool
    const [c, l, d] = two(0xff7fa0);
    b.cyl(-0.1, 0.62, -0.05, 0.56, 0.56, 0.11, c, 16); b.cyl(-0.1, 0, -0.05, 0.08, 0.08, 0.62, d, 6); b.cyl(-0.1, 0, -0.05, 0.34, 0.24, 0.09, d, 10);
    b.cyl(0.44, 0.34, 0.34, 0.25, 0.25, 0.13, l, 12); for (let i = 0; i < 3; i++) { const q = i * 2.09; b.box(0.44 + Math.sin(q) * 0.14, 0, 0.34 + Math.cos(q) * 0.14, 0.07, 0.36, 0.07, d, { b: 0 }); } b.cyl(-0.1, 0.73, -0.05, 0.12, 0.17, 0.22, l, 8);
  },
];

/** Each row of four shows four different pieces. At most eleven draw calls whatever the count: cartons, five pieces and their light outlines. */
export function furnitureBoxes(count: number, seed: string): FurnitureBoxes {
  const rnd = seeded('parcels' + seed), K = PIECES.length, kind: number[] = [], used = new Array<number>(K).fill(0);
  for (let i = 0; i < count; i++) {
    if (i % 4 === 0) { const o = [0, 1, 2, 3, 4]; for (let j = 4; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [o[j], o[q]] = [o[q], o[j]]; } for (let j = 0; j < 4; j++) kind.push(o[j]); }
    used[kind[i]]++;
  }
  const tex = wrapping(), shellMat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x7a6a5c, emissiveMap: tex }), pieceMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3028 });
  const shell = new THREE.InstancedMesh(carton(), shellMat, Math.max(1, count));
  const pieces = PIECES.map((draw, k) => {
    const b = new Builder(null as unknown as Atlas, 0, false); draw(b);
    const m = new THREE.InstancedMesh([...b.solid.values()][0].build(), pieceMat, Math.max(1, used[k])); return m;
  });
  // the outline is the same thing a little fatter, seen from the inside
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xfffbe8, side: THREE.BackSide }); rimMat.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.032;'); };
  const rims = pieces.map((p, k) => new THREE.InstancedMesh(p.geometry, rimMat, Math.max(1, used[k])));
  const meshes = [shell, ...pieces, ...rims]; for (const m of meshes) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  const last = Array.from({ length: count }, () => new THREE.Matrix4()), from = Array.from({ length: count }, () => new THREE.Matrix4()), since = new Float64Array(count).fill(-1e9);
  const L = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), W = new THREE.Matrix4(), LIFE = 0.75, FAR = 75, RIM = 38, eye = new THREE.Vector3(), at = new THREE.Vector3(); let known = false;
  shell.onBeforeRender = (_r, _s, c) => { eye.setFromMatrixPosition(c.matrixWorld); known = true; }; // far away only the cartons are drawn
  return {
    meshes,
    set(i, m) { last[i].copy(m); shell.setMatrixAt(i, m); },
    commit() {
      const now = performance.now() / 1000; for (const m of pieces) m.count = 0; for (const m of rims) m.count = 0;
      for (let i = 0; i < count; i++) {
        const far = known ? at.setFromMatrixPosition(last[i]).distanceTo(eye) : 0; if (far > FAR) continue;
        const t = now - since[i], out = t < LIFE, u = t / LIFE, hop = Math.abs(Math.sin(now * 3.1 + i * 1.7)); // bounces impatiently, or flies off
        if (out) L.compose(P.set(0, 0.1 + 5.2 * u - 3.4 * u * u, 0), Q.setFromEuler(E.set(u * 5, u * 7, 0)), S.setScalar(1.25 * (1 - u * u * u)));
        else L.compose(P.set(0, -0.12 + hop * 0.1, 0), Q.setFromEuler(E.set(0, i * 2.4, Math.sin(now * 3.1 + i * 1.7) * 0.06)), S.setScalar(1.62)); // a turn of its own, so that the four never hide at once
        const m = pieces[kind[i]], r = rims[kind[i]]; W.multiplyMatrices(out ? from[i] : last[i], L); m.setMatrixAt(m.count++, W); if (far < RIM) r.setMatrixAt(r.count++, W);
      }
      for (const m of meshes) if (m !== shell) m.visible = m.count > 0;
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    },
    /** Call when box i is hit: the furniture leaps out while the carton goes. Uses the last matrix from set(). */
    burst(i) { if (i < 0 || i >= count || last[i].elements[5] < 0.05) return; from[i].copy(last[i]); since[i] = performance.now() / 1000; },
    dispose() { for (const m of meshes) { m.geometry.dispose(); m.dispose(); } shellMat.dispose(); pieceMat.dispose(); rimMat.dispose(); tex.dispose(); },
  };
}
