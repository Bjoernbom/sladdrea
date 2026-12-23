/** Newly polished: a shine that slides towards the player, with the lights of the room in it, star glints and a few bubbles. */
import * as THREE from 'three';
import { LASTS, type Happening } from '../../sim/happenings';
import { wrap, type Track } from '../../sim/track';
import type { HappeningView } from '../happenings';
import { Bin, LapRibbon, Road, ease, flat, hash, shader, spot } from './kit';

const BACK = 22, AHEAD = 64, GAP = 2.2, STARS = 34, BUBBLES = 14, N = STARS + BUBBLES;

export function bona(h: Happening, track: Track): HappeningView {
  const bin = new Bin(), root = new THREE.Group(), road = new Road(track), o = spot(), L = track.length, end = LASTS.bona;
  const edge = { value: AHEAD + 4 }, here = { value: 0 };
  const shine = bin.own(shader({ uS: here, uEdge: edge }, /* glsl */`
attribute vec3 aRoad; varying vec3 vRoad; varying vec3 vW;
void main() { vRoad = aRoad; vW = position; mv = viewMatrix * vec4(position, 1.0); }`, /* glsl */`
varying vec3 vRoad; varying vec3 vW; uniform float uS; uniform float uEdge;
void main() {
  float rel = vRoad.x - uS, d = vRoad.y, wave = uEdge + 1.1 * sin(d * 1.3 + uTime * 3.0) + 0.5 * sin(d * 3.1 - uTime * 5.0), on = smoothstep(wave, wave + 0.25, rel) * smoothstep(-21.0, -14.0, rel) * (1.0 - smoothstep(44.0, 62.0, rel));
  vec3 v = normalize(vW - cameraPosition); float up = max(-v.y, 0.03);
  // Long soft gleams that point at the eye, as in a wet floor. No short bright shapes: those are taken for road markings.
  float slant = atan(v.x, v.z), streak = pow(0.5 + 0.5 * sin(slant * 31.0), 5.0) * 0.6 + pow(0.5 + 0.5 * sin(slant * 74.0 + 1.0), 8.0) * 0.4; streak *= 0.65 + 0.35 * sin(vRoad.x * 0.31 + slant * 9.0);
  float wet = pow(1.0 - up, 4.0), sweep = (fract((vRoad.x + d * 0.8) / 30.0 - uTime * 0.7) - 0.5) * 30.0, band = max(1.0 - smoothstep(0.75, 0.95, abs(sweep)), 1.0 - smoothstep(0.2, 0.36, abs(sweep - 1.7)));
  float white = (streak * 0.62 * smoothstep(0.75, 0.2, up) + 0.2 * wet + band * 0.5) * smoothstep(0.0, 0.6, vRoad.z - abs(d));
  float foam = smoothstep(wave - 0.3, wave + 0.1, rel) * (1.0 - smoothstep(wave + 0.5, wave + 2.4, rel)) * smoothstep(-20.0, -16.0, rel);
  float dim = 0.27; white = clamp(white, 0.0, 0.72);
  a = on * max(white, dim) ; c = mix(vec3(0.10, 0.38, 0.62), vec3(1.0, 0.985, 0.95), smoothstep(dim * 0.7, dim * 1.6, white)); a = max(a, foam * 0.85 * (1.0 - smoothstep(50.0, 62.0, rel))); c = mix(c, vec3(1.0), foam);
}`, { paint: true, offset: 4 }));
  const strip = new LapRibbon(track, 1.5, BACK, AHEAD, shine, (_al, w) => [-w, -w / 3, w / 3, w]); bin.own(strip.mesh.geometry); root.add(strip.mesh);

  const quad = bin.own(new THREE.InstancedBufferGeometry()), spots = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), info = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { info[i * 2] = i < STARS ? 0 : 1; info[i * 2 + 1] = hash(i, 5); }
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.setAttribute('aSpot', spots); quad.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 2));
  const glint = bin.own(shader({ uS: here, uEdge: edge }, /* glsl */`
attribute vec4 aSpot; attribute vec2 aInfo; varying vec2 vP; varying float vKind; varying float vA; uniform float uS; uniform float uEdge;
void main() {
  vP = position.xy; vKind = aInfo.x; float rel = aSpot.w - uS, r = aInfo.y, life = fract(uTime * (vKind > 0.5 ? 0.5 : 0.85) + r * 7.0), size; vec3 q = aSpot.xyz;
  if (vKind > 0.5) { q.y += 0.2 + life * 2.4; q.x += 0.25 * sin(uTime * 2.0 + r * 40.0); size = 0.13 + 0.17 * r; vA = smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.85, 0.95, life)); }
  else { q.y += 0.12; size = (0.55 + 0.7 * r) * sin(life * 3.1416); vA = 1.0; }
  size *= smoothstep(uEdge, uEdge + 1.5, rel) * (1.0 - smoothstep(48.0, 60.0, rel)) * smoothstep(1.0, 5.0, rel) * (1.0 + max(rel, 0.0) * 0.018);
  mv = viewMatrix * vec4(q, 1.0); mv.xyz *= 0.96; mv.xy += position.xy * size;
}`, /* glsl */`
varying vec2 vP; varying float vKind; varying float vA;
void main() {
  float r = length(vP);
  if (vKind > 0.5) { a = max(smoothstep(0.62, 0.86, r) * 0.75, 0.16) * (1.0 - smoothstep(0.92, 1.0, r)); a = max(a, 1.0 - smoothstep(0.12, 0.22, length(vP - vec2(-0.35, 0.4)))); c = mix(vec3(0.8, 0.72, 1.0), vec3(1.0), 0.5 + 0.5 * vP.y); a *= vA; }
  else { vec2 q = abs(vP); a = max(1.0 - smoothstep(0.7, 1.0, pow(q.x, 0.5) + pow(q.y, 0.5)), 0.35 * (1.0 - smoothstep(0.0, 0.45, r))); add = 0.5; }
}`, { paint: true }));
  root.add(flat(quad, glint, 8));
  let shown = NaN;
  const place = (first: number) => {
    const n = Math.round(L / GAP);
    for (let i = 0; i < N; i++) {
      // Slot i always holds the same places of the lap, so that only the ones that fall behind move.
      const m = i < STARS ? STARS : BUBBLES, step = i < STARS ? 1 : STARS / BUBBLES, j = i < STARS ? i : i - STARS, k0 = Math.ceil(first / step), k = k0 + wrap(j - k0, m), s = k * step * GAP, id = wrap(Math.round(k * step), n);
      road.at(s, o); const d = (hash(id, i < STARS ? 1 : 2) * 2 - 1) * (o.w - 0.6); spots.setXYZW(i, o.x + o.rx * d, o.y, o.z + o.rz * d, s);
    }
    spots.needsUpdate = true;
  };
  return {
    root,
    update(time, _dt, me) {
      const q = time - h.at, s = here.value = strip.show(wrap(road.locate(me.x, me.y, me.z), L));
      edge.value = q < end - 0.5 ? (AHEAD + 4) - (AHEAD + BACK + 8) * ease(-1.9, 0.25, q) : -BACK - 4 + (AHEAD + BACK + 8) * ease(end - 0.5, end + 0.8, q);
      shine.uniforms.uTime.value = glint.uniforms.uTime.value = wrap(time, 600); root.visible = q > -1.9 && q < end + 0.8;
      const first = Math.floor(s / GAP); if (first !== shown) place(shown = first);
    },
    dispose() { bin.empty(); root.clear(); },
  };
}
