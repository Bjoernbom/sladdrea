/** Builds a whole track: road, decor, moving things, parcels and shopping-list goods. */
import * as THREE from 'three';
import type { GoodId, ThemeId, TrackDef } from '../shared/types';
import type { Track } from '../sim/track';
import { goodMesh } from './world/goods';
import { Atlas, Builder, C, Geo, Placer, SIZES, col, seeded, picture, texture, css } from './world/kit';
import { glowDisc, mover, post, rollingBall } from './world/props';
import { furnitureBoxes } from './world/furniture';
import { staff } from './world/staff';
import { gags } from './world/gags';
import { buildRoad, type Ball, type Kit, type Theme } from './world/road';
import { showroom } from './world/showroom';
import { warehouse } from './world/warehouse';
import { restaurant } from './world/restaurant';
import { parking } from './world/parking';
import { playland } from './world/playland';
import { garden } from './world/garden';
import { market } from './world/market';
import { night } from './world/night';
import { store } from './world/store';
import { AisleSigns } from './world/aisles';
import { goodAisles } from '../sim/aisles';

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
const LOOKS: Record<NonNullable<TrackDef['look']>, Theme> = { store };
const COLS = [-0.6, -0.2, 0.2, 0.6];

interface Stretch { from: number; to: number }   // of an index
/** Adds one geometry to another and tells where it went. */
function append(all: Geo, g: Geo): Stretch {
  const n = all.n, from = all.idx.length;
  for (const k of ['pos', 'nor', 'col'] as const) for (const v of g[k]) all[k].push(v);
  for (const i of g.idx) all.idx.push(n + i);
  return { from, to: all.idx.length };
}
/** Puts squares of floor in an order where neighbours mostly follow each other (Morton), so that few stretches cover a view. */
function winding(box: THREE.Box3) {
  const x = Math.floor((box.min.x + box.max.x) / 2 / 48) + 64, z = Math.floor((box.min.z + box.max.z) / 2 / 48) + 64;
  let n = 0; for (let i = 0; i < 8; i++) n |= ((x >> i) & 1) << (2 * i) | ((z >> i) & 1) << (2 * i + 1);
  return n;
}
/** Draws the wanted stretches (use = 1) in as few groups as possible. Unwanted ones (0) may come along, forbidden ones (-1) may not. */
function runs<T>(g: THREE.BufferGeometry, list: T[], gap: number, at: (q: T) => Stretch, use: (q: T) => number) {
  let from = -1, to = 0; const end = () => { if (from >= 0) g.addGroup(from, to - from, 0); from = -1; };
  for (const q of list) {
    const u = use(q), s = at(q); if (u < 0) { end(); continue; }
    if (!u || s.to === s.from) continue;
    if (from >= 0 && s.from - to > gap) end();
    if (from < 0) from = s.from; to = s.to;
  }
  end();
}

