/** The near layer's machinery: finds room close to the road, moves things that sway, turn and react, and blinks lamps. Used by near-depot. */
import * as THREE from 'three';
import { Builder, C, col, css, fitText, type Atlas } from './kit';
import { board, inJump, openAbove } from './common';
import type { Kit } from './road';

/** Moves one part: m comes in as identity and is where the part is from its place; near = 0..1 how close the player is, smoothed. */
export type Act = (m: THREE.Matrix4, t: number, near: number) => void;
export interface Place { x: number; y: number; z: number; ry: number; s: number; big?: number }
interface Part { root: THREE.Matrix4; at: THREE.Vector3; draw: (b: Builder) => void; act: Act; zone: number; near: number; reach: number; bone: THREE.Bone }
interface Lamp { x: number; y: number; z: number; r: number; c: THREE.Color; off: THREE.Color; blink: (t: number) => number; rise?: number }

const GROUPS = 5, R4 = new THREE.Matrix4(), POS = new THREE.Vector3(), QUAT = new THREE.Quaternion(), EUL = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
/** Sets m to a place, a turn and a size. */
export const pose = (m: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => m.compose(POS.set(x, y, z), QUAT.setFromEuler(EUL.set(rx, ry, rz, 'YXZ')), ONE.setScalar(s));

export class Stage {
  private parts: Part[] = []; private lamps: Lamp[] = [];
  private where: Place = { x: 0, y: 0, z: 0, ry: 0, s: 0 };
  /** Places where nothing may stand although the road leaves room. */
  avoid?: (x: number, z: number) => boolean;
  constructor(readonly k: Kit) {}

  /** Free floor close outside the road near u. side: +1 = right, -1 = left, 'out' and 'in' = of the bend. The front looks at the road, or at the carts that are coming. Always from the ground floor up. */
  spot(u: number, to: 1 | -1 | 'out' | 'in', w: number, d: number, o: { gap?: number; slack?: number; roam?: number; meet?: boolean } = {}): Place | null {
    const { track, place } = this.k, L = track.length, gap = o.gap ?? 1, y = place.storeys ? 0 : undefined;
    for (let j = 0; j <= (o.roam ?? 10); j += 2) for (const q of j ? [1, -1] : [1]) {
      const s = u * L + q * j, f = track.at(s); let bend = 0; for (let i = -12; i <= 12; i += 4) bend += track.at(s + i).k;
      const side = typeof to === 'number' ? to : (to === 'out' ? -1 : 1) * Math.sign(bend), edge = f.w + (side > 0 ? f.sr : f.sl), from = track.at(s - 26);
      for (let e = 0; e <= (o.slack ?? 3) + (o.meet ? w / 2 : 0); e += 0.5) {
        const p = side * (edge + gap + 0.1 + e + d / 2), x = f.x + f.rx * p, z = f.z + f.rz * p, ry = o.meet ? Math.atan2(from.x - x, from.z - z) : Math.atan2(-side * f.rx, -side * f.rz);
        if (this.avoid && [[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].some(([a, c]) => this.avoid!(x + Math.cos(ry) * a + Math.sin(ry) * c, z - Math.sin(ry) * a + Math.cos(ry) * c))) continue;
        if (place.take(x, z, ry, w, d, gap, y)) return { x, y: 0, z, ry, s };
      }
    }
    return null;
  }
  /** Room for a landmark or a pointer straight ahead of those who drive at u: just outside the bend their road ends in, in the middle of an upright picture. */
  ahead(u: number, w: number, d: number, o: { gap?: number; roam?: number; to?: number } = {}): Place | null {
    const { track, place } = this.k, L = track.length, y = place.storeys ? 0 : undefined;
    for (let j = 0; j <= (o.roam ?? 14); j += 2) for (const q of j ? [1, -1] : [1]) {
      const f = track.at(u * L + q * j), g = track.at(u * L + q * j + 14), h = f.h + Math.atan2(Math.sin(g.h - f.h), Math.cos(g.h - f.h)) * 0.6, tx = Math.sin(h), tz = Math.cos(h), ry = h + Math.PI;   // the camera already looks a little into the bend
      for (let e = 14; e <= (o.to ?? 76); e++) {
        const x = f.x + tx * e, z = f.z + tz * e; if (track.clearance(x, z, y) < 1) continue;
        if (this.avoid && [[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].some(([a, c]) => this.avoid!(x + Math.cos(ry) * a + Math.sin(ry) * c, z - Math.sin(ry) * a + Math.cos(ry) * c))) continue;
        if (place.take(x, z, ry, w, d, o.gap ?? 1.2, y)) return { x, y: 0, z, ry, s: u * L + q * j + e };
      }
    }
    return null;
  }
  /** Slim things in a steady beat right behind both barriers, closer together before a bend: draw(b, side, i, u) with the road towards +z. */
  beat(draw: (b: Builder, side: number, i: number, u: number, s: number) => void, wide = 5.6, tight = 3.8) {
    const { track, place } = this.k, L = track.length; let i = 0;
    for (let s = 14; s < L - 12; i++) {
      const f = track.at(s), up = place.storeys && f.y > 0.3; let turn = 0; for (let q = 0; q <= 30; q += 6) turn = Math.max(turn, Math.abs(track.at(s + q).k));
      if (!up) for (const side of [-1, 1]) { const o = side * (f.w + (side > 0 ? f.sr : f.sl) + 0.85), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(-side * f.rx, -side * f.rz);
        if (this.avoid?.(x, z) || !place.take(x, z, ry, 0.45, 0.45, 0.45, place.storeys ? 0 : undefined)) continue; this.build({ x, y: f.y, z, ry, s }, b => draw(b, side, i, s / L, s)); }
      s += turn > 1 / 60 ? tight : wide;
    }
  }
  /** Keeps the floor within r metres of a landmark free, so that it stands out against the hall and not against a wall of shelves. */
  clear(p: Place | null, r: number) {
    if (p) for (let x = -r; x <= r; x += 3) for (let z = -r; z <= r; z += 3) if (Math.hypot(x, z) <= r) this.k.place.take(p.x + x, p.z + z, 0, 2.9, 2.9, -99, this.k.place.storeys ? 0 : undefined);
    return p;
  }
  /** Draws a thing in a place of its own; move() and lamp() inside it are measured from there. */
  build(p: Place | null, draw: (b: Builder) => void, scale = 1) {
    if (!p) return false;
    this.where = { ...p, big: scale }; this.k.b.at(p.x, p.y, p.z, p.ry, () => draw(this.k.b), scale); return true;
  }
  /** Something thin high above the road: x across it, z towards the carts that come, y = 0 on the road. Not where carts fly or another floor is in the way. */
  readonly gates: number[] = [];
  over(u: number, draw: (b: Builder, hw: number) => void) {
    const { track } = this.k, s = u * track.length, f = track.at(s);
    if (inJump(this.k, s) || !openAbove(this.k, s)) return false;
    this.gates.push(s); return this.build({ x: f.x, y: f.y, z: f.z, ry: f.h + Math.PI, s }, b => draw(b, f.w + Math.max(f.sl, f.sr)));
  }
  /** A part that moves. draw is around its own origin, which act() moves from the place being built. reach = how far from there it can get. */
  move(act: Act, draw: (b: Builder) => void, reach = 8) {
    const w = this.where, L = this.k.track.length;
    this.parts.push({ root: new THREE.Matrix4().makeRotationY(w.ry).scale(new THREE.Vector3(w.big ?? 1, w.big ?? 1, w.big ?? 1)).setPosition(w.x, w.y, w.z), at: new THREE.Vector3(w.x, w.y, w.z), draw, act, zone: Math.floor(((w.s % L + L) % L) / L * GROUPS), near: 0, reach: reach * (w.big ?? 1), bone: new THREE.Bone() });
  }
  private spotOf(x: number, y: number, z: number) { const w = this.where, q = w.big ?? 1, c = Math.cos(w.ry) * q, s = Math.sin(w.ry) * q; return { x: w.x + x * c + z * s, y: w.y + y * q, z: w.z - x * s + z * c }; }
  /** Lamp that blinks: blink(t) = 0 dark .. 1 lit. */
  lamp(x: number, y: number, z: number, r: number, c: number, blink: (t: number) => number) { this.lamps.push({ ...this.spotOf(x, y, z), r: r * (this.where.big ?? 1), c: col(c), off: col(c).clone().multiplyScalar(0.28), blink }); }
  /** A row of fat puffs of steam that rise and vanish. */
  steam(x: number, y: number, z: number, r: number, rise: number, n = 4, c: number = C.white) { for (let i = 0; i < n; i++) this.lamps.push({ ...this.spotOf(x, y, z), r, c: col(c), off: col(c), rise, blink: t => (t * 0.32 + i / n) % 1 }); }

  /** Makes the meshes: one for the lamps and at most five for all that moves. Call it last. */
  finish() {
    const eye = new THREE.Vector3(0, 1e6, 0), far = 105, { group, tick } = this.k, c = new THREE.Color();
    const geo = new THREE.SphereGeometry(1, 7, 5), mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), Math.max(1, this.lamps.length));
    mesh.setColorAt(0, c); mesh.frustumCulled = false; mesh.onBeforeRender = (_r, _s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); }; geo.addEventListener('dispose', () => mesh.dispose()); group.add(mesh);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x140e18 }), shows: { mesh: THREE.SkinnedMesh; parts: Part[]; ball: THREE.Sphere }[] = [];
    for (let z = 0; z < GROUPS; z++) {
      const parts = this.parts.filter(p => p.zone === z); if (!parts.length) continue;
      const b = new Builder(null as unknown as Atlas, 0, false), skin: number[] = [], n = () => b.solid.get('0')?.n ?? 0, box = new THREE.Box3();
      parts.forEach((p, i) => { const from = n(); p.draw(b); for (let q = from; q < n(); q++) skin.push(i, 0, 0, 0); p.bone.matrixAutoUpdate = p.bone.matrixWorldAutoUpdate = false; box.expandByPoint(p.at); });
      const g = b.solid.get('0')!.build(); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skin.map((_, i) => (i % 4 ? 0 : 1)), 4));
      const m = new THREE.SkinnedMesh(g, mat), sk = new THREE.Skeleton(parts.map(p => p.bone), parts.map(() => new THREE.Matrix4())); m.bind(sk, new THREE.Matrix4());
      const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += Math.max(...parts.map(p => p.reach)); m.boundingSphere = ball; g.addEventListener('dispose', () => sk.dispose()); group.add(m); shows.push({ mesh: m, parts, ball });
    }
    const run = (t: number, dt: number) => {
      const first = eye.y > 1e5;
      for (const { mesh: m, parts, ball } of shows) {
        m.visible = first || ball.distanceToPoint(eye) < far; if (!m.visible) continue;
        for (const p of parts) {
          const d = p.at.distanceTo(eye), want = first ? 0 : Math.min(1, Math.max(0, (34 - d) / 16)); p.near += (want - p.near) * Math.min(1, dt * 5);
          p.act(R4.identity(), t, p.near); p.bone.matrixWorld.multiplyMatrices(p.root, R4);
        }
      }
      let n = 0;
      for (const o of this.lamps) {
        if (!first && Math.hypot(o.x - eye.x, o.z - eye.z) > far) continue;
        const v = o.blink(t), r = o.rise ? o.r * (0.6 + 1.5 * v) * Math.min(1, (1 - v) * 3, v * 8) : o.r;
        mesh.setMatrixAt(n, R4.makeScale(r, r, r).setPosition(o.x + (o.rise ? Math.sin(v * 5 + o.r * 9) * 0.35 * v : 0), o.y + (o.rise ?? 0) * v, o.z)); mesh.setColorAt(n++, o.rise ? o.c : c.lerpColors(o.off, o.c, v));
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    };
    run(0, 0); tick.push(run);
  }

  /** Framed board with one big line and, if wanted, a small dry one below. */
  note(x: number, y: number, z: number, w: number, big: string, small = '', bg: number = C.cream, fg: number = C.plum, ry = 0) {
    const h = small ? w * 0.38 : w * 0.25, r = this.k.a.rect('near' + big + small, 320, Math.round(320 * h / w), (c, W, H) => {
      c.fillStyle = css(bg); c.fillRect(-2, -2, W + 4, H + 4); c.fillStyle = css(fg); fitText(c, big, W / 2, H * (small ? 0.37 : 0.54), W - 26, H * (small ? 0.52 : 0.72));
      if (small) { c.globalAlpha = 0.92; fitText(c, small, W / 2, H * 0.78, W - 26, H * 0.24, 800); }
    });
    board(this.k, x, y, z, w, h, r, { frame: fg === C.plum ? C.plum : C.cream, ry });
  }
}

