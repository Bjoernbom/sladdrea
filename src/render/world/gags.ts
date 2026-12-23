/** What makes people laugh beside the road: demo stages where something always goes wrong, signs, price tags, floor stickers and
 *  assembly instructions with a part left over. Every lap shows something else: some boards turn, and things that fell are stacked again out of sight.
 *  Cost: one mesh for all signs, one skinned mesh for each stage and one more if it has speech bubbles; stages far away are not drawn. */
import * as THREE from 'three';
import { Atlas, Builder, C, col, css, fitText, rr, type Ctx2D, type Rect } from './kit';
import { along, inJump, openAbove } from './common';
import { floorLamp, potPlant } from './props';
import type { Kit } from './road';

const SKIN = [0xf3c7a4, 0xe0a57c, 0xa9714c, 0x7a4a30, 0xf7d5bb], HAIR = [0x3a2418, 0xb5762f, 0xe8c46a, 0x8b8b93, 0xc4512d];
const ease = (v: number, to: number, dt: number, speed = 6) => v + (to - v) * Math.min(1, dt * speed), clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** There and back again, -1..1, and the direction. */
const shuttle = (t: number): [number, number] => { const q = ((t % 2) + 2) % 2; return q < 1 ? [q * 2 - 1, 1] : [3 - q * 2, -1]; };

// ---------------------------------------------------------------- pictures
type Manual = 'shelf' | 'stool' | 'bed' | 'lamp' | 'tree' | 'sofa' | 'plant' | 'meatball' | 'snowman' | 'robot' | 'cart' | 'goat';
const INK = '#1c1c22';
/** The little person in our manuals: a tuft of hair, big feet and unshaken faith. mood 1 = happy, 0 = puzzled, -1 = has given up. */
function stick(c: Ctx2D, x: number, y: number, s: number, mood: number) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = INK; c.fillStyle = '#fff'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
  const l = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  l(-8, -40, -11, -3, -21, -3); l(8, -40, 11, -3, 21, -3); c.beginPath(); c.roundRect(-14, -78, 28, 42, 12); c.fill(); c.stroke();
  if (mood > 0) { l(-14, -68, -32, -92); l(14, -68, 32, -92); } else if (mood < 0) { l(-14, -66, -26, -46); l(14, -66, 26, -46); } else { l(-14, -66, -28, -50); l(14, -66, 30, -76, 18, -96); }
  c.beginPath(); c.arc(0, -98, 19, 0, 7); c.fill(); c.stroke(); l(-3, -117, -8, -128); l(2, -117, 4, -130); l(6, -116, 14, -125);
  c.fillStyle = INK; for (const e of [-7, 7]) { c.beginPath(); c.arc(e, -101, 2.6, 0, 7); c.fill(); }
  c.lineWidth = 3.5; c.beginPath(); if (mood > 0) c.arc(0, -96, 8, 0.3, 2.8); else if (mood < 0) c.arc(0, -84, 8, 3.6, 5.8); else { c.moveTo(-6, -89); c.lineTo(6, -91); } c.stroke(); c.restore();
}
/** A thing standing on y = 0, about 90 wide and 100 tall. */
const THINGS: Record<Manual, (c: Ctx2D) => void> = {
  shelf: c => { c.strokeRect(-34, -100, 68, 100); for (const y of [-75, -50, -25]) { c.beginPath(); c.moveTo(-34, y); c.lineTo(34, y); c.stroke(); } },
  stool: c => { c.beginPath(); c.roundRect(-40, -62, 80, 14, 6); c.stroke(); for (const x of [-30, 0, 30]) { c.beginPath(); c.moveTo(x * .8, -48); c.lineTo(x, 0); c.stroke(); } },
  bed: c => { c.strokeRect(-50, -34, 100, 22); c.strokeRect(-50, -74, 12, 62); for (const x of [-46, 46]) { c.beginPath(); c.moveTo(x, -12); c.lineTo(x, 0); c.stroke(); } c.beginPath(); c.roundRect(-34, -50, 32, 16, 7); c.stroke(); },
  lamp: c => { c.beginPath(); c.moveTo(-34, -66); c.lineTo(-18, -104); c.lineTo(18, -104); c.lineTo(34, -66); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -66); c.lineTo(0, -4); c.moveTo(-24, -2); c.lineTo(24, -2); c.stroke(); },
  tree: c => { for (const [y, w] of [[-108, 22], [-80, 34], [-48, 44]]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 36); c.lineTo(-w, y + 36); c.closePath(); c.fill(); c.stroke(); } c.strokeRect(-7, -12, 14, 12); },
  sofa: c => { c.beginPath(); c.roundRect(-46, -70, 92, 44, 12); c.stroke(); c.beginPath(); c.roundRect(-58, -48, 116, 36, 12); c.fill(); c.stroke(); for (const x of [-44, 44]) { c.beginPath(); c.moveTo(x, -12); c.lineTo(x, 0); c.stroke(); } },
  plant: c => { c.beginPath(); c.moveTo(-24, -40); c.lineTo(24, -40); c.lineTo(17, 0); c.lineTo(-17, 0); c.closePath(); c.stroke(); for (const a of [-0.8, -0.25, 0.3, 0.85]) { c.save(); c.translate(0, -40); c.rotate(a); c.beginPath(); c.ellipse(0, -34, 11, 32, 0, 0, 7); c.fill(); c.stroke(); c.restore(); } },
  meatball: c => { c.beginPath(); c.arc(0, -44, 42, 0, 7); c.stroke(); for (const [x, y] of [[-16, -58], [12, -40], [-8, -26], [18, -66]]) { c.beginPath(); c.arc(x, y, 5, 0.4, 3); c.stroke(); } },
  snowman: c => { for (const [y, r] of [[-26, 26], [-68, 19], [-99, 13]]) { c.beginPath(); c.arc(0, y, r, 0, 7); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(4, -99); c.lineTo(26, -95); c.stroke(); },
  robot: c => { c.beginPath(); c.roundRect(-46, -26, 92, 22, 11); c.stroke(); c.beginPath(); c.arc(0, -26, 14, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(-60, 0); c.lineTo(60, 0); c.stroke(); },
  cart: c => { c.beginPath(); c.moveTo(-58, -92); c.lineTo(-42, -86); c.lineTo(-30, -30); c.lineTo(40, -30); c.lineTo(50, -76); c.lineTo(-40, -76); c.stroke(); for (const x of [-20, 32]) { c.beginPath(); c.arc(x, -10, 9, 0, 7); c.stroke(); } },
  goat: c => { c.strokeRect(-36, -58, 62, 28); for (const x of [-30, -16, 8, 20]) { c.beginPath(); c.moveTo(x, -30); c.lineTo(x, 0); c.stroke(); } c.strokeRect(24, -86, 20, 30); c.beginPath(); c.arc(16, -88, 17, 3.4, 0.2); c.stroke(); },
};
/** Three steps and no words, as it should be: parts, doubt, triumph the wrong way round. One part is always left over. */
function manual(c: Ctx2D, w: number, h: number, name: string, what: Manual, turned: number) {
  c.fillStyle = '#fffdf6'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = INK; c.textAlign = 'left'; fitText(c, name, 18, 28, w * 0.62, 40); c.textAlign = 'center';
  c.fillStyle = css(C.violet); rr(c, w - 98, 8, 88, 38, 5); c.fill(); c.fillStyle = css(C.mustard); rr(c, w - 94, 12, 80, 30, 4); c.fill(); c.fillStyle = css(C.violet); fitText(c, 'STORA LAGOM', w - 54, 28, 60, 24);
  const pw = (w - 40) / 3, y0 = 54, ph = h - y0 - 12, thing = (x: number, y: number, s: number, r: number) => { c.save(); c.translate(x, y); if (r) { c.translate(0, -48 * s); c.rotate(r); c.translate(0, 48 * s); } c.scale(s, s); c.strokeStyle = INK; c.fillStyle = '#fff'; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; THINGS[what](c); c.restore(); };
  for (let i = 0; i < 3; i++) {
    const x = 10 + i * (pw + 10), g = y0 + ph - 16; c.strokeStyle = INK; c.lineWidth = 4; rr(c, x, y0, pw, ph, 8); c.stroke(); c.fillStyle = INK; fitText(c, String(i + 1), x + 20, y0 + 24, 40, 36);
    const k = ph / 200; c.save(); rr(c, x, y0, pw, ph, 8); c.clip();
    if (i === 0) { stick(c, x + pw * 0.3, g, k * 1.15, 1); c.lineWidth = 5; for (let j = 0; j < 4; j++) { c.save(); c.translate(x + pw * 0.72, g - 9 - j * 15 * k); c.rotate((j % 2 ? -1 : 1) * 0.12 * j); c.strokeRect(-26, -5, 52, 10); c.restore(); } }
    if (i === 1) { stick(c, x + pw * 0.28, g, k * 1.15, 0); thing(x + pw * 0.71, g, k * 0.95, turned * 0.45); c.fillStyle = css(C.tomato); fitText(c, '?', x + pw * 0.55, y0 + 34, 60, 58); }
    if (i === 2) { thing(x + pw * 0.66, g, k * 0.95, turned); stick(c, x + pw * 0.24, g, k * 1.15, 1); c.strokeStyle = css(C.tomato); c.lineWidth = 5; const sx = x + pw - 24, sy = y0 + 28; c.beginPath(); c.arc(sx, sy, 19, 0, 7); c.stroke(); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(sx - 7, sy - 9); c.lineTo(sx + 7, sy - 9); c.moveTo(sx, sy - 9); c.lineTo(sx, sy + 11); c.moveTo(sx - 4, sy - 2); c.lineTo(sx + 4, sy); c.moveTo(sx - 4, sy + 4); c.lineTo(sx + 4, sy + 6); c.stroke(); }
    c.restore();
  }
}
type Sign = [big: string, small: string, look?: 0 | 1 | 2]; // 0 cream on plum, 1 plum on mint, 2 red on white
const LOOK = [[C.plum, C.cream, C.mint], [C.mint, C.plum, 0x1c1c22], [C.white, 0xd3202f, 0x1c1c22]];
const pics = (a: Atlas) => ({
  sign: ([big, small, look = 0]: Sign) => a.rect('s' + big + small, 320, 190, (c, w, h) => { const [bg, fg, fg2] = LOOK[look]; c.fillStyle = css(bg); c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(fg); fitText(c, big, w / 2, h * 0.37, w - 22, 96); c.fillStyle = css(fg2); fitText(c, small, w / 2, h * 0.78, w - 22, 46, 800); }),
  price: ([name, what, price]: [string, string, string]) => a.rect('p' + name + price, 320, 190, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.mustard); c.fillRect(-2, h * 0.5, w + 4, h); c.fillStyle = INK; c.textAlign = 'left'; fitText(c, name, 14, h * 0.17, w - 28, 56); fitText(c, what, 14, h * 0.39, w - 28, 32, 700); c.textAlign = 'right'; fitText(c, price, w - 14, h * 0.77, w - 28, 88); }),
  mat: (text: string) => a.rect('m' + text, 400, 130, (c, w, h) => { c.fillStyle = css(C.violet); c.fillRect(-2, -2, w + 4, h + 4); c.strokeStyle = css(C.mustard); c.lineWidth = 8; rr(c, 9, 9, w - 18, h - 18, 14); c.stroke(); c.fillStyle = css(C.mustard); fitText(c, text, w / 2, h * 0.54, w - 48, 84); }),
  manual: ([name, what, turned]: [string, Manual, number]) => a.rect('i' + name, 480, 260, (c, w, h) => manual(c, w, h, name, what, turned)),
  bubble: (text: string) => a.rect('t' + text, 300, 100, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(-2, -2, w + 4, h + 4); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = INK; fitText(c, text, w / 2, h * 0.54, w - 32, 60); }),
});
type Pics = ReturnType<typeof pics>;

