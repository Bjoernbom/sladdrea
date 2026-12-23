/** A parcel each: small gifts and curls of ribbon come down over the road ahead and are gone well before the floor. */
import * as THREE from 'three';
import { type Happening } from '../../sim/happenings';
import { wrap, type Track } from '../../sim/track';
import { C } from '../world/kit';
import type { HappeningView } from '../happenings';
import { Bin, Road, SHADE, TAU, flat, hash, shader, spot } from './kit';

const GIFTS = 40, CURLS = 54;

/** Paper gets the colour of the instance (aMark 0), the band and the bow another (1). */
function gift() {
  const pos: number[] = [], nor: number[] = [], mark: number[] = [];
  const add = (g: THREE.BufferGeometry, m: number) => { const q = g.toNonIndexed(); pos.push(...q.getAttribute('position').array); nor.push(...q.getAttribute('normal').array); for (let i = 0; i < q.getAttribute('position').count; i++) mark.push(m); g.dispose(); q.dispose(); };
  add(new THREE.BoxGeometry(1, 0.8, 1), 0); add(new THREE.BoxGeometry(1.04, 0.84, 0.24), 1); add(new THREE.BoxGeometry(0.24, 0.84, 1.04), 1);
  for (const s of [1, -1]) add(new THREE.ConeGeometry(0.2, 0.46, 4).rotateZ(s * 1.15).translate(s * 0.22, 0.55, 0), 1);
  return { pos, nor, mark };
}
function curl() {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = 14;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU * 1.6, r = 0.26 + 0.05 * Math.sin(i); for (const d of [-0.1, 0.1]) { pos.push(Math.cos(a) * r, i / n * 1.5 - 0.75 + d, Math.sin(a) * r); nor.push(Math.cos(a), 0, Math.sin(a)); } if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  return { pos, nor, idx, mark: new Array<number>((n + 1) * 2).fill(0) };
}

export function paket(h: Happening, track: Track): HappeningView {
  const bin = new Bin(), root = new THREE.Group(), road = new Road(track), o = spot(), L = track.length, here = { value: 0 }, now = { value: -9 }, tint = new THREE.Color();
  const make = (shape: { pos: number[]; nor: number[]; mark: number[]; idx?: number[] }, count: number, gap: number, size: number, fall: number, first: number, last: number, papers: number[], bands: number[], k: number) => {
    const g = bin.own(new THREE.InstancedBufferGeometry()), at = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage), a = new Float32Array(count * 3), b = new Float32Array(count * 3), seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { tint.set(papers[i % papers.length]).toArray(a, i * 3); tint.set(bands[i % bands.length]).toArray(b, i * 3); seed[i * 2] = hash(i, k); seed[i * 2 + 1] = hash(i, k + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(shape.pos, 3)); g.setAttribute('aNor', new THREE.Float32BufferAttribute(shape.nor, 3)); g.setAttribute('aMark', new THREE.Float32BufferAttribute(shape.mark, 1)); if (shape.idx) g.setIndex(shape.idx);
    g.setAttribute('aAt', at); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
    const mat = bin.own(shader({ uS: here, uNow: now }, SHADE + /* glsl */`
attribute vec3 aNor; attribute float aMark; attribute vec4 aAt; attribute vec3 aA; attribute vec3 aB; attribute vec2 aSeed; varying vec3 vC; uniform float uS; uniform float uNow;
void main() {
  float rel = aAt.w - uS, fall = ${fall.toFixed(2)}, u = uNow / fall + aSeed.x, p = fract(u), born = uNow - p * fall;
  float k = step(${first.toFixed(2)}, born) * step(born, ${last.toFixed(2)}) * smoothstep(0.0, 0.14, p) * (1.0 - smoothstep(0.7, 0.98, p)) * smoothstep(5.0, 10.0, rel) * (1.0 - smoothstep(44.0, 52.0, rel));
  vec3 q = spin(position * ${size.toFixed(2)} * (0.8 + 0.5 * aSeed.y) * k, uNow * (1.5 + aSeed.y * 2.0) + aSeed.x * 6.3, 0.35 * sin(uNow * 3.0 + aSeed.x * 9.0)), n = spin(aNor, uNow * (1.5 + aSeed.y * 2.0) + aSeed.x * 6.3, 0.0);
  vec3 w = aAt.xyz + vec3(0.5 * sin(uNow * 2.0 + aSeed.y * 6.3), mix(9.5, 2.9, p), 0.5 * cos(uNow * 1.7 + aSeed.y * 9.0)) + q; vC = mix(aA, aB, aMark) * shade(n); mv = viewMatrix * vec4(w, 1.0);
}`, /* glsl */`varying vec3 vC; void main() { c = vC; }`));
    const n = Math.round(L / gap), step = L / n; let shown = NaN; root.add(flat(g, mat, 0));
    return (s: number) => {
      const from = Math.floor((s + 5) / step); if (from === shown) return; shown = from;
      for (let i = 0; i < count; i++) { const j = from + wrap(i - from, count), id = wrap(j, n); road.at(j * step, o); const d = (hash(id, k + 2) * 2 - 1) * (o.w + 0.5); at.setXYZW(i, o.x + o.rx * d, o.y, o.z + o.rz * d, j * step); }
      at.needsUpdate = true;
    };
  };
  const gifts = make(gift(), GIFTS, 1.2, 0.85, 1.7, -0.9, 0.9, [C.violet, C.cream, C.coral, C.mustard], [C.cream, C.violet, C.plum, C.plum], 20);
  const curls = make(curl(), CURLS, 0.9, 1.15, 2.1, -2.1, 0.7, [C.tomato, C.violet, C.mustard, C.cream, C.coral], [C.cream], 30);
  return {
    root,
    update(time, _dt, me) { const s = here.value = wrap(road.locate(me.x, me.y, me.z), L); now.value = time - h.at; gifts(s); curls(s); root.visible = now.value > -2.1 && now.value < 2.85; },
    dispose() { bin.empty(); root.clear(); },
  };
}