/** Somebody small and friendly, about two metres tall, feet at y. */
export function body(b: Builder, x: number, y: number, z: number, ry: number, shirt: number, i = 0, sits = false) {
  const skin = [0xf0b98e, 0x9a6a48, 0xe0a878][i % 3], legs = [0x3d4a63, 0x6a4a3a, 0x4a3a5a][i % 3], hair = [0x5a3a2a, 0xd8a040, 0x2a1a20][i % 3], up = sits ? 0.45 : 0.9;
  b.at(x, y, z, ry, () => {
    if (sits) b.box(0, 0.3, 0.3, 0.46, 0.24, 0.8, legs, { b: 0 }); else b.cyl(0, 0, 0, 0.24, 0.2, 0.9, legs, 6);
    b.cyl(0, up - 0.05, 0, 0.36, 0.22, 0.85, shirt, 7); for (const q of [-1, 1]) b.box(q * 0.37, up + 0.05, 0.12, 0.14, 0.66, 0.16, shirt, { b: 0, rx: -0.6, rz: q * 0.12 });
    b.ball(0, up + 1.08, 0, 0.3, skin, { seg: 7 }); b.ball(0, up + 1.19, -0.07, 0.31, hair, { seg: 6, sy: 0.75 });
    for (const q of [-0.1, 0.1]) b.box(q, up + 1.06, 0.27, 0.05, 0.09, 0.05, C.dark, { b: 0 });
  });
}
/** Pole with a small flag of our own: mint with a cream stripe down the middle. */
export function pennant(b: Builder, h: number) { b.box(0, 0, 0, 0.09, h, 0.09, C.cream, { b: 0 }); b.prism(0, h - 0.95, 0, [[0.05, 0], [1.5, 0.12], [1.15, 0.45], [1.5, 0.78], [0.05, 0.9]], 0.06, C.mint); b.box(0.36, h - 0.94, 0, 0.2, 0.86, 0.09, C.cream, { b: 0 }); }
