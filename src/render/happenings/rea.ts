/** Sale: garlands with price tags held up by balloons over the road, confetti, and running tape along both edges. All of it above the horizon or flat on the floor. */
import * as THREE from 'three';
import { LASTS, type Happening } from '../../sim/happenings';
import { wrap, type Track } from '../../sim/track';
import { C, FONT, css, rr, texture } from '../world/kit';
import type { HappeningView } from '../happenings';
import { Bin, LapRibbon, Road, SHADE, TAU, ease, flat, hash, shader, spot } from './kit';

const ROWS = 6, BITS = 130;

/** Four tags beside each other, drawn on transparent ground; the last strip is plain white for things that are only coloured. */
const tags = () => texture(1024, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
  const look: [string, number, number, number][] = [['REA', C.tomato, C.cream, 92], ['%', C.cream, C.tomato, 170], ['−20 %', C.violet, C.cream, 74], ['%', C.tomato, C.cream, 170]];
  look.forEach(([text, bg, fg, px], i) => {
    const x = i * 224; c.save(); c.translate(x + 112, 0); c.beginPath(); c.moveTo(-52, 14); c.lineTo(52, 14); c.lineTo(100, 66); c.lineTo(100, 224); c.quadraticCurveTo(100, 242, 82, 242); c.lineTo(-82, 242); c.quadraticCurveTo(-100, 242, -100, 224); c.lineTo(-100, 66); c.closePath();
    c.fillStyle = css(bg); c.fill(); c.lineWidth = 11; c.lineJoin = 'round'; c.strokeStyle = css(C.plum); c.stroke(); c.fillStyle = css(C.plum); c.beginPath(); c.arc(0, 40, 13, 0, TAU); c.fill();
    c.fillStyle = css(fg); c.font = `900 ${px}px ${FONT}`; c.fillText(text, 0, 156, 178); c.restore();
  });
  c.fillStyle = '#fff'; rr(c, 904, 0, 120, h, 0); c.fill();
}, false);

