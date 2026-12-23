/**
 * Particles and skid marks. Two draw calls in total: one instanced billboard mesh for every kind of
 * particle (shapes are drawn in the fragment shader) and one ring buffer of floor quads for skid marks.
 */
import * as THREE from 'three';
import type { KartVisual } from '../shared/types';

/** Body yaw into a drift. Shared with karts.ts so that sparks leave the wheels where the wheels are drawn. */
export const DRIFT_YAW = 0.5;
export const DRIFT_YAW_RATE = 9;
/** Rear wheel contact points in kart space (x = left). */
export const REAR_WHEEL = { x: 0.5, z: -0.7 };

const MAX = 1100;
const SKIDS = 4200;
const SKID_LIFE = 5;
const SKID_FAR = 80; // the shader has faded them out here
const TAU = Math.PI * 2;

const enum Shape { Dot, Spark, Star, Card, Puff, Ring, Flame, Twinkle, Ball, Loop, Note }

interface P {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number;
  s0: number; s1: number;      // size at birth and death
  len: number;                 // > 0: stretched along velocity, metres per m/s
  rot: number; vr: number;
  g: number; drag: number;
  floor: number;
  bx: number; bz: number;      // carrier velocity: streaks are drawn relative to it, so they fan out from the cart
  r: number; gr: number; b: number; a: number;
  add: number; shape: Shape; tumble: number;
  cx: number; cz: number;      // carried along at this speed, on top of its own
  high: number;                // height in parts of the width
}

interface KartState {
  yaw: number; level: number; boost: number; air: boolean; spin: number; seen: number;
  spark: number; dust: number; twinkle: number;
  skid: [number, number, number][] | null; // last left/right contact edges
  dist: number; x: number; y: number; z: number; vx: number; vz: number; // where it is and where it is going
}

const lin = (hex: string) => new THREE.Color(hex);
const C = {
  plum: lin('#3B1B4A'), tomato: lin('#FF5A36'), cream: lin('#FFF4E0'), mint: lin('#3ED6A8'), coral: lin('#FF8A6B'),
  violet: lin('#9B6BFF'), mustard: lin('#F2B632'), kraft: lin('#C89B6A'), kraftDark: lin('#9A7048'), white: lin('#FFFFFF'),
  hotCoral: lin('#FF6440'), dust: lin('#D9CDC4'), deepMint: lin('#16C08E'), lilac: lin('#D9C6FF'), gold: lin('#FFE3A0'),
  storeA: lin('#9B6BFF'), storeB: lin('#F2B632'),
};
/** Per level: main colour, second colour, sparks per second, size, reach. */
const LEVELS = [
  { a: C.dust, b: C.cream, rate: 0, size: 0, up: 0, glow: 0 },
  { a: C.deepMint, b: C.mint, rate: 60, size: 0.12, up: 3.0, glow: 0.62 },
  { a: C.hotCoral, b: C.coral, rate: 90, size: 0.15, up: 4.2, glow: 0.9 },
  { a: C.violet, b: C.white, rate: 125, size: 0.18, up: 5.4, glow: 1.2 },
];

const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

