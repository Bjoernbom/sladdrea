import { expect, it } from 'vitest';
import { Kart } from '../src/sim/kart';
import { PERK, STATS, traits } from '../src/sim/stats';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';
import type { CharId } from '../src/shared/types';
import { PEOPLE, average } from './human';

const chars = Object.keys(STATS) as CharId[], tr = new Track(TRACKS[0]);
const go = (c: CharId, sec: number, drift = false) => { const k = new Kart('a', c, tr); k.place(2, 0); for (let t = 0; t < sec; t += 1 / 60) k.step({ steer: 0, drift, brake: false }, 1 / 60, t); return k; };
it('alla förare är olika men har lika många poäng', () => {
  expect(new Set(chars.map(c => Object.values(STATS[c]).join())).size).toBe(chars.length);
  for (const c of chars) { const v = Object.values(STATS[c]); expect(v.reduce((a, b) => a + b)).toBe(12); for (const x of v) { expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(5); } }
  const t = traits('projekt'); expect([t.speed, t.accel, t.charge, t.mass, t.loss]).toEqual([1, 1, 1, 1, 1]);
  for (const c of chars) expect(Object.keys(PERK[c]).length, c).toBe(1);
});
it('egenskaperna märks: Rymlingen drar iväg, Tomten knuffas', () => {
  expect(go('rymling', 0.8).speed).toBeGreaterThan(go('garn', 0.8).speed * 1.3);
  const j = go('tomte', 1), e = go('rymling', 1); const at = { x: j.x, y: j.y, z: j.z };
  e.x = at.x + 1; e.y = at.y; e.z = at.z; const jx = j.x, ex = e.x, other = { ...at, rush: false, speed: 5 };
  j.collide({ x: ex, y: e.y, z: e.z, rush: false, speed: 5 }, e.own.mass); e.collide(other, j.own.mass);
  expect(Math.abs(e.x - ex)).toBeGreaterThan(Math.abs(j.x - jx) * 1.8);
});
it('Semesterfarbrorn snubblar, tappar fart och får en knuff framåt', () => {
  const k = new Kart('a', 'semester', tr); k.assist = 1; k.place(2, 0); let trips = 0, shoves = 0;
  for (let t = 0; t < 45; t += 1 / 60) { const c = tr.at(k.s + 10), a = Math.atan2(c.x - k.x, c.z - k.z) - k.h; k.step({ steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 2.5)), drift: false, brake: false }, 1 / 60, t); if (k.events.includes('stumble')) trips++; if (trips && k.events.includes('boost')) shoves++; k.events = []; }
  expect(trips).toBeGreaterThanOrEqual(2); expect(trips).toBeLessThanOrEqual(5); expect(shoves).toBeGreaterThanOrEqual(1);
});
it('ingen förare är självklart bäst', () => {
  const t = chars.map(c => TRACKS.slice(0, 4).reduce((s, d) => s + average(new Track(d), PEOPLE[1], 3, c).t, 0) / 4);
  expect(Math.max(...t) / Math.min(...t)).toBeLessThan(1.05);
}, 60000);
/** Two laps along the middle. pump = short drifts all the time, let go at the first level, bend or no bend. */
const lap2 = (c: CharId, t: Track, pump: boolean, look: number, gain: number) => {
  const k = new Kart('a', c, t); k.assist = 1; k.place(-5, 0); let time = 0, hold = false;
  while (k.dist < t.length * 2 && time < 200) {
    const q = t.at(k.s + look), a = Math.atan2(q.x - k.x, q.z - k.z) - k.h; let steer = Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * gain));
    if (pump) { hold = !(hold && k.level >= 1); if (hold && !k.drift && Math.abs(steer) < 0.35) steer = steer < 0 ? -0.5 : 0.5; }
    k.step({ steer, drift: pump && hold, brake: false }, 1 / 60, time); k.events = []; time += 1 / 60;
  }
  return time;
};
it('Skruvmästaren vinner inte på att pumpa sladden på raksträckor', () => {
  const best = (c: CharId, t: Track, p: boolean) => Math.min(...[8, 12, 16].flatMap(l => [1.5, 2.5, 4].map(g => lap2(c, t, p, l, g))));
  const share = TRACKS.map(d => { const t = new Track(d); return best('skruv', t, true) / Math.min(...chars.filter(c => c !== 'skruv').flatMap(c => [best(c, t, true), best(c, t, false)])); });
  expect(share.reduce((a, b) => a + b) / share.length).toBeGreaterThan(0.98);
}, 60000);
