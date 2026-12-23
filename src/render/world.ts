/** Builds a whole track: road, decor, moving things, parcels and shopping-list goods. */
import * as THREE from 'three';
import type { GoodId, ThemeId } from '../shared/types';
import type { Track } from '../sim/track';
import { goodMesh } from './world/goods';
import { Atlas, Builder, C, Geo, Placer, col, seeded, texture } from './world/kit';
import { glowDisc, mover, parcelTexture, post, rollingBall } from './world/props';
import { buildRoad, type Ball, type Kit, type Theme } from './world/road';
import { showroom } from './world/showroom';
import { warehouse } from './world/warehouse';
import { restaurant } from './world/restaurant';
import { parking } from './world/parking';
import { playland } from './world/playland';
import { garden } from './world/garden';
import { market } from './world/market';
import { night } from './world/night';

export { goodMesh };

export interface WorldView {
  group: THREE.Group;
  background: THREE.Color; fog: { color: number; near: number; far: number };
  update(time: number, dt: number): void;
  setBoxes(alive: boolean[]): void;
  setGoods(goods: (GoodId | null)[]): void;
  setDark(v: number): void;
  dispose(): void;
}

const THEMES: Record<ThemeId, Theme> = { showroom, warehouse, restaurant, parking, playland, garden, market, night };
const COLS = [-0.6, -0.2, 0.2, 0.6];