const VERT = /* glsl */`
attribute vec4 aPos;   // xyz, width
attribute vec4 aCol;
attribute vec4 aVel;   // xyz axis, length (0 = billboard)
attribute vec4 aMisc;  // shape, rotation, additive, height
varying vec2 vUv; varying vec4 vCol; varying float vShape; varying float vAdd;
void main() {
  vUv = position.xy * 2.0; vCol = aCol; vShape = aMisc.x; vAdd = aMisc.z;
  vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
  vec2 c = position.xy;
  if (aVel.w > 0.0) {
    vec2 d = (mat3(viewMatrix) * aVel.xyz).xy;
    float l = length(d);
    d = l > 0.0001 ? d / l : vec2(0.0, 1.0);
    mv.xy += vec2(d.y, -d.x) * c.x * aPos.w + d * c.y * max(aPos.w, aVel.w * min(1.0, l + 0.25));
  } else {
    float s = sin(aMisc.y), k = cos(aMisc.y);
    c *= vec2(aPos.w, aMisc.w);
    mv.xy += vec2(c.x * k - c.y * s, c.x * s + c.y * k);
  }
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
varying vec2 vUv; varying vec4 vCol; varying float vShape; varying float vAdd;
void main() {
  vec2 p = vUv; float r = length(p), a = 0.0; vec3 c = vCol.rgb;
  if (vShape < 0.5) { a = pow(max(0.0, 1.0 - r), 1.7); }
  else if (vShape < 1.5) {
    float w = 1.0 - abs(p.x), e = 1.0 - pow(abs(p.y), 3.0);
    a = smoothstep(0.0, 0.45, w * e); c = mix(c, vec3(1.0), smoothstep(0.55, 0.95, w) * 0.85);
  } else if (vShape < 2.5) {
    float an = atan(p.x, p.y), k = 6.2831853 / 5.0;
    float m = abs(mod(an + k * 0.5, k) - k * 0.5) / (k * 0.5);
    float edge = mix(0.96, 0.44, m);
    a = 1.0 - smoothstep(edge - 0.06, edge, r); c = mix(c, vec3(1.0), 1.0 - smoothstep(edge - 0.42, edge - 0.3, r));
  } else if (vShape < 3.5) { a = 1.0; c *= 0.86 + 0.14 * step(abs(p.x), 0.62); }
  else if (vShape < 4.5) {
    float q = r + 0.035 * sin(atan(p.y, p.x) * 3.0) + 0.02 * sin(atan(p.y, p.x) * 7.0 + 1.0);
    a = 1.0 - smoothstep(0.5, 0.95, q); c *= 0.9 + 0.14 * p.y;
  } else if (vShape < 5.5) { a = smoothstep(0.72, 0.86, r) * (1.0 - smoothstep(0.9, 1.0, r)); }
  else if (vShape < 6.5) {
    float y = p.y * 0.5 + 0.5, w = 0.95 * sqrt(max(0.0, y)) * (1.25 - y) * 1.15;
    float e = 1.0 - abs(p.x) / max(w, 0.001);
    a = smoothstep(0.0, 0.22, e) * smoothstep(0.0, 0.12, y);
    c = mix(c, vec3(1.0, 0.93, 0.78), smoothstep(0.3, 0.75, e * (0.35 + y)));
  } else if (vShape > 9.5) { // a quaver: head, stem and flag
    float head = length((p - vec2(-0.25, -0.62)) * vec2(0.85, 1.15)) - 0.3;
    float stem = max(abs(p.x - 0.05) - 0.075, abs(p.y - 0.12) - 0.76);
    float flag = max(abs(p.y - 0.78 + (p.x - 0.05) * 0.75) - 0.15, abs(p.x - 0.34) - 0.32);
    float d = min(head, min(stem, flag)); a = 1.0 - smoothstep(0.02, 0.08, d); c = mix(vec3(0.05, 0.01, 0.07), c, 1.0 - smoothstep(-0.07, -0.01, d));
  } else if (vShape > 8.5) { // three strands of yarn, not quite round
    float an = atan(p.y, p.x), q = r + 0.05 * sin(an * 3.0) + 0.03 * sin(an * 5.0 + 1.0), w = (q - 0.74) / 0.055;
    a = 1.0 - smoothstep(2.0, 2.8, abs(w)); c *= 0.72 + 0.28 * abs(cos(w * 1.6 + an * 9.0));
  } else if (vShape > 7.5) {
    a = 1.0 - smoothstep(0.86, 0.98, r); c *= 0.74 + 0.3 * smoothstep(-0.8, 0.6, p.y - p.x * 0.4); c = mix(c, vec3(1.0), 0.8 * (1.0 - smoothstep(0.1, 0.24, length(p - vec2(-0.32, 0.38)))));
  } else {
    vec2 q = abs(p); float d = pow(q.x, 0.55) + pow(q.y, 0.55);
    a = 1.0 - smoothstep(0.86, 1.0, d);
  }
  a *= vCol.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd));
}`;

