/** Parkeringskaos: the night before Christmas Eve, outdoors. */
import * as THREE from 'three';
import { C, mix } from './kit';
import { along, board, fill, lineRoad, speckle } from './common';
import { fir } from './props';
import type { Theme } from './road';
import { nearParking, parkingBend } from './near-outdoor-parking';

const CARS = [C.tomato, C.violet, C.mint, C.mustard, C.coral, 0xdfe3f2, 0x54628f, 0x2f7f72, 0x8c2f50];

export const parking: Theme = {
  sky: 0x25204f, near: 40, far: 210,
  hemi: [0xb3b9ff, 0x6a6296, 2.0], sun: [0xdfe4ff, 1.35, -0.5, 1, -0.4],
  floor: { size: 14, draw: (c, w, h) => { c.fillStyle = '#c6d0f2'; c.fillRect(0, 0, w, h); speckle(c, w, h, 240, ['#d3dcfa', '#b9c4ea', '#dfe6ff'], 34); c.strokeStyle = 'rgba(130,145,200,.35)'; c.lineWidth = 10; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, h * (i + .5) / 5); c.bezierCurveTo(w * .3, h * (i + .3) / 5, w * .6, h * (i + .8) / 5, w, h * (i + .5) / 5); c.stroke(); } } },
  road: { size: 12, draw: (c, w, h) => {
    c.fillStyle = '#5a5677'; c.fillRect(0, 0, w, h); speckle(c, w, h, 260, ['#645f82', '#514d6d', '#6d688b'], 26);
    c.fillStyle = 'rgba(215,225,255,.10)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse((i * 137) % w, (i * 89) % h, 20 + i % 5 * 14, 50 + i % 4 * 24, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(36,34,66,.35)'; c.lineWidth = 14; for (const x of [.2, .3, .66, .76]) { c.beginPath(); c.moveTo(w * x, 0); c.lineTo(w * x, h); c.stroke(); }
  } },
  shoulder: { size: 8, draw: (c, w, h) => { c.fillStyle = '#aab6e2'; c.fillRect(0, 0, w, h); speckle(c, w, h, 200, ['#bcc7ee', '#9fabda', '#cfd8fa'], 30); } },
  edge: C.mustard, arrow: 0xe9eeff, curb: [C.tomato, C.white],
  wall: { profile: [[-0.1, 0], [0.05, 0.35], [0.28, 0.66], [0.7, 0.8], [1.15, 0.66], [1.6, 0.3], [1.9, -0.05]], colors: [0xf2f5ff, 0xe6ecff, 0xf7f9ff], seg: 2 },
  slab: 0x54628f, pillar: C.plum, slip: 'ice', slow: 'rug', shadow: 0.5,
  stickers: [[0.022, 'VÄLKOMMEN IN I KÖN'], [0.345, 'SANDAT* (*NEJ)'], [0.895, 'BARNVAGN? KUNDVAGN.']],
  lod: 36,
  bend: parkingBend,
  decorate(k) {
    nearParking(k, parking);
    const { b, a, rnd, track } = k;
    const car = (c: number, snow: boolean, lit: boolean, far = false) => {
      const kind = rnd.pick([0, 1, 2]), L = 4.1, d = mix(c, C.plum, 0.3); b.shadow(0, 0, 2.1, L);
      b.box(0, 0.32, 0, 1.85, 0.72, L, c, { b: 0.16 });
      const [cz, cl, ch] = [[-0.15, 2.1, 0.72], [-0.5, 2.9, 0.78], [0.05, 3.4, 1.05]][kind];
      b.box(0, 0.98, cz, 1.62, ch, cl, 0x232a4e, { b: 0.16 }); b.box(0, 0.98 + ch - 0.12, cz, 1.6, 0.16, cl - 0.28, d, { b: 0 });
      if (snow) { b.box(0, 0.96 + ch, cz, 1.62, 0.24, cl - 0.2, C.snow, { b: 0.1 }); if (kind < 2) b.box(0, 1.0, L / 2 - 0.62, 1.6, 0.14, 0.95, C.snow, { b: 0 }); }
      for (const s of [-1, 1]) { if (far) break; for (const z of [-1.25, 1.25]) b.cyl(s * 0.93 - 0.12, 0.34, z, 0.34, 0.34, 0.24, C.dark, 6, { rz: -Math.PI / 2 }); b.box(s * 0.62, 0.66, L / 2, 0.36, 0.18, 0.06, lit ? 0xfff2c8 : 0xaab2d8, { glow: lit, b: 0 }); b.box(s * 0.64, 0.66, -L / 2, 0.34, 0.16, 0.06, 0xe0304a, { glow: lit, b: 0 }); }
      if (lit) b.pool(0, 4.2, 3.2, 0xffe2a0, 0.7, 0.06);
      if (rnd.chance(0.16)) { b.box(0, 1.22 + ch, cz, 0.7, 0.2, 2.8, C.kraft, { b: 0 }); b.box(0.1, 1.42 + ch, cz, 0.9, 0.18, 2.3, 0xb98655, { ry: 0.1, b: 0 }); }
    };
    const lampPost = (x: number, z: number, h: number) => {
      b.cyl(x, 0, z, 0.3, 0.24, 0.6, C.plum, 8); b.cyl(x, 0, z, 0.1, 0.08, h, C.plum, 6); b.box(x, h, z + 0.9, 0.34, 0.16, 2.3, C.plum, { b: 0.05 }); b.box(x, h - 0.05, z + 1.5, 0.5, 0.08, 0.95, 0xffe0a0, { glow: true, b: 0 }); b.ball(x, h + 0.2, z + 0.6, 0.26, C.snow, { seg: 6, sy: 0.5 });
      b.cone(x, h - 0.05, z + 1.5, 0.3, 2.6, h - 0.2, 0xffc060); b.halo(x, h - 0.1, z + 1.5, 2.6, 0xffb860, 0.9); b.pool(x, z + 6.5, 11.5, 0xffae55, 1, 0.045);
    };
    const shelter = () => { // cart shelter
      b.shadow(0, 0, 5.4, 2.8); for (const x of [-2.6, 2.6]) for (const z of [-1.2, 1.2]) b.box(x, 0, z, 0.14, 2.4, 0.14, C.tomato, { b: 0 });
      b.box(0, 2.4, 0, 5.8, 0.16, 3, C.tomato, { b: 0.05 }); b.box(0, 2.54, 0, 5.7, 0.26, 2.9, C.snow, { b: 0.1 }); b.box(0, 0.5, -1.25, 5.3, 0.1, 0.06, C.steel, { b: 0 }); b.box(0, 1.1, -1.25, 5.3, 0.1, 0.06, C.steel, { b: 0 });
      for (let i = 0; i < 6; i++) { const x = -2 + i * 0.72; for (const s of [-1, 1]) b.box(x + 0.12, 0.55, s * 0.42, 0.75, 0.55, 0.05, C.steel, { b: 0, rz: 0.1 }); b.box(x, 0.5, 0, 0.7, 0.05, 0.85, C.steel, { b: 0 }); b.box(x - 0.42, 1.05, 0, 0.09, 0.09, 1, C.tomato, { b: 0 }); }
      b.sign(0, 2.62, 1.53, 3.4, 0.55, a.board('VAGNAR (SOVER)', C.tomato, C.cream, 384, 62));
    };
    // the store itself, long and lit, beside the start straight
    const q = track.bounds, cz = 40, x0 = q.minX - 25;
    const store = (x: number, z: number, ry: number) => b.at(x, 0, z, ry, () => {
      const W = 190, H = 17; b.box(0, 0, -9, W, H, 18, C.plum, { b: 0, k: 1.3 }); b.box(0, H, -9, W + 1.4, 1, 19.4, C.snow, { b: 0.4 }); b.box(0, 5.8, 0.6, W, 0.9, 1.6, C.tomato, { b: 0.1 }); b.box(0, 6.7, 0.6, W, 0.3, 1.7, C.snow, { b: 0.1 });
      for (let i = 0; i < 24; i++) { const x = -W / 2 + 4 + i * 7.9, c = [0xffd89a, 0xffc27a, 0xffe9bd][i % 3]; b.box(x, 0.6, 0.02, 6.6, 4.8, 0.1, c, { glow: true, b: 0, k: 0.9 }); b.box(x, 0.6, 0.1, 0.18, 4.8, 0.12, C.plum, { b: 0 }); if (i % 2) { b.box(x - 1.6, 0.7, 0.14, 1.8, 1.3, 0.1, [C.tomato, C.violet, C.mint][i % 3], { b: 0 }); b.box(x + 1.6, 0.7, 0.14, 0.5, 2.6, 0.1, C.plum, { b: 0 }); } b.pool(x, 5, 7, 0xffb45a, 0.7, 0.05); }
      const r = a.rect('storeName', 1024, 176, () => {}); b.box(0, 8.4, 0.3, 50, 7.4, 0.8, C.tomato, { glow: true, b: 0.2 }); b.sign(0, 12.1, 0.75, 41, 41 / r.a, r);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sign(s * (40 + i * 18), 11.5, 0.12, 12, 4, a.board(['REA REA REA', 'ÖPPET. FÖR EVIGT.', 'NU: MER AV ALLT'][i], [C.mint, C.violet, C.mustard][i], C.plum, 448, 150));
    });
    store(x0, cz, Math.PI / 2); k.place.take(x0 - 8, cz, Math.PI / 2, 192, 22, -99);
    store(62, q.maxZ + 32, Math.PI); k.place.take(62, q.maxZ + 40, Math.PI, 192, 22, -99);

    let n = 0;
    lineRoad(k, 2.6, [0.25, 0.6], s => {
      n++;
      if (n % 8 === 0) return { w: 6, d: 3.2, draw: shelter };
      if (n % 6 === 3) return { w: 4, d: 4, draw: () => { b.shadow(0, 0, 3, 3); fir(b, 0, 0, 1.45, true, 8); for (let i = 0; i < 9; i++) { const w = i * 2.3, h = 1.1 + i * 0.4, r = 2.05 - i * 0.18; b.ball(Math.sin(w) * r, h, Math.cos(w) * r, 0.17, [0xffd27a, 0xff8a6b, 0x9ff5da][i % 3], { glow: true, seg: 3 }); } b.pool(0, 0, 4, 0xffa050, 0.5); } };
      if (n % 9 === 4) return { w: 4.4, d: 3.4, draw: () => { b.shadow(0, 0, 4, 3); b.ball(0, 0, 0, 2, C.snow, { seg: 10, sy: 0.7 }); b.ball(1, 0, 0.5, 1.2, 0xdfe6ff, { seg: 8, sy: 0.8 }); b.box(-0.4, 1.2, 0.2, 0.09, 1.6, 0.09, C.wood, { rz: 0.3, b: 0 }); } };
      void s;
      return { w: 2.6, d: 4.8, draw: () => { car(rnd.pick(CARS), rnd.chance(0.75), rnd.chance(0.16)); for (const x of [-1.3, 1.3]) b.box(x, 0.0, 0, 0.12, 0.03, 4.8, C.mustard, { b: 0, k: 1.4 }); } };
    }, 2, 1.3);
    // lamp posts lean over the wall behind the first row
    for (const side of [-1, 1]) for (let s = side > 0 ? 8 : 24; s < track.length - 6; s += 32) {
      const f = track.at(s), o = side * (f.w + (side > 0 ? f.sr : f.sl) + 2.15), x = f.x + f.rx * o, z = f.z + f.rz * o;
      if (track.clearance(x, z) > 1.7) b.at(x, 0, z, Math.atan2(-side * f.rx, -side * f.rz), () => lampPost(0, 0, 7.6));
    }
    fill(k, 7.5, 8, 55, 5, 5, (_x, _z, c) => { if (c < 26 && rnd.chance(0.6)) { for (const x of [-1.35, 1.35]) b.at(x, 0, 0, 0, () => car(rnd.pick(CARS), true, false, true)); } else if (rnd.chance(0.55)) fir(b, 0, 0, rnd.r(1.5, 2.6), c < 30, 5); });
    // strings of bulbs over the road
    along(k, 48, 20, (_i, _s, hw) => {
      const w = hw + 2.6, pts: number[][] = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; pts.push([t * w, 7.2 + t * t * 1.5, 0]); }
      for (const q of [-1, 1]) { b.cyl(q * w, 0, 0, 0.12, 0.1, 8.8, C.plum, 6); b.ball(q * w, 8.9, 0, 0.24, C.mustard, { glow: true, seg: 6 }); }
      b.tube(pts, 0.035, C.plum, 3); pts.forEach((p, i) => { if (i && i < 14) b.ball(p[0], p[1] - 0.2, 0, 0.24, [0xffd27a, 0xff7a55, 0x6ff0c6, 0xb794ff][i % 4], { glow: true, seg: 5 }); });
    });
    along(k, 104, 52, (i, _s, hw) => board(k, hw * (i % 2 ? 1 : -1) * 0.35, 7.6, 0, 8.4, 1.8, a.board(['UTFART ↑ KANSKE', 'P: FULLT', 'JULREA IDAG OCKSÅ'][i % 3], C.tomato, C.cream, 512, 110, C.cream), { frame: C.plum, two: true }));

    // stars, moon and falling snow
    const sky: number[] = []; for (let i = 0; i < 420; i++) { const t = rnd() * 6.283, e = rnd.r(0.12, 1.4), R = 230; sky.push((q.minX + q.maxX) / 2 + Math.sin(t) * Math.cos(e) * R, Math.sin(e) * R, (q.minZ + q.maxZ) / 2 + Math.cos(t) * Math.cos(e) * R); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sky, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe4ff, size: 2.2, sizeAttenuation: false, fog: false })); k.group.add(stars);
    const N = 1100, pos = new Float32Array(N * 3), size = new Float32Array(N); for (let i = 0; i < N; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = rnd(); size[i] = rnd.r(0.05, 0.13); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fg.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const flakes = new THREE.Points(fg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 800 } },
      vertexShader: `attribute float size; uniform float t; uniform float px; varying float a;
        void main(){ vec3 box = vec3(44.,20.,44.); vec3 p = position*box + vec3(sin(t*.7+position.y*40.)*.8+t*1.3, -t*(2.2+position.x*1.4), cos(t*.5+position.x*30.)*.8);
        p = mod(p - cameraPosition + box*.5, box) - box*.5; vec4 v = viewMatrix*vec4(p + cameraPosition,1.); gl_Position = projectionMatrix*v;
        a = smoothstep(1.2,3.5,-v.z)*(1.-smoothstep(15.,22.,-v.z)); gl_PointSize = size*px*projectionMatrix[1][1]/max(1.,-v.z); }`,
      fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(.95,.97,1., a*.9*(1.-smoothstep(.25,.5,d))); }`,
    }));
    flakes.frustumCulled = false; flakes.renderOrder = 9; k.group.add(flakes);
    const res = new THREE.Vector2();
    flakes.onBeforeRender = r => { r.getDrawingBufferSize(res); (flakes.material as THREE.ShaderMaterial).uniforms.px.value = res.y * 0.5; };
    k.tick.push(t => { (flakes.material as THREE.ShaderMaterial).uniforms.t.value = t + 100; });
  },
};