// ---------------------------------------------------------------- moving parts
const T = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
interface Look { top?: number; legs?: number; hair?: number; skin?: number; hat?: number; sit?: boolean; torso?: boolean; beard?: boolean; bare?: boolean }
interface Body { body: number; head: number; armL: number; armR: number }
interface Pose { ry?: number; lean?: number; nod?: number; yaw?: number; aL?: number; aR?: number; s?: number; rz?: number }
/** Rigid parts, one bone each, drawn in one go. Every part is modelled around its own joint. */
class Puppet {
  readonly b: Builder; readonly bones: THREE.Bone[] = []; private skin: number[] = []; private skin2: number[] = []; private n = 0;
  constructor(atlas: Atlas, readonly root: THREE.Matrix4, readonly pics: Pics) { this.b = new Builder(atlas, 0, false); }
  part(draw: (b: Builder) => void) {
    const count = () => this.b.solid.get('0')?.n ?? 0, a = count(), a2 = this.b.signs.n, i = this.bones.length; draw(this.b);
    for (let j = a; j < count(); j++) this.skin.push(i, 0, 0, 0); for (let j = a2; j < this.b.signs.n; j++) this.skin2.push(i, 0, 0, 0);
    const o = new THREE.Bone(); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; this.bones.push(o); return i;
  }
  set(i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, parent = -1) {
    T.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)); this.bones[i].matrixWorld.multiplyMatrices(parent < 0 ? this.root : this.bones[parent].matrixWorld, T);
  }
  hide(i: number) { this.bones[i].matrixWorld.copy(NIL); }
  /** Speech bubble that pops up over (x, y, z) while on > 0. */
  bubble(text: string, w = 2.6) { return this.part(b => { b.box(0, 0.18, -0.03, w + 0.06, w / 3 + 0.06, 0.03, 0x1c1c22, { b: 0 }); b.prism(0, 0.2, -0.03, [[-0.2, 0], [0.2, 0], [-0.05, -0.3]], 0.03, 0x1c1c22); b.sign(0, 0.21 + w / 6, 0, w, w / 3, this.pics.bubble(text)); }); }
  say(i: number, x: number, y: number, z: number, on: number) { const v = clamp(on); if (v < 0.02) this.hide(i); else this.set(i, x, y, z, 0, 0, Math.sin(v * 9) * 0.1 * (1 - v), v * (1 + 0.5 * Math.sin(v * Math.PI))); }
  person(o: Look): Body {
    const k = this.n++, skin = o.skin ?? SKIN[(k * 2 + 1) % 5], top = o.top ?? [C.violet, C.coral, 0x2f8f86, 0x5a7bd0, 0xb8476b][k % 5], legs = o.legs ?? [0x3d4a63, 0x6a4a3a, 0x4a3a5a][k % 3], hair = o.hair ?? HAIR[(k * 3) % 5];
    const body = this.part(b => { // origin between the feet, or at the seat
      if (o.sit) { for (const x of [-0.13, 0.13]) { b.box(x, -0.09, 0.27, 0.19, 0.19, 0.6, legs, { b: 0 }); b.box(x, -0.62, 0.52, 0.16, 0.58, 0.17, legs, { b: 0 }); b.box(x, -0.66, 0.6, 0.18, 0.12, 0.32, C.dark, { b: 0 }); } }
      else if (!o.torso) for (const x of [-0.13, 0.13]) { b.cyl(x, 0.08, 0, 0.09, 0.13, 0.86, o.bare ? skin : legs, 6); b.box(x, 0, 0.06, 0.18, 0.13, 0.33, C.dark, { b: 0 }); }
      const y = o.sit || o.torso ? 0 : 0.9; b.lathe(0, y - 0.04, 0, [[0, 0], [0.27, 0], [0.31, 0.22], [0.26, 0.5], [0.13, 0.64], [0, 0.66]], 8, top, { smooth: true }); if (o.bare) b.lathe(0, y - 0.05, 0, [[0.29, 0], [0.32, 0.18], [0.2, 0.19]], 8, legs);
    });
    const head = this.part(b => {
      b.ball(0, 0.27, 0, 0.29, skin, { seg: 8, sy: 1.05 }); b.ball(0, 0.23, 0.29, 0.06, 0xf08a6a, { seg: 4 }); for (const x of [-0.1, 0.1]) b.box(x, 0.28, 0.265, 0.055, 0.09, 0.03, C.dark, { b: 0 });
      if (o.beard) b.lathe(0, -0.2, 0.18, [[0, 0], [0.24, 0.3], [0.24, 0.42], [0, 0.44]], 6, C.cream, { rx: -0.1, smooth: true }); else b.box(0, 0.12, 0.262, 0.12, 0.03, 0.03, 0x8a4038, { b: 0 });
      if (o.hat !== undefined) { b.lathe(0, 0.38, 0, [[0.33, 0], [0.33, 0.1], [0.2, 0.36], [0, 0.4]], 8, o.hat); b.lathe(0.02, 0.64, 0, [[0.22, 0], [0, 0.5]], 7, o.hat, { rz: -0.6 }); b.ball(0.32, 1.02, 0, 0.09, C.cream, { seg: 4 }); }
      else { b.ball(0, 0.41, -0.05, 0.3, hair, { seg: 7, sy: 0.72 }); if (k % 2) b.ball(0, 0.2, -0.13, 0.27, hair, { seg: 6, sy: 1.15 }); }
    });
    const arm = (b: Builder) => { b.cyl(0, -0.56, 0, 0.06, 0.095, 0.6, o.bare ? skin : top, 6); b.ball(0, -0.62, 0, 0.09, skin, { seg: 5 }); }, armL = this.part(arm), armR = this.part(arm);
    return { body, head, armL, armR };
  }
  /** Arms: 0 hangs down, 1.6 points forward, 3 straight up. seat = the figure has no legs of its own to stand on. */
  pose(p: Body, x: number, y: number, z: number, o: Pose = {}, seat = false) {
    const h = seat ? 0 : 0.9, lean = o.lean ?? 0; this.set(p.body, x, y, z, lean, o.ry ?? 0, o.rz ?? 0, o.s ?? 1);
    this.set(p.head, 0, h + 0.55, 0, (o.nod ?? 0) - lean * 0.4, o.yaw ?? 0, 0, 1, 1, 1, p.body); this.set(p.armL, 0.3, h + 0.5, 0, -(o.aL ?? 0), 0, 0.12, 1, 1, 1, p.body); this.set(p.armR, -0.3, h + 0.5, 0, -(o.aR ?? 0), 0, -0.12, 1, 1, 1, p.body);
  }
  meshes(mat: THREE.Material, signs: THREE.Material) {
    const sk = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), out: THREE.SkinnedMesh[] = [];
    for (const [g, skin, m, uv] of [[this.b.solid.get('0'), this.skin, mat, false], [this.b.signs, this.skin2, signs, true]] as const) {
      if (!g?.idx.length) continue; const geo = g.build(uv); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skin.map((_, i) => (i % 4 ? 0 : 1)), 4));
      const mesh = new THREE.SkinnedMesh(geo, m); mesh.bind(sk, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(this.root), 11); if (!out.length) geo.addEventListener('dispose', () => sk.dispose()); mesh.name = 'gag'; out.push(mesh);
    }
    return out;
  }
}
/** Moves the parts. t = seconds, near = metres from the player's camera to the stage. */
type Tick = (t: number, dt: number, near: number) => void;
/** A demo stage: w x d metres before scaling, front towards +z. `still` draws what never moves. Heights count from the top of the stage. */
interface Act { w: number; d: number; name: Sign; scale?: number; still?: (b: Builder, sign: Builder, p: Pics) => void; move: (p: Puppet) => Tick }