export function rea(h: Happening, track: Track): HappeningView {
  const bin = new Bin(), root = new THREE.Group(), road = new Road(track), o = spot(), L = track.length, end = LASTS.rea, n = Math.round(L / 13), GAP = L / n, here = { value: 0 }, on = { value: 0 }, off = { value: 0 };

  // ---- one garland: aEnd = place across the road in half widths, position = metres from there
  const pos: number[] = [], across: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], sway: number[] = [], tint = new THREE.Color(), string = (x: number) => 7.15 + 0.9 * x * x;
  const v = (e: number, x: number, y: number, z: number, c: number, s = 0, u = -1, w = 0.5, k = 1) => { tint.set(c); pos.push(x, y, z); across.push(e); uv.push(u, w); col.push(tint.r * k, tint.g * k, tint.b * k); sway.push(s); return pos.length / 3 - 1; };
  const FLAGS = 18, cloth = [C.tomato, C.cream, C.violet, C.cream, C.mustard, C.cream];
  for (let i = 0; i < FLAGS; i++) {
    const a = -1 + 2 * i / FLAGS, b = a + 2 / FLAGS, m = (a + b) / 2, p = v(a, 0, string(a) + 0.045, 0, C.plum), q = v(b, 0, string(b) + 0.045, 0, C.plum), r = v(b, 0, string(b) - 0.045, 0, C.plum), t = v(a, 0, string(a) - 0.045, 0, C.plum); idx.push(p, q, r, p, r, t);
    if ([3, 4, 8, 9, 13, 14].includes(i)) continue;          // the tags hang here
    const k = cloth[i % cloth.length]; idx.push(v(a, 0.05, string(a), 0, k), v(b, -0.05, string(b), 0, k), v(m, 0, string(m) - 0.92, 0, k, 1, -1, 0.5, 0.86));
  }
  [-0.555, 0, 0.555].forEach((e, i) => {
    const s = i === 1 ? 0.92 : 0.82, y = string(e) - 0.05, z = 0.03;
    const q = [[-1, -2.3], [1, -2.3], [1, 0], [-1, 0]].map(([x, d], j) => v(e, x * s, y + d * s, z, C.white, -d * 0.35, i + (j === 1 || j === 2 ? 0.995 : 0.005), j < 2 ? 0.02 : 0.98)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  });
  for (const e of [-1, 1]) for (const [dx, dy, r, c] of [[0, 1.05, 0.72, C.tomato], [e * 0.8, 0.55, 0.58, C.cream]]) {
    const s = new THREE.IcosahedronGeometry(1, 1), P = s.getAttribute('position'), N = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) { N.set(0, 0, 0); for (let j = 0; j < 3; j++) N.add(new THREE.Vector3().fromBufferAttribute(P, i + j)); N.normalize(); const k = 0.82 + 0.22 * N.y + (N.y > 0.6 && N.x < 0 ? 0.12 : 0); idx.push(...[0, 1, 2].map(j => v(e, dx + P.getX(i + j) * r, string(1) + dy + P.getY(i + j) * r * 1.15, P.getZ(i + j) * r, c, 0.25, -1, 0.5, k))); }
    s.dispose();
  }
  const g = bin.own(new THREE.InstancedBufferGeometry()), F = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k), dyn = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(ROWS * k), k).setUsage(THREE.DynamicDrawUsage), aAt = dyn(4), aRow = dyn(4);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('aEnd', F(across, 1)); g.setAttribute('aUv', F(uv, 2)); g.setAttribute('aCol', F(col, 3)); g.setAttribute('aSway', F(sway, 1)); g.setIndex(idx); g.setAttribute('aAt', aAt); g.setAttribute('aRow', aRow); g.instanceCount = ROWS;
  const map = bin.own(tags());
  const line = bin.own(shader({ uS: here, uOn: on, uOff: off, uMap: { value: map } }, /* glsl */`
attribute float aEnd; attribute vec2 aUv; attribute vec3 aCol; attribute float aSway; attribute vec4 aAt; attribute vec4 aRow; varying vec2 vUv2; varying vec3 vC; uniform float uS; uniform float uOn; uniform float uOff;
void main() {
  float rel = aRow.y - uS, r = aRow.z * 6.283, come = clamp(uOn * 2.2 - max(rel, 0.0) / 78.0 * 1.2, 0.0, 1.0), pop = 1.0 - pow(1.0 - come, 3.0), far = 1.0 - smoothstep(66.0, 76.0, rel), leave = uOff * uOff;
  float t = uTime * 2.4 + r, x = aEnd * aRow.x * mix(0.25, 1.0, pop) + position.x * pop, y = position.y + 0.12 * sin(t + aEnd * 2.0) + (1.0 - pop) * 4.0 + (1.0 - smoothstep(4.0, 17.0, rel)) * 1.7 + leave * 9.0 * (1.0 + 0.5 * abs(aEnd)), z = position.z + aSway * (0.28 * sin(t * 1.3 + aEnd * 5.0) + 0.1 * sin(t * 3.1 + aEnd * 11.0));
  float k = far * step(0.001, come) * (1.0 - smoothstep(0.55, 1.0, uOff)); vec3 q = vec3(x, 7.0 + (y - 7.0) , z) * vec3(k, 1.0, k); q.y = mix(8.0, q.y, k);
  float s = sin(aAt.w), c = cos(aAt.w); vec3 w = aAt.xyz + vec3(-c * q.x + s * q.z, q.y, s * q.x + c * q.z);
  vUv2 = aUv.x < -0.5 ? vec2(0.94, 0.5) : vec2((mod(floor(aUv.x) + aRow.w, 4.0) + fract(aUv.x)) * 0.21875, aUv.y); vC = aCol; mv = viewMatrix * vec4(w, 1.0);
}`, /* glsl */`
varying vec2 vUv2; varying vec3 vC; uniform sampler2D uMap;
void main() { vec4 t = texture2D(uMap, vUv2); c = t.rgb * vC; a = t.a; }`));
  root.add(flat(g, line, 0));

  // ---- tape along the edges: pulses of light that run the way the carts go
  const beat = L / Math.round(L / 3.2);
  const tapeMat = bin.own(shader({ uS: here, uOn: on, uOff: off, uBeat: { value: beat } }, /* glsl */`
attribute vec3 aRoad; varying vec3 vRoad; void main() { vRoad = aRoad; mv = viewMatrix * vec4(position, 1.0); }`, /* glsl */`
varying vec3 vRoad; uniform float uS; uniform float uOn; uniform float uOff; uniform float uBeat;
void main() {
  float rel = vRoad.x - uS, x = (vRoad.z - abs(vRoad.y) - 0.95) / 0.45, m = fract((vRoad.x + abs(x) * 0.5) / uBeat - uTime * 2.2), k = smoothstep(0.0, 0.04, m) * (1.0 - smoothstep(0.5, 0.54, m));
  c = mix(vec3(1.0, 0.1, 0.035), vec3(1.0, 0.9, 0.74), k); a = (1.0 - smoothstep(0.9, 1.0, abs(x))) * smoothstep(-16.0, -10.0, rel) * (1.0 - smoothstep(48.0, 64.0, rel)) * step(rel, uOn * 90.0 - 20.0) * step(uOff * 90.0 - 18.0, rel) * 0.92;
}`, { paint: true, offset: 5 }));
  const tape = new LapRibbon(track, 1.5, 16, 64, tapeMat, (_al, w) => [-w + 0.5, -w + 0.95, -w + 1.4, w - 1.4, w - 0.95, w - 0.5].slice(), false);
  { // no strip across the middle of the road
    const old = tape.mesh.geometry.getIndex()!, keep: number[] = []; for (let i = 0; i < old.count; i++) { if (Math.floor(i / 6) % 5 === 2) keep.push(0); else keep.push(old.getX(i)); } tape.mesh.geometry.setIndex(keep);
  }
  bin.own(tape.mesh.geometry); root.add(tape.mesh);

  // ---- confetti in a box that goes along with the player, but every piece keeps its place in the world while it falls
  const cg = bin.own(new THREE.InstancedBufferGeometry()), seed = new Float32Array(BITS * 4), tone = new Float32Array(BITS * 3), paper = [C.tomato, C.cream, C.violet, C.mustard, C.coral];
  for (let i = 0; i < BITS; i++) { for (let j = 0; j < 4; j++) seed[i * 4 + j] = hash(i, j); tint.set(paper[i % paper.length]).toArray(tone, i * 3); }
  cg.setAttribute('position', F([-1, -0.6, 0, 1, -0.6, 0, 1, 0.6, 0, -1, 0.6, 0], 3)); cg.setIndex([0, 1, 2, 0, 2, 3]); cg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); cg.setAttribute('aTone', new THREE.InstancedBufferAttribute(tone, 3));
  const me3 = new THREE.Vector3(), bits = bin.own(shader({ uMe: { value: me3 }, uOn: on, uOff: off }, SHADE + /* glsl */`
attribute vec4 aSeed; attribute vec3 aTone; varying vec3 vC; uniform vec3 uMe; uniform float uOn; uniform float uOff;
void main() {
  vec3 box = vec3(34.0, 9.5, 34.0), p = aSeed.xyz * box + vec3(sin(uTime * 1.1 + aSeed.w * 6.3) * 0.8, -uTime * (1.7 + aSeed.w), cos(uTime * 0.9 + aSeed.w * 9.0) * 0.8);
  p.xz = mod(p.xz - uMe.xz + 17.0, 34.0) - 17.0; p.y = mod(p.y, 9.5);
  float k = smoothstep(1.4, 3.2, p.y) * (1.0 - smoothstep(8.6, 9.5, p.y)) * (1.0 - smoothstep(13.5, 17.0, max(abs(p.x), abs(p.z)))) * smoothstep(aSeed.w * 0.7, aSeed.w * 0.7 + 0.3, uOn) * (1.0 - smoothstep(aSeed.w * 0.5, aSeed.w * 0.5 + 0.5, uOff));
  float a = uTime * (3.0 + aSeed.x * 4.0) + aSeed.y * 6.3, b = uTime * (2.0 + aSeed.z * 3.0); vec3 w = vec3(uMe.x, uMe.y, uMe.z) + p;
  k *= smoothstep(2.5, 5.0, distance(w, cameraPosition)); w += spin(position * 0.15 * k, a, b); vC = aTone * (0.7 + 0.3 * abs(sin(b))); mv = viewMatrix * vec4(w, 1.0);
}`, /* glsl */`varying vec3 vC; void main() { c = vC; }`));
  root.add(flat(cg, bits, 0));

  let shown = NaN;
  const place = (first: number) => {
    for (let i = 0; i < ROWS; i++) { const k = first + wrap(i - first, ROWS), id = wrap(k, n); road.at(k * GAP, o); aAt.setXYZW(i, o.x, o.y, o.z, o.h); aRow.setXYZW(i, o.out + 0.7, k * GAP, hash(id, 9), id % 4); }
    aAt.needsUpdate = aRow.needsUpdate = true;
  };
  return {
    root,
    update(time, _dt, me) {
      const q = time - h.at, s = here.value = tape.show(wrap(road.locate(me.x, me.y, me.z), L)); me3.set(me.x, me.y, me.z);
      on.value = ease(-1.5, 0.35, q); off.value = ease(end - 0.2, end + 0.9, q); line.uniforms.uTime.value = tapeMat.uniforms.uTime.value = bits.uniforms.uTime.value = wrap(time, 600); root.visible = q > -1.5 && q < end + 0.9;
      const first = Math.floor((s - 1) / GAP); if (first !== shown) place(shown = first);
    },
    dispose() { bin.empty(); root.clear(); },
  };
}