const SKID_VERT = /* glsl */`
attribute vec2 aInfo; // birth time, strength
attribute float aEdge;
uniform float uNow; varying float vA; varying float vE;
void main() {
  vA = aInfo.y * clamp(1.0 - (uNow - aInfo.x) / ${SKID_LIFE.toFixed(1)}, 0.0, 1.0); vE = aEdge;
  vec4 mv = viewMatrix * vec4(position, 1.0);
  vA *= 1.0 - smoothstep(45.0, 80.0, -mv.z);
  gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
const SKID_FRAG = /* glsl */`
varying float vA; varying float vE; uniform vec3 uCol;
void main() {
  gl_FragColor = vec4(uCol, vA * (1.0 - smoothstep(0.55, 1.0, abs(vE))));
  #include <colorspace_fragment>
}`;

export class Fx {
  private live: P[] = [];
  private free: P[] = [];
  /** Sprites that exist for one frame only: wheel glow and boost flames, glued to the kart. */
  private now: P[] = [];
  private karts = new Map<string, KartState>();
  private clock = 0;

  private geo = new THREE.InstancedBufferGeometry();
  private mat: THREE.ShaderMaterial;
  private mesh: THREE.Mesh;
  private aPos: THREE.InstancedBufferAttribute; private aCol: THREE.InstancedBufferAttribute;
  private aVel: THREE.InstancedBufferAttribute; private aMisc: THREE.InstancedBufferAttribute;

  private skidGeo = new THREE.BufferGeometry();
  private skidMat: THREE.ShaderMaterial;
  private skidMesh: THREE.Mesh;
  private skidPos: THREE.BufferAttribute; private skidInfo: THREE.BufferAttribute;
  private skidHead = 0; private skidWrote = 0; private skidUsed = 0; private eye: THREE.Vector3 | null = null;

  constructor(private scene: THREE.Scene) {
    const at = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute('aPos', this.aPos = at()); this.geo.setAttribute('aCol', this.aCol = at());
    this.geo.setAttribute('aVel', this.aVel = at()); this.geo.setAttribute('aMisc', this.aMisc = at());
    this.geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false;

    this.skidGeo.setAttribute('position', this.skidPos = new THREE.BufferAttribute(new Float32Array(SKIDS * 12), 3).setUsage(THREE.DynamicDrawUsage));
    this.skidGeo.setAttribute('aInfo', this.skidInfo = new THREE.BufferAttribute(new Float32Array(SKIDS * 8).fill(-99), 2).setUsage(THREE.DynamicDrawUsage));
    const edge = new Float32Array(SKIDS * 4), idx = new Uint16Array(SKIDS * 12);   // the ring twice over, so that any stretch of it is one range
    for (let i = 0; i < SKIDS; i++) {
      edge.set([-1, 1, 1, -1], i * 4);
      const v = i * 4; for (const o of [0, SKIDS]) idx.set([v, v + 1, v + 2, v, v + 2, v + 3], (i + o) * 6);
    }
    this.skidGeo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
    this.skidGeo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.skidGeo.setDrawRange(0, 0);
    this.skidMat = new THREE.ShaderMaterial({
      vertexShader: SKID_VERT, fragmentShader: SKID_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uNow: { value: 0 }, uCol: { value: C.plum } }, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    this.skidMesh = new THREE.Mesh(this.skidGeo, this.skidMat);
    this.skidMesh.frustumCulled = false; this.skidMesh.renderOrder = 2; this.skidMesh.visible = false;
    scene.add(this.skidMesh, this.mesh);
  }

  private make(shape: Shape, c: THREE.Color, x: number, y: number, z: number, now = false): P {
    if (!now && this.live.length >= MAX - 120) {           // full: recycle an arbitrary old one
      const i = (Math.random() * this.live.length) | 0, q = this.live[i];
      this.live[i] = this.live[this.live.length - 1]; this.live.pop(); this.free.push(q);
    }
    const p = this.free.pop() ?? {} as P;
    p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0;
    p.life = p.max = 0.5; p.s0 = p.s1 = 0.2; p.len = 0; p.rot = 0; p.vr = 0; p.g = 0; p.drag = 0; p.floor = -1e9; p.bx = p.bz = 0;
    p.r = c.r; p.gr = c.g; p.b = c.b; p.a = 1; p.add = 0; p.shape = shape; p.tumble = 0; p.high = 1; p.cx = p.cz = 0;
    (now ? this.now : this.live).push(p);
    return p;
  }

  private spark(level: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, scale = 1, bx = 0, bz = 0) {
    const L = LEVELS[level], p = this.make(Shape.Spark, Math.random() < 0.7 ? L.a : L.b, x, y, z);
    p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = rnd(0.42, 0.22); p.s0 = L.size * rnd(1.25, 0.8) * scale; p.s1 = p.s0 * 0.3;
    p.len = 0.085 * scale; p.bx = bx; p.bz = bz; p.g = 14; p.floor = y - 0.03; p.add = 0.25;
  }

  private puff(c: THREE.Color, x: number, y: number, z: number, size: number, life: number, a = 0.5) {
    const p = this.make(Shape.Puff, c, x, y, z);
    p.s0 = size * 0.45; p.s1 = size * 1.5; p.life = p.max = life * rnd(1.2, 0.8); p.a = a; p.rot = rnd(TAU); p.vr = rnd(1.5, -1.5); p.vy = rnd(1.1, 0.5); p.drag = 2.5;
    return p;
  }

  private bit(c: THREE.Color, x: number, y: number, z: number, size: number, speed: number, up: number, floor: number) {
    const p = this.make(Shape.Card, c, x, y, z), a = rnd(TAU), v = speed * rnd(1, 0.3);
    p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * rnd(1.1, 0.45); p.g = 11; p.drag = 1.1; p.floor = floor + 0.03;
    p.s0 = p.s1 = size * rnd(1.3, 0.6); p.rot = rnd(TAU); p.vr = rnd(12, -12); p.tumble = rnd(16, 6); p.life = p.max = rnd(1.1, 0.7);
    return p;
  }

  /** Emit everything one kart leaves behind this frame. Call once per kart and frame, before update(). */
  kart(v: KartVisual, dtIn: number): void {
    const dt = Math.min(dtIn, 0.1);
    let k = this.karts.get(v.id);
    if (!k) this.karts.set(v.id, k = { yaw: 0, level: 0, boost: 0, air: v.air, spin: 0, seen: 0, spark: 0, dust: 0, twinkle: 0, skid: null, dist: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0 });
    k.seen = this.clock;
    k.yaw += (-v.drift * DRIFT_YAW - k.yaw) * (1 - Math.exp(-DRIFT_YAW_RATE * dt));
    const h = v.h + k.yaw, sh = Math.sin(h), ch = Math.cos(h);
    const fx = Math.sin(v.h) * v.speed, fz = Math.cos(v.h) * v.speed;      // travel velocity
    k.x = v.x; k.y = v.y; k.z = v.z; k.vx = fx; k.vz = fz;
    const rx = -Math.cos(v.h), rz = Math.sin(v.h);                         // right of travel
    // local (x = left, z = forward) to world; left of forward = (cos h, -sin h)
    const wx = (lx: number, lz: number) => v.x + ch * lx + sh * lz, wz = (lx: number, lz: number) => v.z - sh * lx + ch * lz;
    const rearY = v.y + (v.air ? 0 : v.slope * REAR_WHEEL.z);
    const drifting = v.drift !== 0 && !v.air, L = LEVELS[v.level];

    // --- drift: glow, sparks, and a jump at each new level
    if (v.drift && v.level > 0) {
      for (const side of [1, -1]) {
        const x = wx(side * REAR_WHEEL.x, REAR_WHEEL.z - 0.08), z = wz(side * REAR_WHEEL.x, REAR_WHEEL.z - 0.08);
        const f = 0.85 + Math.random() * 0.3;
        const g = this.make(Shape.Dot, L.a, x, rearY + 0.16, z, true); g.s0 = L.glow * 1.5 * f; g.a = 0.75; g.add = 0.35;
        const t = this.make(Shape.Twinkle, v.level === 3 ? C.white : L.b, x, rearY + 0.18, z, true); t.s0 = L.glow * 1.05 * f; t.rot = this.clock * 5 * side; t.a = 0.95; t.add = 0.2;
      }
      if (drifting) {
        k.spark += L.rate * dt;
        while (k.spark > 1) {
          k.spark--;
          const side = Math.random() < 0.5 ? 1 : -1, x = wx(side * REAR_WHEEL.x, REAR_WHEEL.z), z = wz(side * REAR_WHEEL.x, REAR_WHEEL.z);
          const out = -v.drift * rnd(5, 0.8) + rnd(1.4, -1.4), keep = rnd(0.9, 0.72);
          this.spark(v.level, x, rearY + 0.08, z, fx * keep + rx * out, rnd(L.up, L.up * 0.35), fz * keep + rz * out, 1, fx, fz);
        }
      }
    }
    if (v.level > k.level && v.drift) {
      const x0 = wx(0, REAR_WHEEL.z), z0 = wz(0, REAR_WHEEL.z);
      for (const side of [1, -1]) {
        const x = wx(side * REAR_WHEEL.x, REAR_WHEEL.z), z = wz(side * REAR_WHEEL.x, REAR_WHEEL.z);
        const n = 8 + v.level * 5;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, s = 2.2 + v.level * 1.1;
          this.spark(v.level, x, rearY + 0.15, z, fx * 0.92 + Math.cos(a) * s * rx, 1.2 + (Math.sin(a) + 1) * s * 0.8, fz * 0.92 + Math.cos(a) * s * rz, 1.2, fx * 0.92, fz * 0.92);
        }
        const st = this.make(Shape.Twinkle, L.b, x, rearY + 0.25, z);
        st.vx = fx * 0.96; st.vz = fz * 0.96; st.s0 = 0.9 + v.level * 0.55; st.s1 = 0.2; st.life = st.max = 0.28; st.vr = 5 * side; st.add = 0.2;
      }
      const r = this.make(Shape.Ring, L.a, x0, rearY + 0.3, z0);
      r.vx = fx * 0.96; r.vz = fz * 0.96; r.s0 = 0.6; r.s1 = 2.2 + v.level * 0.7; r.life = r.max = 0.32; r.add = 0.2;
    }

    // --- smoke and dust
    const dustRate = v.spin > 0 ? 34 : drifting ? 15 : v.slowed && v.speed > 4 && !v.air ? 24 : 0;
    k.dust += dustRate * dt;
    while (k.dust > 1) {
      k.dust--;
      const side = Math.random() < 0.5 ? 1 : -1;
      const p = this.puff(v.slowed ? C.kraft : C.dust, wx(side * 0.48, REAR_WHEEL.z - 0.1), rearY + 0.14, wz(side * 0.48, REAR_WHEEL.z - 0.1), rnd(0.55, 0.32), 0.55, v.slowed ? 0.55 : 0.4);
      p.vx = fx * 0.35 + rnd(1, -1); p.vz = fz * 0.35 + rnd(1, -1);
    }
    if (k.air && !v.air) this.landing(v.x, v.y, v.z, fx * 0.5, fz * 0.5, 7);

    // --- boost flames: glued to the cart, plus embers
    if (v.boost > 0) {
      if (k.boost <= 0) for (let i = 0; i < 14; i++) {
        const p = this.make(Shape.Spark, pick([C.tomato, C.mustard, C.cream]), wx(rnd(0.5, -0.5), -0.95), v.y + rnd(0.6, 0.2), wz(rnd(0.5, -0.5), -0.95));
        p.vx = fx * 0.6 + rnd(4, -4); p.vz = fz * 0.6 + rnd(4, -4); p.vy = rnd(4, 1); p.s0 = 0.13; p.s1 = 0.02; p.len = 0.06; p.g = 8; p.life = p.max = rnd(0.5, 0.3);
      }
      const pow = Math.min(1, v.boost * 3.5) * (v.rush ? 0.7 : 1);
      for (const side of [1, -1]) for (let i = 0; i < 2; i++) {
        const fl = rnd(1.1, 0.8) * pow, l = (i ? 1.05 : 1.9) * fl;
        const p = this.make(Shape.Flame, i ? C.mustard : C.tomato, wx(side * 0.34, -0.98 - l * 0.42), v.y + 0.42, wz(side * 0.34, -0.98 - l * 0.42), true);
        // The flame shape is widest near its +axis end, which must sit at the cart.
        p.vx = sh; p.vy = -0.1; p.vz = ch; p.s0 = (i ? 0.4 : 0.7) * fl; p.len = l; p.add = 0.25; p.a = 0.95;
        if (!i) { const g = this.make(Shape.Dot, C.tomato, wx(side * 0.34, -1.05), v.y + 0.42, wz(side * 0.34, -1.05), true); g.s0 = 1.1 * fl; g.a = 0.45; g.add = 0.5; }
      }
      if (Math.random() < dt * 40) {
        const p = this.make(Shape.Dot, pick([C.tomato, C.coral, C.mustard]), wx(rnd(0.45, -0.45), -1.2), v.y + rnd(0.7, 0.25), wz(rnd(0.45, -0.45), -1.2));
        p.vx = fx * 0.5; p.vz = fz * 0.5; p.vy = rnd(1.6, 0.4); p.s0 = 0.26; p.s1 = 0.05; p.life = p.max = 0.4; p.add = 0.4;
      }
    }

    // --- rush: golden-white twinkles hanging in the air behind the cart
    if (v.rush) {
      k.twinkle += 75 * dt;
      while (k.twinkle > 1) {
        k.twinkle--;
        const x = rnd(0.9, -0.9), z = rnd(0.9, -1);
        const p = this.make(Shape.Twinkle, pick([C.gold, C.white, C.mustard, C.gold]), wx(x, z), v.y + rnd(2.2, 0.3), wz(x, z));
        p.vx = fx * 0.86; p.vz = fz * 0.86; p.vy = rnd(1.4, 0.2); p.s0 = rnd(0.8, 0.35); p.s1 = 0.05; p.life = p.max = rnd(0.6, 0.3); p.vr = rnd(5, -5); p.add = 0.3;
      }
    }

    // --- skid marks
    const marking = (drifting || v.spin > 0) && !v.air && v.speed > 3 && !(this.eye && Math.hypot(this.eye.x - v.x, this.eye.z - v.z) > SKID_FAR);
    if (marking) {
      const half = 0.075;
      const pts: [number, number, number][] = [];
      for (const side of [1, -1]) for (const e of [half, -half]) {
        const lx = side * REAR_WHEEL.x + e;
        // widen across the travel direction so that a sliding wheel paints a proper stripe
        pts.push([wx(side * REAR_WHEEL.x, REAR_WHEEL.z) - rx * (lx - side * REAR_WHEEL.x), rearY + 0.02, wz(side * REAR_WHEEL.x, REAR_WHEEL.z) - rz * (lx - side * REAR_WHEEL.x)]);
      }
      if (!k.skid) k.skid = pts;
      else {
        const d = Math.hypot(pts[0][0] - k.skid[0][0], pts[0][2] - k.skid[0][2]);
        if (d > 5) k.skid = pts;
        else if (d > 0.3) {
          const str = 0.34 + v.level * 0.06;
          this.quad(k.skid[0], k.skid[1], pts[1], pts[0], str); this.quad(k.skid[2], k.skid[3], pts[3], pts[2], str);
          k.skid = pts;
        }
      }
    } else k.skid = null;

    k.level = v.drift ? v.level : 0; k.boost = v.boost; k.air = v.air; k.spin = v.spin;
  }

  private quad(a: number[], b: number[], c: number[], d: number[], strength: number) {
    const i = this.skidHead, P = this.skidPos.array as Float32Array, I = this.skidInfo.array as Float32Array;
    P.set(a, i * 12); P.set(b, i * 12 + 3); P.set(c, i * 12 + 6); P.set(d, i * 12 + 9);
    for (let j = 0; j < 4; j++) { I[i * 8 + j * 2] = this.clock; I[i * 8 + j * 2 + 1] = strength; }
    this.skidHead = (i + 1) % SKIDS; this.skidWrote++; this.skidUsed = Math.min(SKIDS, this.skidUsed + 1);
  }

  private landing(x: number, y: number, z: number, vx: number, vz: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(0.4), p = this.puff(C.dust, x + Math.cos(a) * 0.7, y + 0.12, z + Math.sin(a) * 0.7, 0.5, 0.4, 0.5);
      p.vx = vx + Math.cos(a) * 3; p.vz = vz + Math.sin(a) * 3; p.vy = 0.5;
    }
  }

  /** One-off effects. y is taken as the height of the event; pieces fall about a metre below it at most. Give the big ones the floor plus one metre.
   *  `color` is for 'super' and 'yarn': the driver's own. */
  burst(kind: 'hit' | 'pickup' | 'box' | 'boost' | 'confetti' | 'break' | 'land' | 'super' | 'balls' | 'yarn' | 'notes' | 'gift', x: number, y: number, z: number, color?: THREE.ColorRepresentation): void {
    const first = this.live.length;
    const ring = (c: THREE.Color, size: number, life: number) => { const p = this.make(Shape.Ring, c, x, y + 0.5, z); p.s0 = 0.4; p.s1 = size; p.life = p.max = life; };
    if (kind === 'hit') {
      ring(C.cream, 3.4, 0.3);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + rnd(0.3), p = this.make(Shape.Star, pick([C.mustard, C.tomato, C.coral, C.violet]), x, y + 0.9, z);
        p.vx = Math.cos(a) * rnd(5.5, 3); p.vz = Math.sin(a) * rnd(5.5, 3); p.vy = rnd(5.5, 2); p.g = 9; p.drag = 1.4; p.s0 = rnd(0.6, 0.36); p.s1 = 0.1; p.vr = rnd(9, -9); p.life = p.max = rnd(0.8, 0.5);
      }
      for (let i = 0; i < 6; i++) this.puff(C.dust, x + rnd(0.6, -0.6), y + 0.4, z + rnd(0.6, -0.6), 0.7, 0.5, 0.5);
    } else if (kind === 'pickup') {
      ring(C.mint, 2.4, 0.35);
      for (let i = 0; i < 16; i++) {
        const a = rnd(TAU), p = this.make(Shape.Twinkle, pick([C.mint, C.cream, C.mustard]), x + Math.cos(a) * 0.5, y + rnd(1, 0.1), z + Math.sin(a) * 0.5);
        p.vx = Math.cos(a) * 1.6; p.vz = Math.sin(a) * 1.6; p.vy = rnd(4, 1.6); p.drag = 1.5; p.s0 = rnd(0.5, 0.24); p.s1 = 0.03; p.vr = rnd(5, -5); p.life = p.max = rnd(0.7, 0.4);
      }
    } else if (kind === 'box' || kind === 'break') {
      const big = kind === 'break', cols = big ? [C.kraft, C.kraftDark, C.cream, C.coral] : [C.kraft, C.kraftDark, C.kraft, C.tomato, C.mint];
      for (let i = 0; i < (big ? 34 : 20); i++) {
        const p = this.bit(pick(cols), x + rnd(big ? 1.2 : 0.3, big ? -1.2 : -0.3), y + rnd(big ? 1.4 : 0.8, 0.1), z + rnd(0.3, -0.3), big ? 0.34 : 0.26, big ? 6 : 5, big ? 7 : 6, y);
        if (big && i % 3 === 0) p.s0 = p.s1 = 0.55;
      }
      for (let i = 0; i < (big ? 9 : 4); i++) this.puff(C.dust, x + rnd(0.8, -0.8), y + 0.4, z + rnd(0.4, -0.4), big ? 0.9 : 0.6, 0.5, 0.45);
    } else if (kind === 'boost') {
      ring(C.tomato, 3, 0.28);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, p = this.make(Shape.Spark, pick([C.tomato, C.mustard, C.cream]), x, y + 0.4, z);
        p.vx = Math.cos(a) * 7; p.vz = Math.sin(a) * 7; p.vy = rnd(3, 0.5); p.s0 = 0.14; p.s1 = 0.02; p.len = 0.07; p.drag = 3; p.life = p.max = 0.4;
      }
    } else if (kind === 'confetti') {
      for (let i = 0; i < 70; i++) {
        const p = this.bit(pick([C.tomato, C.mint, C.violet, C.mustard, C.coral, C.cream]), x, y + 0.6, z, 0.17, 5, 11, y);
        p.g = 7; p.drag = 1.9; p.life = p.max = rnd(2.3, 1.3);
      }
    } else if (kind === 'super') {
      // the big one: a pillar of light, two rings and a crown of stars in the driver's colour
      const own = color === undefined ? C.tomato : new THREE.Color(color), pale = own.clone().lerp(C.white, 0.55), cols = [own, own, pale, C.gold];
      ring(own, 7.5, 0.5); ring(C.white, 4.6, 0.32); ring(pale, 10, 0.75);
      const glow = this.make(Shape.Dot, own, x, y + 0.8, z); glow.s0 = 6.5; glow.s1 = 2; glow.life = glow.max = 0.35; glow.a = 0.7; glow.add = 0.5;
      const flash = this.make(Shape.Twinkle, C.white, x, y + 1.2, z); flash.s0 = 5.5; flash.s1 = 0.5; flash.life = flash.max = 0.3; flash.vr = 3; flash.add = 0.3;
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU, v = rnd(11, 7), p = this.make(Shape.Spark, pick(cols), x, y + 0.5, z);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = rnd(7, 1.5); p.g = 9; p.drag = 1.8; p.s0 = 0.2; p.s1 = 0.03; p.len = 0.085; p.life = p.max = rnd(0.7, 0.45);
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + rnd(0.3), p = this.make(Shape.Star, pick(cols), x, y + 0.9, z);
        p.vx = Math.cos(a) * rnd(6, 3.5); p.vz = Math.sin(a) * rnd(6, 3.5); p.vy = rnd(9, 5); p.g = 11; p.drag = 0.9; p.s0 = rnd(0.85, 0.5); p.s1 = 0.12; p.vr = rnd(8, -8); p.life = p.max = rnd(1.2, 0.8);
      }
      for (let i = 0; i < 18; i++) {
        const a = rnd(TAU), p = this.make(Shape.Twinkle, pick([pale, C.white, C.gold]), x + Math.cos(a) * rnd(1, 0.3), y + rnd(1, 0), z + Math.sin(a) * rnd(1, 0.3));
        p.vy = rnd(8, 3); p.drag = 1.6; p.s0 = rnd(0.7, 0.3); p.s1 = 0.04; p.vr = rnd(6, -6); p.life = p.max = rnd(0.95, 0.5); p.add = 0.25;
      }
    } else if (kind === 'balls') {
      for (let i = 0; i < 26; i++) {
        const a = rnd(TAU), v = rnd(6, 1.5), p = this.make(Shape.Ball, pick([C.storeA, C.storeB, C.tomato, C.storeA, C.storeB, C.cream]), x + Math.cos(a) * 0.4, y + rnd(0.8, 0.2), z + Math.sin(a) * 0.4);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = rnd(9, 4); p.g = 15; p.drag = 0.5; p.s0 = rnd(0.44, 0.3); p.s1 = p.s0 * 0.7; p.floor = y - 0.85; p.life = p.max = rnd(1.7, 1.1);
      }
    } else if (kind === 'yarn') {
      const own = color === undefined ? C.coral : new THREE.Color(color), cols = [own, own, C.violet, C.cream];
      for (let i = 0; i < 6; i++) { // loops thrown wide open
        const a = (i / 6) * TAU + rnd(0.5), p = this.make(Shape.Loop, cols[i % 4], x, y + rnd(1.2, 0.4), z);
        p.vx = Math.cos(a) * 3.2; p.vz = Math.sin(a) * 3.2; p.vy = rnd(2.5, 0.5); p.drag = 2.2; p.g = 3; p.s0 = 0.5; p.s1 = rnd(2.2, 1.5); p.rot = rnd(TAU); p.vr = rnd(6, -6); p.life = p.max = rnd(0.95, 0.65);
      }
      for (let i = 0; i < 22; i++) { // loose ends
        const p = this.bit(pick(cols), x, y + 0.6, z, 0.4, 6, 7, y - 0.85); p.tumble = 0; p.high = 0.16; p.vr = rnd(16, -16);
      }
    } else if (kind === 'notes') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + rnd(0.4), p = this.make(Shape.Note, pick([C.tomato, C.violet, C.deepMint, C.mustard, C.cream]), x + Math.cos(a) * 0.6, y + rnd(1, 0.3), z + Math.sin(a) * 0.6);
        p.vx = Math.cos(a) * rnd(3.4, 1.6); p.vz = Math.sin(a) * rnd(3.4, 1.6); p.vy = rnd(3.6, 1.8); p.drag = 0.9; p.s0 = rnd(0.95, 0.65); p.s1 = p.s0 * 0.8; p.rot = rnd(0.35, -0.35); p.vr = rnd(1.2, -1.2); p.life = p.max = rnd(1.6, 1);
      }
      ring(C.mustard, 5, 0.6);
    } else if (kind === 'gift') {
      ring(C.white, 3.6, 0.35);
      for (let i = 0; i < 22; i++) this.bit(pick([C.storeA, C.storeB, C.tomato, C.cream]), x, y + 0.5, z, 0.24, 5, 8, y - 0.85);
      for (let i = 0; i < 10; i++) {
        const a = rnd(TAU), p = this.make(Shape.Twinkle, pick([C.gold, C.white, C.storeB]), x, y + 0.6, z);
        p.vx = Math.cos(a) * 2.5; p.vz = Math.sin(a) * 2.5; p.vy = rnd(5, 2); p.drag = 1.6; p.s0 = rnd(0.6, 0.3); p.s1 = 0.04; p.vr = rnd(5, -5); p.life = p.max = rnd(0.8, 0.5);
      }
      for (let i = 0; i < 5; i++) this.puff(C.dust, x + rnd(0.8, -0.8), y + 0.2, z + rnd(0.8, -0.8), 0.7, 0.45, 0.45);
    } else this.landing(x, y, z, 0, 0, 10);
    // a trick goes off around a cart at full speed: without this its driver would leave the show behind at once
    const keep = kind === 'super' ? 0.95 : kind === 'notes' ? 0.85 : kind === 'yarn' || kind === 'gift' ? 0.6 : kind === 'balls' ? 0.45 : 0;
    if (!keep) return;
    for (const k of this.karts.values()) if (this.clock - k.seen < 0.2 && Math.hypot(k.x - x, k.z - z) < 1.5 && Math.abs(k.y - y) < 3) {
      for (let i = first; i < this.live.length; i++) { this.live[i].cx = k.vx * keep; this.live[i].cz = k.vz * keep; }
      break;
    }
  }

  update(dtIn: number, camera: THREE.Camera): void {
    (this.eye ??= new THREE.Vector3()).setFromMatrixPosition(camera.matrixWorld);
    const dt = Math.min(dtIn, 0.1);
    this.clock += dt;
    const A = this.live;
    for (let i = A.length - 1; i >= 0; i--) {
      const p = A[i];
      p.life -= dt;
      if (p.life <= 0) { A[i] = A[A.length - 1]; A.pop(); this.free.push(p); continue; }
      const q = Math.exp(-p.drag * dt);
      p.vx *= q; p.vz *= q; p.vy = p.vy * q - p.g * dt;
      p.x += (p.vx + p.cx) * dt; p.y += p.vy * dt; p.z += (p.vz + p.cz) * dt; p.rot += p.vr * dt;
      if (p.y < p.floor && p.vy < 0) {
        p.y = p.floor;
        if (p.shape === Shape.Card) { p.vy *= -0.25; p.vx *= 0.5; p.vz *= 0.5; p.vr *= 0.4; p.tumble *= 0.4; } else p.vy *= -0.45;
      }
    }
    let n = 0;
    for (const p of A) this.write(n++, p, false);
    for (const p of this.now) { if (n < MAX) this.write(n++, p, true); this.free.push(p); }
    this.now.length = 0;
    this.geo.instanceCount = n; this.mesh.visible = n > 0;
    if (n) for (const a of [this.aPos, this.aCol, this.aVel, this.aMisc]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }

    if (this.skidWrote) {
      const w = Math.min(this.skidWrote, SKIDS), start = (this.skidHead - w + SKIDS) % SKIDS;
      for (const [a, m] of [[this.skidPos, 12], [this.skidInfo, 8]] as const) {
        a.clearUpdateRanges();
        if (start + w <= SKIDS) a.addUpdateRange(start * m, w * m);
        else { a.addUpdateRange(start * m, (SKIDS - start) * m); a.addUpdateRange(0, (start + w - SKIDS) * m); }
        a.needsUpdate = true;
      }
      this.skidWrote = 0;
    }
    // Only marks that are still visible are drawn: they lie in the ring in the order they were made.
    const born = this.skidInfo.array as Float32Array; let tail = (this.skidHead - this.skidUsed + SKIDS) % SKIDS;
    while (this.skidUsed > 0 && this.clock - born[tail * 8] > SKID_LIFE) { tail = (tail + 1) % SKIDS; this.skidUsed--; }
    this.skidGeo.setDrawRange(tail * 6, this.skidUsed * 6);
    this.skidMesh.visible = this.skidUsed > 0;
    this.skidMat.uniforms.uNow.value = this.clock;
    for (const [id, k] of this.karts) if (this.clock - k.seen > 2) this.karts.delete(id);
  }

  private write(i: number, p: P, now: boolean) {
    const t = now ? 0 : 1 - p.life / p.max, s = p.s0 + (p.s1 - p.s0) * t, j = i * 4;
    const pos = this.aPos.array as Float32Array, col = this.aCol.array as Float32Array, vel = this.aVel.array as Float32Array, misc = this.aMisc.array as Float32Array;
    pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = p.z; pos[j + 3] = s;
    col[j] = p.r; col[j + 1] = p.gr; col[j + 2] = p.b;
    col[j + 3] = p.a * (now ? 1 : p.shape === Shape.Puff || p.shape === Shape.Ring ? 1 - t : Math.min(1, (1 - t) * 3.5));
    if (p.len > 0) {
      const ax = p.vx - p.bx, az = p.vz - p.bz, l = Math.hypot(ax, p.vy, az) || 1;
      vel[j] = ax / l; vel[j + 1] = p.vy / l; vel[j + 2] = az / l;
      vel[j + 3] = p.shape === Shape.Flame ? p.len : Math.max(s * 1.6, Math.min(0.8, l * p.len));
    } else vel[j + 3] = 0;
    misc[j] = p.shape; misc[j + 1] = p.rot; misc[j + 2] = p.add;
    misc[j + 3] = p.tumble ? s * (0.25 + 0.75 * Math.abs(Math.cos(p.life * p.tumble))) * 0.8 : s * p.high;
  }

  /** Remove everything at once (new race). The object stays usable. */
  clear(): void {
    this.free.push(...this.live, ...this.now); this.live.length = 0; this.now.length = 0; this.karts.clear(); this.eye = null;
    (this.skidInfo.array as Float32Array).fill(-99); this.skidInfo.clearUpdateRanges(); this.skidInfo.needsUpdate = true;
    this.skidHead = this.skidUsed = this.skidWrote = 0; this.skidGeo.setDrawRange(0, 0);
    this.geo.instanceCount = 0; this.mesh.visible = this.skidMesh.visible = false;
  }

  /** Free GPU memory and leave the scene. */
  dispose(): void {
    this.clear(); this.scene.remove(this.mesh, this.skidMesh);
    this.geo.dispose(); this.mat.dispose(); this.skidGeo.dispose(); this.skidMat.dispose();
  }
}