/** Falls apart when somebody comes past, and is stacked again when nobody is looking. */
const heap = (name: Sign, draw: (b: Builder, i: number) => void, rest: [number, number, number][]): Act => ({ w: 6.4, d: 3.8, name, move: p => {
  const parts = rest.map((_, i) => p.part(b => draw(b, i))); let since = -1;
  return (t, dt, near) => {
    if (since < 0) { if (near < 25) since = 0; } else { since += dt; if (since > 6 && near > 40) since = -1; }
    rest.forEach(([x, y, z], i) => {
      const u = since < 0 ? 0 : clamp((since - (2.4 - y) * 0.06) / (0.7 + (i % 3) * 0.12)), a = i * 2.4, tx = Math.sin(a) * (1.1 + (i % 4) * 0.45), tz = Math.cos(a) * 0.95, hop = u >= 1 ? Math.abs(Math.sin((since - 1) * 7)) * 0.3 * Math.exp(-(since - 1) * 3) : 0;
      const shake = since < 0 ? Math.sin(t * 2.2 + y) * 0.03 * y : 0; p.set(parts[i], x + (tx - x) * u + shake, y * (1 - u * u) + 1.5 * u * (1 - u) + (i % 3) * 0.12 * u + Math.max(0, hop), z + (tz - z) * u, u * (i % 2 ? 6.6 : 5.9), i * 0.8 * u, shake * 2);
    });
  };
} });
const pyramid = (w: number, h: number): [number, number, number][] => { const o: [number, number, number][] = []; for (const [n, m, l] of [[4, 2, 0], [3, 2, 1], [2, 1, 2], [1, 1, 3]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) o.push([(i - (n - 1) / 2) * w, l * h, (j - (m - 1) / 2) * w - 0.3]); return o; };
const HUES = [C.violet, C.mustard, C.tomato, C.mint, C.violet, C.coral, C.white];
const cushions = (name: Sign) => heap(name, (b, i) => b.box(0, 0, 0, 0.95, 0.5, 0.95, HUES[i % 7], { b: 0.17 }), pyramid(1, 0.5));
const cartons = (name: Sign) => heap(name, (b, i) => { b.box(0, 0, 0, 1.1, 0.62, 0.8, [C.kraft, 0xd8ab7a, 0xb98655][i % 3], { b: 0 }); b.box(0, 0, 0, 0.16, 0.64, 0.82, i % 2 ? C.violet : C.mustard, { b: 0 }); }, pyramid(1.15, 0.62));
const gifts = (name: Sign) => heap(name, (b, i) => { b.box(0, 0, 0, 0.85, 0.7, 0.85, [0xc92f2f, 0x1f6b45, C.violet, C.cream][i % 4], { b: 0 }); b.box(0, 0, 0, 0.16, 0.73, 0.87, C.mustard, { b: 0 }); b.box(0, 0, 0, 0.87, 0.73, 0.16, C.mustard, { b: 0 }); }, pyramid(0.95, 0.7));

const sofa = (b: Builder, c: number) => { b.box(0, 0.12, -0.5, 2.5, 0.4, 1.1, c, { b: 0.08 }); b.box(0, 0.4, -0.95, 2.5, 0.85, 0.34, c, { b: 0.12 }); for (const s of [-1, 1]) { b.box(s * 1.2, 0.12, -0.45, 0.34, 0.75, 1.2, c, { b: 0.1 }); b.box(s * 0.52, 0.5, -0.4, 1, 0.2, 0.9, C.cream, { b: 0.07 }); } };
/** Two people who will agree soon. lines: he, she, he ... */
const couple = (name: Sign, thing: (b: Builder) => void, lines: string[]): Act => ({ w: 6.4, d: 3, name, still: b => thing(b), move: p => {
  const who = [p.person({}), p.person({ top: C.mustard })], says = lines.map(t => p.bubble(t, 3));
  return t => {
    const beat = t / 2.1, n = Math.floor(beat) % lines.length, f = beat % 1;
    who.forEach((q, i) => { const s = i ? 1 : -1, on = n % 2 === i, w = Math.sin(t * 9 + i); p.pose(q, s * 2.15, on ? Math.abs(Math.sin(t * 8)) * 0.07 : 0, 0.35, { ry: s * -1 + (on ? 0 : s * 0.35), aL: on ? 1.7 + w * 0.5 : 0.2, aR: on ? 1.5 - w * 0.5 : 0.9, nod: on ? w * 0.08 : 0.15, yaw: on ? 0 : s * 0.3 + Math.sin(t * 1.5) * 0.1, lean: on ? 0.12 : -0.08 }); });
    says.forEach((b, i) => p.say(b, (i % 2 ? 1 : -1) * 1.45, 2.35, 0.5, i === n ? Math.min(f * 7, (1 - f) * 9) : 0));
  };
} });
/** A bed that has been tried out for a very long time. */
const sleeper = (name: Sign, asleep: string, awake: string): Act => ({ w: 5.2, d: 3.4, name, still: b => {
  b.box(0, 0, -0.2, 4, 0.45, 2.1, C.white, { b: 0 }); b.box(-2, 0, -0.2, 0.18, 1.5, 2.2, C.oak, { b: 0.05 }); b.box(0, 0.45, -0.2, 3.8, 0.28, 1.95, C.cream, { b: 0.09 }); b.box(-1.45, 0.7, -0.2, 0.7, 0.24, 1.3, C.white, { b: 0.09 }); b.box(0.65, 0.62, -0.2, 2.6, 0.34, 2.05, C.violet, { b: 0.13 }); for (let i = 0; i < 3; i++) b.box(-0.1 + i * 0.75, 0.63, -0.2, 0.2, 0.35, 2.07, C.mustard, { b: 0 }); b.ball(1.75, 0.95, -0.2, 0.32, C.violet, { seg: 6 });
  for (const z of [0.95, 1.2]) b.box(-0.6, 0, z, 0.42, 0.12, 0.2, C.tomato, { b: 0 });
}, move: p => {
  const q = p.person({ torso: true, top: 0xdfe9ff, hat: C.violet }), z = p.bubble(asleep, 1.8), hey = p.bubble(awake, 3.4); let up = 0, was = 0;
  return (t, dt, near) => { const wake = near < 27; up = ease(up, wake ? 1 : 0, dt, wake ? 9 : 2); was = wake ? was + dt : 0; const jolt = wake ? Math.sin(was * 14) * Math.exp(-was * 3) * 0.25 : Math.sin(t * 1.4) * 0.03;
    p.pose(q, -0.72, 0.86, -0.2, { ry: Math.PI / 2, lean: -1.45 * (1 - up) + jolt, yaw: -1.15 * up, aL: 0.3 + 2.3 * up, aR: 0.3 + 1.3 * up }, true); // blinks at the traffic
    p.say(z, -1.3, 1.55 + Math.sin(t * 1.4) * 0.1, 0.3, up < 0.3 ? 1 : 0); p.say(hey, -0.1, 2.35, 0.4, wake ? (was - 0.25) * 6 : 0); };
} });
const cartOf = (b: Builder, c: number) => { b.box(0, 0.5, 0, 1.05, 0.05, 0.72, C.steel, { b: 0 }); for (const z of [-0.38, 0.38]) b.box(0, 0.66, z, 1.12, 0.4, 0.05, C.steel, { b: 0 }); b.box(0.56, 0.66, 0, 0.05, 0.36, 0.76, C.steel, { b: 0 }); b.box(-0.62, 1.12, 0, 0.09, 0.09, 0.86, c, { b: 0 }); for (const x of [-0.36, 0.36]) b.box(x, 0, 0, 0.18, 0.5, 0.6, 0x8a8fa0, { b: 0 }); };
/** One member of staff, nine carts and a corner that never comes. */
const train = (name: Sign): Act => ({ w: 9.6, d: 2.8, name, move: p => {
  const carts = Array.from({ length: 9 }, (_, i) => p.part(b => cartOf(b, i % 2 ? C.mustard : C.violet))), q = p.person({ top: C.mustard, legs: C.violet }), says = [p.bubble('HÅLL AVSTÅND!', 3), p.bubble('NÄÄÄ!', 1.8)];
  return t => { const [u, dir] = shuttle(t / 5), x = u * 1.55 - 2.6, run = t * 9;
    carts.forEach((c, i) => p.set(c, x + 0.95 + i * 0.56 + Math.sin(t * 6 - i * 0.8) * 0.05, 0, 0.1 + Math.sin(t * 3.2 - i * 0.55) * 0.05 * i, 0, Math.sin(t * 3.2 - i * 0.55 + 1.2) * 0.12));
    p.pose(q, x - 0.35, Math.abs(Math.sin(run)) * 0.08, 0.1, { ry: Math.PI / 2, lean: dir > 0 ? 0.45 : -0.4, aL: dir > 0 ? 1.35 : 1.8, aR: dir > 0 ? 1.35 : 1.8, yaw: -0.5 }); p.say(says[dir > 0 ? 0 : 1], x + 0.1, 2.3, 0.2, 1); p.hide(says[dir > 0 ? 1 : 0]); };
} });
/** Cleans one square metre. Has done so since March. */
const robot = (name: Sign, clean: number, dirt: number, line: string): Act => ({ w: 5.6, d: 3.4, name, still: b => {
  b.cyl(0.5, 0, 0.1, 1.9, 1.9, 0.03, dirt, 18); b.cyl(0.5, 0.03, 0.1, 1.05, 1.05, 0.02, clean, 18); for (let i = 0; i < 12; i++) b.box(0.5 + Math.sin(i * 2.4) * 1.5, 0.03, 0.1 + Math.cos(i * 2.4) * 1.4, 0.16, 0.1, 0.13, i % 2 ? C.kraft : 0x6b432e, { b: 0, ry: i });
}, move: p => {
  const r = p.part(b => { b.cyl(0, 0.06, 0, 0.55, 0.55, 0.22, C.white, 14); b.cyl(0, 0.14, 0, 0.57, 0.57, 0.07, C.violet, 14); b.cyl(0, 0.28, -0.05, 0.22, 0.18, 0.1, C.mustard, 10); for (const x of [-0.18, 0.18]) b.ball(x, 0.34, 0.3, 0.09, C.dark, { seg: 5 }); }), q = p.person({ top: C.mustard, legs: C.violet }), say = p.bubble(line, 3);
  return (t, dt, near) => { void dt; const a = t * 1.7; p.set(r, 0.5 + Math.sin(a) * 0.45, 0.04, 0.1 + Math.cos(a) * 0.4, 0, a * 1.6 + Math.sin(t * 7) * 0.2); const w = Math.max(0, Math.sin(t * 1.1)); p.pose(q, -1.9, 0, -0.1, { ry: 0.7, aL: 1.3 + Math.sin(t * 3) * 0.15, aR: near < 30 ? 2.6 + Math.sin(t * 8) * 0.25 : 0.2, nod: 0.12 + w * 0.05 }); p.say(say, -1.3, 2.35, 0.3, near < 34 ? 1 : 0); };
} });
/** The one that got away. On the way back it is the ball that does the chasing. */
const runaway = (name: Sign): Act => ({ w: 11, d: 3, name, move: p => {
  const ball = p.part(b => { b.ball(0, 0, 0, 1.02, 0x8a4a26, { seg: 12 }); for (let i = 0; i < 16; i++) { const u = 1 - (i + 0.5) / 8, s = Math.sqrt(Math.max(0, 1 - u * u)), a = i * 2.4; b.ball(Math.sin(a) * s * 0.9, u * 0.9, Math.cos(a) * s * 0.9, 0.24, i % 2 ? 0x9a5630 : 0x7a3d1e, { seg: 5 }); } });
  const q = p.person({ top: C.white, legs: 0x4a3a5a }), fork = p.part(b => { b.box(0, 0, 0, 0.09, 1.7, 0.06, C.steel, { b: 0 }); b.box(0, 1.7, 0, 0.5, 0.1, 0.06, C.steel, { b: 0 }); for (const x of [-0.2, 0, 0.2]) b.box(x, 1.8, 0, 0.07, 0.45, 0.06, C.steel, { b: 0 }); }), says = [p.bubble('MIN MIDDAG!', 2.8), p.bubble('HJÄLP!', 2)];
  return t => { const [u, dir] = shuttle(t / 3.4), x = u * 2.9 + 1.15, run = t * 13; p.set(ball, x, 1.05, 0, 0, 0, -x / 1.03); p.pose(q, x - 2.35, Math.abs(Math.sin(run)) * 0.16, 0, { ry: dir * Math.PI / 2, lean: 0.3, aL: dir > 0 ? 1.9 : 2.9 + Math.sin(run) * 0.2, aR: 2.5 + Math.sin(run) * 0.25, yaw: dir > 0 ? -0.4 : 0.5 }); p.set(fork, x - 2.35 + dir * 0.35, 1.2 + Math.abs(Math.sin(run)) * 0.16, dir > 0 ? 0.45 : -0.35, 0, 0, dir * -0.5); p.say(says[dir > 0 ? 0 : 1], x - 2, 2.55, 0.3, 1); p.hide(says[dir > 0 ? 1 : 0]); };
} });
/** Lost property. Most of it is grown up. */
const lost = (name: Sign, over: string, line: string): Act => ({ w: 7, d: 3.4, name, still: (b, s, p) => {
  b.box(1.7, 0, -0.1, 2.9, 1.15, 0.8, C.violet, { b: 0.05 }); b.box(1.7, 1.15, -0.1, 3.1, 0.12, 1, C.mustard, { b: 0 }); s.sign(1.7, 0.6, 0.32, 2.4, 0.8, p.bubble(over)); b.box(-1.5, 0.45, -0.2, 3.3, 0.12, 0.8, C.oak, { b: 0 }); for (const x of [-2.8, -0.2]) b.box(x, 0, -0.2, 0.12, 0.45, 0.7, C.plum, { b: 0 });
  b.cyl(2.8, 1.27, -0.1, 0.12, 0.22, 0.4, C.tomato, 7); b.box(0.75, 1.27, -0.1, 0.4, 0.2, 0.14, C.mint, { b: 0 }); // an umbrella short of its umbrella, one left mitten
}, move: p => {
  const wait = [p.person({ sit: true }), p.person({ sit: true }), p.person({ sit: true, hat: 0x2f8f68 })], kid = p.person({ torso: true, top: C.tomato }), say = p.bubble(line, 3.4); let up = 0;
  return (t, dt, near) => { const on = near < 28; up = ease(up, on ? 1 : 0, dt, on ? 10 : 3);
    wait.forEach((q, i) => p.pose(q, -2.5 + i, 0.62 + (on ? Math.abs(Math.sin(t * 8 + i)) * 0.06 : 0), -0.2, { aL: on ? 2.8 + Math.sin(t * 9 + i) * 0.3 : 0.7, aR: 0.7, nod: on ? -0.1 : 0.35 + Math.sin(t * 0.9 + i) * 0.1, yaw: Math.sin(t * 0.7 + i * 2) * 0.3 }, true));
    p.pose(kid, 1.7, 0.15 + up * 1.1, -0.35, { aL: 2.9 * up, aR: 2.9 * up, s: 0.85, yaw: Math.sin(t * 5) * 0.15 }, true); p.say(say, 1.5, 2.6, 0.3, up > 0.6 ? (up - 0.6) * 4 : 0); };
} });
/** The tree is still in its net. Until somebody drives past too close. */
const netted = (name: Sign, line: string): Act => ({ w: 5.6, d: 3.8, name, move: p => {
  const tree = p.part(b => { b.cyl(0, 0, 0, 0.16, 0.14, 0.5, 0x5a3a2a, 6); for (let i = 0; i < 4; i++) b.lathe(0, 0.35 + i * 0.68, 0, [[1.35 - i * 0.3, 0], [0.42 - i * 0.07, 0.8], [0, 0.95]], 9, i % 2 ? 0x1f6b55 : 0x17594a); }), net = p.part(b => { for (let i = 0; i < 7; i++) b.lathe(0, 0.45 + i * 0.4, 0, [[0.5 - i * 0.05, 0], [0.5 - i * 0.05, 0.06]], 9, C.white); for (let i = 0; i < 6; i++) b.box(Math.sin(i * 1.047) * 0.4, 0.4, Math.cos(i * 1.047) * 0.4, 0.05, 2.7, 0.05, C.white, { b: 0, rx: Math.cos(i * 1.047) * -0.08, rz: Math.sin(i * 1.047) * 0.08 }); }), q = p.person({ top: C.mustard, legs: C.violet }), say = p.bubble(line, 2.6); let since = -1, v = 0, speed = 0;
  return (t, dt, near) => { if (since < 0) { if (near < 24) since = 0; } else { since += dt; if (since > 6 && near > 40) { since = -1; v = speed = 0; } }
    if (since >= 0) { const h = Math.min(dt, 0.05); speed += ((1 - v) * 130 - speed * 6) * h; v += speed * h; } const w = 0.36 + 0.64 * v, wob = since < 0 ? Math.sin(t * 17) * 0.035 * (Math.sin(t * 1.3) > 0 ? 1 : 0.1) : 0;
    p.set(tree, 0.7, 0, 0, 0, 0, wob, w, 1.12 - 0.12 * v, w); if (since < 0) p.set(net, 0.7, 0, 0, 0, 0, wob); else if (since < 0.8) p.set(net, 0.7 + since * 3, 0.5 + since * 5 - since * since * 6, 0.4, since * 5, 0, since * 7); else p.hide(net);
    const down = since < 0 ? 0 : Math.min(1, since * 3.5); p.pose(q, -1.35 - down * 0.3, down * 0.16, 0.1, { ry: 1.1, lean: -1.4 * down, aL: since < 0 ? 1.5 : 2.6 + Math.sin(t * 12) * 0.2, aR: since < 0 ? 1.4 : 2.4 }); p.say(say, -1.1, down ? 1.5 : 2.35, 0.4, since > 0.5 ? (since - 0.5) * 6 : 0); };
} });
/** Everything was right except the last screw. */
const assembler = (name: Sign, line: string): Act => ({ w: 6, d: 3.2, name, still: b => { for (let i = 0; i < 4; i++) b.box(-2.2, 0.02 + i * 0.07, 0.4, 1.1, 0.06, 0.6, C.kraft, { b: 0, ry: i * 0.3 }); }, move: p => {
  const shelf = p.part(b => { for (const x of [-0.72, 0.72]) b.box(x, 0, 0, 0.09, 2.5, 0.5, C.white, { b: 0 }); for (let i = 0; i < 5; i++) b.box(0, i * 0.6, 0, 1.44, 0.08, 0.5, C.white, { b: 0, rz: i === 3 ? 0.2 : 0 }); b.box(0, 0, -0.24, 1.44, 2.48, 0.03, 0xd9dde6, { b: 0 }); for (let i = 0; i < 5; i++) b.box(-0.5 + i * 0.2, 0.08, 0, 0.14, 0.42, 0.3, HUES[i], { b: 0 }); }), q = p.person({ top: 0x5a7bd0 }), page = p.part(b => { b.box(0, 0, 0, 0.75, 0.55, 0.03, C.white, { b: 0 }); b.box(0, 0.12, 0.02, 0.5, 0.05, 0.02, C.dark, { b: 0 }); }), say = p.bubble(line, 3); let fall = 0, v = 0, since = -1;
  return (t, dt, near) => { const h = Math.min(dt, 0.05); if (since < 0) { if (near < 25) since = 0; } else { since += dt; if (since > 5 && near > 34) { since = -1; } }
    if (since >= 0) { v += 9 * h; fall += v * h; if (fall > 1.5) { fall = 1.5; v *= -0.32; } } else { fall = ease(fall, 0, dt, 2); v = 0; } p.set(shelf, 0.35 + 0.72, 0, 0, 0, 0, -fall + (since < 0 ? Math.sin(t * 3) * 0.03 : 0)); // tips over its right foot
    const sad = since > 0.4 ? 1 : 0; p.pose(q, -1.1, 0, 0.2, { ry: 0.5, aL: sad ? 0.9 + Math.sin(t * 4) * 0.1 : 1.35, aR: sad ? 2.7 : 1.35, nod: sad ? -0.05 : 0.4, yaw: sad ? 0.5 : Math.sin(t) * 0.2 }); p.set(page, -0.85, 1.05, 0.72, -0.6, 0.5, 0.1); p.say(say, -0.9, 2.35, 0.5, since > 0.6 ? (since - 0.6) * 6 : 0); };
} });
/** People who queue because there is a queue. */
const queue = (name: Sign, lines: [string, string]): Act => ({ w: 9, d: 2.6, name, still: b => { for (const z of [-0.8, 0.95]) { for (let i = 0; i < 4; i++) { b.cyl(-3.9 + i * 2.6, 0, z, 0.06, 0.06, 0.95, C.steel, 5); b.ball(-3.9 + i * 2.6, 0.98, z, 0.1, C.mustard, { seg: 5 }); } b.box(0, 0.74, z, 7.8, 0.14, 0.04, C.violet, { b: 0 }); } }, move: p => {
  const who = Array.from({ length: 6 }, (_, i) => p.person(i === 2 ? { hat: 0xc92f2f, beard: true, top: 0x5a7bd0 } : {})), says = [p.bubble(lines[0], 3.2), p.bubble(lines[1], 2.6)];
  return t => { const k = t / 3, f = k % 1, on = Math.floor(k) % 2; who.forEach((q, i) => { const step = clamp(f * 5 - i * 0.5), hop = Math.sin(step * Math.PI), last = i === 5; p.pose(q, 3.2 - i * 1.28 + (on ? 1 - step : step) * 0.35, hop * 0.12 + (last ? Math.max(0, Math.sin(t * 6)) * 0.4 : 0), 0.05, { ry: Math.PI / 2 - (last ? 0.5 : 0), yaw: Math.sin(t * 0.8 + i * 1.7) * 0.7 - 0.2, aL: hop * 0.5 + (last ? 0.6 : 0.1), aR: 0.9 * +(i % 2 === 0), nod: 0.1 }); }); p.say(says[0], -2.6, 2.5, 0.3, on ? 0 : Math.min(f * 7, (1 - f) * 9)); p.say(says[1], 2.4, 2.45, 0.3, on ? Math.min(f * 7, (1 - f) * 9) : 0); };
} });
/** Small car, long parcel. */
const trunk = (name: Sign, lines: [string, string]): Act => ({ w: 9, d: 3.2, name, scale: 1.25, still: b => {
  b.box(1.5, 0.3, -0.1, 3.3, 0.7, 1.7, C.mustard, { b: 0.16 }); for (const z of [-0.82, 0.64]) b.box(1.5, 0.98, z, 2.1, 0.66, 0.08, 0x232a4e, { b: 0 }); b.box(1.5, 1.6, -0.1, 2.2, 0.14, 1.6, C.mustard, { b: 0 }); b.box(2.55, 0.98, -0.1, 0.1, 0.66, 1.4, 0x232a4e, { b: 0 }); for (const x of [0.5, 2.5]) for (const z of [-1, 0.66]) b.cyl(x, 0.34, z, 0.34, 0.34, 0.24, C.dark, 9, { rx: Math.PI / 2 }); b.box(3.16, 0.6, 0.4, 0.06, 0.2, 0.3, 0xfff2c8, { b: 0 }); b.box(0.42, 1.66, -0.1, 0.08, 0.8, 1.5, C.mustard, { b: 0, rz: 0.9 });
}, move: p => {
  const box = p.part(b => { b.box(0, 0, 0, 3.6, 0.3, 0.8, C.kraft, { b: 0 }); for (const x of [-1.3, 1.3]) b.box(x, -0.01, 0, 0.16, 0.32, 0.82, C.violet, { b: 0 }); }), who = [p.person({}), p.person({ top: C.coral })], says = [p.bubble(lines[0], 2.8), p.bubble(lines[1], 2)];
  return t => { const f = (t / 3.2) % 1, push = f < 0.5 ? f * 2 : 1 - clamp((f - 0.55) * 9), x = -1.75 + push * 0.9; p.set(box, x, 0.86, -0.1, 0, 0, f > 0.55 && f < 0.7 ? 0.06 * Math.sin(t * 40) : 0.03); who.forEach((q, i) => p.pose(q, x - 1.25 - i * 0.15, 0, i ? -0.85 : 0.65, { ry: Math.PI / 2, lean: 0.35 * push, aL: 1.5, aR: 1.5, yaw: f > 0.6 ? (i ? 0.9 : -0.9) : 0 })); p.say(says[0], -2.6, 2.4, 0.4, f < 0.5 ? f * 14 : 0); p.say(says[1], -2.2, 2.4, 0.4, f > 0.62 ? (f - 0.62) * 14 : 0); };
} });
/** Has been watered every day for nine years. */
const waterer = (name: Sign, line: string): Act => ({ w: 5.4, d: 3.2, name, still: b => { b.cyl(0.9, 0, -0.1, 0.55, 0.75, 0.9, C.white, 12); b.cyl(0.9, 0.02, 0.1, 1.5, 1.5, 0.03, 0x63c6e8, 14); }, move: p => {
  const plant = p.part(b => { for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.3 + (i % 3) * 0.2; b.ball(Math.sin(a) * l, 0.45 + (i % 4) * 0.3, Math.cos(a) * l, 0.36, i % 2 ? C.leaf : C.leaf2, { seg: 6, sy: 1.6, rz: -Math.sin(a) * 0.6, rx: Math.cos(a) * 0.6 }); } b.box(0.5, 0.5, 0.55, 0.5, 0.34, 0.03, C.mustard, { b: 0 }); }), q = p.person({}), can = p.part(b => { b.cyl(0, -0.2, 0, 0.26, 0.24, 0.45, C.violet, 9); b.tube([[0.2, -0.1, 0], [0.62, 0.25, 0]], 0.06, C.violet, 5); b.cyl(0.62, 0.2, 0, 0.13, 0.06, 0.12, C.mustard, 7); }), drops = [0, 1, 2, 3].map(() => p.part(b => b.ball(0, 0, 0, 0.09, 0x63c6e8, { seg: 5, sy: 1.5 }))), say = p.bubble(line, 3);
  return (t, dt, near) => { void dt; const on = near < 30, tip = 0.45 + Math.sin(t * 2) * 0.12; p.set(plant, 0.9, 0.85, -0.1, 0, 0, Math.sin(t * 2.6) * 0.05); p.pose(q, -1, 0, 0, { ry: 1.45, aL: 1.7, aR: 1.5, yaw: on ? -0.8 : 0, lean: 0.12 }); p.set(can, -0.2, 1.75, 0.12, 0, 0, -tip); drops.forEach((o, i) => { const f = (t * 1.4 + i / 4) % 1; p.set(o, 0.42 + f * 0.25, 1.75 - f * f * 0.75, 0.12); }); p.say(say, -0.8, 2.45, 0.4, on ? 1 : 0); };
} });
/** Stands perfectly still. As long as somebody looks. */
const sneak = (name: Sign): Act => ({ w: 7.4, d: 2.8, name, still: b => { floorLamp(b, 3, -0.5, 2.3, C.violet); floorLamp(b, 2.1, -0.7, 1.9, C.tomato); }, move: p => {
  const lamp = p.part(b => { b.cyl(0, 0.3, 0, 0.36, 0.3, 0.12, C.dark, 10); b.cyl(0, 0.36, 0, 0.06, 0.06, 1.6, C.dark, 6); b.lathe(0, 1.75, 0, [[0.66, 0], [0.38, 0.7], [0, 0.72]], 12, C.mustard); for (const x of [-0.17, 0.17]) { b.ball(x, 1.98, 0.52, 0.12, C.white, { seg: 6 }); b.ball(x + 0.03, 1.98, 0.62, 0.06, C.dark, { seg: 5 }); } }), feet = [0, 1].map(() => p.part(b => { b.cyl(0, 0.08, 0, 0.05, 0.05, 0.32, C.dark, 5); b.box(0.06, 0, 0, 0.32, 0.12, 0.2, C.tomato, { b: 0 }); })), say = p.bubble('…', 1.4); let x = 0, clock = 0;
  return (t, dt, near) => { const go = near > 23; if (go) clock += dt; const [u] = shuttle(clock / 4); x = u * 2 - 1.1; const run = clock * 14; p.set(lamp, x, go ? Math.abs(Math.sin(run)) * 0.14 : 0, 0.2, 0, 0, go ? Math.sin(run) * 0.12 : 0); feet.forEach((f, i) => p.set(f, x + (i ? 0.16 : -0.16) + (go ? Math.sin(run + i * Math.PI) * 0.16 : 0), go ? Math.max(0, Math.cos(run + i * Math.PI)) * 0.14 : 0, 0.2)); p.say(say, x, 2.75, 0.3, go ? 0 : 1); void t; };
} });
/** A sheet that nobody has checked underneath. */
const ghost = (name: Sign): Act => ({ w: 5.4, d: 3, name, still: b => { b.box(-0.6, 0, -0.2, 2.4, 0.6, 1.2, 0x6d48ab, { b: 0.1 }); b.box(-0.6, 0.5, -0.75, 2.4, 0.8, 0.3, 0x6d48ab, { b: 0.1 }); }, move: p => {
  const q = p.part(b => { b.lathe(0, 0, 0, [[0.85, 0], [0.62, 0.9], [0.46, 1.5], [0.26, 1.8], [0, 1.88]], 11, C.white, { smooth: true }); for (let i = 0; i < 8; i++) b.ball(Math.sin(i * 0.785) * 0.78, 0.06, Math.cos(i * 0.785) * 0.78, 0.17, C.white, { seg: 5 }); for (const x of [-0.16, 0.16]) b.ball(x, 1.4, 0.44, 0.09, C.dark, { seg: 6, sy: 1.4 }); b.ball(0, 1.12, 0.47, 0.09, C.dark, { seg: 6, sy: 0.8 }); for (const x of [-1, 1]) b.lathe(x * 0.42, 1.15, 0.15, [[0.2, 0], [0.16, 0.5], [0, 0.6]], 7, C.white, { rz: x * -1.3 }); }), say = p.bubble('BU. HEJ HEJ.', 2.8); let up = 0;
  return (t, dt, near) => { const on = near < 26; up = ease(up, on ? 1 : 0.22, dt, on ? 11 : 2.5); p.set(q, 0.2, 0.45 + up * 0.5 + (on ? Math.sin(t * 4) * 0.12 : 0), 0.15, 0, on ? Math.sin(t * 3) * 0.25 : 0, Math.sin(t * 5) * 0.08 * up, 1.25 - 0.25 * up, up); p.say(say, 0.5, 3.1, 0.4, up > 0.7 ? (up - 0.7) * 5 : 0); };
} });
/** The gentleman in red is off duty. */
const holiday = (name: Sign): Act => ({ w: 6.2, d: 3.4, name, still: b => {
  for (const x of [-1.2, 1.1]) for (const z of [-0.45, 0.45]) b.box(x, 0, z, 0.1, 0.5, 0.1, C.oak, { b: 0 }); b.box(0.35, 0.5, 0, 2.3, 0.1, 1.1, C.violet, { b: 0 }); b.box(-1.25, 0.5, 0, 0.1, 1.35, 1.1, C.violet, { b: 0, rz: 0.7 });
  for (const z of [-0.18, 0.18]) { b.box(0.45, 0.62, z, 1.5, 0.2, 0.22, 0xf3c7a4, { b: 0.05 }); b.box(1.25, 0.62, z, 0.16, 0.42, 0.24, C.mustard, { b: 0 }); } b.cyl(-2.2, 0, -0.5, 0.07, 0.07, 3.3, C.white, 6); for (let i = 0; i < 8; i++) b.wedge(1.9, i * Math.PI / 4, Math.PI / 4, [[1, 1.52], [0.5, 1.72], [0, 1.82]], i % 2 ? C.white : C.tomato);
  b.box(2.1, 0, 0.6, 0.7, 0.5, 0.6, C.oak, { b: 0 }); potPlant(b, 2.4, -0.7, 0.9, C.mustard);
}, move: p => {
  const q = p.person({ torso: true, bare: true, skin: 0xf3c7a4, legs: 0xc92f2f, hat: 0xc92f2f, beard: true }), cup = p.part(b => { b.cyl(0, -0.72, 0.05, 0.12, 0.15, 0.3, C.mustard, 8); b.box(0.03, -0.45, 0.05, 0.03, 0.4, 0.03, C.tomato, { b: 0, rz: -0.3 }); }), shades = p.part(b => { for (const x of [-0.12, 0.12]) b.box(x, 0.24, 0.29, 0.2, 0.14, 0.04, C.dark, { b: 0 }); b.box(0, 0.33, 0.29, 0.44, 0.04, 0.04, C.dark, { b: 0 }); }), say = p.bubble('JAG ÄR LEDIG.', 3); let up = 0;
  return (t, dt, near) => { const on = near < 29; up = ease(up, on ? 1 : 0, dt, 5); p.pose(q, -0.4, 0.72, 0, { ry: Math.PI / 2, lean: -0.75 + up * 0.15, yaw: -0.95 * up, aL: 0.2, aR: 0.9 + up * 1.5 + Math.sin(t * 2) * 0.05 }, true); p.set(cup, 0, 0, 0, 0, 0, 0, 1, 1, 1, q.armR); p.set(shades, 0, up * 0.13, up * 0.03, up * -0.2, 0, 0, 1, 1, 1, q.head); p.say(say, 1.3, 2.1, 0.9, up > 0.5 ? (up - 0.5) * 3 : 0); };
} });

