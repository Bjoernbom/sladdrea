import { describe, expect, it } from 'vitest';
import { Kart, T } from '../src/sim/kart';
import { Bot } from '../src/sim/bot';
import { Entity, drawItem, rng } from '../src/sim/items';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';

const DT = 1 / 60, none = { steer: 0, drift: false, brake: false };
const run = (k: Kart, inp: any, sec: number) => { for (let i = 0; i < sec * 60; i++) k.step(inp, DT, i * DT); };
const fresh = (i = 0) => { const k = new Kart('a', 'gull', new Track(TRACKS[i])); k.place(2, 0); return k; };

describe('sladd', () => {
  /** Drift freely on a huge open floor. */
  const open = () => { const k = new Kart('a', 'gull', new Track({ ...TRACKS[0], features: [], halfW: 400, shoulder: 0, points: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: Math.sin(i * Math.PI / 4) * 2000, z: Math.cos(i * Math.PI / 4) * 2000 })) })); k.place(0, 0); run(k, none, 4); k.events = []; return k; };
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
    const ks = [0.95, 0.7, 0.5].map((sk, i) => { const k = new Kart('b' + i, 'gull', tr); k.place(-6 - i * 4, i * 3 - 3); return { k, b: new Bot(k, sk, r), drift: 0, boost: 0, bump: 0, resc: 0, t: 0 }; });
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
