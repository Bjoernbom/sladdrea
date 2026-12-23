/** What the looks of the happenings share: easing, a road that can be asked without making garbage, floor ribbons and one kind of shader material. */
import * as THREE from 'three';
import { angDiff, wrap, type Track } from '../../sim/track';

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 0..1 while v goes from a to b, soft at both ends. */
export const ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0..1 with a small overshoot at the end. */
export const pop = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
/** The same "random" number for the same whole number, on every phone. */
export const hash = (n: number, k = 0) => { const v = Math.sin(n * 127.1 + k * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };

export interface Spot { x: number; y: number; z: number; h: number; rx: number; rz: number; w: number; out: number; slope: number }
export const spot = (): Spot => ({ x: 0, y: 0, z: 0, h: 0, rx: 0, rz: 0, w: 0, out: 0, slope: 0 });

export class Road {
  private i = -1;
  constructor(readonly track: Track) {}
  /** The road at s, written into `o`. */
  at(s: number, o: Spot) {
    const t = this.track, f = wrap(s, t.length) / t.step, i = Math.floor(f) % t.n, k = f - Math.floor(f), a = t.samples[i], b = t.samples[(i + 1) % t.n], m = (p: number, q: number) => p + (q - p) * k;
    o.x = m(a.x, b.x); o.y = m(a.y, b.y); o.z = m(a.z, b.z); o.h = a.h + angDiff(b.h, a.h) * k; o.rx = -Math.cos(o.h); o.rz = Math.sin(o.h);
    o.w = m(a.w, b.w); o.out = o.w + Math.max(m(a.sl, b.sl), m(a.sr, b.sr)); o.slope = m(a.slope, b.slope);
    return o;
  }
  /** Metres along the lap for something at (x, y, z). Remembers where it was, and minds which storey it is on. */
  locate(x: number, y: number, z: number): number {
    const S = this.track.samples, n = S.length; let best = 1e18, bi = 0;
    const from = this.i < 0 ? 0 : this.i - 12, to = this.i < 0 ? n - 1 : this.i + 12;
    for (let j = from; j <= to; j++) { const i = (j + n) % n, c = S[i], q = (c.x - x) ** 2 + (c.z - z) ** 2 + ((c.y - y) * 3) ** 2; if (q < best) { best = q; bi = i; } }
    if (best > 900 && this.i >= 0) { this.i = -1; return this.locate(x, y, z); }   // thrown far away: look everywhere
    this.i = bi; const c = S[bi];
    return bi * this.track.step + clamp((x - c.x) * c.tx + (z - c.z) * c.tz, -this.track.step, this.track.step);
  }
}

/** A strip lying on the road. `across` gives the offsets of one row, metres right of the middle; pairs: a gap between every second column. Attribute aRoad = (metres along, offset, half width). */
export function ribbon(track: Track, from: number, len: number, step: number, across: (al: number, w: number) => number[], pairs = false, lift = 0.04) {
  const n = Math.ceil(len / step), pos: number[] = [], info: number[] = [], idx: number[] = []; let cols = 0;
  for (let i = 0; i <= n; i++) {
    const al = i * step, f = track.at(from + al), row = across(al, f.w); cols = row.length;
    for (const o of row) { const d = o * f.k > 0.96 ? 0.96 / f.k : o; pos.push(f.x + f.rx * d, f.y + lift, f.z + f.rz * d); info.push(al, o, f.w); }
    if (i < n) for (let j = 0; j < cols - 1; j += pairs ? 2 : 1) { const v = i * cols + j; idx.push(v, v + 1, v + cols + 1, v, v + cols + 1, v + cols); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(info, 3)); g.setIndex(idx);
  return { geo: g, perRow: idx.length / n, rows: n };
}

/** A ribbon round the whole lap and a bit more, of which only the part near the player is drawn: nothing is ever sent to the graphics chip again. */
export class LapRibbon {
  readonly mesh: THREE.Mesh; private r: ReturnType<typeof ribbon>;
  constructor(track: Track, readonly step: number, readonly back: number, readonly ahead: number, mat: THREE.Material, across: (al: number, w: number) => number[], pairs = false) {
    this.r = ribbon(track, 0, track.length + back + ahead + step * 2, step, across, pairs); this.mesh = flat(this.r.geo, mat); this.length = track.length;
  }
  private length: number;
  /** Shows the part round s and returns s as the ribbon counts it. */
  show(s: number) {
    const at = s < this.back + this.step ? s + this.length : s, a = Math.max(0, Math.floor((at - this.back) / this.step)), b = Math.min(this.r.rows, Math.ceil((at + this.ahead) / this.step));
    this.r.geo.setDrawRange(a * this.r.perRow, (b - a) * this.r.perRow); return at;
  }
}

export function flat(geo: THREE.BufferGeometry, mat: THREE.Material, order = 2) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; return m; }

type U = Record<string, THREE.IUniform>;
const HEAD = /* glsl */`
uniform float fogNear; uniform float fogFar; uniform vec3 fogColor; uniform float uTime; varying float vDeep;`;
/**
 * Shader material in the manner of fx.ts. The vertex code ends by setting `mv` (view space), the fragment code sets c, a and add.
 * paint: soft things, lost in the fog. Otherwise solid things that take the colour of the fog.
 */
export function shader(uniforms: U, vert: string, frag: string, o: { paint?: boolean; offset?: number; side?: THREE.Side } = {}) {
  const u: U = { uTime: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1000 }, fogColor: { value: new THREE.Color() }, ...uniforms };
  const at = vert.indexOf('void main() {') + 13, af = frag.indexOf('void main() {') + 13;
  return new THREE.ShaderMaterial({
    uniforms: u, fog: true, side: o.side ?? THREE.DoubleSide, depthWrite: !o.paint, transparent: !!o.paint,
    ...(o.paint ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const : {}),
    ...(o.offset ? { polygonOffset: true, polygonOffsetFactor: -o.offset, polygonOffsetUnits: -o.offset * 2 } : {}),
    vertexShader: HEAD + vert.slice(0, at) + ' vec4 mv;' + vert.slice(at).replace(/\}\s*$/, ' vDeep = -mv.z; gl_Position = projectionMatrix * mv; }'),
    fragmentShader: HEAD + frag.slice(0, af) + ' vec3 c = vec3(1.0); float a = 1.0, add = 0.0;' + frag.slice(af).replace(/\}\s*$/, o.paint
      ? ' a *= 1.0 - smoothstep(fogNear, fogFar, vDeep); if (a < 0.004) discard; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add)); }'
      : ' if (a < 0.5) discard; gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogNear, fogFar, vDeep)), 1.0);\n#include <colorspace_fragment>\n}'),
  });
}
/** GLSL: cheap light from above for things that are not lit by the lamps of the track. */
export const SHADE = /* glsl */`
float shade(vec3 n) { return 0.7 + 0.3 * dot(n, vec3(0.35, 0.85, 0.4)); }
vec3 spin(vec3 p, float a, float b) { float s = sin(a), k = cos(a); p.xz = mat2(k, -s, s, k) * p.xz; s = sin(b); k = cos(b); p.xy = mat2(k, -s, s, k) * p.xy; return p; }`;
/** Everything made for one happening, to be freed together. */
export class Bin { private all: { dispose(): void }[] = []; own<T extends { dispose(): void }>(x: T) { this.all.push(x); return x; } empty() { for (const x of this.all) x.dispose(); this.all.length = 0; } }