// ---------------------------------------------------------------- what stands where
interface Programme { acts: [number, Act][]; signs: [number, Sign][]; prices: [number, [string, string, string]][]; manuals: [number, [string, Manual, number]][]; mats: [number, string][]; turning: [number, [Sign, Sign, Sign]] }
const plantOf = (b: Builder) => potPlant(b, 0, -0.3, 1.5, C.violet), lampOf = (b: Builder) => floorLamp(b, 0, -0.3, 2.3, C.mustard);
const plates = (b: Builder) => { b.cyl(0, 0, -0.2, 0.5, 0.12, 0.85, C.plum, 8); b.cyl(0, 0.85, -0.2, 1.1, 1.1, 0.09, C.cream, 14); b.cyl(0, 0.94, -0.2, 0.55, 0.65, 0.06, C.white, 12); b.ball(0, 1.1, -0.2, 0.17, 0x8a4a26, { seg: 6 }); }; // one left
const PROGRAMME: Record<string, Programme> = {
  varuhuset: {
    acts: [[0.032, train(['TÅG', 'till kassan. Alltid försenat.'])], [0.2, couple(['SOFFRID', 'provsittning, timme tre'], b => sofa(b, 0x6f8f7f), ['DEN ÄR GRÅ.', 'DEN ÄR GRÖN.', 'MÄT DEN, DÅ.', 'I GRÅTT?'])], [0.262, sleeper(['SOVARNE', 'säng, upptagen'], 'ZZZ', 'STÄNGER NI REDAN?')], [0.64, cushions(['KUDDELINA', 'rör inte högen'])], [0.985, lost(['HITTEGODS', 'mest vuxna'], '3 PAPPOR', 'JAG KAN HÄR!')]],
    signs: [[0.14, ['UTGÅNG', '2,4 km. Eller 3 soffor.']], [0.29, ['SA NI "BARA LJUS"?', 'Vi hörde det.', 1]], [0.55, ['HIT KOM NI', 'för en timme sen också', 2]], [0.82, ['VAR VAR HYLLAN?', 'Gång 9. Nej, 19.', 1]], [0.93, ['EN KORV TILL?', 'Den här går fort', 2]]],
    prices: [[0.12, ['LÅNGSITT', 'soffa, tar hela kvällen', '2 495:-']], [0.4, ['BÄRHJÄLP', 'kasse. Bär allt utom ansvar', '10:-']], [0.6, ['SLURKAN', 'mugg nr 14 i skåpet', '19:-']], [0.77, ['TAKHÖJD', 'garderob, 9 cm för hög', '3 990:-']]],
    manuals: [[0.225, ['HYLLDA', 'shelf', Math.PI / 2]], [0.86, ['SITTULF', 'stool', Math.PI]]], mats: [[0.13, 'VILSE? BRA.'], [0.36, 'MER SÅS?'], [0.565, 'BARA TITTA'], [0.84, 'BÖJ KNÄNA']],
    turning: [0.68, [['TA EN TILL', 'Man vet aldrig'], ['TA TVÅ', 'Man vet fortfarande inte', 1], ['TA ALLA', 'Nu vet man', 2]]],
  },
  visningsrundan: {
    acts: [[0.11, couple(['SOFFRID', 'färgval, dag två'], b => sofa(b, 0x9c96a8), ['DEN ÄR BEIGE.', 'DEN ÄR GREIGE.', 'VAD ÄR GREIGE?', 'SÅNT HÄR.'])], [0.21, sleeper(['SOVARNE', 'provligger sedan i tisdags'], 'ZZZ', 'FEM MINUTER TILL')], [0.42, robot(['ROBOT', 'samma fläck sedan i mars'], C.white, 0x8f8478, 'SNART KLAR!')], [0.93, assembler(['HYLLDA', 'på bara fem minuter'], 'EN SKRUV ÖVER')]],
    signs: [[0.065, ['FÖLJ PILEN', 'Den vet inte heller']], [0.305, ['GENVÄG', 'genom samma kök igen', 1]], [0.52, ['SITT GÄRNA', 'Res er om ni kan', 2]], [0.7, ['ÄR VI OVERENS?', 'Parterapi i matsalen']], [0.84, ['NÄSTAN FRAMME', 'sa skylten', 1]]],
    prices: [[0.17, ['HÖRNMYS', 'öronlappsfåtölj. Hör allt.', '2 495:-']], [0.36, ['BORDIS', 'bord nr 3 i hemmet', '99:-']], [0.57, ['FACKLIG', '16 hål, 17 korgar', '1 295:-']], [0.87, ['INRAMAD', 'ram. Familjen ingår ej.', '59:-']]],
    manuals: [[0.255, ['SOFFRID', 'sofa', Math.PI]], [0.64, ['SOVARNE', 'bed', Math.PI / 2]]], mats: [[0.12, 'SKOR AV I SÄNG'], [0.45, 'LÅTSASKÖK'], [0.66, 'HÄR IGEN?']],
    turning: [0.765, [['VARV ETT', 'Vi tittar bara'], ['VARV TVÅ', 'Vi mäter bara', 1], ['VARV TRE', 'Vi bor här nu', 2]]],
  },
  sjalvplocket: {
    acts: [[0.075, cartons(['STAPLA HÖGT', 'sa någon på lagret'])], [0.25, assembler(['PROVBYGGE', 'nästan rakt'], 'HÖLL FÖRUT')], [0.48, train(['VAGNSTÅG', 'nio vagnar, noll broms'])], [0.94, queue(['KÖ', 'till en annan kö'], ['VAD KÖAR VI TILL?', 'INGEN ANING'])]],
    signs: [[0.055, ['GÅNG 9, FACK 41', 'Skrev du upp det?']], [0.19, ['SLUT I LAGER', 'Kommer i går', 2]], [0.34, ['LYFT TVÅ', 'Gräla en', 1]], [0.61, ['TRYCK EJ PÅ KNAPPEN', 'Vi vet inte heller', 2]], [0.86, ['FÅR DEN PLATS?', 'Nej', 1]]],
    prices: [[0.12, ['HYLLDA', 'bokhylla. Till glasögon.', '499:-']], [0.3, ['STUGBERT', 'hylla, luktar stuga', '895:-']], [0.44, ['SKRUV', 'den som fattades', '0:-']], [0.9, ['INSEXNYCKEL', 'nummer 41 i lådan', 'GRATIS']]],
    manuals: [[0.155, ['FACKLIG', 'shelf', Math.PI / 2]], [0.65, ['FLYTTVAGN', 'cart', Math.PI]]], mats: [[0.11, 'HYLLOR → 400 M'], [0.32, 'MER SKRUV'], [0.57, 'FEL GÅNG'], [0.88, 'BÖJ KNÄNA']],
    turning: [0.4, [['DEL 1 AV 3', 'finns här'], ['DEL 2 AV 3', 'finns i en annan stad', 2], ['DEL 3 AV 3', 'fanns', 1]]],
  },
  kottbullekroken: {
    acts: [[0.045, runaway(['RYMLING', '900 gram, svarar på "bulle"'])], [0.22, queue(['MATKÖ', 'värd det'], ['ÄR SÅSEN SLUT?', 'SÄG INTE SÅ!'])], [0.52, couple(['EN KVAR', 'av femton'], plates, ['TA DEN DU.', 'NEJ, DU.', 'NEJ, TA DEN.', 'DÅ TAR JAG.'])], [0.92, cushions(['TALLRIKSHÖG', 'av kuddar, för säkerhets skull'])]],
    signs: [[0.1, ['8 ELLER 12?', 'Säg 12']], [0.27, ['LINGON', 'räknas som grönsak', 2]], [0.4, ['MER SÅS', 'är inte en fråga', 1]], [0.72, ['BARNMENY', 'Visa att du är barn']], [0.85, ['FIKA IGEN', 'Det har gått en kvart', 1]]],
    prices: [[0.16, ['KÖTTBULLE', 'lös vikt, fast kärna', '4:-']], [0.34, ['GRÄDDSÅS', 'med lite mat till', '49:-']], [0.6, ['MANDELTÅRTA', 'alla gafflar vinner', '25:-']], [0.79, ['KAFFE', 'påtår på påtåren', '0:-']]],
    manuals: [[0.19, ['KÖTTBULLE', 'meatball', 0.6]], [0.66, ['STOL, BARN', 'stool', Math.PI / 2]]], mats: [[0.07, 'SÅS FÖRST'], [0.36, 'EJ SLICKBART'], [0.52, 'RAPA TYST']],
    turning: [0.45, [['MÄTT?', 'Efterrätt är ett annat fack'], ['PROPPMÄTT?', 'Det finns glass', 1], ['ÅNGER?', 'Korv i kassan', 2]]],
  },
  parkeringskaos: {
    acts: [[0.035, train(['SPARKTÅG', 'nej, vagnar. Halt är det.'])], [0.2, trunk(['TVÅ METER', 'i en liten bil'], ['DEN GÅR IN!', 'NEJ.'])], [0.48, netted(['GRAN I NÄT', 'öppnas hemma. Snälla.'], 'JAG SA HEMMA!')], [0.9, couple(['RAD P', 'eller B. Eller D.'], b => { b.box(0, 0, -0.3, 0.3, 2.6, 0.3, C.violet, { b: 0 }); b.box(0, 1.9, -0.3, 1.6, 1, 0.24, C.mustard, { b: 0 }); }, ['BILEN ÄR GRÅ.', 'BILEN ÄR HEMMA.', 'VI TOG BUSSEN?', 'JA.'])]],
    signs: [[0.1, ['P-TID: 3 H', 'Rekordet är 3 dygn']], [0.27, ['SPARA SNÖN', 'den kan bli dyr', 1]], [0.38, ['LEDIG PLATS', '(kundvagn)', 2]], [0.6, ['TAKRÄCKE', 'är en livsstil', 1]], [0.82, ['KÖR LUGNT', 'Soffan har inget bälte']]],
    prices: [[0.15, ['SKRAPA', 'gammalt bankkort', '15:-']], [0.33, ['JULGRAN', 'högre än taket hemma', '299:-']], [0.7, ['SNÖRE', '4 m. Behövs 5.', '29:-']]],
    manuals: [[0.31, ['SNÖGUBBE', 'snowman', Math.PI]], [0.76, ['JULGRAN', 'tree', Math.PI]]], mats: [[0.075, 'RAD Q? RAD Q!'], [0.24, 'HALT. LOVAR.'], [0.67, 'TUTA LAGOM']],
    turning: [0.55, [['BILEN STÅR I A', 'Säkert'], ['BILEN STÅR I F', 'Nästan säkert', 1], ['VI GÅR HEM', 'Det är bara 9 mil', 2]]],
  },
  bollhavet: {
    acts: [[0.035, lost(['HITTEBARN', 'glömda föräldrar'], 'HÄMTAS 20:00', 'DEN DÄR ÄR MIN!')], [0.44, sleeper(['PAPPA, UTTRÖTTAD', 'fem minuter, max'], 'ZZZ', 'JAG LEKER JU!')], [0.6, cushions(['BYGG EGET', 'riv andras'])], [0.93, robot(['BOLLRÄKNARE', '1, 2, 3, 1, 2 ...'], 0xf6ead9, C.violet, 'NÄSTAN TUSEN')]],
    signs: [[0.09, ['EN STRUMPA KVAR', 'av 340', 1]], [0.47, ['MAX 120 CM', 'Pappa: böj på benen']], [0.55, ['INTE GRÅTA', 'Mamma kommer tillbaka', 2]], [0.68, ['VEM ÄTER BOLLAR?', 'Räck upp handen', 1]], [0.88, ['TYST LEK', 'är misstänkt']]],
    prices: [[0.12, ['BOLL', 'du hittar 12 hemma', '1:-']], [0.51, ['LUDDE', 'gosedjur. Vill ha två.', '199:-']], [0.84, ['LUGN OCH RO', 'tillfälligt slut', '–:-']]],
    manuals: [[0.48, ['LÅDBERT', 'shelf', Math.PI / 2]], [0.72, ['BLÅ BIL, RÖD', 'cart', Math.PI / 2]]], mats: [[0.075, 'SKOR? VILKA?'], [0.57, 'EN GÅNG TILL!'], [0.7, 'GOLVET ÄR LAVA']],
    turning: [0.97, [['5 MIN KVAR', 'av leken'], ['5 MIN TILL', 'snälla', 1], ['5 ÅR TILL', 'sen är du vuxen', 2]]],
  },
  vaxthuset: {
    acts: [[0.04, waterer(['KRUKBERT', 'plast. Vattnas ej.'], 'DEN HAR VUXIT!')], [0.29, sleeper(['SOLSÄNG', 'endast för solen'], 'ZZZ', 'ÄR DET SOMMAR?')], [0.5, robot(['GRÄSKLIPPARE', 'har hittat sin plats'], 0x6cbf4a, 0x3f9f4f, 'EN KVADRAT I TAGET')], [0.7, couple(['MONSTERA', 'eller tomat?'], plantOf, ['DEN DOG SIST.', 'DEN VILADE.', 'I TVÅ ÅR?', 'DJUPT.'])]],
    signs: [[0.09, ['VATTNA MIG', '/ tomaten']], [0.21, ['KAKTUS', 'Kram på egen risk', 2]], [0.36, ['OGRÄS', 'heter äng i år', 1]], [0.64, ['SNIGLAR', 'Omkörning tillåten']], [0.84, ['PRATA MED DEM', 'Skvallra inte', 1]]],
    prices: [[0.14, ['EVIGGRÖN', 'krukväxt. Dör aldrig, tyvärr', '49:-']], [0.43, ['JORD', 'i säck. Och i bilen.', '39:-']], [0.77, ['BASILIKA', 'håller till fredag', '25:-']]],
    manuals: [[0.18, ['MONSTERA', 'plant', Math.PI]], [0.8, ['TRÄDGÅRDSSTOL', 'stool', Math.PI]]], mats: [[0.08, 'GRO I LUGN TAKT'], [0.31, 'BIN HAR FÖRETRÄDE'], [0.69, 'DUGGREGN 14:00']],
    turning: [0.57, [['SOL', 'enligt lappen'], ['HALVSKUGGA', 'enligt fönstret', 1], ['MÖRKER', 'enligt badrummet', 2]]],
  },
  julmarknaden: {
    acts: [[0.09, holiday(['TOMTEN ÄR LEDIG', 'åter i morgon'])], [0.25, netted(['PROVGRAN', 'rör ej nätet'], 'DEN VAR JU LITEN!')], [0.52, gifts(['KLAPPHÖG', 'slagen i går natt'])], [0.93, couple(['LJUSSLINGAN', 'fungerade i fjol'], lampOf, ['EN LAMPA ÄR TRASIG.', 'VILKEN?', 'DET ÄR 400.', 'VI HAR TILL MORGON.'])]],
    signs: [[0.155, ['SKINKA FINNS', 'Gömd bakom sillen', 2]], [0.36, ['PEPPARKAKA', 'Snäll. Och slut.']], [0.49, ['TRE DAGAR TILL', 'bytesdagen', 1]], [0.66, ['GLÖGG', 'russinen räknas som frukt', 2]], [0.82, ['SÅ GRANN GRAN', 'Säg det alltid', 1]]],
    prices: [[0.19, ['PYNTILDA', 'pynt. Till påsk.', '79:-']], [0.4, ['TEJP', 'slutar vid sista paketet', '19:-']], [0.6, ['STRUMPOR', 'Vilken överraskning', '49:-']]],
    manuals: [[0.32, ['JULBOCK', 'goat', Math.PI]], [0.87, ['GRANFOT', 'tree', Math.PI / 2]]], mats: [[0.07, 'GOD KÖ!'], [0.38, 'SILLSTOPP'], [0.76, 'MJUKA PAKET']],
    turning: [0.72, [['HAR DU VARIT SNÄLL?', 'Ja'], ['ÄR DU SÄKER?', 'Ganska', 1], ['HAR DU KVITTO?', 'Ajdå', 2]]],
  },
  nattoppet: {
    acts: [[0.05, sneak(['LAMPA', 'står still. Eller?'])], [0.2, ghost(['LAKAN', 'med innehåll'])], [0.56, sleeper(['VAKTEN', 'full koll'], 'ZZZ', 'JAG BLUNDADE BARA!')], [0.93, robot(['NATTSTÄDNING', 'fläcken lyser nu'], 0xfff3cf, 0x4b2f8c, 'KOM IGEN, FLÄCK')]],
    signs: [[0.1, ['STÄNGT SEDAN 21', 'Hej ändå']], [0.27, ['SMYG', 'Sängarna sover', 1]], [0.52, ['LAMPKNAPP', 'Någonstans här', 2]], [0.68, ['LED', 'betyder inte ledig']], [0.87, ['GOD NATT', 'sa vi vid nio', 1]]],
    prices: [[0.14, ['LYSOLINE', 'lampa som sett allt', '129:-']], [0.24, ['MÅNSKEN', 'måne för inomhusbruk', '249:-']], [0.61, ['MÖRKER', 'bara dagtid', '0:-']]],
    manuals: [[0.17, ['LYSOLINE', 'lamp', Math.PI]], [0.64, ['DAMMSUGARE', 'robot', Math.PI]]], mats: [[0.075, 'TASSA HÄR'], [0.32, 'ZZZONE'], [0.7, 'EN LAMPA TILL']],
    turning: [0.98, [['21:00', 'Vi stänger'], ['22:00', 'Vi har stängt', 1], ['23:00', 'Vill ni ha frukost?', 2]]],
  },
};

