/** Everything that follows the road: surface, walls, markings, features, signs before bends, start gantry. */
import * as THREE from 'three';
import type { Feature } from '../../shared/types';
import { wrap, type Track } from '../../sim/track';
import { C, Geo, col, css, mix, rr, texture, type Atlas, type Builder, type Ctx2D, type Placer, type Rnd } from './kit';

export interface Tex { size: number; draw: (c: Ctx2D, w: number, h: number) => void; px?: number; /** Width in pixels when it is not square. */ pw?: number;
  /** A road surface that is a column of a shared picture: from u part[0] in the middle of the road to part[1] at its edge, mirrored on the other side. */ sheet?: Tex; part?: [number, number];
  /** For `surface`: printed on top of the road, this many steps up, and where the picture is transparent the floor shows. */ over?: number;
  /** For `surface`: a finished picture to use as it is. */ image?: HTMLCanvasElement }
export interface Theme {
  sky: number; near: number; far: number;
  hemi: [number, number, number]; sun: [number, number, number, number, number]; // colour, intensity, direction
  floor: Tex; road: Tex; shoulder: Tex;
  edge: number; arrow: number; curb: [number, number];
  wall: { profile: [number, number][]; colors: number[]; seg: number };
  slab: number; pillar: number;
  slip: 'ice' | 'gravy'; slow: 'rug' | 'balls';
  shadow: number;                    // strength of contact shadows
  ceiling?: { y: number; tex: Tex };
  stickers: [number, string][];      // text on the floor at u
  zones?: Zone[];                    // the look changes along the lap; in order, each from u until the next one
  storeys?: boolean;                 // floors above each other: decor only minds the road on its own floor
  deck?: (x: number, z: number, y: number) => boolean; // true = a floor slab already carries the road here
  part?: (x: number, y: number, z: number) => string;  // names parts of the building ...
  hide?: (u: number, part: string) => boolean;         // ... that cannot be seen from u
  spot?: number;                     // colour of the light projected around the floor arrows
  /** Outdoor and other wide views: cells further away than this are drawn in a cheaper version and everything outside the picture is left out cell by cell. */
  lod?: number;
  cell?: number;                     // side of those cells, 48 unless said otherwise
  /** Metres between the small arrow boards in a bend, 6.5 unless said otherwise. */
  rows?: number;
  /** Something of the theme's own instead of the arrow boards, dir +1 = points right. A theme uses one of these three. */
  mark?: (k: Kit, s: number, dir: number) => boolean;                                                     // small ones, drawn in place; false = the plain board
  marks?: (k: Kit, m: { x: number; y: number; z: number; ry: number; dir: number; s: number }) => void;   // small ones, places itself
  bend?(k: Kit, dir: number, big: boolean, i: number): void;                                              // small and big, drawn in place
  /** Takes its floor before the people and the gags do: landmarks and scenes that must be seen. */
  first?: (k: Kit) => void;
  decorate(k: Kit): void;
}
/** Look of the road from u on. */
export interface Zone { u: number; road: Tex; shoulder: Tex; edge: number; arrow: number; curb: [number, number]; wall: Theme['wall']; spot?: number }
export interface Ball { x: number; y: number; z: number; r: number; c: number }
export interface Kit { track: Track; b: Builder; a: Atlas; rnd: Rnd; place: Placer; balls: Ball[]; group: THREE.Group; tick: ((time: number, dt: number) => void)[]; top: number;
  /** Where the player's camera was in the last picture; y is NaN before the first one. */ eye: THREE.Vector3; /** Colour of everything that shines by itself, darker when somebody turns the lights out. */ light: THREE.Color; /** Distances where something is printed on the floor. */ mats: number[];
  /** Lets the cleaners and customers in: call it when the floors and the landmarks have their places. */ crew(): void;
  /** Static things of a theme's own in one mesh, cut into squares of floor so that those outside the picture are left out. Only with `lod`. */ patches(squares: Geo[], mat: THREE.Material): THREE.Mesh;
  /** Leaves out instances outside the picture; radius is that of the biggest one, `to` how far away they are drawn. Only with `lod`. */ sift(im: THREE.InstancedMesh, radius: number, to?: number): void;
  surface(geo: Geo, tex: Tex, glow?: boolean): void } // a floor or ceiling of its own
export interface Layer { geo: Geo; mat: THREE.Material; order?: number; uv?: boolean }

type F<K extends Feature['kind']> = Extract<Feature, { kind: K }>;
export const BALL_COLORS = [C.tomato, C.mint, C.violet, C.mustard, C.coral, C.cream];

