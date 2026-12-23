/** The giant meatball: glossy, lumpy, gravy behind it and its way ahead chalked on the floor. */
import * as THREE from 'three';
import { BALL, LASTS, ballAt, type Happening } from '../../sim/happenings';
import { wrap, type Track } from '../../sim/track';
import { Atlas, Builder, C } from '../world/kit';
import type { HappeningView } from '../happenings';
import { Bin, TAU, clamp, ease, flat, hash, shader } from './kit';

const R = BALL.r, FALL = 0.75, HIGH = 24;

function meat() {
  const g = new THREE.IcosahedronGeometry(1, 7), P = g.getAttribute('position'), v = new THREE.Vector3(), col = new Float32Array(P.count * 3), c = new THREE.Color(), gravy = new THREE.Color(0x4d2414), tones = [0x8f4d2a, 0xa65f36, 0x7c3f22].map(q => new THREE.Color(q));
  const lump = (n: THREE.Vector3) => 0.5 * Math.sin(n.x * 5 + 1) * Math.sin(n.y * 4.4 + 2) + 0.32 * Math.sin(n.z * 8 + n.x * 4) * Math.cos(n.y * 7) + 0.16 * Math.sin(n.x * 15 + n.z * 9) * Math.sin(n.y * 13);
  const pour = (n: THREE.Vector3) => Math.sin(n.x * 3.1 + 0.6) * Math.cos(n.z * 2.7 + n.y * 2.2) + 0.35 * Math.sin(n.y * 9 + n.x * 6);
  for (let i = 0; i < P.count; i += 3) {
    let wet = 0, tone = 0;
    for (let j = i; j < i + 3; j++) {
      v.fromBufferAttribute(P, j).normalize(); const w = ease(0.38, 0.6, pour(v)), k = R * (0.965 + 0.06 * lump(v) * (1 - w * 0.7) + 0.035 * w);
      wet += w / 3; tone += lump(v) / 3; P.setXYZ(j, v.x * k, v.y * k, v.z * k);
    }
    c.copy(tones[tone > 0.2 ? 1 : tone < -0.2 ? 2 : 0]); if (wet > 0.5) c.copy(gravy); else c.multiplyScalar(0.92 + 0.16 * hash(i));
    for (let j = i; j < i + 3; j++) c.toArray(col, j * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  // Flat patches of colour, but one smooth wet skin: corners in the same place share a normal.
  const N = g.getAttribute('normal'), key = (i: number) => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`, sum = new Map<string, THREE.Vector3>();
  for (let i = 0; i < P.count; i++) { const k = key(i); let s = sum.get(k); if (!s) sum.set(k, s = new THREE.Vector3()); s.add(v.fromBufferAttribute(N, i)); }
  for (let i = 0; i < P.count; i++) { v.copy(sum.get(key(i))!).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Lingonberries, leaves and a paper flag on a stick. Origin at the top of the ball, front = +z. */
function crown() {
  const b = new Builder(new Atlas(16), 0, false), red = [0xd6213c, 0xb5152f, 0xe8465a];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.ball(Math.sin(a) * 0.98, 0.02, Math.cos(a) * 0.98, 0.33, red[i % 3], { seg: 7 }); b.ball(Math.sin(a) * 1.06 - 0.06, 0.24, Math.cos(a) * 1.06 + 0.08, 0.08, C.cream, { seg: 4, glow: false }); }
  for (let i = 0; i < 6; i++) { const a = (i + 0.4) / 6 * TAU; b.ball(Math.sin(a) * 1.42, -0.2, Math.cos(a) * 1.42, 0.4, i % 2 ? C.leaf : C.leaf2, { seg: 5, sy: 0.28, ry: a, rx: 0.5 }); }
  b.cyl(0, -0.4, 0, 0.075, 0.06, 3.3, C.oak, 6); b.ball(0, 2.95, 0, 0.14, C.mustard, { seg: 6 });
  b.prism(0, 0, 0, [[0.05, 1.25], [2.15, 1.38], [1.7, 2.02], [2.15, 2.72], [0.05, 2.85]], 0.07, C.tomato);
  b.prism(0, 0, 0, [[0.62, 2.62], [1, 2.62], [0.92, 1.92], [0.7, 1.92]], 0.12, C.cream); b.prism(0, 0, 0, [[0.67, 1.76], [0.95, 1.76], [0.95, 1.5], [0.67, 1.5]], 0.12, C.cream);
  return b.solid.get('0')!.build();
}

export function boll(h: Happening, track: Track): HappeningView {
  const bin = new Bin(), root = new THREE.Group(), end = LASTS.boll, back = 8;

  // Where it will go and where it has been, in one strip: aRoad.x runs with the ball, from `back` metres behind its start.
  const len = BALL.speed * (end + 1) + back;
  const way = (() => {
    const n = Math.ceil(len / 1.2), pos: number[] = [], info: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const al = i * 1.2 - back, b = ballAt(h, h.at + Math.max(0, al) / BALL.speed, track), s = h.s - al, c = track.at(s);
      for (const o of [-R, 0, R]) { const d = b.d + o; pos.push(c.x + c.rx * d, c.y + 0.045, c.z + c.rz * d); info.push(al, o); }
      if (i < n) for (const j of [0, 1]) { const v = i * 3 + j; idx.push(v, v + 4, v + 1, v, v + 3, v + 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(info, 2)); g.setIndex(idx); return g;
  })();
  const wayMat = bin.own(shader({ uAt: { value: 0 }, uWarn: { value: 0 }, uTrail: { value: 0 } }, /* glsl */`
attribute vec2 aWay; varying vec2 vWay;
void main() { vWay = aWay; mv = viewMatrix * modelMatrix * vec4(position, 1.0); }`, /* glsl */`
varying vec2 vWay; uniform float uAt; uniform float uWarn; uniform float uTrail;
void main() {
  float q = vWay.x - uAt, x = abs(vWay.y);
  if (q > 0.0) { // ahead of it: arrows against the traffic
    float m = fract((q + x * 0.75) / 3.6 - uTime * 1.5), on = smoothstep(0.0, 0.06, m) * (1.0 - smoothstep(0.42, 0.48, m)) * (1.0 - smoothstep(1.55, 1.65, x));
    float edge = smoothstep(1.85, 1.92, x) * (1.0 - smoothstep(2.1, 2.2, x));
    c = mix(vec3(1.0, 0.1, 0.035), vec3(1.0, 0.9, 0.74), edge); a = max(on * 0.92, edge * 0.8) * uWarn * smoothstep(1.4, 3.0, q) * (1.0 - smoothstep(18.0, 30.0, q));
  } else { // gravy
    float w = 0.72 + 0.26 * sin(vWay.x * 1.1) + 0.16 * sin(vWay.x * 2.7 + 1.0), old = smoothstep(10.0, 34.0, -q), e = w * (1.0 - 0.75 * old) - abs(vWay.y + 0.18 * sin(vWay.x * 0.7));
    vec2 drop = vec2(fract(vWay.x / 3.1) - 0.5, (abs(vWay.y) - 1.45 - 0.2 * sin(floor(vWay.x / 3.1) * 5.0)) * 0.42); float blob = (0.1 - 0.05 * old) - length(drop);
    float body = max(e, blob * 3.0); a = smoothstep(0.0, 0.07, body) * (1.0 - smoothstep(24.0, 36.0, -q)) * 0.94 * uTrail;
    c = mix(vec3(0.105, 0.032, 0.012), vec3(0.2, 0.068, 0.025), smoothstep(0.05, 0.35, body)); c += vec3(0.75, 0.6, 0.45) * smoothstep(0.1, 0.02, abs(e - 0.3)) * smoothstep(0.1, 0.9, sin(vWay.x * 1.9)) * 0.7;
  }
}`, { paint: true, offset: 6 }));
  bin.own(way); root.add(flat(way, wayMat));

  // shadow, landing mark and splash
  const discMat = bin.own(shader({ uDark: { value: 0 }, uRing: { value: 0 }, uSplash: { value: 0 } }, /* glsl */`
varying vec2 vP; void main() { vP = position.xz; mv = modelViewMatrix * vec4(position * 5.2, 1.0); }`, /* glsl */`
varying vec2 vP; uniform float uDark; uniform float uRing; uniform float uSplash;
void main() {
  float r = length(vP) * 5.2, dark = uDark * 0.78 * (1.0 - smoothstep(0.25, 1.0, r / ${(R * 1.45).toFixed(2)}));
  float an = atan(vP.y, vP.x), dash = smoothstep(-0.25, -0.1, sin(an * 8.0 + uTime * 5.0)), size = 3.1 + 0.35 * sin(uTime * 11.0);
  float ring = uRing * dash * smoothstep(size - 0.5, size - 0.42, r) * (1.0 - smoothstep(size, size + 0.08, r));
  float s = 2.0 + 3.0 * uSplash, wave = uSplash > 0.0 ? (1.0 - uSplash) * smoothstep(s - 0.9, s - 0.2, r) * (1.0 - smoothstep(s - 0.2, s, r)) : 0.0;
  a = max(dark, max(ring, wave * 0.8)); c = mix(vec3(0.035, 0.008, 0.05), ring > wave ? vec3(1.0, 0.1, 0.035) : vec3(1.0, 0.86, 0.66), clamp(max(ring, wave) / max(a, 0.001), 0.0, 1.0));
}`, { paint: true, offset: 8 }));
  const disc = flat(bin.own(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), discMat, 3); disc.rotation.order = 'YXZ'; root.add(disc);

  const body = new THREE.Group(), turn = new THREE.Mesh(bin.own(meat()), bin.own(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffe2c0, shininess: 30, emissive: 0x2a1008 })));
  turn.rotation.order = 'YXZ'; turn.frustumCulled = false; body.add(turn); root.add(body);
  const hat = new THREE.Mesh(bin.own(crown()), bin.own(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24100c }))); hat.rotation.order = 'YXZ'; hat.frustumCulled = false; root.add(hat);

  /** It hops over ramps, which a ball coming from the wrong side would otherwise have to go through. */
  const ramps = track.def.features.filter(f => f.kind === 'ramp').map(f => ({ s: f.u * track.length, len: f.len, h: f.h, d: f.d * track.at(f.u * track.length).w, half: f.width / 2 }));
  const over = (s: number, d: number) => {
    let up = 0;
    for (const f of ramps) {
      const a = wrap(s - f.s + 60, track.length) - 60; if (a < -4 || a > f.len + 9) continue;
      up = Math.max(up, f.h * (a > f.len ? 1 - ease(f.len, f.len + 9, a) : clamp((a + 1.5) / f.len, 0, 1)) * (1 - ease(f.half + 0.4, f.half + R, Math.abs(d - f.d))));
    }
    return up;
  };

  return {
    root,
    update(time) {
      const q = time - h.at, b = ballAt(h, time, track), up = over(b.s, b.d), c = track.at(b.s), gone = ease(end, end + 0.75, q), near = clamp((q + FALL) / FALL);
      const drop = q < 0 ? HIGH * (1 - near * near) : 0, land = q >= 0 ? Math.exp(-q * 5) * Math.cos(q * 19) * 0.2 : 0, big = q < -FALL ? 0 : (1 - gone) * (q > end ? 1 + 0.25 * Math.sin(clamp((q - end) / 0.3) * Math.PI) : 1);
      const tall = big * (1 - land), wide = big * (1 + land * 0.6), top = b.y + up + drop + R * tall * 1.93;
      body.visible = hat.visible = big > 0.01;
      body.position.set(b.x, b.y + up + drop + R * tall * Math.sqrt(1 + c.slope * c.slope), b.z); body.scale.set(wide, tall, wide);
      const side = q > 0 ? Math.cos(q * 0.8 + h.d * 3) * 0.8 * Math.max(0, c.w - R) * 0.75 : 0;   // m/s to the right of the road
      const head = b.h + Math.atan2(side, BALL.speed); turn.rotation.set(Math.max(0, q) * BALL.speed / R, head, 0);
      const bob = q > 0 ? Math.sin(q * 9) * 0.05 : 0; hat.position.set(b.x, top + bob, b.z); hat.rotation.set(-0.1 + bob, b.h, Math.sin(time * 3.1) * 0.07 - side * 0.02); hat.scale.setScalar(Math.max(0.001, big));
      disc.position.set(b.x, b.y + 0.05 + (up > 0.2 ? track.ground(b.s, b.d) - b.y : 0), b.z); disc.rotation.set(-Math.atan(c.slope), c.h, 0);
      const D = discMat.uniforms, W = wayMat.uniforms; D.uTime.value = W.uTime.value = wrap(time, 60);
      D.uDark.value = q < 0 ? 0.25 * ease(-2.5, -1.6, q) + 0.75 * near * near : big; D.uRing.value = ease(-2.5, -2.2, q) * (1 - ease(0, 0.3, q)); D.uSplash.value = q > 0 && q < 0.6 ? q / 0.6 : 0;
      W.uAt.value = Math.max(0, q) * BALL.speed; W.uWarn.value = ease(-2.4, -1.8, q) * (1 - ease(end - 0.4, end, q)); W.uTrail.value = q > 0 ? 1 - ease(end + 0.2, end + 1, q) : 0;
    },
    dispose() { bin.empty(); root.clear(); },
  };
}