export function buildWorld(track: Track): WorldView {
  const def = track.def, th = def.look ? LOOKS[def.look] : THEMES[def.theme], L = track.length;
  const group = new THREE.Group(); group.name = 'world:' + def.id;
  const atlas = new Atlas(2048, th.storeys ? 0.78 : 1), b = new Builder(atlas, th.cell ?? 48), place = new Placer(track, th.storeys), rnd = seeded(def.id), balls: Ball[] = [];
  const trash: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const lamps: THREE.MeshBasicMaterial[] = [], surfaces: { geo: Geo; mat: THREE.Material }[] = [];
  const surface: Kit['surface'] = (geo, tex, shine) => {
    const map = own(tex.image ? picture(tex.image) : texture(tex.px ?? 512, tex.px ?? 512, tex.draw)), mat = own(shine ? new THREE.MeshBasicMaterial({ map, vertexColors: true }) : new THREE.MeshLambertMaterial({ map, vertexColors: true }));
    if (tex.over) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -tex.over, polygonOffsetUnits: -tex.over * 2, alphaTest: 0.5 });
    if (mat instanceof THREE.MeshBasicMaterial) lamps.push(mat); surfaces.push({ geo, mat });
  };
  const sifted: { im: THREE.InstancedMesh; m: Float32Array; c: Float32Array | null; r: number; to: number }[] = [];
  /** The instances are kept in arrays of our own and those in the picture are copied to the mesh before each one. */
  const sift: Kit['sift'] = (im, r, to = th.far) => {
    if (!th.lod) return;
    const m = (im.instanceMatrix.array as Float32Array).slice(), c = im.instanceColor ? (im.instanceColor.array as Float32Array).slice() : null;
    im.setMatrixAt = (i, q) => { q.toArray(m, i * 16); return im; }; im.frustumCulled = false; sifted.push({ im, m, c, r, to });
  };
  const patched: { mesh: THREE.Mesh; list: { box: THREE.Box3; at: Stretch }[] }[] = [];
  const patches: Kit['patches'] = (squares, mat) => {
    const all = new Geo(), list = squares.filter(g => g.idx.length).map(g => ({ g, box: new THREE.Box3().setFromArray(g.pos) })).sort((p, q) => winding(p.box) - winding(q.box)).map(({ g, box }) => ({ box, at: append(all, g) }));
    const mesh = new THREE.Mesh(own(all.build()), th.lod ? [mat] as unknown as THREE.Material : mat); group.add(mesh);
    if (th.lod) { mesh.frustumCulled = false; patched.push({ mesh, list }); }
    return mesh;
  };
  const eye = new THREE.Vector3(0, NaN, 0), light = new THREE.Color(0xffffff);
  const kit: Kit = { patches, sift, track, b, a: atlas, rnd, place, balls, group, tick: [], top: 0, eye, light, mats: [], surface, crew: () => { gags(kit); staff(kit); } };
  b.part = th.part; b.lod = !!th.lod;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, order = 0) => { const m = new THREE.Mesh(own(geo), mat); m.renderOrder = order; m.matrixAutoUpdate = false; group.add(m); return m; };

  // materials
  const solid = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const glow = own(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const disc = own(glowDisc()), signTex = own(new THREE.CanvasTexture(atlas.el));
  signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 8;
  const signs = own(new THREE.MeshBasicMaterial({ map: signTex, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })); signs.color = light;
  const shadowMat = own(new THREE.MeshBasicMaterial({ map: disc, color: 0x000000, transparent: true, opacity: th.shadow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const lightMat = own(new THREE.MeshBasicMaterial({ map: disc, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));

  // floor
  const q = track.bounds, pad = th.ceiling ? 40 : 260, floorTex = own(texture(512, 512, th.floor.draw));
  const plane = (t: THREE.Texture, size: number, y: number, up: boolean, mat: THREE.Material) => {
    const w = q.maxX - q.minX + pad * 2, d = q.maxZ - q.minZ + pad * 2, g = new THREE.PlaneGeometry(w, d); t.repeat.set(Math.round(w / size), Math.round(d / size));
    g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate((q.minX + q.maxX) / 2, y, (q.minZ + q.maxZ) / 2); return add(g, mat);
  };
  // The floor is drawn in every frame, so it knows where the camera was: things lost in the fog or behind a floor are left out.
  const ground = plane(floorTex, th.floor.size, -0.06, true, own(new THREE.MeshLambertMaterial({ map: floorTex })));
  ground.frustumCulled = false; ground.onBeforeRender = (_r, _s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); };
  let ceilMat: THREE.MeshBasicMaterial | null = null;
  if (th.ceiling) { const t = own(texture(512, 512, th.ceiling.tex.draw)); ceilMat = own(new THREE.MeshBasicMaterial({ map: t })); plane(t, th.ceiling.tex.size, th.ceiling.y, false, ceilMat); }

  // Posts first, then the road (reserves room for signs and pillars), then everything beside it.
  for (const f of def.features) if (f.kind === 'post') {
    const s = f.u * L, c = track.at(s), d = f.d * c.w;
    b.at(c.x + c.rx * d, c.y, c.z + c.rz * d, c.h, () => post(b, atlas, f.look, f.r));
  }
  const road = buildRoad(kit, th); trash.push(...road.disposables);
  // Where the number of the aisle is painted, before each pickup place: decided first, so that no other mat ends up there.
  const PAINT = 6.4, paintAt = def.goods.map(g => {
    const s = g.u * L, w = track.at(s).w, d = Math.max(2.6 - w, Math.min(w - 2.6, g.d * w)), hit = (q: number) => def.boxes.some(u => Math.abs(track.delta(u * L, q)) < 5) || Math.abs(track.delta(0, q)) < 7
      || def.features.some(f => { if (f.kind === 'mover' || !('d' in f)) return false; const e = track.delta(f.u * L, q), len = 'len' in f ? f.len : 2.5; return e > -PAINT / 2 - (f.kind === 'boost' ? 2.6 : 0.5) && e < len + PAINT / 2 && Math.abs(f.d * w - d) < 2.3 + ('width' in f ? f.width / 2 : 1.6); });
    const at = [9, 11, 13, 16, 19, 7, 23].map(o => s - o).find(q => !hit(q)) ?? s - 9; kit.mats.push(at); return { s: at, d };
  });
  th.first?.(kit);
  if (!th.storeys) kit.crew();   // storeyed themes call kit.crew() once they know where the floors are
  th.decorate(kit);
  for (const l of road.layers) if (l.geo.idx.length) add(l.geo.build(l.uv !== false), l.mat, l.order ?? 0);
  for (const f of surfaces) if (f.geo.idx.length) add(f.geo.build(true), f.mat);
  interface Cell { mesh: THREE.Mesh; part: string; key: string; box: THREE.Box3; close: boolean; on: boolean; d: number; far: Stretch[] }
  const cells: Cell[] = [];
  const flush = (bd: Builder, to: THREE.Object3D) => {
    const put = (g: Geo, m: THREE.Material, uv: boolean, order = 0) => { if (!g.idx.length) return; const x = new THREE.Mesh(own(g.build(uv)), m); x.renderOrder = order; to.add(x); return x; };
    for (const [key, g] of bd.solid) { const m = put(g, solid, false); if (m && bd === b) cells.push({ mesh: m, part: key.split(':')[0], key, on: true, d: 0, far: SIZES.map(() => ({ from: 0, to: 0 })), box: new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute), close: true }); }
    put(bd.glow, glow, false); put(bd.signs, signs, true); put(bd.shadows, shadowMat, true, 5); put(bd.lights, lightMat, true, 6);
  };
  if (th.lod && b.glow.idx.length > 6000) { patches(b.glow.squares(80), glow); b.glow = new Geo(); }   // fewer are not worth cutting up
  flush(b, group);
  // The distance versions of all cells share a mesh, size by size and cell by cell.
  let afar: THREE.Mesh | null = null;
  if (th.lod) {
    const all = new Geo(); cells.sort((p, q) => winding(p.box) - winding(q.box));
    b.far.forEach((set, i) => { for (const c of cells) { const f = set.get(c.key); if (f) c.far[i] = append(all, f); } set.clear(); });
    if (all.idx.length) { afar = new THREE.Mesh(own(all.build()), [solid]); afar.frustumCulled = afar.visible = false; group.add(afar); }
  }

  // loose balls: one draw call, but only the squares of floor that are in the picture
  const piles: { box: THREE.Box3; m: Float32Array; c: Float32Array }[] = []; let loose: THREE.InstancedMesh | null = null;
  if (balls.length) {
    const g = own(new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.55)), im = loose = own(new THREE.InstancedMesh(g, own(new THREE.MeshLambertMaterial()), balls.length)), m = new THREE.Matrix4();
    const squares = new Map<string, Ball[]>(); for (const o of balls) { const key = th.lod ? Math.floor(o.x / 9) + ',' + Math.floor(o.z / 9) : ''; let q = squares.get(key); if (!q) squares.set(key, q = []); q.push(o); }
    let i = 0;
    for (const q of squares.values()) {
      const p = { box: new THREE.Box3(), m: new Float32Array(q.length * 16), c: new Float32Array(q.length * 3) }; piles.push(p);
      q.forEach((o, j) => { m.makeScale(o.r, o.r, o.r).setPosition(o.x, o.y, o.z); m.toArray(p.m, j * 16); im.setMatrixAt(i, m); im.setColorAt(i++, col(o.c)); col(o.c).toArray(p.c, j * 3); p.box.expandByPoint(new THREE.Vector3(o.x, o.y, o.z)); }); p.box.expandByScalar(1);
    }
    im.computeBoundingSphere(); group.add(im);
  }
  // Themes with a distance version choose what to draw just before each picture, with the camera it is drawn with.
  const ball = new THREE.Sphere(), seen = new THREE.Frustum(), pv = new THREE.Matrix4(); let shown = '';
  // With every cart in the picture at once there is less left for the rest: `reach` then pulls the distances in, and lets them out again slowly.
  let reach = 1, gap = 2400;   // gap = so many needless indices are cheaper than another draw call
  const choose = (r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) => {
    const last = r.info.render.triangles, most = cam.aspect > 1 ? 122000 : 118000;   // the count is still that of the picture before
    if (last > most) reach = Math.max(0.42, reach - 0.08); else if (last < most - 20000) reach = Math.min(1, reach + 0.004);
    if (r.info.render.calls > 81) gap = Math.min(7500, gap + 1200); else if (r.info.render.calls < 72) gap = Math.max(2400, gap - 60);
    eye.setFromMatrixPosition(cam.matrixWorld); seen.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const at = th.hide ? track.project(eye.x, eye.z, nearest(eye)).s / L : 0;
    for (const c of cells) {
      const d = c.d = c.box.distanceToPoint(eye); c.on = d < th.far && seen.intersectsBox(c.box) && !th.hide?.(at, c.part);
      if (c.close ? d > th.lod! * reach + 3 : d < th.lod! * reach) c.close = !c.close;
      c.mesh.visible = c.on && c.close;
    }
    if (afar) {
      const g = afar.geometry; g.clearGroups();
      SIZES.forEach(({ to }, i) => runs(g, cells, gap, c => c.far[i], c => (c.on ? (c.close ? -1 : +(c.d < to * reach)) : 0)));
      afar.visible = g.groups.length > 0;
    }
    for (const { mesh, list } of patched) { mesh.geometry.clearGroups(); runs(mesh.geometry, list, gap, q => q.at, q => +(q.box.distanceToPoint(eye) < th.far * (0.4 + 0.6 * reach) && seen.intersectsBox(q.box))); mesh.visible = mesh.geometry.groups.length > 0; }
    for (const { im, m, c, r, to } of sifted) {
      const M = im.instanceMatrix.array as Float32Array, K = im.instanceColor?.array as Float32Array; ball.radius = r; let n = 0;
      for (let i = 0; i < m.length; i += 16) {
        ball.center.set(m[i + 12], m[i + 13], m[i + 14]); if (ball.center.distanceTo(eye) > to * reach || !seen.intersectsSphere(ball)) continue;
        for (let j = 0; j < 16; j++) M[n * 16 + j] = m[i + j];
        if (c) for (let j = 0; j < 3; j++) K[n * 3 + j] = c[i / 16 * 3 + j];
        n++;
      }
      im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; if (c) im.instanceColor!.needsUpdate = true;
    }
    if (!loose) return;
    const on = piles.map((p, i) => (p.box.distanceToPoint(eye) < Math.min(th.far, 130) && seen.intersectsBox(p.box) ? i : -1)).filter(i => i >= 0), key = on.join();
    if (key === shown) return; shown = key;
    let n = 0; for (const i of on) { const p = piles[i]; (loose.instanceMatrix.array as Float32Array).set(p.m, n * 16); (loose.instanceColor!.array as Float32Array).set(p.c, n * 3); n += p.c.length / 3; }
    loose.count = n; loose.visible = n > 0; loose.instanceMatrix.needsUpdate = loose.instanceColor!.needsUpdate = true;
  };
  if (th.lod) { // the scene calls this before it sorts out what to draw
    if (loose) (loose as THREE.InstancedMesh).frustumCulled = false; for (const c of cells) c.mesh.frustumCulled = false;
    const hook = (r: unknown, _s: unknown, cam: unknown) => choose(r as THREE.WebGLRenderer, cam as THREE.PerspectiveCamera);
    group.addEventListener('added', () => { group.parent!.onBeforeRender = hook as THREE.Object3D['onBeforeRender']; });
    group.addEventListener('removed', () => { shown = ''; });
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
  const parcels = own(furnitureBoxes(count, def.id));
  const flatDisc = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), haloTex = own(glowDisc(true));
  const haloMat = own(new THREE.MeshBasicMaterial({ map: haloTex, color: C.tomato, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));
  const halos = own(new THREE.InstancedMesh(flatDisc, haloMat, count)); halos.renderOrder = 6;
  halos.frustumCulled = false; group.add(...parcels.meshes, halos);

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
  for (const r of rings) pb.at(r.root.position.x, r.root.position.y, r.root.position.z, 0, () => { pb.cyl(0, 0.01, 0, 1.75, 1.65, 0.07, C.plum, 24, r.tilt); pb.lathe(0, 0.085, 0, [[1.6, 0], [1.28, 0]], 24, C.mint, r.tilt); pb.lathe(0, 0.085, 0, [[1.05, 0], [0, 0]], 20, C.cream, r.tilt); });
  flush(pb, group);
  const beamTex = own(texture(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.85)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false));
  const beams = own(new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1.5, 1.35, 2.2, 20, 1, true).translate(0, 1.1, 0)), own(new THREE.MeshBasicMaterial({ map: beamTex, color: C.mint, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })), Math.max(1, rings.length)));
  const hoops = own(new THREE.InstancedMesh(own(new THREE.TorusGeometry(1.32, 0.07, 5, 24).rotateX(Math.PI / 2)), own(new THREE.MeshBasicMaterial({ color: 0x3ed6a8 })), Math.max(1, rings.length)));
  beams.frustumCulled = hoops.frustumCulled = false; beams.renderOrder = 7; group.add(beams, hoops); if (rings.length) { sift(hoops, 1.5); sift(beams, 3); }

  const aisles = own(new AisleSigns(track, goodAisles(def), rings.map((r, i) => ({ x: r.root.position.x, y: r.root.position.y + r.spin.position.y + 2.2, z: r.root.position.z, paint: paintAt[i] })), PAINT, Math.min(115, th.far))); group.add(aisles.mesh);

  // light
  const hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]), sun = new THREE.DirectionalLight(th.sun[0], th.sun[1]);
  const mid = new THREE.Vector3((q.minX + q.maxX) / 2, 0, (q.minZ + q.maxZ) / 2);
  sun.target.position.copy(mid); sun.position.set(th.sun[2], th.sun[3], th.sun[4]).multiplyScalar(100).add(mid); group.add(hemi, sun, sun.target);

  const background = new THREE.Color(th.sky), sky = new THREE.Color(th.sky), night = new THREE.Color(0x0c0716), fog = { color: th.sky, near: th.near, far: th.far };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  let clock = 0, dark = -1;

  /** Sample under the camera on the right storey: the last one if it is still near, else a full search. */
  let last = -1;
  const nearest = (p: THREE.Vector3) => {
    const S = track.samples, cost = (i: number) => (S[i].x - p.x) ** 2 + (S[i].z - p.z) ** 2 + ((S[i].y + 4.5 - p.y) * 4) ** 2;
    let best = 1e18, bi = 0; const test = (i: number) => { const c = cost(i); if (c < best) { best = c; bi = i; } };
    if (last >= 0) for (let i = -12; i <= 12; i++) test((last + i + S.length) % S.length);
    if (best > 400) for (let i = 0; i < S.length; i++) test(i);
    return last = bi;
  };

  const view: WorldView = {
    group, background, fog,
    update(time, dt) {
      clock += dt; road.tick(clock, dt); kit.tick.forEach(f => f(clock, dt));
      if (!th.lod && !Number.isNaN(eye.y)) {
        const at = th.hide ? track.project(eye.x, eye.z, nearest(eye)).s / L : 0;
        for (const c of cells) { const o = c.mesh.geometry.boundingSphere!; c.mesh.visible = o.center.distanceTo(eye) - o.radius < th.far + 8 && !th.hide?.(at, c.part); }
      }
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
        parcels.set(i, M.compose(P, Q, S.setScalar(Math.max(1e-4, s))));
        const h = Math.max(1e-4, v * 3.1); halos.setMatrixAt(i, M.compose(P.set(bp.x, bp.y + 0.07, bp.z), boxTilt[i], S.set(h, 1, h)));
      }
      parcels.commit(); halos.instanceMatrix.needsUpdate = true;
      const seenFrom = Number.isNaN(eye.y) ? 0 : track.project(eye.x, eye.z, nearest(eye)).s;
      rings.forEach((r, i) => {
        r.pop += ((r.id ? 1 : 0) - r.pop) * Math.min(1, dt * 9); r.spin.rotation.y = clock * 1.4 + i; const base = r.spin.position.y, on = Math.max(1e-4, r.pop);
        for (const o of r.spin.children) o.position.y = Math.sin(clock * 2.2 + i) * 0.12;
        aisles.set(i, r.pop, track.delta(seenFrom, def.goods[i].u * L), eye);
        r.spin.scale.setScalar(on * 2.1); const c = r.root.position;
        beams.setMatrixAt(i, M.makeScale(on, on, on).setPosition(c.x, c.y + 0.08, c.z));
        hoops.setMatrixAt(i, M.makeScale(on, on, on).setPosition(c.x, c.y + base + 0.5 + Math.sin(clock * 1.8 + i) * 0.55, c.z));
      });
      aisles.commit(); beams.instanceMatrix.needsUpdate = hoops.instanceMatrix.needsUpdate = true;
    },
    setBoxes(a) { for (let i = 0; i < count; i++) { const on = a[i] ?? true; if (alive[i] && !on) parcels.burst(i); alive[i] = on; } },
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
      hemi.intensity = th.hemi[2] * (1 - 0.68 * v); sun.intensity = th.sun[1] * (1 - 0.8 * v);
      glow.color.setScalar(1 - 0.8 * v); signs.color.setScalar(1 - 0.78 * v); ceilMat?.color.setScalar(1 - 0.92 * v); for (const m of lamps) m.color.setScalar(1 - 0.92 * v); lightMat.opacity = 0.55 * (1 - 0.8 * v);
      road.boostMat.color.setScalar(1 - 0.25 * v);
      background.copy(sky).lerp(night, v * 0.92); fog.color = background.getHex();
    },
    dispose() {
      for (const x of trash) x.dispose();
      const done = new Set<{ dispose(): void }>();
      for (const r of rings) for (const o of r.cache.values()) o.removeFromParent(); // goodMesh shares its geometry with the carts
      group.traverse(o => { const m = o as THREE.Mesh; if (m.geometry && !done.has(m.geometry)) { done.add(m.geometry); m.geometry.dispose(); } const mt = m.material as THREE.Material | THREE.Material[] | undefined; for (const q of mt ? [mt].flat() : []) q.dispose(); });
      group.clear(); group.removeFromParent();
    },
  };
  view.setDark(0); view.update(0, 0);
  return view;
}