/** Puts everything out. Call it when the landmarks have their places and before the rows beside the road take the rest. */
export function gags(k: Kit) {
  const { track, b, place } = k, L = track.length, show = PROGRAMME[track.def.id]; if (!show) return;
  const atlas = new Atlas(1536, 0.86), pic = pics(atlas), face = new Builder(atlas, 0, false), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const puppets: { p: Puppet; tick: Tick; mid: THREE.Vector3; meshes: THREE.SkinnedMesh[] }[] = [];
  const both = (x: number, y: number, z: number, ry: number, fn: () => void, s = 1) => b.at(x, y, z, ry, () => face.at(x, y, z, ry, fn, s), s);
  const flat = (s: number, w: number) => { const y = track.at(s).y; return [-0.5, 0.5].every(q => Math.abs(track.at(s + q * w).y - y) < 0.04) && (place.storeys || y < 0.05); };
  const base = (y: number) => (place.storeys ? y : undefined);

  // ---- demo stages ----
  const LIFT = 0.5;
  const missing: string[] = [], stages: number[] = [];
  for (const [u, act] of show.acts) {
    let done = false;
    for (const size of [1, 0.85, 0.7]) for (let j = 0; j < 34 && !done; j++) for (const flip of [1, -1]) {
      const sc = (act.scale ?? 1.5) * size, w = act.w * sc, d = act.d * sc, s = u * L + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 3, f = track.at(s), side = (f.k > 0.003 ? -1 : f.k < -0.003 ? 1 : 1) * flip; if (!flat(s, w + 2)) continue;
      const q = place.beside(s, side, w, d, 0.35, 1.5); if (!q) continue; done = true; stages.push(s);
      const before = track.at(s - w / 2 - 3), o = side * (before.w + (side > 0 ? before.sr : before.sl) + 3.2); place.take(before.x + before.rx * o, before.z + before.rz * o, q.ry, 5, 4.5, -99, base(before.y)); // nothing hides it from those who come
      const from = track.at(s - 13), turn = Math.max(-0.42, Math.min(0.42, wrap(Math.atan2(from.x - q.x, from.z - q.z) - q.ry))) * (act.w > 8 ? 0.15 : 0.7);
      b.at(q.x, q.y, q.z, q.ry, () => { b.box(0, 0, 0, w, LIFT, d, C.violet, { b: 0 }); b.box(0, LIFT - 0.16, d / 2 + 0.02, w, 0.14, 0.06, C.mustard, { b: 0, k: 1.3 }); b.shadow(0, 0, w, d); });
      both(q.x, q.y + LIFT, q.z, q.ry + turn, () => { act.still?.(b, face, pic); const z = -act.d / 2 + 0.25; for (const x of [-1.1, 1.1]) b.box(x, 0, z, 0.1, 3.75, 0.1, C.steel, { b: 0 }); b.box(0, 3.65, z, 3.5, 2.12, 0.12, C.white, { b: 0 }); face.sign(0, 4.71, z + 0.09, 3.3, 1.96, pic.sign(act.name)); }, sc);
      const p = new Puppet(atlas, new THREE.Matrix4().makeRotationY(q.ry + turn).scale(new THREE.Vector3(sc, sc, sc)).setPosition(q.x, q.y + LIFT, q.z), pic); puppets.push({ p, tick: act.move(p), mid: new THREE.Vector3(q.x, q.y + 1.5, q.z), meshes: [] }); break;
    }
    if (!done) missing.push(act.name[0]);
  }

  // ---- boards beside the road, turned towards those who come ----
  const stand = (u: number, w: number, h: number, draw: (x: number, y: number, z: number, ry: number) => void) => {
    for (let j = 0; j < 34; j++) for (const flip of [1, -1]) {
      const s = u * L + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 2.5, f = track.at(s); if (!flat(s, 5)) continue;
      const side = (f.k > 0.003 ? -1 : f.k < -0.003 ? 1 : Math.round(u * 1000) % 2 ? 1 : -1) * flip, o = side * (f.w + (side > 0 ? f.sr : f.sl) + w * 0.42 + 1.2), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(-f.tx - side * f.rx * 0.5, -f.tz - side * f.rz * 0.5);
      if (!place.take(x, z, ry, w, 0.9, 0.35, base(f.y))) continue; place.take(x + Math.sin(ry) * 3.4, z + Math.cos(ry) * 3.4, ry, w, 5.4, -99, base(f.y)); draw(x, f.y, z, ry); void h; return true;
    }
    missing.push(String(u)); return false;
  };
  const put = (u: number, r: () => Rect, w: number, frame: number) => stand(u, w, 0, (x, y, z, ry) => { const q = r(), h = w / q.a, y0 = 2; both(x, y, z, ry, () => { b.shadow(0, 0, w, 0.9); for (const e of [-0.36, 0.36]) b.box(e * w, 0, -0.1, 0.16, y0 + 0.2, 0.16, C.steel, { b: 0 }); b.box(0, y0, -0.08, w + 0.24, h + 0.24, 0.16, frame, { b: 0 }); face.sign(0, y0 + 0.12 + h / 2, 0.02, w, h, q); }); });
  for (const [u, m] of show.manuals) put(u, () => pic.manual(m), 5.6, C.violet); // the biggest first, while there is room
  for (const [u, t] of show.signs) put(u, () => pic.sign(t), 4.5, C.white); for (const [u, t] of show.prices) put(u, () => pic.price(t), 4.1, C.violet);
  { const [u, three] = show.turning, w = 4.4, r = w / 2 / Math.sqrt(3); stand(u, w, 0, (x, y, z, ry) => { // three texts on a prism: a new one for every lap
    b.at(x, y, z, ry, () => { b.shadow(0, 0, 3.4, 3.4); b.cyl(0, 0, 0, 0.6, 0.5, 0.25, C.violet, 10); b.cyl(0, 0, 0, 0.14, 0.14, 5.4, C.steel, 6); });
    const p = new Puppet(atlas, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), pic), one = p.part(o => { for (let i = 0; i < 3; i++) o.at(0, 2.2, 0, i * 2.0944, () => { o.box(0, -0.06, r - 0.06, w, w / 1.684 + 0.12, 0.08, C.white, { b: 0 }); o.sign(0, w / 3.368, r + 0.02, w, w / 1.684, pic.sign(three[i])); }); });
    puppets.push({ p, mid: new THREE.Vector3(x, y + 2, z), meshes: [], tick: t => { const q = t / 5, f = q % 1; p.set(one, 0, 0, 0, 0, (Math.floor(q) + (f > 0.86 ? ((f - 0.86) / 0.14) ** 2 * (3 - 2 * (f - 0.86) / 0.14) : 0)) * -2.0944); } });
  }); }

  // ---- on the floor, between the arrows and clear of everything one must see ----
  const step = L / Math.round(L / 15), def = track.def, busy = (s: number) => { const near = (q: number, pad: number) => Math.abs(track.delta(q * L, s)) < pad; return near(0, 12) || def.boxes.some(q => near(q, 7)) || def.goods.some(q => near(q.u, 5)) || k.mats.some(q => Math.abs(track.delta(q, s)) < 13) || def.features.some(f => { const e = track.delta(f.u * L, s); return e > -5 && e < ('len' in f ? f.len : 2) + 5; }); };
  for (const [u, text] of show.mats) for (const o of [0, 1, -1, 2, -2, 3, -3]) {
    const s = (Math.round(u * L / step) + o) * step; if (busy(s)) continue; k.mats.push(s);
    const r = pic.mat(text), g = face.signs, white = col(0xffffff), n = 5, m = 3; // printed on the road itself, follows its slope
    for (let i = 0; i <= n; i++) { const f = track.at(s + (i / n - 0.5) * 3.9); for (let j = 0; j <= m; j++) { const t = j / m, d = (t * 2 - 1) * 5.2, v = g.v(f.x + f.rx * d, f.y + 0.035, f.z + f.rz * d, 0, 1, 0, white, 1, r.u0 + (r.u1 - r.u0) * t, r.v0 + (r.v1 - r.v0) * i / n); if (i < n && j < m) { g.tri(v, v + 1, v + m + 1); g.tri(v + 1, v + m + 2, v + m + 1); } } }
    break;
  }

  // ---- a little Christmas: paper stars with seven points, and garlands that somebody has hung as straight as they could ----
  if (def.theme !== 'market' && def.theme !== 'parking') {
    const pts: number[][] = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = i % 2 ? 0.42 : 0.95; pts.push([Math.sin(a) * r, Math.cos(a) * r]); }
    along(k, 46, 31, (i, s, hw, y) => { if (stages.some(q => { const e = Math.abs(track.delta(q, s)); return e < 24; }) || !openAbove(k, s) || inJump(k, s) || (track.def.look && y < 1 && s / L > 0.45 && s / L < 0.72)) return; const e = i % 2 ? 1 : -1, x = e * (hw + 0.2);
      b.prism(x, 6.1, 0, pts, 0.24, i % 3 ? 0xffe7b0 : 0xff9a7a, { glow: true }); b.box(x, 7.05, 0, 0.04, 2.6, 0.04, C.plum, { b: 0 });
      const line: number[][] = []; for (let j = 0; j <= 10; j++) { const t = j / 5 - 1; line.push([-e * (hw + 0.4), 5.9 - 0.7 * (1 - t * t), t * 4.2]); } b.tube(line, 0.13, 0x1f6b45, 4); line.forEach((q, j) => { if (j % 2) b.ball(q[0], q[1] - 0.2, q[2], 0.17, [C.tomato, C.mustard, C.white][j % 3], { seg: 4, glow: true }); }); });
  }

  if (missing.length) k.group.userData.noRoom = missing;
  // ---- one mesh with all the pictures, one or two for each stage ----
  const map = new THREE.CanvasTexture(atlas.el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const paper = () => { const m = new THREE.MeshBasicMaterial({ map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); m.color = k.light; return m; }, still = face.signs.build(true); still.addEventListener('dispose', () => map.dispose()); k.group.add(new THREE.Mesh(still, paper()));
  const skin = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c1a24 }), talk = paper(); for (const o of puppets) k.group.add(...(o.meshes = o.p.meshes(skin, talk)));
  let clock = 0; k.tick.push((_t, dt) => { clock += dt; for (const o of puppets) { const near = Number.isNaN(k.eye.y) ? 60 : o.mid.distanceTo(k.eye), on = near < 72 && Math.abs(o.mid.y - k.eye.y) < 9; for (const m of o.meshes) m.visible = on; if (on || near < 90) o.tick(clock, Math.min(dt, 0.1), near); } });
}
