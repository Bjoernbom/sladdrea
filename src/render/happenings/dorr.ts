/** The staff door: a double door in the middle of the road, and another one further on where you come out. */
import * as THREE from 'three';
import { DOOR, LASTS, type Happening } from '../../sim/happenings';
import { wrap, type Track } from '../../sim/track';
import { Atlas, Builder, C, FONT, css, fitText, rr, type Geo } from '../world/kit';
import type { HappeningView } from '../happenings';
import { Bin, clamp, ease, flat, pop, ribbon, shader } from './kit';

const W = DOOR.half, POST = W + 0.2, TALL = 2.95, RUN = 18, OUT = 18, PARTS = 5, LEAF = 0xd8cfe6;
type Part = 0 | 1 | 2 | 3 | 4;                     // header, post and leaf on the +x side, post and leaf on the -x side

/** Fades things out in a fine pattern close to the camera, so that nobody is blinded when the camera goes through. */
const thin = (m: THREE.Material, parts: { value: THREE.Matrix4[] }, near = true) => {
  m.onBeforeCompile = s => {
    s.uniforms.uPart = parts;
    s.vertexShader = `attribute float aPart; uniform mat4 uPart[${PARTS * 2}]; varying float vNear;\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(uPart[int(aPart + 0.5)]) * normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = (uPart[int(aPart + 0.5)] * vec4(position, 1.0)).xyz;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vNear = -mvPosition.z;');
    s.fragmentShader = 'varying float vNear;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n ${near ? 'if (smoothstep(3.0, 7.5, vNear) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;' : ''}`);
  };
  m.customProgramCacheKey = () => 'staff-door'; return m;
};