export function buildWorld(track: Track): WorldView {
  const def = track.def, th = THEMES[def.theme], L = track.length;
  const group = new THREE.Group(); group.name = 'world:' + def.id;
  const atlas = new Atlas(), b = new Builder(atlas, 48), place = new Placer(track), rnd = seeded(def.id), balls: Ball[] = [];
  const trash: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const kit: Kit = { track, b, a: atlas, rnd, place, balls, group, tick: [], top: 0 };
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, order = 0) => { const m = new THREE.Mesh(own(geo), mat); m.renderOrder = order; m.matrixAutoUpdate = false; group.add(m); return m; };

  // materials
  const solid = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const glow = own(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const disc = own(glowDisc()), signTex = own(new THREE.CanvasTexture(atlas.el));
  signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 8;
  const signs = own(new THREE.MeshBasicMaterial({ map: signTex, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }));
  const shadowMat = own(new THREE.MeshBasicMaterial({ map: disc, color: 0x000000, transparent: true, opacity: th.shadow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const lightMat = own(new THREE.MeshBasicMaterial({ map: disc, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));

  // floor
  const q = track.bounds, pad = th.ceiling ? 40 : 260, floorTex = own(texture(512, 512, th.floor.draw));
  const plane = (t: THREE.Texture, size: number, y: number, up: boolean, mat: THREE.Material) => {
    const w = q.maxX - q.minX + pad * 2, d = q.maxZ - q.minZ + pad * 2, g = new THREE.PlaneGeometry(w, d); t.repeat.set(Math.round(w / size), Math.round(d / size));
    g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate((q.minX + q.maxX) / 2, y, (q.minZ + q.maxZ) / 2); return add(g, mat);
  };
  plane(floorTex, th.floor.size, -0.06, true, own(new THREE.MeshLambertMaterial({ map: floorTex })));
  let ceilMat: THREE.MeshBasicMaterial | null = null;
  if (th.ceiling) { const t = own(texture(512, 512, th.ceiling.tex.draw)); ceilMat = own(new THREE.MeshBasicMaterial({ map: t })); plane(t, th.ceiling.tex.size, th.ceiling.y, false, ceilMat); }

  // Posts first, then the road (reserves room for signs and pillars), then everything beside it.
  for (const f of def.features) if (f.kind === 'post') {
    const s = f.u * L, c = track.at(s), d = f.d * c.w;
    b.at(c.x + c.rx * d, c.y, c.z + c.rz * d, c.h, () => post(b, atlas, f.look, f.r));
  }
  const road = buildRoad(kit, th); trash.push(...road.disposables);
  th.decorate(kit);
  for (const l of road.layers) if (l.geo.idx.length) add(l.geo.build(l.uv !== false), l.mat, l.order ?? 0);
  const flush = (bd: Builder, to: THREE.Object3D) => {
    const put = (g: Geo, m: THREE.Material, uv: boolean, order = 0) => { if (!g.idx.length) return; const x = new THREE.Mesh(own(g.build(uv)), m); x.renderOrder = order; to.add(x); };
    for (const g of bd.solid.values()) put(g, solid, false);
    put(bd.glow, glow, false); put(bd.signs, signs, true); put(bd.shadows, shadowMat, true, 5); put(bd.lights, lightMat, true, 6);
  };
  flush(b, group);

  // loose balls
  if (balls.length) {
    const g = own(new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.55)), im = own(new THREE.InstancedMesh(g, own(new THREE.MeshLambertMaterial()), balls.length)), m = new THREE.Matrix4();
    balls.forEach((o, i) => { im.setMatrixAt(i, m.makeScale(o.r, o.r, o.r).setPosition(o.x, o.y, o.z)); im.setColorAt(i, col(o.c)); });
    im.computeBoundingSphere(); group.add(im);
  }

  // movers
  const movers = def.features.filter(f => f.kind === 'mover').map(f => {
    const mb = new Builder(atlas, 0, true), root = new THREE.Group(), body = new THREE.Group(), ball = f.look === 'ball';
    if (ball) { const sb = new Builder(atlas); sb.shadow(0, 0, f.r * 2, f.r * 2, 0.05); flush(sb, root); mb.ao = false; rollingBall(mb, f.r, def.theme === 'restaurant', rnd); body.position.y = f.r; } else mover(mb, atlas, f.look, f.r);
    flush(mb, body); root.add(body); group.add(root);
    return { f, root, body, ball, h: NaN };
  });

  // parcels, 4 per row
  const rows = def.boxes, count = rows.length * 4, boxPos: THREE.Vector3[] = [], boxTilt: THREE.Quaternion[] = [], alive = new Array<boolean>(count).fill(true), size = new Float32Array(count).fill(1);
  for (const u of rows) for (const cc of COLS) { const f = track.at(u * L), p = track.pos(u * L, cc * f.w); boxTilt.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(f.slope), f.h, 0, 'YXZ'))); boxPos.push(new THREE.Vector3(p.x, p.y, p.z)); }
  const parcelTex = own(parcelTexture()), parcelMat = own(new THREE.MeshLambertMaterial({ map: parcelTex, emissive: 0x6b4a30, emissiveMap: parcelTex }));
  const parcels = own(new THREE.InstancedMesh(own(new THREE.BoxGeometry(1.55, 1.55, 1.55)), parcelMat, count));
  const flatDisc = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), haloTex = own(glowDisc(true));
  const haloMat = own(new THREE.MeshBasicMaterial({ map: haloTex, color: C.tomato, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));
  const halos = own(new THREE.InstancedMesh(flatDisc, haloMat, count)); halos.renderOrder = 6;
  parcels.frustumCulled = halos.frustumCulled = false; group.add(parcels, halos);

  // goods: a flat lit disc on the floor, a light ring and the slowly turning thing
  const rings = def.goods.map(g => {
    const s = g.u * L, d = g.d * track.at(s).w, p = track.pos(s, d); let air = 0;
    for (const f of def.features) if (f.kind === 'ramp') { // just after a ramp the cart is in the air
      const past = track.delta(f.u * L + f.len, s);
      if (past > 0 && past < 14 && Math.abs(d - f.d * track.at(s).w) < f.width / 2) air = Math.max(air, f.h * (1 - past / 22));
    }
    const fr = track.at(s), tilt = { glow: true, ry: fr.h, rx: -Math.atan(fr.slope) };
    const root = new THREE.Group(), spin = new THREE.Group(); root.position.set(p.x, p.y, p.z); spin.position.y = 0.75 + air; root.add(spin); group.add(root);
    return { root, spin, tilt, id: null as GoodId | null, cache: new Map<GoodId, THREE.Object3D>(), pop: 0 };
  });
  const pb = new Builder(atlas);
  for (const r of rings) pb.at(r.root.position.x, r.root.position.y, r.root.position.z, 0, () => { pb.cyl(0, 0.01, 0, 1.75, 1.65, 0.07, C.plum, 24, r.tilt); pb.lathe(0, 0.085, 0, [[1.6, 0], [1.28, 0]], 24, C.mustard, r.tilt); pb.lathe(0, 0.085, 0, [[1.05, 0], [0, 0]], 20, C.cream, r.tilt); });
  flush(pb, group);
  const beamTex = own(texture(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.85)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false));
  const beams = own(new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1.5, 1.35, 2.2, 20, 1, true).translate(0, 1.1, 0)), own(new THREE.MeshBasicMaterial({ map: beamTex, color: C.mustard, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })), Math.max(1, rings.length)));
  const hoops = own(new THREE.InstancedMesh(own(new THREE.TorusGeometry(1.32, 0.07, 5, 24).rotateX(Math.PI / 2)), own(new THREE.MeshBasicMaterial({ color: 0xffe08a })), Math.max(1, rings.length)));
  beams.frustumCulled = hoops.frustumCulled = false; beams.renderOrder = 7; group.add(beams, hoops);

  // light
  const hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]), sun = new THREE.DirectionalLight(th.sun[0], th.sun[1]);
  const mid = new THREE.Vector3((q.minX + q.maxX) / 2, 0, (q.minZ + q.maxZ) / 2);
  sun.target.position.copy(mid); sun.position.set(th.sun[2], th.sun[3], th.sun[4]).multiplyScalar(100).add(mid); group.add(hemi, sun, sun.target);

  const background = new THREE.Color(th.sky), sky = new THREE.Color(th.sky), night = new THREE.Color(0x0c0716), fog = { color: th.sky, near: th.near, far: th.far };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  let clock = 0, dark = -1;

  const view: WorldView = {
    group, background, fog,
    update(time, dt) {
      clock += dt; road.tick(clock, dt); kit.tick.forEach(f => f(clock, dt));
      for (const m of movers) {
        const p = track.mover(m.f, time); m.root.position.set(p.x, p.y, p.z);
        if (m.ball) { m.root.rotation.y = track.at(p.s).h; m.body.rotation.z = p.d / m.f.r; continue; } // rolls towards +d, which is local -x
        if (Number.isNaN(m.h)) m.h = p.h;
        m.h += (((p.h - m.h + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 7); m.root.rotation.y = m.h;
      }
      for (let i = 0; i < count; i++) {
        size[i] = alive[i] ? Math.min(1, size[i] + dt * 3.5) : Math.max(0, size[i] - dt * 7);
        const v = size[i], s = alive[i] ? v * (1 + 0.35 * Math.sin(v * Math.PI)) : v * (1 + 1.4 * (1 - v)), bp = boxPos[i];
        Q.setFromEuler(E.set(0.16, clock * 1.5 + i * 0.5, 0.1)); P.set(bp.x, bp.y + 1.15 + Math.sin(clock * 2.6 + i * 1.3) * 0.12, bp.z);
        parcels.setMatrixAt(i, M.compose(P, Q, S.setScalar(Math.max(1e-4, s))));
        const h = Math.max(1e-4, v * 3.1); halos.setMatrixAt(i, M.compose(P.set(bp.x, bp.y + 0.07, bp.z), boxTilt[i], S.set(h, 1, h)));
      }
      parcels.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
      rings.forEach((r, i) => {
        r.pop += ((r.id ? 1 : 0) - r.pop) * Math.min(1, dt * 9); r.spin.rotation.y = clock * 1.4 + i; const base = r.spin.position.y, on = Math.max(1e-4, r.pop);
        for (const o of r.spin.children) o.position.y = Math.sin(clock * 2.2 + i) * 0.12;
        r.spin.scale.setScalar(on * 2.1); const c = r.root.position;
        beams.setMatrixAt(i, M.makeScale(on, on, on).setPosition(c.x, c.y + 0.08, c.z));
        hoops.setMatrixAt(i, M.makeScale(on, on, on).setPosition(c.x, c.y + base + 0.5 + Math.sin(clock * 1.8 + i) * 0.55, c.z));
      });
      beams.instanceMatrix.needsUpdate = hoops.instanceMatrix.needsUpdate = true;
    },
    setBoxes(a) { for (let i = 0; i < count; i++) alive[i] = a[i] ?? true; },
    setGoods(goods) {
      rings.forEach((r, i) => {
        const id = goods[i] ?? null; if (id === r.id) return;
        r.id = id; if (!id) return; // the old one shrinks away
        let o = r.cache.get(id); if (!o) r.cache.set(id, o = goodMesh(id));
        r.spin.clear(); r.spin.add(o); r.pop = 0;
      });
    },
    setDark(v) {
      if (def.theme === 'parking') v *= 0.6;   // already night out there
      if (Math.abs(v - dark) < 0.002) return; dark = v;
      hemi.intensity = th.hemi[2] * (1 - 0.86 * v); sun.intensity = th.sun[1] * (1 - 0.95 * v);
      glow.color.setScalar(1 - 0.8 * v); signs.color.setScalar(1 - 0.78 * v); ceilMat?.color.setScalar(1 - 0.92 * v); lightMat.opacity = 0.55 * (1 - 0.8 * v);
      road.boostMat.color.setScalar(1 - 0.25 * v);
      background.copy(sky).lerp(night, v * 0.92); fog.color = background.getHex();
    },
    dispose() {
      for (const x of trash) x.dispose();
      const seen = new Set<{ dispose(): void }>();
      for (const r of rings) for (const o of r.cache.values()) o.removeFromParent(); // goodMesh shares its geometry with the carts
      group.traverse(o => { const m = o as THREE.Mesh; if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } const mt = m.material as THREE.Material | undefined; if (mt && !Array.isArray(mt)) mt.dispose(); });
      group.clear(); group.removeFromParent();
    },
  };
  view.setDark(0); view.update(0, 0);
  return view;
}
