import { expect, it } from 'vitest';
import { nearMiss } from '../src/nearmiss';
import { BALL, DOOR, HAPPENINGS, LASTS, ballAt, discount, doorPlace, planned, type Happening } from '../src/sim/happenings';
import { Bot } from '../src/sim/bot';
import { Kart, T } from '../src/sim/kart';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';
import type { ResultRow } from '../src/shared/types';

const DT = 1 / 60, tracks = TRACKS.map(t => new Track(t));

it('två olika händelser per lopp, samma på alla telefoner, och alla sorter kommer', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed < 200; seed++) { const p = planned(seed); expect(p.length).toBe(2); expect(p[0]).not.toBe(p[1]); expect(planned(seed)).toEqual(p); p.forEach(k => seen.add(k)); }
  expect(seen.size).toBe(HAPPENINGS.length);
});
it('jätteköttbullen håller sig på banan och går alltid att komma förbi', () => {
  for (const tr of tracks) for (let s = 0; s < tr.length; s += 37) for (const d of [-1, 0, 1]) {
    const h: Happening = { kind: 'boll', at: 10, s, d };
    for (let t = 10; t < 10 + LASTS.boll; t += 0.5) { const b = ballAt(h, t, tr), w = tr.at(b.s).w; expect(Math.abs(b.d)).toBeLessThan(w); expect(w + Math.abs(b.d) - BALL.r - T.radius, `${tr.def.id} s ${b.s}`).toBeGreaterThan(1.5); }
  }
});
it('personaldörren finns på alla banor och för framåt till rätt våning', () => {
  for (const tr of tracks) for (let from = 0; from < tr.length; from += 61) {
    const p = doorPlace(tr, from, 1); expect(p, tr.def.id).not.toBeNull();
    const k = new Kart('a', 'projekt', tr); k.place(2, 0); k.warp(p!.s - 1, p!.d); expect(Math.abs(tr.delta(k.s, p!.s - 1)), tr.def.id).toBeLessThan(0.5); k.speed = 20; const before = k.dist; k.warp(p!.s + DOOR.jump, p!.d);
    expect(k.dist - before, tr.def.id).toBeCloseTo(DOOR.jump + 1, 0); expect(k.y).toBeCloseTo(tr.ground(k.s, k.d), 1); expect(Math.abs(k.d)).toBeLessThan(tr.at(k.s).w);
    const s0 = k.dist; for (let i = 0; i < 30; i++) k.step({ steer: 0, drift: false, brake: false }, DT, 0); expect(k.dist - s0).toBeGreaterThan(8);
  }
});
it('den som ligger sist får störst rabatt', () => {
  expect(discount(8, 8)).toBeGreaterThan(discount(4, 8)); expect(discount(4, 8)).toBeGreaterThan(discount(1, 8)); expect(discount(1, 1)).toBeGreaterThan(1);
  const run = (sale: number) => { const k = new Kart('a', 'projekt', tracks[0]); k.place(2, 0); k.sale = sale; for (let i = 0; i < 120; i++) k.step({ steer: 0, drift: false, brake: false }, DT, 0); return k.dist; };
  expect(run(1.2)).toBeGreaterThan(run(1) + 2);
});

it('den som siktar på dörren träffar den nästan alltid', () => {
  for (const tr of tracks) { let hit = 0, all = 0; for (let from = 0; from < tr.length; from += 41) {
    const p = doorPlace(tr, from, all % 2 ? 1 : -1); if (!p) continue; all++; const k = new Kart('b', 'projekt', tr); k.place(2, 0); k.warp(p.s - 70, 0); k.assist = 0; const b = new Bot(k, 0.7, () => 0.4);
    for (let i = 0, was = 1; i < 400; i++) { k.step(b.think(DT, i * DT, [], p), DT, i * DT); const g = tr.delta(k.s, p.s); if (g <= 0 && was > 0) { if (Math.abs(k.d - p.d) < DOOR.half) hit++; break; } was = g; }
  } expect(hit / all, tr.def.id).toBeGreaterThan(0.8); }
});
it('den som bara styr kommer runt på nybonat golv', () => {
  for (const tr of tracks) { const go = (polish: number) => { const k = new Kart('b', 'projekt', tr); k.place(2, 0); k.assist = 1; let wall = 0; for (let i = 0; i < 60 * 25; i++) { k.polish = polish; const c = tr.at(k.s + 14), a = Math.atan2(c.x - k.x, c.z - k.z), e = -Math.atan2(Math.sin(a - k.h), Math.cos(a - k.h)); k.step({ steer: Math.max(-1, Math.min(1, e * 2.6)), drift: false, brake: false }, DT, i * DT); if (Math.abs(k.d) > tr.at(k.s).w) wall++; } return { wall: wall / 1500, dist: k.dist }; };
    const dry = go(0), wet = go(1); expect(wet.dist, tr.def.id).toBeGreaterThan(dry.dist * 0.85); }
});
it('datorförarna väjer oftast för jätteköttbullen', () => {
  let hit = 0, all = 0; for (const tr of tracks) for (let n = 0; n < 12; n++) { const k = new Kart('b', 'projekt', tr); k.place(2, 0); k.warp(n * tr.length / 12, (n % 3 - 1) * 3); const b = new Bot(k, 0.7, () => 0.7), h: Happening = { kind: 'boll', at: 0, s: k.s + 200, d: n % 2 ? 1 : -1 }; all++;
    for (let i = 0; i < 600; i++) { const q = ballAt(h, i * DT, tr); k.step(b.think(DT, i * DT, [], undefined, { s: q.s, r: BALL.r, speed: BALL.speed, dAt: x => ballAt(h, i * DT + x, tr).d }), DT, i * DT); if (Math.hypot(k.x - q.x, k.z - q.z) < BALL.r + 0.7) { hit++; break; } } }
  expect(hit / all).toBeLessThan(0.2);
});

const row = (id: string, place: number, time: number | null, points = 10 - place): ResultRow => ({ id, name: id, char: 'projekt', bot: false, place, time, lists: 0, gained: 0, points });
it('nästan-raden säger bara sådant som stämmer', () => {
  const rows = [row('Ove', 1, 90000), row('Jag', 2, 90310), row('Siv', 3, 99000), row('Bo', 4, null)];
  expect(nearMiss(rows, 'Jag')).toEqual(['0,31 sekunder från segern.']);
  expect(nearMiss(rows, 'Ove')).toEqual(['Jag var 0,31 sekunder efter.']);
  expect(nearMiss(rows, 'Siv')).toEqual([]); expect(nearMiss(rows, 'Bo')).toEqual([]); expect(nearMiss(rows, 'okänd')).toEqual([]);
  expect(nearMiss(rows, 'Jag', { best: 89110 })[1]).toBe('1,2 sekunder från ditt rekord.'); expect(nearMiss(rows, 'Jag', { best: 95000 }).length).toBe(1);
  expect(nearMiss(rows, 'Siv', { cup: true, next: true })).toEqual(['1 poäng från Jag i turneringen.']);
  expect(nearMiss([row('a', 1, 1, 20), row('b', 2, 2, 15), row('c', 3, 3, 12), row('d', 4, 4, 11)], 'd', { cup: true, final: true })).toEqual(['1 poäng från pallen.']);
});