export function dorr(h: Happening, track: Track): HappeningView {
  const bin = new Bin(), root = new THREE.Group(), end = LASTS.dorr, atlas = new Atlas(1024), b = new Builder(atlas, 0, false);
  const solid: number[] = [], paper: number[] = [], mark = (part: number) => { const g = b.solid.get('0'); while (solid.length < (g?.n ?? 0)) solid.push(part); while (paper.length < b.signs.n) paper.push(part); };

  const leaf = (dir: number) => atlas.rect('leaf' + dir, 256, 376, (c, w, k) => {
    c.fillStyle = css(LEAF); c.fillRect(-2, -2, w + 4, k + 4); c.strokeStyle = '#a99cc4'; c.lineWidth = 6; rr(c, 14, 14, w - 28, k - 28, 14); c.stroke();
    c.fillStyle = css(C.plum); c.fillRect(-2, k - 74, w + 4, 80); c.beginPath(); c.arc(w / 2, 122, 74, 0, 7); c.fill();
    const g = c.createRadialGradient(w / 2, 122, 4, w / 2, 122, 60); g.addColorStop(0, '#fff4ff'); g.addColorStop(0.55, '#c9a8ff'); g.addColorStop(1, css(C.violet)); c.fillStyle = g; c.beginPath(); c.arc(w / 2, 122, 58, 0, 7); c.fill();
    c.fillStyle = css(C.tomato); rr(c, dir > 0 ? 18 : w - 52, 216, 34, 68, 12); c.fill();
  });
  const sign = atlas.rect('sign', 640, 150, (c, w, k) => { c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, k + 4); c.strokeStyle = css(C.violet); c.lineWidth = 9; rr(c, 11, 11, w - 22, k - 22, 22); c.stroke(); c.fillStyle = css(C.cream); fitText(c, 'PERSONAL', w / 2, k * 0.55, w - 64, 104); });
  const back = atlas.rect('back', 640, 150, (c, w, k) => { c.fillStyle = css(C.cream); c.fillRect(-2, -2, w + 4, k + 4); c.strokeStyle = css(C.plum); c.lineWidth = 9; rr(c, 11, 11, w - 22, k - 22, 22); c.stroke(); c.fillStyle = css(C.plum); c.font = `900 96px ${FONT}`; fitText(c, 'UT HÄR', w / 2, k * 0.55, w - 90, 100); });

  // Both doors are built with the front towards +z; the way in is turned round to face the traffic.
  for (const way of [0, 1]) {
    const P = way * PARTS;
    b.box(0, TALL, 0, POST * 2 + 0.5, 0.3, 0.42, C.violet); b.box(0, TALL + 0.3, 0, POST * 2 + 0.24, 1.14, 0.2, C.plum);
    b.sign(0, TALL + 0.87, 0.11, 4.36, 1.02, way ? back : sign); b.sign(0, TALL + 0.87, -0.11, 4.36, 1.02, way ? back : sign, { ry: Math.PI });
    for (const x of [-1, 1]) b.ball(x * (POST + 0.12), TALL + 1.55, 0, 0.17, C.tomato, { seg: 7 });
    mark(P);
    for (const x of [1, -1]) {
      b.box(0, 0, 0, 0.26, TALL, 0.34, C.violet); b.box(0, 0, 0, 0.36, 0.22, 0.6, C.plum); mark(P + (x > 0 ? 1 : 3));
      b.box(-x * W / 2, 0.06, 0, W - 0.04, TALL - 0.1, 0.1, LEAF); for (const f of [1, -1]) b.sign(-x * W / 2, 0.06 + (TALL - 0.1) / 2, f * 0.05, W - 0.1, TALL - 0.16, leaf(x * f), { ry: f > 0 ? 0 : Math.PI }); mark(P + (x > 0 ? 2 : 4));
    }
  }
  const build = (g: Geo, part: number[], uv: boolean) => { const q = bin.own(g.build(uv)); q.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); return q; };
  const parts = { value: Array.from({ length: PARTS * 2 }, () => new THREE.Matrix4()) }, map = bin.own(new THREE.CanvasTexture(atlas.el)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  root.add(flat(build(b.solid.get('0')!, solid, false), thin(bin.own(new THREE.MeshLambertMaterial({ vertexColors: true })), parts), 0));
  root.add(flat(build(b.signs, paper, true), thin(bin.own(new THREE.MeshBasicMaterial({ map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), parts), 0));

  // ---- the light in the openings: aGlow = (across, up, which door)
  const spots = [track.pos(h.s, h.d), track.pos(h.s + DOOR.jump, h.d)], turn = [spots[0].h + Math.PI, spots[1].h], quads: number[] = [], info: number[] = [];
  spots.forEach((p, i) => { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { quads.push(p.x + Math.cos(turn[i]) * x * W, p.y + 0.02 + y * TALL, p.z - Math.sin(turn[i]) * x * W); info.push(x, y, i); } });
  const lg = bin.own(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.Float32BufferAttribute(quads, 3)); lg.setAttribute('aGlow', new THREE.Float32BufferAttribute(info, 3));
  const open = { value: 0 }, light = bin.own(shader({ uOpen: open }, /* glsl */`
attribute vec3 aGlow; varying vec3 vG; void main() { vG = aGlow; mv = viewMatrix * vec4(position, 1.0); }`, /* glsl */`
varying vec3 vG; uniform float uOpen;
void main() {
  vec2 p = vec2(vG.x, (vG.y - 0.42) * 1.6); float r = length(p), an = atan(p.y, p.x), rays = 0.5 + 0.5 * sin(an * 9.0 + uTime * 1.6 + 1.2 * sin(an * 4.0 - uTime)), ringy = 0.5 + 0.5 * sin(r * 13.0 + uTime * 9.0);
  c = mix(vec3(1.0, 0.93, 1.0), vec3(0.42, 0.17, 1.0), smoothstep(0.05, 0.75, r + 0.12 * rays)); c = mix(c, vec3(0.13, 0.03, 0.36), smoothstep(0.75, 1.35, r) * 0.7); c += vec3(0.25, 0.16, 0.35) * ringy * (1.0 - smoothstep(0.2, 1.0, r));
  bool front = gl_FrontFacing; a = (front ? 0.96 : 0.16) * smoothstep(3.0, 8.0, vDeep) * step(abs(vG.x), uOpen); add = front ? 0.0 : 0.6;
}`, { paint: true }));
  root.add(flat(lg, light, 9));

  // ---- the floor: arrows leading in, light spilling out
  const a = ribbon(track, h.s - RUN, RUN + 1, 1, () => [-W, 0, W].map(q => q * 1.25 + h.d)), z = ribbon(track, h.s + DOOR.jump - 1, OUT, 1, al => [-1, 0, 1].map(q => q * (W * 1.1 + al * 0.16) + h.d));
  const fp = [...a.geo.getAttribute('position').array, ...z.geo.getAttribute('position').array], fi: number[] = [], na = a.geo.getAttribute('position').count;
  for (const [i, q] of [a, z].entries()) { const r = q.geo.getAttribute('aRoad'); for (let j = 0; j < r.count; j++) fi.push(r.getX(j) - (i ? 1 : RUN), (r.getY(j) - h.d) / (i ? W * 1.1 + r.getX(j) * 0.16 : W * 1.25), i); }
  const fg = bin.own(new THREE.BufferGeometry()); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aSpill', new THREE.Float32BufferAttribute(fi, 3)); fg.setIndex([...a.geo.getIndex()!.array, ...[...z.geo.getIndex()!.array].map(i => i + na)]); a.geo.dispose(); z.geo.dispose();
  const come = { value: 0 }, floor = bin.own(shader({ uOpen: open, uCome: come }, /* glsl */`
attribute vec3 aSpill; varying vec3 vS; void main() { vS = aSpill; mv = viewMatrix * vec4(position, 1.0); }`, /* glsl */`
varying vec3 vS; uniform float uOpen; uniform float uCome;
void main() {
  float x = abs(vS.y), shade = 0.5 * uCome * (1.0 - smoothstep(0.7, 1.0, x)) * (1.0 - smoothstep(0.1, 0.7, abs(vS.x)));
  if (vS.z < 0.5) {
    float m = fract((vS.x + x * 1.9) / 3.0 - uTime * 1.5), k = smoothstep(0.0, 0.05, m) * (1.0 - smoothstep(0.4, 0.45, m)) * (1.0 - smoothstep(0.7, 0.74, x)), lane = 1.0 - smoothstep(0.94, 1.0, x), rim = lane * smoothstep(0.84, 0.88, x);
    float in0 = smoothstep(-18.0, -13.0, vS.x) * (1.0 - smoothstep(-0.2, 0.3, vS.x)) * step(-18.0 * uCome, vS.x);
    c = mix(vec3(0.3, 0.12, 0.85), vec3(1.0, 0.92, 0.82), max(k, rim)); a = in0 * max(max(k * 0.95, rim * 0.9), lane * 0.62);
  } else {
    float beam = 0.72 + 0.28 * sin(vS.y * 11.0 + 0.7 * sin(uTime * 1.3)); a = uOpen * (1.0 - smoothstep(0.65, 1.0, x)) * smoothstep(-0.4, 1.6, vS.x) * (1.0 - smoothstep(3.0, 16.0, vS.x)) * beam * 0.62; c = mix(vec3(0.86, 0.66, 1.0), vec3(0.36, 0.13, 1.0), smoothstep(0.0, 5.0, vS.x + x * 3.0)); add = 0.35;
  }
  if (shade > a) { a = shade; c = vec3(0.035, 0.008, 0.05); add = 0.0; }
}`, { paint: true, offset: 6 }));
  root.add(flat(fg, floor));

  const M = new THREE.Matrix4(), Q = new THREE.Matrix4(), aside = [[0, 0], [0, 0]];
  return {
    root,
    update(time, dt, me) {
      const q = time - h.at, up = q < end ? pop(-2.4, -1.8, q) : 1 - ease(end + 0.35, end + 0.95, q), swing = q < end - 0.2 ? pop(0, 0.45, q) : 1 - ease(end - 0.05, end + 0.25, q);
      const knock = ease(-1.1, -0.9, q) * (q < 0 ? 1 : 0) * Math.max(0, Math.sin(time * 9)) * Math.sin(time * 47) * 0.05, ajar = q < 0 ? Math.abs(knock) * 0.6 : 0;
      open.value = clamp(Math.max(swing, ajar * 4)); come.value = ease(-2.4, -1.2, q) * (1 - ease(end, end + 0.5, q)); light.uniforms.uTime.value = floor.uniforms.uTime.value = wrap(time, 60);
      root.visible = up > 0.005;
      for (let i = 0; i < 2; i++) {
        const p = spots[i], sn = Math.sin(turn[i]), cs = Math.cos(turn[i]), dx = me.x - p.x, dz = me.z - p.z, x = dx * cs - dz * sn, depth = Math.abs(dx * sn + dz * cs), level = Math.abs(me.y - p.y) < 3;
        const place = parts.value[i * PARTS].makeRotationY(turn[i]).scale(Q_SCALE.set(0.6 + 0.4 * up, Math.max(0.001, up), 0.6 + 0.4 * up)).setPosition(p.x, p.y, p.z);
        for (let k = 0; k < 2; k++) {
          // The posts are on wheels and make way for the player, on whichever side he or she passes: a near miss must not look like a crash.
          const side = k ? -1 : 1, stand = side * POST, gap = x - stand, want = level && depth < 6 && Math.abs(gap) < 1.05 ? (Math.abs(x) < W ? side : -side) * (1.05 - (Math.abs(x) < W ? -side * gap : side * gap)) * (1 - ease(3, 6, depth)) : 0;
          aside[i][k] += (want - aside[i][k]) * Math.min(1, dt * 22);
          const post = parts.value[i * PARTS + 1 + k * 2].makeTranslation(stand + aside[i][k], 0, 0).premultiply(place);
          parts.value[i * PARTS + 2 + k * 2].copy(post).multiply(M.makeRotationY(side * (swing * 1.72 + knock)).premultiply(Q.makeTranslation(-side * 0.14, 0, 0)));
        }
      }
    },
    dispose() { bin.empty(); root.clear(); },
  };
}
const Q_SCALE = new THREE.Vector3();