export function buildRoad(k: Kit, th: Theme) {
  const { track, b, a, place } = k, def = track.def, L = track.length, S = track.samples;
  const feats = <K extends Feature['kind']>(kind: K) => def.features.filter(f => f.kind === kind) as F<K>[];
  const layers: Layer[] = [], disposables: { dispose(): void }[] = [], ticks: ((t: number, dt: number) => void)[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x; };
  const layer = (mat: THREE.Material, order = 0, uv = true) => { const l: Layer = { geo: new Geo(), mat: own(mat), order, uv }; layers.push(l); return l.geo; };
  const lift = (n: number) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 });
  const mapped = (t: Tex, n: number) => {
    const m = own(texture(t.pw ?? t.px ?? 512, t.px ?? 512, t.draw));
    return new THREE.MeshLambertMaterial({ map: m, vertexColors: true, ...lift(n) });
  };
  const white = col(0xffffff);

  /** Strip along the road between two lateral offsets. */
  const strip = (g: Geo, s0: number, len: number, dl: (s: number) => number, dr: (s: number) => number, y: (a: number, d: number) => number,
    c: THREE.Color, uv: (a: number, d: number, t: number) => [number, number], step = 1, cols = 1) => {
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      const al = i / n * len, f = track.at(s0 + al), l = dl(s0 + al), r = dr(s0 + al);
      for (let j = 0; j <= cols; j++) {
        const t = j / cols, d = l + (r - l) * t, q = uv(al, d, t);
        const v = g.v(f.x + f.rx * d, f.y + y(al, d), f.z + f.rz * d, 0, 1, 0, c, 1, q[0], q[1]);
        if (i < n && j < cols) { g.tri(v, v + 1, v + cols + 1); g.tri(v + 1, v + cols + 2, v + cols + 1); }
      }
    }
  };
  /** Keep offsets from folding over themselves on the inside of tight bends. */
  const safe = (c: { k: number }, d: number) => (d * c.k > 0.96 ? 0.96 / c.k : d);

  // ---- zones ----
  const zones: Zone[] = th.zones ?? [{ u: 0, road: th.road, shoulder: th.shoulder, edge: th.edge, arrow: th.arrow, curb: th.curb, wall: th.wall, spot: th.spot }];
  const zoneAt = (s: number) => { const u = wrap(s, L) / L; let z = zones[zones.length - 1]; for (const q of zones) if (q.u <= u) z = q; return z; };
  const spans = zones.map((z, i) => ({ z, s: z.u * L, len: (i + 1 < zones.length ? zones[i + 1].u : zones[0].u + 1) * L - z.u * L }));

  // ---- surface ----
  const sheets = new Map<Tex, Geo>(), sheet = (t: Tex) => { let g = sheets.get(t); if (!g) sheets.set(t, g = layer(mapped(t, 1), 1)); return g; };
  const reps = (t: Tex) => Math.max(1, Math.round(L / t.size)) / L;
  for (const { z, s: s0, len } of spans) {
    const part = z.road.part;
    strip(sheet(z.road.sheet ?? z.road), s0, len, s => safe(track.at(s), -track.at(s).w), s => safe(track.at(s), track.at(s).w), () => 0, white, (al, d, t) => [part ? part[0] + (part[1] - part[0]) * Math.abs(t * 2 - 1) : d / z.road.size, al * reps(z.road)], 1.5, 2);
    for (const side of [-1, 1]) {
      const inner = (s: number) => { const f = track.at(s); return safe(f, side * f.w); };
      const outer = (s: number) => { const f = track.at(s); return safe(f, side * (f.w + (side > 0 ? f.sr : f.sl) + 0.05)); };
      strip(sheet(z.shoulder), s0, len, side < 0 ? outer : inner, side < 0 ? inner : outer, () => 0, white, (al, d) => [d / z.shoulder.size, al * reps(z.shoulder)], 1.5);
    }
  }

  // ---- paint ----
  const paint = layer(new THREE.MeshLambertMaterial({ vertexColors: true, ...lift(3) }), 2, false);
  const zero: (a: number, d: number, t: number) => [number, number] = () => [0, 0];
  const line = (s0: number, len: number, d0: (w: number) => number, d1: (w: number) => number, c: number, y = 0.012, step = 1.5) =>
    strip(paint, s0, len, s => d0(track.at(s).w), s => d1(track.at(s).w), () => y, col(c), zero, step);
  for (const side of [-1, 1]) {
    const e = (o: number) => (w: number) => side * (w - o);
    for (const q of spans) line(q.s, q.len, side > 0 ? e(0.42) : e(0.08), side > 0 ? e(0.08) : e(0.42), q.z.edge);
    // striped kerb where the road bends
    for (let s = 0; s < L; s += 2) if (Math.abs(track.at(s + 1).k) > 1 / 45) {
      const i0 = (w: number) => side * (w - 0.08), i1 = (w: number) => side * (w + 0.62);
      line(s, 2, side > 0 ? i0 : i1, side > 0 ? i1 : i0, zoneAt(s).curb[Math.floor(s / 2) % 2], 0.03, 1);
    }
  }
  if (spans.length > 1) for (const q of spans) { line(q.s - 0.35, 0.7, w => -w, w => w, C.steel, 0.02, 1); line(q.s - 0.12, 0.24, w => -w, w => w, C.plum, 0.026, 1); } // metal strip between two floors
  // busy = distances where floor paint would collide with something
  const bend = (s: number) => { let q = 0; for (let i = -10; i <= 10; i += 2) q += track.at(s + i).k; return q / 11; };
  const busy = (s: number, pad: number) => {
    for (const f of def.features) {
      const s0 = f.u * L, len = 'len' in f ? f.len : 3;
      if (wrap(s - s0 + pad, L) < len + pad * 2) return true;
    }
    return wrap(s + pad, L) < pad * 2 || def.boxes.some(u => Math.abs(track.delta(u * L, s)) < pad) || th.stickers.some(q => Math.abs(track.delta(q[0] * L, s)) < pad + 2);
  };
  const arrowShape = [[-2.1, -0.42], [0.2, -0.42], [0.2, -1.25], [2.3, 0], [0.2, 1.25], [0.2, 0.42], [-2.1, 0.42], [-1.6, 0]];
  const arrowTris = THREE.ShapeUtils.triangulateShape(arrowShape.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (let i = 0, n = Math.round(L / 15); i < n; i++) {
    const s = (i + 0.5) / n * L;
    if (busy(s, 4.5)) continue;
    const v = arrowShape.map(p => { const f = track.at(s + p[0]); return paint.v(f.x + f.rx * p[1], f.y + 0.015, f.z + f.rz * p[1], 0, 1, 0, col(zoneAt(s).arrow)); });
    const lamp = zoneAt(s).spot, fa = track.at(s); if (lamp) b.at(fa.x, fa.y, fa.z, fa.h, () => b.pool(0, 0, 3.6, lamp, 0.3, 0.05));
    for (const t of arrowTris) {
      const [A, B, D] = t.map(q => arrowShape[q]), up = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
      up < 0 ? paint.tri(v[t[0]], v[t[1]], v[t[2]]) : paint.tri(v[t[0]], v[t[2]], v[t[1]]);
    }
  }
  for (const [u, text] of th.stickers) { // printed floor mats
    const r = a.board(text, C.plum, C.cream, 512, 160, C.tomato);
    strip(b.signs, u * L - 2.6, 5.2, () => -4.4, () => 4.4, () => 0.035, white, (al, _d, t) => [r.u0 + (r.u1 - r.u0) * t, r.v0 + (r.v1 - r.v0) * al / 5.2], 0.7, 2);
  }
  // start line: chequered till-receipt band
  {
    const w = S[0].w, n = Math.round(w * 2 / 0.95), q = w * 2 / n;
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) line(-1.4 + r * 0.95, 0.95, () => -w + i * q, () => -w + (i + 1) * q, (i + r) % 2 ? C.plum : C.cream, 0.02, 1);
    line(-1.8, 0.4, x => -x, x => x, C.tomato, 0.02); line(1.45, 0.4, x => -x, x => x, C.tomato, 0.02);
  }

  // ---- low walls and the deck under raised parts ----
  const wallMat = own(new THREE.MeshLambertMaterial({ vertexColors: true })), wall: Layer = { geo: new Geo(), mat: wallMat }; layers.push(wall);
  const wallOut = Math.max(...zones.map(z => z.wall.profile[z.wall.profile.length - 1][0])), g = wall.geo, n2 = Math.round(L / 1.5), dark = col(mix(th.slab, C.dark, 0.35)), slab = col(th.slab);
  const normals = new Map(zones.map(z => { const pr = z.wall.profile; return [z.wall, pr.map((_, i) => {
    let x = 0, y = 0;
    for (const j of [i - 1, i]) if (j >= 0 && j < pr.length - 1) { const dx = pr[j + 1][0] - pr[j][0], dy = pr[j + 1][1] - pr[j][1], l = Math.hypot(dx, dy) || 1; x -= dy / l; y += dx / l; }
    const l = Math.hypot(x, y) || 1; return [x / l, y / l];
  })]; }));
  for (const side of [-1, 1]) for (let i = 0; i < n2; i++) {
    const s0 = i / n2 * L, s1 = (i + 1) / n2 * L, F0 = track.at(s0), F1 = track.at(s1), tw = zoneAt((s0 + s1) / 2).wall, pr = tw.profile, pn = normals.get(tw)!, c = col(tw.colors[Math.floor(i / tw.seg) % tw.colors.length]);
    const pt = (f: typeof F0, j: number) => {
      const o = safe(f, side * (f.w + (side > 0 ? f.sr : f.sl) + pr[j][0])), k = 0.6 + 0.4 * Math.min(1, pr[j][1] / 0.6);
      return g.v(f.x + f.rx * o, f.y + pr[j][1], f.z + f.rz * o, f.rx * side * pn[j][0], pn[j][1], f.rz * side * pn[j][0], c, k);
    };
    const A = pr.map((_, j) => pt(F0, j)), B = pr.map((_, j) => pt(F1, j));
    for (let j = 0; j < pr.length - 1; j++) side > 0
      ? (g.tri(A[j], A[j + 1], B[j]), g.tri(A[j + 1], B[j + 1], B[j])) : (g.tri(A[j], B[j], A[j + 1]), g.tri(A[j + 1], B[j], B[j + 1]));
    if (Math.max(F0.y, F1.y) > 0.02 && !(th.deck?.(F0.x, F0.z, F0.y) && th.deck(F1.x, F1.z, F1.y))) {
      const ow = pr[pr.length - 1][0] + 0.02, bot = (f: typeof F0) => (f.y < 1.6 ? -0.05 : f.y - 0.5);
      const e = (f: typeof F0) => safe(f, side * (f.w + (side > 0 ? f.sr : f.sl) + ow)), o0 = e(F0), o1 = e(F1), nx = F0.rx * side, nz = F0.rz * side;
      const q = [g.v(F0.x + F0.rx * o0, F0.y + 0.04, F0.z + F0.rz * o0, nx, 0, nz, slab), g.v(F0.x + F0.rx * o0, bot(F0), F0.z + F0.rz * o0, nx, 0, nz, dark),
        g.v(F1.x + F1.rx * o1, F1.y + 0.04, F1.z + F1.rz * o1, nx, 0, nz, slab), g.v(F1.x + F1.rx * o1, bot(F1), F1.z + F1.rz * o1, nx, 0, nz, dark)];
      side > 0 ? (g.tri(q[0], q[1], q[2]), g.tri(q[1], q[3], q[2])) : (g.tri(q[0], q[2], q[1]), g.tri(q[1], q[2], q[3]));
      if (side > 0 && Math.min(F0.y, F1.y) > 1.5) { // underside
        const m0 = safe(F0, -(F0.w + F0.sl + ow)), m1 = safe(F1, -(F1.w + F1.sl + ow));
        const u = [[F0, o0], [F0, m0], [F1, o1], [F1, m1]].map(([f, o]) => { const h = f as typeof F0, d = o as number; return g.v(h.x + h.rx * d, bot(h), h.z + h.rz * d, 0, -1, 0, slab, 1.35); });
        g.tri(u[0], u[1], u[2]); g.tri(u[1], u[3], u[2]);
      }
    }
  }
  for (let i = 0, n = Math.round(L / 11); i < n; i++) { // pillars stand outside the deck, never on a road below
    const f = track.at(i / n * L);
    if (f.y < 2.2 || th.deck?.(f.x, f.z, f.y)) continue;
    const ok = [-1, 1].map(side => {
      const o = side * (f.w + (side > 0 ? f.sr : f.sl) + 0.95), x = f.x + f.rx * o, z = f.z + f.rz * o;
      if (!place.take(x, z, f.h, 1.1, 1.1, 0.1)) return false;
      b.at(x, 0, z, f.h, () => { b.cyl(0, 0, 0, 0.62, 0.5, 0.35, C.plum, 10); b.cyl(0, 0.3, 0, 0.36, 0.36, f.y - 0.5, th.pillar, 10); b.cyl(0, f.y - 0.75, 0, 0.36, 0.6, 0.4, C.plum, 10); b.shadow(0, 0, 2.2, 2.2); });
      return true;
    });
    if (ok[0] && ok[1]) b.at(f.x, 0, f.z, f.h, () => b.box((f.sl - f.sr) / 2, f.y - 0.86, 0, 2 * f.w + f.sl + f.sr + 1.8, 0.36, 0.5, th.pillar));
  }

  // ---- boost pads ----
  const boost = own(texture(256, 256, (c, w, h) => {
    c.fillStyle = css(C.plum); c.fillRect(0, 0, w, h);
    const chev = (y: number, colr: string, lw: number) => { c.strokeStyle = colr; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(46, y + 62); c.lineTo(w / 2, y - 22); c.lineTo(w - 46, y + 62); c.stroke(); };
    for (const o of [-h, 0, h]) { chev(h / 2 + o - 10, '#1d8f73', 92); chev(h / 2 + o - 18, css(C.mint), 72); chev(h / 2 + o - 24, '#d9fff0', 26); }
  }));
  const boostMat = new THREE.MeshBasicMaterial({ map: boost, ...lift(6) }), boostGeo = layer(boostMat, 3);
  for (const f of feats('boost')) {
    const s0 = f.u * L - 2.8, d = (s: number) => f.d * track.at(s).w;
    line(s0 - 0.22, 6.04, () => d(f.u * L) - 2.12, () => d(f.u * L) + 2.12, 0xd9fff0, 0.03, 1);
    strip(boostGeo, s0, 5.6, s => d(s) - 1.9, s => d(s) + 1.9, () => 0.045, white, (al, _d, t) => [t, al / 1.87], 0.8);
    const p = track.pos(f.u * L, f.d * track.at(f.u * L).w);
    b.at(p.x, track.at(f.u * L).y, p.z, p.h, () => b.pool(0, 0, 5, C.mint, 0.5, 0.06));
  }
  ticks.push((t) => { boost.offset.y = -((t * 1.9) % 1 + 1) % 1; });

  // ---- slippery puddles ----
  if (feats('slip').length) {
    const t = own(texture(512, 1024, (c, w, h) => {
      const ice = th.slip === 'ice', blob = (inset: number) => {
        c.beginPath();
        for (let i = 0; i <= 80; i++) {
          const q = i / 80 * Math.PI * 2, sx = Math.sin(q), cy = Math.cos(q), pw = (v: number) => Math.sign(v) * Math.abs(v) ** 0.42, wob = 1 - inset - 0.025 * (1 + Math.sin(q * 7) * Math.cos(q * 3));
          c.lineTo(w / 2 + pw(sx) * w / 2 * wob, h / 2 + pw(cy) * h / 2 * wob);
        }
        c.closePath();
      };
      c.clearRect(0, 0, w, h);
      blob(0); c.fillStyle = ice ? 'rgba(255,255,255,.95)' : '#6d3416'; c.fill();
      blob(0.035); c.fillStyle = ice ? '#8fd6ee' : '#9a5126'; c.fill();
      blob(0.12); c.fillStyle = ice ? '#a9e6f6' : '#ad6231'; c.fill();
      c.save(); blob(0.05); c.clip(); c.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const y = (i + 0.5) / 9 * h; c.strokeStyle = ice ? 'rgba(255,255,255,.75)' : 'rgba(255,225,180,.55)'; c.lineWidth = i % 2 ? 10 : 22; c.beginPath(); c.moveTo(w * (0.16 + (i * 0.37 % 0.4)), y + 40); c.lineTo(w * (0.36 + (i * 0.37 % 0.4)), y - 30); c.stroke(); }
      if (ice) { c.strokeStyle = 'rgba(60,120,170,.45)'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { let x = w * ((i * 0.31) % 1), y = h * (i / 6); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += ((i * 7 + j * 5) % 9 - 4) * 16; y += 34; c.lineTo(x, y); } c.stroke(); } }
      else { c.fillStyle = 'rgba(255,240,215,.5)'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(w * ((i * 0.37) % 1), h * ((i * 0.23) % 1), 6 + i % 4 * 5, 0, 7); c.fill(); } }
      c.restore();
    }, false));
    const sg = layer(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, emissive: th.slip === 'ice' ? 0x24506a : 0x2a1206, ...lift(4) }), 4);
    for (const f of feats('slip')) strip(sg, f.u * L, f.len, s => f.d * track.at(s).w - f.width / 2, s => f.d * track.at(s).w + f.width / 2, () => 0.03, white, (al, _d, q) => [q, al / f.len], 1);
  }

  // ---- thick rugs and ball pits ----
  if (th.slow === 'rug' && feats('slow').length) {
    const t = own(texture(512, 1024, (c, w, h) => {
      c.fillStyle = css(C.plum); c.fillRect(0, 0, w, h);
      c.fillStyle = css(C.violet); rr(c, 34, 34, w - 68, h - 68, 40); c.fill();
      c.fillStyle = '#7a4fe0'; rr(c, 70, 70, w - 140, h - 140, 30); c.fill();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { // big soft petals
        const x = w * (0.3 + j * 0.4), y = h * (0.17 + i * 0.22);
        for (let q = 0; q < 6; q++) { c.fillStyle = css((i + j) % 2 ? C.coral : C.cream); c.beginPath(); c.arc(x + Math.cos(q * 1.047) * 38, y + Math.sin(q * 1.047) * 38, 26, 0, 7); c.fill(); }
        c.fillStyle = css(C.mustard); c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill();
      }
      for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(20,0,40,.13)'; c.fillRect((i * 97.3) % w, (i * 61.7) % h, 3, 9); }
    }, false));
    const rg = layer(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, ...lift(4) }), 3);
    for (const f of feats('slow')) {
      const d = (s: number) => f.d * track.at(s).w, hw = f.width / 2;
      strip(rg, f.u * L, f.len, s => d(s) - hw, s => d(s) + hw, () => 0.11, white, (al, _d, q) => [q, al / f.len], 1);
      for (const sd of [-1, 1]) strip(rg, f.u * L, f.len, s => d(s) + sd * hw, s => d(s) + sd * (hw + 0.1), (_a, q) => (Math.abs(q - d(f.u * L)) > hw + 0.05 ? 0 : 0.11), white, (al) => [0.01, al / f.len], 1);
      for (const e of [0, f.len]) for (let i = 0; i < f.width / 0.36; i++) { // fringe
        const p = track.pos(f.u * L + e + (e ? 0.22 : -0.22), d(f.u * L + e) - hw + 0.18 + i * 0.36);
        b.at(p.x, p.y, p.z, p.h, () => b.box(0, 0.02, 0, 0.17, 0.07, 0.5, C.cream));
      }
    }
  }
  if (th.slow === 'balls') for (const f of feats('slow')) {
    const d = (s: number) => f.d * track.at(s).w, hw = f.width / 2, gap = 0.55;
    line(f.u * L, f.len, () => d(f.u * L) - hw, () => d(f.u * L) + hw, C.plum, 0.03);
    for (let i = 0; i < f.len / gap; i++) for (let j = 0; j < f.width / gap; j++) {
      const s = f.u * L + 0.3 + i * gap, q = -hw + 0.3 + (j + (i % 2) / 2) * gap;
      if (q > hw - 0.15 || s > f.u * L + f.len - 0.15) continue;
      const p = track.pos(s, d(s) + q);
      k.balls.push({ x: p.x, y: p.y + 0.02 + k.rnd() * 0.12, z: p.z, r: 0.33, c: k.rnd.pick(BALL_COLORS) });
    }
    for (const sd of [-1, 1]) for (let i = 0; i < f.len; i += 2) { // foam rim, flush with the pit
      const s = f.u * L + i + 1, p = track.pos(s, d(s) + sd * hw); b.at(p.x, p.y, p.z, p.h, () => b.box(0, 0, 0, 0.3, 0.2, 2.02, i % 4 ? C.cream : C.tomato, { b: 0.06 }));
    }
  }

  // ---- conveyor belts ----
  for (const push of new Set(feats('belt').map(f => f.push))) {
    const t = own(texture(256, 256, (c, w, h) => {
      c.fillStyle = push > 0 ? '#2b3a44' : '#4a2030'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 12);
      c.strokeStyle = css(push > 0 ? C.mint : C.tomato); c.lineWidth = 30; c.lineCap = c.lineJoin = 'round';
      const m = push > 0 ? -1 : 1; c.beginPath(); c.moveTo(62, h / 2 - 34 * m); c.lineTo(w / 2, h / 2 + 34 * m); c.lineTo(w - 62, h / 2 - 34 * m); c.stroke();
    }));
    const bg = layer(new THREE.MeshLambertMaterial({ map: t, emissive: 0x222222, emissiveMap: t, ...lift(4) }), 3);
    for (const f of feats('belt')) if (f.push === push) {
      const d = (s: number) => f.d * track.at(s).w, hw = f.width / 2;
      strip(bg, f.u * L, f.len, s => d(s) - hw, s => d(s) + hw, () => 0.05, white, (al, _d, q) => [q, al / 2.75], 1);
      for (const sd of [-1, 1]) for (let i = 0; i < f.len; i += 2) { const s = f.u * L + i + 1, p = track.pos(s, d(s) + sd * hw); b.at(p.x, p.y, p.z, p.h, () => b.box(0, 0, 0, 0.22, 0.13, 2.04, C.steel)); }
      for (const e of [0, f.len]) { const p = track.pos(f.u * L + e, d(f.u * L + e)); b.at(p.x, p.y, p.z, p.h, () => b.box(0, 0, 0, f.width + 0.2, 0.1, 0.5, C.mustard)); }
    }
    ticks.push(time => { t.offset.y = -(((time * push / 2.75) % 1) + 1) % 1; });
  }

  // ---- ramps built from flat packs ----
  if (feats('ramp').length) {
    const t = own(texture(512, 512, (c, w, h) => {
      c.fillStyle = '#d9ad7c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c08f5c'; for (let i = 1; i < 4; i++) c.fillRect(0, i * h / 4 - 4, w, 8);
      c.fillStyle = css(C.tomato); c.fillRect(0, 0, 34, h); c.fillRect(w - 34, 0, 34, h); c.fillRect(0, 0, w, 40);
      c.fillStyle = css(C.cream); for (let i = 0; i < 16; i += 2) { c.fillRect(0, i * 32, 34, 32); c.fillRect(w - 34, i * 32, 34, 32); c.fillRect(i * 32, 0, 32, 40); }
      c.strokeStyle = css(C.plum); c.lineWidth = 44; c.lineCap = c.lineJoin = 'round';
      for (const y of [150, 270, 390]) { c.beginPath(); c.moveTo(w / 2 - 110, y + 44); c.lineTo(w / 2, y - 34); c.lineTo(w / 2 + 110, y + 44); c.stroke(); }
    }, false));
    const rg = layer(new THREE.MeshLambertMaterial({ map: t, emissive: 0x33261a, side: THREE.DoubleSide, vertexColors: true }), 0);
    const label = a.rect('flatside', 384, 48, (c, w, h) => { c.fillStyle = '#c9955f'; c.fillRect(-2, -2, w + 4, h + 4); c.fillStyle = css(C.plum); fitSide(c, 'PLATTAN  ↑  DENNA SIDA UPP', w, h); });
    for (const f of feats('ramp')) {
      const s0 = f.u * L, d = (s: number) => f.d * track.at(s).w, hw = f.width / 2;
      strip(rg, s0, f.len, s => d(s) - hw, s => d(s) + hw, al => f.h * al / f.len + 0.03, white, (al, _d, q) => [q, al / f.len], 1, 2);
      const m = 5, lh = f.h / m;
      for (let j = 0; j < m; j++) {
        const from = (j + 1) / m * f.len - 0.25, len = Math.max(0.35, f.len - from), s = s0 + from + len / 2, p = track.at(s), q = d(s);
        b.at(p.x + p.rx * q, p.y, p.z + p.rz * q, p.h, () => {
          const inset = 0.06 + (j % 2) * 0.1;
          b.box(0, j * lh, 0, f.width - inset, lh - 0.04, len, j % 2 ? 0xb98655 : C.kraft, { b: 0.03 });
          for (const sd of [-1, 1]) if (len > 1.5) b.sign(sd * (f.width - inset + 0.03) / 2, (j + 0.5) * lh, 0, Math.min(len * 0.8, lh * 7), lh * 0.8, label, { ry: sd * Math.PI / 2, k: 0.85 });
          b.sign(0, (j + 0.5) * lh, len / 2 + 0.01, Math.min(f.width * 0.8, lh * 7), lh * 0.8, label, { k: 0.7 });
        });
      }
      const e = track.pos(s0 + f.len + 2.5, d(s0)); b.at(e.x, track.at(s0 + f.len).y, e.z, e.h, () => b.shadow(0, -1, f.width, 4));
    }
  }

  // ---- lanes where something crosses ----
  for (const f of feats('mover')) {
    const s = f.u * L, w = track.at(s).w, e = Math.min(w, f.amp * w + f.r);
    for (const o of [-f.r - 0.35, f.r]) for (let i = 0, n = Math.floor(e * 2 / 1.1); i < n; i++) line(s + o, 0.35, () => -e + i * 1.1, () => -e + i * 1.1 + 0.7, i % 2 ? C.tomato : C.cream, 0.02, 1);
  }

  // ---- arrow boards around sharp bends ----
  const runs: { a: number; len: number; dir: number; ang: number }[] = [];
  let start = 0; while (start < L && Math.abs(bend(start)) > 1 / 62) start += 2;
  for (let s = 0, cur: (typeof runs)[0] | null = null; s <= L; s += 2) {
    const kk = bend(start + s), on = Math.abs(kk) > 1 / 62 && s < L;
    if (on && cur && cur.dir === Math.sign(kk)) { cur.len += 2; cur.ang += Math.abs(kk) * 2; }
    else if (on) runs.push(cur = { a: start + s, len: 2, dir: Math.sign(kk), ang: Math.abs(kk) * 2 });
    else cur = null;
  }
  for (const r of runs) {
    if (r.ang < 0.55) continue;
    const side = -r.dir, big = a.arrow(r.dir, C.tomato, C.cream);
    for (let s = r.a + 2; s < r.a + r.len * 0.8; s += th.rows ?? 6.5) {
      const f = track.at(s), o = side * (f.w + (side > 0 ? f.sr : f.sl) + Math.max(1.35, wallOut + 0.4)), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(-f.tx - side * f.rx * 0.55, -f.tz - side * f.rz * 0.55);
      if (!place.take(x, z, ry, 1.7, 0.3, 0.05, th.storeys ? f.y : undefined)) continue;
      if (th.marks) { th.marks(k, { x, y: f.y, z, ry, dir: r.dir, s }); continue; }
      b.at(x, f.y, z, ry, () => { if (th.bend) return th.bend(k, r.dir, false, Math.round((s - r.a) / 6.5)); if (th.mark?.(k, s, r.dir)) return; b.box(0, 0, -0.08, 0.16, 1, 0.12, C.plum); b.box(0, 0.75, -0.05, 1.75, 1.75, 0.16, C.plum, { b: 0.05 }); b.sign(0, 1.625, 0.03, 1.5, 1.5, a.arrow(r.dir, C.cream, C.tomato)); });
    }
    const s = r.a - 17, f = track.at(s), o = side * (f.w + (side > 0 ? f.sr : f.sl) + 1.7), x = f.x + f.rx * o, z = f.z + f.rz * o, ry = Math.atan2(-f.tx - side * f.rx * 0.2, -f.tz - side * f.rz * 0.2);
    if (place.take(x, z, ry, 2.6, 0.6, 0.2, th.storeys ? f.y : undefined)) b.at(x, f.y, z, ry, () => {
      if (th.bend) return th.bend(k, r.dir, true, 0);
      for (const q of [-0.9, 0.9]) b.cyl(q, 0, -0.1, 0.09, 0.09, 2.2, C.plum, 6);
      b.box(0, 1.9, -0.1, 2.9, 2.9, 0.22, C.cream, { b: 0.08 }); b.box(0, 2.05, -0.24, 2.6, 2.6, 0.08, C.plum, { b: 0 }); b.sign(0, 3.35, 0.03, 2.5, 2.5, big); b.shadow(0, 0, 2.6, 0.8);
    });
  }

  // ---- start gantry: a giant till ----
  {
    const f = S[0], hw = f.w + Math.max(f.sl, f.sr) + 1.7, y0 = 7;
    for (const side of [-1, 1]) place.take(f.x + f.rx * side * hw, f.z + f.rz * side * hw, f.h, 2.6, 6.4, 0.1);
    b.at(f.x, f.y, f.z, f.h + Math.PI, () => { // front faces the oncoming karts
      const name = a.rect('storeName', 1024, 176, (c, w, h) => {
        c.fillStyle = css(C.tomato); c.fillRect(-2, -2, w + 4, h + 4);
        c.fillStyle = css(C.cream); c.font = `900 122px ${FONTS}`; c.fillText('STORA LAGOM', w / 2, h * 0.55, w - 80);
      });
      const kassa = a.rect('kassaRow', 1024, 72, (c, w, h) => {
        c.fillStyle = css(C.plum); c.fillRect(-2, -2, w + 4, h + 4);
        c.fillStyle = css(C.mint); c.font = `900 42px ${FONTS}`; c.fillText('KASSA 1–8  ·  START OCH MÅL  ·  SLADDREA', w / 2, h * 0.55, w - 40);
      });
      for (const side of [-1, 1]) {
        const x = side * hw;
        b.shadow(x, 0, 2.6, 6.4);
        b.box(x, 0, 0, 1.9, 1.05, 5.8, C.cream); b.box(x, 1.05, 0, 2.1, 0.16, 6, C.plum); // counter with belt
        b.box(x - side * 0.1, 1.2, 1, 1.1, 0.08, 3.4, 0x2b3a44);
        for (let i = 0; i < 4; i++) b.box(x - side * 0.1, 1.28, 0 + i * 0.75, 0.5 + (i % 2) * 0.2, 0.35 + (i * 0.37 % 0.4), 0.45, [C.kraft, C.mint, C.coral, C.violet][i]);
        b.box(x + side * 0.4, 1.2, -1.4, 0.9, 0.25, 0.8, C.plum); b.box(x + side * 0.4, 1.4, -1.55, 0.8, 0.75, 0.14, C.plum, { rx: -0.25 }); b.box(x + side * 0.4, 1.5, -1.44, 0.64, 0.5, 0.06, C.mint, { rx: -0.25, glow: true, b: 0 });
        b.cyl(x, 1.2, -2.3, 0.3, 0.3, y0 + 0.2, C.plum, 10); b.cyl(x, 1.2, 2.3, 0.3, 0.3, y0 - 0.9, C.plum, 10);
        for (const z of [-2.3, 2.3]) for (let i = 0; i < 4; i++) b.cyl(x, 2 + i * 1.3, z, 0.33, 0.33, 0.5, C.tomato, 10);
        b.box(x, 7.1, 0, 1.6, 0.4, 5.6, C.plum);
      }
      b.box(0, y0 + 0.35, 0, hw * 2 + 2.4, 2.5, 1.1, C.plum, { b: 0.3 });
      const r = name.a, w = 11.6;
      b.sign(0, y0 + 1.8, 0.58, w, w / r, name); b.sign(0, y0 + 1.8, -0.58, w, w / r, name, { ry: Math.PI });
      b.sign(0, y0 + 0.57, 0.58, w * 0.72, w * 0.72 / kassa.a * 0.75, kassa);
      for (let i = 0; i < 12; i++) b.ball((i - 5.5) * hw * 2 / 12, y0 + 2.98, 0.1, 0.24, i % 2 ? C.mustard : C.cream, { glow: true, seg: 6 });
      for (const q of [-0.5, 0.5]) { // lit till numbers on poles
        const x = q * hw * 1.7, n = a.board(q < 0 ? '1' : '2', C.mustard, C.plum, 96, 96);
        b.cyl(x, y0 + 2.8, 0, 0.1, 0.1, 0.6, C.plum, 6); b.box(x, y0 + 3.3, 0, 1.3, 1.3, 0.5, C.mustard, { glow: true, b: 0.1 }); b.sign(x, y0 + 3.95, 0.27, 1.1, 1.1, n);
      }
    });
  }
  return { layers, disposables, tick: (t: number, dt: number) => ticks.forEach(f => f(t, dt)), boostMat };
}
const FONTS = 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
function fitSide(c: Ctx2D, s: string, w: number, h: number) { c.font = `900 ${h * 0.5}px ${FONTS}`; c.fillText(s, w / 2, h * 0.55, w - 24); }
