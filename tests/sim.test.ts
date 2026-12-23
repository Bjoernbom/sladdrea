import { describe, expect, it } from 'vitest';
import { Kart, T } from '../src/sim/kart';
import { Bot } from '../src/sim/bot';
import { Entity, drawItem, rng } from '../src/sim/items';
import { Track, angDiff } from '../src/sim/track';
import { TRACKS } from '../src/tracks';

const DT = 1 / 60, none = { steer: 0, drift: false, brake: false };
const run = (k: Kart, inp: any, sec: number) => { for (let i = 0; i < sec * 60; i++) k.step(inp, DT, i * DT); };
const fresh = (i = 0) => { const k = new Kart('a', 'projekt', new Track(TRACKS[i])); k.place(2, 0); return k; };

/** Drift freely on a huge open floor. */
const open = () => { const k = new Kart('a', 'projekt', new Track({ ...TRACKS[0], features: [], halfW: 400, shoulder: 0, points: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: Math.sin(i * Math.PI / 4) * 2000, z: Math.cos(i * Math.PI / 4) * 2000 })) })); k.place(0, 0); run(k, none, 4); k.events = []; return k; };

describe('sladd', () => {
  it('hopp + styrning låser riktningen, laddar tre nivåer och ger boost när man släpper', () => {
    const k = open(); run(k, { steer: 1, drift: true, brake: false }, 0.6);
    expect(k.drift).toBe(1); expect(k.events).toContain('hop');
    run(k, { steer: 1, drift: true, brake: false }, 2.6);
    expect(k.level).toBe(3); expect(k.events.filter(e => e.startsWith('charge'))).toEqual(['charge1', 'charge2', 'charge3']);
    k.step(none, DT, 0); expect(k.drift).toBe(0); expect(k.boost).toBeGreaterThan(1.8);
    run(k, none, 0.7); expect(k.speed).toBeGreaterThan(T.vmax * 1.2);
  });
  it('hopp utan styrning ger ingen sladd, och för kort sladd ger ingen boost', () => {
    const k = open(); run(k, { steer: 0, drift: true, brake: false }, 1.5); expect(k.drift).toBe(0);
    k.step(none, DT, 0); run(k, { steer: -1, drift: true, brake: false }, 0.6); expect(k.drift).toBe(-1); k.step(none, DT, 0); expect(k.boost).toBe(0);
  });
  it('styra inåt svänger tvärare och laddar snabbare än att styra emot', () => {
    const go = (st: number) => { const k = open(); run(k, { steer: 1, drift: true, brake: false }, 0.5); const h = k.h; run(k, { steer: st, drift: true, brake: false }, 1); return { t: Math.abs(k.h - h), c: k.charge }; };
    const i = go(1), o = go(-1); expect(i.t).toBeGreaterThan(o.t * 2); expect(i.c).toBeGreaterThan(o.c * 1.4); expect(o.t).toBeGreaterThan(0.2);
  });
});

describe('sladd för människor', () => {
  const human = () => { const k = fresh(3); k.assist = 1; run(k, none, 2); k.events = []; return k; };
  it('SLADD går att hålla i förväg: sladden börjar när man styr', () => {
    const k = human(); run(k, { steer: 0, drift: true, brake: false }, 0.8); expect(k.drift).toBe(0);
    run(k, { steer: 1, drift: true, brake: false }, 0.2); expect(k.drift).toBe(1);
  });
  it('fel håll i början rättas, men senare får man styra emot utan att sladden byter håll', () => {
    const k = human(); run(k, { steer: 1, drift: true, brake: false }, 0.4); expect(k.drift).toBe(1);
    run(k, { steer: -1, drift: true, brake: false }, 0.1); expect(k.drift).toBe(-1);
    run(k, { steer: -0.2, drift: true, brake: false }, 0.5); run(k, { steer: 1, drift: true, brake: false }, 0.2); expect(k.drift).toBe(-1);
  });
  // The next tests measure where the cart really goes, from its positions, never from its own idea of it.
  const floor = () => { const k = open(); k.assist = 1; return k; };
  const path = (k: Kart, inp: any, sec: number) => { const a: number[] = []; for (let i = 0; i < Math.round(sec * 60); i++) { const x = k.x, z = k.z; k.step(inp, DT, 0); a.push(Math.atan2(k.x - x, k.z - z)); } return a; };
  const deg = (a: number, b: number) => Math.abs(angDiff(a, b)) * 180 / Math.PI;
  it('färdriktningen hoppar inte när man släpper sladden', () => {
    const k = floor(), on = path(k, { steer: 0.6, drift: true, brake: false }, 1.2), off = path(k, none, 0.2);
    expect(k.travel - Math.floor((k.travel + Math.PI) / (2 * Math.PI)) * 2 * Math.PI).toBeCloseTo(off.at(-1)!, 1);
    expect(deg(off.at(-1)!, on.at(-1)!)).toBeLessThan(4);
  });
  it('sladden svänger direkt och går dit tummen pekar', () => {
    const turn = (drift: boolean) => { const k = floor(), from = k.travel, a = path(k, { steer: 0.4, drift, brake: false }, 1); return deg(a.at(-1)!, from); };
    expect(turn(true)).toBeGreaterThan(turn(false) * 0.6);
    const k = floor(), a = path(k, { steer: 1, drift: true, brake: false }, 0.6); for (let i = 6; i < a.length; i += 6) expect(angDiff(a[i], a[i - 6])).toBeLessThan(0);
  });
  it('att sladda på en raksträcka ger ingen gratis fart', () => {
    const plain = floor(), snake = floor(), p0 = plain.dist, s0 = snake.dist;
    run(plain, none, 20); for (let i = 0; i < 8; i++) { run(snake, { steer: i % 2 ? 1 : -1, drift: true, brake: false }, 0.35); run(snake, { steer: 0, drift: true, brake: false }, 2.05); run(snake, none, 0.1); }
    expect(snake.dist - s0).toBeLessThan(plain.dist - p0);
  });
  it('en tidig rättning i kurvan vänder inte sladden', () => {
    let tried = 0;
    for (const def of TRACKS) { const tr = new Track(def); for (let s = 0; s < tr.length; s += 10) {
      const side = Math.sign(tr.at(s).k); if ([0, 6, 12, 18, 24].some(q => tr.at(s + q).k * side < 0.022)) continue;
      const k = new Kart('a', 'projekt', tr); k.assist = 1; k.place(s, 0); k.speed = 22; const go = (st: number, sec: number) => run(k, { steer: st * side, drift: true, brake: false }, sec);
      for (let i = 0; i < 30 && !k.drift; i++) go(0.7, 1 / 60); if (k.drift !== side) continue;
      go(0.7, 0.1); go(-0.7, 0.15); expect(k.drift, `${def.id} ${s}`).toBe(side); tried++;
    } }
    expect(tried).toBeGreaterThan(8);
  });
});

