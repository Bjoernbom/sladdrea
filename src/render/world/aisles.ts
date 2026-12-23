/** The number on the shopping list, twice at every pickup place: on a sign over the thing and painted on the floor before it. One draw call for all of them. */
import * as THREE from 'three';
import type { Track } from '../../sim/track';
import { C, css, fitText, rr, texture } from './kit';

interface Place { x: number; y: number; z: number; paint: { s: number; d: number } }
const W = 256, H = 300, ROWS = 8, SIGN = 3.1, FLOOR = 4.6;   // one picture in pixels, metres across
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class AisleSigns {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array; private rgba: Float32Array; private tex: THREE.Texture; private mat: THREE.MeshBasicMaterial; private geo = new THREE.BufferGeometry();
  private readonly per = (ROWS + 1) * 2;

  constructor(track: Track, aisles: number[], private places: Place[], length: number, private far: number) {
    const n = places.length, V = this.per + 4;
    this.tex = texture(W * n, H * 2, c => aisles.forEach((a, i) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const word = (y: number, px: number) => { c.fillStyle = css(C.plum); fitText(c, 'GÅNG', W / 2, y, 150, px); }, number = (y: number, px: number) => fitText(c, String(a), W / 2, y, 200, px);
      c.save(); c.translate(i * W, 0);           // the sign, with a tip that points at the thing
      c.fillStyle = css(C.plum); rr(c, 6, 6, 244, 252, 34); c.fill(); c.beginPath(); c.moveTo(88, 250); c.lineTo(168, 250); c.lineTo(128, 294); c.fill();
      c.fillStyle = css(C.cream); rr(c, 17, 17, 222, 230, 25); c.fill(); c.fillStyle = css(C.mint); rr(c, 25, 25, 206, 214, 18); c.fill(); word(58, 46); number(154, 170);
      c.restore(); c.save(); c.translate(i * W, H); // the floor, worn at the edges
      c.fillStyle = css(C.mint); rr(c, 8, 8, 240, 284, 26); c.fill(); c.strokeStyle = css(C.cream); c.lineWidth = 9; rr(c, 20, 20, 216, 260, 17); c.stroke(); word(62, 46); number(172, 176);
      c.restore();
    }), false);
    this.pos = new Float32Array(n * V * 3); this.rgba = new Float32Array(n * V * 4).fill(1); const uv = new Float32Array(n * V * 2), idx: number[] = [];
    places.forEach((p, i) => {
      const f = i * this.per, g = n * this.per + i * 4, u0 = i / n, u1 = (i + 1) / n;
      for (let r = 0; r <= ROWS; r++) {
        const c = track.at(p.paint.s + (r / ROWS - 0.5) * length);
        for (const q of [0, 1]) { const v = f + r * 2 + q, d = p.paint.d + (q - 0.5) * FLOOR; this.pos.set([c.x + c.rx * d, c.y + 0.045, c.z + c.rz * d], v * 3); uv.set([q ? u1 : u0, r / ROWS * 0.499], v * 2); }
        if (r < ROWS) { const v = f + r * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
      }
      for (let q = 0; q < 4; q++) uv.set([q & 1 ? u1 : u0, q & 2 ? 1 : 0.5], (g + q) * 2);
    });
    places.forEach((_, i) => { const g = n * this.per + i * 4; idx.push(g, g + 1, g + 2, g + 1, g + 3, g + 2); });   // after all the paint
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.rgba, 4).setUsage(THREE.DynamicDrawUsage)); this.geo.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    // What hangs over the road between the camera and the sign (other signs, lamps, a bridge) does not hide it. Only its depth is moved, not its place in the picture.
    this.mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif (uv.y > 0.4995) { vec4 near = projectionMatrix * vec4(mvPosition.xyz * 0.45, 1.0); gl_Position.z = near.z / near.w * gl_Position.w; }'); };
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;   // under the shadows of the carts
  }

  /** on = 0..1: whether the thing there is still to be fetched, ahead = metres along the road from the camera: places across the hall keep quiet. The sign turns to the camera, grows a little with the distance and steps aside when one is there. */
  set(i: number, on: number, ahead: number, eye: THREE.Vector3) {
    const p = this.places[i], g = this.places.length * this.per + i * 4, f = i * this.per, know = !Number.isNaN(eye.y);
    const dx = know ? eye.x - p.x : 0, dz = know ? eye.z - p.z : 1, d = Math.max(0.1, Math.hypot(dx, dz)), nx = dx / d, nz = dz / d;
    const w = SIGN * on * clamp(d / 24, 1, 1.75), h = w * H / W, a = on * clamp((d - 8) / 5, 0, 1) * clamp((this.far - Math.max(d, ahead)) / 15, 0, 1) * clamp((ahead + 5) / 5, 0, 1);
    for (let q = 0; q < 4; q++) { const x = (q & 1 ? 0.5 : -0.5) * w; this.pos.set([p.x + nz * x, p.y + (q & 2 ? h : 0), p.z - nx * x], (g + q) * 3); this.rgba[(g + q) * 4 + 3] = a; }
    const floor = (0.1 + 0.85 * on) * clamp((this.far - d) / 30, 0, 1); for (let v = f; v < f + this.per; v++) this.rgba[v * 4 + 3] = floor;
  }
  commit() { this.geo.getAttribute('position').needsUpdate = this.geo.getAttribute('color').needsUpdate = true; }
  dispose() { this.geo.dispose(); this.mat.dispose(); this.tex.dispose(); }
}