describe('träffar', () => {
  it('snurrar en gång, skyddet tar en smäll, rusch är odödlig', () => {
    const k = fresh(); expect(k.hit()).toBe(true); expect(k.hit()).toBe(false);
    const b = fresh(); b.shield = true; expect(b.hit()).toBe(false); expect(b.shield).toBe(false);
    const r = fresh(); r.rush = true; expect(r.hit()).toBe(false);
  });
  it('ledaren får aldrig de starkaste sakerna, sista får dem ofta', () => {
    const r = rng(1), a = Array.from({ length: 400 }, () => drawItem(1, 8, r())), z = Array.from({ length: 400 }, () => drawItem(8, 8, r()));
    expect(a).not.toContain('rush'); expect(a).not.toContain('vacuum'); expect(z.filter(i => i === 'rush' || i === 'coffee3').length).toBeGreaterThan(120);
  });
});

describe.each(TRACKS)('$id', def => {
  it('datorförare tar sig i mål på rimlig tid utan att fastna', () => {
    const tr = new Track(def), r = rng(7);
    const ks = [0.95, 0.7, 0.5].map((sk, i) => { const k = new Kart('b' + i, 'projekt', tr); k.place(-6 - i * 4, i * 3 - 3); return { k, b: new Bot(k, sk, r), drift: 0, boost: 0, bump: 0, resc: 0, t: 0 }; });
    let t = 0;
    for (; t < 240 && ks.some(q => !q.t); t += DT) for (const q of ks) {
      if (q.t) continue;
      q.k.step(q.b.think(DT, t, []), DT, t);
      for (const e of q.k.events) { if (e === 'boost') q.boost++; if (e === 'bump') q.bump++; if (e.startsWith('charge')) q.drift++; }
      q.k.events = [];
      expect(Math.abs(q.k.d)).toBeLessThan(15); expect(Number.isFinite(q.k.y)).toBe(true);
      if (q.k.dist >= tr.length * def.laps) q.t = t;
    }
    console.log(def.id, tr.length.toFixed(0) + 'm', ks.map(q => `${q.t.toFixed(1)}s drift${q.drift} boost${q.boost} bump${q.bump}`).join(' | '));
    for (const q of ks) { expect(q.t).toBeGreaterThan(70); expect(q.t).toBeLessThan(170); }
  });
  it('köttbullen håller sig på banan och kudden träffar den framför', () => {
    const tr = new Track(def), at = { s: 60, d: 2, ...(({ x, z }) => ({ x, z }))(tr.pos(60, 2)) };
    const b = new Entity({ id: 'm', type: 'meatball', owner: 'a', ...tr.pos(5, 0), h: tr.at(5).h + 0.5, s: 5, d: 0 }, tr);
    const p = new Entity({ id: 'p', type: 'pillow', owner: 'a', ...tr.pos(5, -3), s: 5, d: -3, target: 'v' }, tr);
    let hit = false;
    for (let i = 0; i < 300; i++) { b.step(DT, () => undefined); const c = tr.at(b.s); expect(Math.abs(b.d)).toBeLessThan(c.w + Math.max(c.sl, c.sr) + 0.5); p.step(DT, () => at); hit ||= p.touches({ id: 'v', x: at.x, y: tr.ground(60, 2), z: at.z }); }
    expect(hit).toBe(true);
  });
});
